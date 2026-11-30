import { NextRequest } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { errorResponse, jsonResponse, optionsResponse } from '@/lib/cors';
import { mapInteracaoRow } from '@/lib/mappers';

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const ativosParam = req.nextUrl.searchParams.get('ativos');
    const leadId = req.nextUrl.searchParams.get('lead_id');
    const eventoId = req.nextUrl.searchParams.get('evento_id');

    let query = supabase
      .from('historico_interacoes')
      .select('*')
      .order('data_interacao', { ascending: false })
      .order('created_at', { ascending: false });

    if (ativosParam === 'true') {
      query = query.eq('ativo', true);
    }
    if (leadId) {
      query = query.eq('lead_id', leadId);
    }
    if (eventoId) {
      query = query.eq('evento_id', eventoId);
    }

    const { data, error } = await query;
    if (error) return errorResponse(error.message, 500);

    return jsonResponse((data || []).map(mapInteracaoRow));
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const supabase = getSupabaseClient();

    const payload = {
      lead_id: body.lead_id,
      evento_id: body.codigo_evento ?? body.evento_id ?? null,
      oportunidade_id: body.id_proposta ?? body.oportunidade_id ?? null,
      empresa: body.empresa,
      contato: body.contato ?? null,
      data_interacao: body.data_interacao,
      canal: body.canal ?? null,
      direcao: body.direcao ?? null,
      tipo: body.tipo_interacao ?? body.tipo ?? null,
      resumo: body.resumo,
      detalhes: body.detalhes ?? null,
      anexos: Array.isArray(body.anexos) ? body.anexos : [],
      proxima_acao: body.proxima_acao_gerada?.acao ?? body.proxima_acao ?? null,
      data_proxima_acao: body.proxima_acao_gerada?.data_prevista ?? body.data_proxima_acao ?? null,
      responsavel: body.responsavel || 'Augusto E. da Silva',
      ativo: body.ativo !== false
    };

    const { data, error } = await supabase
      .from('historico_interacoes')
      .insert(payload)
      .select()
      .single();

    if (error) return errorResponse(error.message, 400);

    return jsonResponse(mapInteracaoRow(data), 201);
  } catch (err) {
    return errorResponse(err, 500);
  }
}
