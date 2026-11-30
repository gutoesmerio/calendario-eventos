import { NextRequest } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { errorResponse, jsonResponse, optionsResponse } from '@/lib/cors';
import { mapPropostaRow } from '@/lib/mappers';

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const ativosParam = req.nextUrl.searchParams.get('ativos');
    const eventoId = req.nextUrl.searchParams.get('evento_id');

    let query = supabase
      .from('oportunidades_eventos')
      .select('*')
      .order('valor_proposta', { ascending: false });

    if (ativosParam === 'true') {
      query = query.eq('ativo', true);
    }
    if (eventoId) {
      query = query.eq('evento_id', eventoId);
    }

    const { data, error } = await query;
    if (error) return errorResponse(error.message, 500);

    return jsonResponse((data || []).map(mapPropostaRow));
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const supabase = getSupabaseClient();

    const payload = {
      lead_id: body.codigo_lead ?? body.lead_id,
      evento_id: body.codigo_evento ?? body.evento_id,
      tipo_estande: body.estande?.tipo_estande ?? body.tipo_estande ?? null,
      metragem_m2: body.estande?.metragem_m2 ?? body.metragem_m2 ?? null,
      localizacao_estande: body.estande?.localizacao_estande ?? body.localizacao_estande ?? null,
      status_projeto: body.estande?.status_projeto ?? body.status_projeto ?? null,
      status: body.comercial?.estagio_proposta ?? body.status ?? 'Oportunidade Mapeada',
      temperatura: body.comercial?.temperatura ?? body.temperatura ?? 'Morno',
      valor_proposta: body.comercial?.valor_proposta ?? body.valor_proposta ?? 0,
      probabilidade_fechamento_pct: body.comercial?.probabilidade_fechamento_pct ?? body.probabilidade_fechamento_pct ?? 0,
      valor_ponderado: body.comercial?.valor_ponderado ?? body.valor_ponderado ?? 0,
      data_previsao_fechamento: body.comercial?.data_previsao_fechamento ?? body.data_previsao_fechamento ?? null,
      briefing_resumo: body.briefing_resumo ?? null,
      proxima_acao: body.proxima_acao ?? null,
      data_proxima_acao: body.data_proxima_acao ?? null,
      responsavel: body.responsavel || 'Augusto E. da Silva',
      ativo: body.ativo !== false
    };

    const { data, error } = await supabase
      .from('oportunidades_eventos')
      .insert(payload)
      .select()
      .single();

    if (error) return errorResponse(error.message, 400);

    return jsonResponse(mapPropostaRow(data), 201);
  } catch (err) {
    return errorResponse(err, 500);
  }
}
