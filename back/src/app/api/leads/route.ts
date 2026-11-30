import { NextRequest } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';
import { errorResponse, jsonResponse, optionsResponse } from '@/lib/cors';

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const ativosParam = req.nextUrl.searchParams.get('ativos');

    let query = supabase
      .from('leads')
      .select('*')
      .order('data_ultimo_contato', { ascending: false, nullsFirst: false });

    if (ativosParam === 'true') {
      query = query.eq('ativo', true);
    }

    const { data, error } = await query;
    if (error) return errorResponse(error.message, 500);

    return jsonResponse(data || []);
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const supabase = getSupabaseClient();

    const { data, error } = await supabase.from('leads').insert(body).select().single();
    if (error) return errorResponse(error.message, 400);

    return jsonResponse(data, 201);
  } catch (err) {
    return errorResponse(err, 500);
  }
}
