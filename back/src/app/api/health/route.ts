import { getSupabaseClient } from '@/lib/supabase';
import { errorResponse, jsonResponse, optionsResponse } from '@/lib/cors';

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET() {
  try {
    const supabase = getSupabaseClient();
    const { count, error } = await supabase
      .from('eventos')
      .select('id', { count: 'exact', head: true });

    if (error) return errorResponse(error.message, 500);

    return jsonResponse({
      status: 'ok',
      database: 'connected',
      eventos_count: count ?? 0,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return errorResponse(err, 500);
  }
}
