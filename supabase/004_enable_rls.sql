-- ============================================================================
-- 004_enable_rls.sql
-- Habilita Row Level Security (RLS) nas 6 tabelas do Supabase para bloquear
-- acesso direto via chave pública (anon), restringindo o acesso ao backend
-- Next.js (que utiliza SUPABASE_SERVICE_ROLE_KEY e aplica RBAC front/agent).
-- ============================================================================

ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.oportunidades_eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historico_interacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cruzamentos_inteligencia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.premissas_comerciais ENABLE ROW LEVEL SECURITY;
