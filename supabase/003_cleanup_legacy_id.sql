-- ============================================================================
-- 003_cleanup_legacy_id.sql
-- Execute SOMENTE APÓS validar que o 002_seed.sql foi importado com sucesso.
-- Recria as views sem a coluna legacy_id e remove legacy_id das 6 tabelas.
-- ============================================================================

BEGIN;

-- 1. Remover views existentes para recriá-las sem legacy_id
DROP VIEW IF EXISTS public.vw_followup_pendente;
DROP VIEW IF EXISTS public.vw_leads_prioritarios;
DROP VIEW IF EXISTS public.vw_pipeline_multi_evento;
DROP VIEW IF EXISTS public.vw_show_rural_2027;

-- 2. Remover a coluna legacy_id das 6 tabelas
ALTER TABLE public.historico_interacoes DROP COLUMN IF EXISTS legacy_id;
ALTER TABLE public.oportunidades_eventos DROP COLUMN IF EXISTS legacy_id;
ALTER TABLE public.cruzamentos_inteligencia DROP COLUMN IF EXISTS legacy_id;
ALTER TABLE public.premissas_comerciais DROP COLUMN IF EXISTS legacy_id;
ALTER TABLE public.leads DROP COLUMN IF EXISTS legacy_id;
ALTER TABLE public.eventos DROP COLUMN IF EXISTS legacy_id;

-- 3. Recriar as 4 views usando exclusivamente UUIDs e campos de negócio
CREATE VIEW public.vw_followup_pendente AS
SELECT
  id,
  empresa,
  contato_nome,
  temperatura,
  status,
  proxima_acao,
  data_proxima_acao,
  canal_preferencial
FROM public.leads
WHERE ativo = true
  AND (
    status ILIKE '%follow-up%'
    OR (data_proxima_acao IS NOT NULL AND data_proxima_acao <= CURRENT_DATE)
  )
ORDER BY data_proxima_acao ASC NULLS LAST;

CREATE VIEW public.vw_leads_prioritarios AS
SELECT
  id,
  empresa,
  contato_nome,
  evento_interesse,
  prioridade,
  temperatura,
  status,
  data_ultimo_contato,
  proxima_acao,
  data_proxima_acao,
  canal_preferencial
FROM public.leads
WHERE ativo = true
  AND prioridade IN ('A+', 'A')
ORDER BY
  CASE prioridade WHEN 'A+' THEN 1 WHEN 'A' THEN 2 ELSE 3 END,
  data_proxima_acao ASC NULLS LAST;

CREATE VIEW public.vw_pipeline_multi_evento AS
SELECT
  oe.id AS oportunidade_id,
  l.id AS lead_id,
  l.empresa,
  e.id AS evento_id,
  e.nome_evento AS evento,
  e.cidade,
  e.estado,
  l.contato_nome,
  l.telefone,
  oe.status,
  oe.temperatura,
  oe.valor_proposta,
  oe.valor_ponderado,
  oe.proxima_acao,
  oe.data_proxima_acao
FROM public.oportunidades_eventos oe
JOIN public.leads l ON oe.lead_id = l.id
JOIN public.eventos e ON oe.evento_id = e.id
WHERE oe.ativo = true
ORDER BY
  CASE oe.temperatura WHEN 'Quente' THEN 1 WHEN 'Morno' THEN 2 ELSE 3 END,
  oe.valor_proposta DESC,
  oe.data_proxima_acao ASC NULLS LAST;

CREATE VIEW public.vw_show_rural_2027 AS
SELECT
  l.id,
  l.empresa,
  l.contato_nome,
  l.cargo,
  l.telefone,
  oe.temperatura,
  oe.status,
  oe.valor_proposta,
  oe.valor_ponderado,
  l.data_ultimo_contato,
  oe.proxima_acao,
  oe.data_proxima_acao
FROM public.oportunidades_eventos oe
JOIN public.leads l ON oe.lead_id = l.id
JOIN public.eventos e ON oe.evento_id = e.id
WHERE oe.ativo = true
  AND e.nome_evento ILIKE '%Show Rural%'
ORDER BY
  CASE oe.temperatura WHEN 'Quente' THEN 1 WHEN 'Morno' THEN 2 ELSE 3 END,
  oe.valor_proposta DESC,
  oe.data_proxima_acao ASC NULLS LAST;

COMMIT;
