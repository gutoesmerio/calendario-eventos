import { NextRequest } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { errorResponse, jsonResponse, optionsResponse } from '@/lib/cors';
import { mapEventoRow } from '@/lib/mappers';

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const ativosParam = req.nextUrl.searchParams.get('ativos');

    let query = supabase
      .from('eventos')
      .select('*')
      .order('data_inicio', { ascending: true, nullsFirst: false });

    if (ativosParam !== 'false') {
      query = query.eq('ativo', true);
    }

    const { data, error } = await query;
    if (error) return errorResponse(error.message, 500);

    return jsonResponse((data || []).map(mapEventoRow));
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const supabase = getSupabaseClient();

    const payload = {
      nome_evento: body.nome_evento,
      sigla_ou_edicao: body.sigla_ou_edicao || null,
      data_inicio: body.periodo?.data_inicio ?? body.data_inicio ?? null,
      data_fim: body.periodo?.data_fim ?? body.data_fim ?? null,
      periodo_formatado: body.periodo?.periodo_formatado ?? body.periodo_formatado ?? null,
      recinto: body.localizacao?.recinto ?? body.recinto ?? null,
      cidade: body.localizacao?.cidade ?? body.cidade ?? null,
      estado: body.localizacao?.estado ?? body.estado ?? null,
      endereco: body.localizacao?.endereco ?? body.endereco ?? null,
      segmento: body.segmento || null,
      organizadora: body.promotora?.organizadora ?? body.organizadora ?? null,
      iniciativa: body.promotora?.iniciativa ?? body.iniciativa ?? null,
      site_oficial: body.promotora?.site_oficial ?? body.site_oficial ?? null,
      prioridade: body.estrategia_comercial?.prioridade ?? body.prioridade ?? null,
      perfil_alvo_expositores: body.estrategia_comercial?.perfil_alvo_expositores ?? body.perfil_alvo_expositores ?? null,
      acao_comercial: body.estrategia_comercial?.acao_comercial ?? body.acao_comercial ?? null,
      observacoes: body.observacoes || null,
      fonte_url: body.fonte_url || null,
      ativo: body.ativo !== false
    };

    const { data, error } = await supabase.from('eventos').insert(payload).select().single();
    if (error) return errorResponse(error.message, 400);

    return jsonResponse(mapEventoRow(data), 201);
  } catch (err) {
    return errorResponse(err, 500);
  }
}
