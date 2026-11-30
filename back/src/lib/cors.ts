import { NextResponse } from 'next/server';

export function getCorsHeaders() {
  const allowedOrigin = process.env.ALLOWED_ORIGIN || '*';
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Cache-Control': 'no-store'
  };
}

export function jsonResponse(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: getCorsHeaders() });
}

export function optionsResponse() {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders() });
}

export function errorResponse(err: unknown, status = 500) {
  const message = err instanceof Error ? err.message : 'Erro interno no servidor';
  return NextResponse.json({ error: message }, { status, headers: getCorsHeaders() });
}
