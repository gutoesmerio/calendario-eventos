-- ============================================================================
-- 001_schema.sql - Schema PostgreSQL (Supabase) com UUIDs para DCarvalho Eventos
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Trigger helper para updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. Tabela: eventos
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE,
  nome_evento TEXT NOT NULL,
  sigla_ou_edicao TEXT,
  data_inicio DATE,
  data_fim DATE,
  duracao_dias INTEGER GENERATED ALWAYS AS (
    CASE
      WHEN data_inicio IS NOT NULL AND data_fim IS NOT NULL AND data_fim >= data_inicio
      THEN (data_fim - data_inicio) + 1
      ELSE NULL
    END
  ) STORED,
  periodo_formatado TEXT,
  recinto TEXT,
  cidade TEXT,
  estado VARCHAR(2),
  endereco TEXT,
  segmento TEXT,
  organizadora TEXT,
  iniciativa TEXT,
  site_oficial TEXT,
  prioridade TEXT,
  perfil_alvo_expositores TEXT,
  acao_comercial TEXT,
  observacoes TEXT,
  fonte_url TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_eventos_prioridade ON public.eventos(prioridade);
CREATE INDEX IF NOT EXISTS idx_eventos_data_inicio ON public.eventos(data_inicio);
CREATE INDEX IF NOT EXISTS idx_eventos_ativo ON public.eventos(ativo);

DROP TRIGGER IF EXISTS trg_eventos_updated_at ON public.eventos;
CREATE TRIGGER trg_eventos_updated_at
  BEFORE UPDATE ON public.eventos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. Tabela: leads
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE,
  empresa TEXT NOT NULL,
  contato_nome TEXT,
  cargo TEXT,
  telefone TEXT,
  email TEXT,
  canal_preferencial TEXT,
  evento_interesse TEXT,
  prioridade TEXT,
  temperatura TEXT CHECK (temperatura IN ('Quente', 'Morno', 'Frio') OR temperatura IS NULL),
  status TEXT,
  data_primeiro_contato DATE,
  data_ultimo_contato DATE,
  contexto_ultimo_contato TEXT,
  proxima_acao TEXT,
  data_proxima_acao DATE,
  observacoes TEXT,
  fonte_url TEXT,
  decisor_validado TEXT,
  arquivo_historico_whatsapp TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leads_empresa ON public.leads(empresa);
CREATE INDEX IF NOT EXISTS idx_leads_prioridade ON public.leads(prioridade);
CREATE INDEX IF NOT EXISTS idx_leads_temperatura ON public.leads(temperatura);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_data_proxima ON public.leads(data_proxima_acao);
CREATE INDEX IF NOT EXISTS idx_leads_ativo ON public.leads(ativo);

DROP TRIGGER IF EXISTS trg_leads_updated_at ON public.leads;
CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. Tabela: oportunidades_eventos (Propostas Comerciais por Evento)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.oportunidades_eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE,
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
  tipo_estande TEXT,
  metragem_m2 NUMERIC(10, 2),
  localizacao_estande TEXT,
  status_projeto TEXT,
  status TEXT NOT NULL,
  temperatura TEXT DEFAULT 'Morno' CHECK (temperatura IN ('Quente', 'Morno', 'Frio') OR temperatura IS NULL),
  valor_proposta NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  probabilidade_fechamento_pct INTEGER NOT NULL DEFAULT 0 CHECK (probabilidade_fechamento_pct BETWEEN 0 AND 100),
  valor_ponderado NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  data_previsao_fechamento DATE,
  briefing_resumo TEXT,
  proxima_acao TEXT,
  data_proxima_acao DATE,
  responsavel TEXT NOT NULL DEFAULT 'Augusto E. da Silva',
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_oportunidades_lead ON public.oportunidades_eventos(lead_id);
CREATE INDEX IF NOT EXISTS idx_oportunidades_evento ON public.oportunidades_eventos(evento_id);
CREATE INDEX IF NOT EXISTS idx_oportunidades_status ON public.oportunidades_eventos(status);
CREATE INDEX IF NOT EXISTS idx_oportunidades_data_prox ON public.oportunidades_eventos(data_proxima_acao);
CREATE INDEX IF NOT EXISTS idx_oportunidades_ativo ON public.oportunidades_eventos(ativo);

DROP TRIGGER IF EXISTS trg_oportunidades_updated_at ON public.oportunidades_eventos;
CREATE TRIGGER trg_oportunidades_updated_at
  BEFORE UPDATE ON public.oportunidades_eventos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. Tabela: historico_interacoes
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.historico_interacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE,
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  evento_id UUID REFERENCES public.eventos(id) ON DELETE SET NULL,
  oportunidade_id UUID REFERENCES public.oportunidades_eventos(id) ON DELETE SET NULL,
  empresa TEXT NOT NULL,
  contato TEXT,
  data_interacao DATE NOT NULL,
  canal TEXT,
  direcao TEXT,
  tipo TEXT,
  resumo TEXT NOT NULL,
  detalhes TEXT,
  anexos JSONB NOT NULL DEFAULT '[]'::jsonb,
  proxima_acao TEXT,
  data_proxima_acao DATE,
  responsavel TEXT NOT NULL DEFAULT 'Augusto E. da Silva',
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_historico_lead ON public.historico_interacoes(lead_id);
CREATE INDEX IF NOT EXISTS idx_historico_evento ON public.historico_interacoes(evento_id);
CREATE INDEX IF NOT EXISTS idx_historico_oportunidade ON public.historico_interacoes(oportunidade_id);
CREATE INDEX IF NOT EXISTS idx_historico_data ON public.historico_interacoes(data_interacao DESC);
CREATE INDEX IF NOT EXISTS idx_historico_ativo ON public.historico_interacoes(ativo);

-- ============================================================================
-- 5. Tabela: cruzamentos_inteligencia
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.cruzamentos_inteligencia (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  contato_salvo TEXT,
  empresa TEXT,
  evento_cruzado TEXT,
  forca TEXT,
  evidencia TEXT,
  proxima_acao TEXT,
  fonte TEXT,
  pessoa_correta TEXT,
  funcao_efetiva TEXT,
  validacao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cruzamentos_lead ON public.cruzamentos_inteligencia(lead_id);

-- ============================================================================
-- 6. Tabela: premissas_comerciais
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.premissas_comerciais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id INTEGER UNIQUE,
  regra TEXT NOT NULL,
  como_aplicar TEXT,
  exemplo_pergunta TEXT,
  quando_usar TEXT,
  evitar TEXT,
  status TEXT NOT NULL DEFAULT 'ATIVA',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- VIEWS SQL (Convertidas do SQLite para PostgreSQL)
-- ============================================================================

CREATE OR REPLACE VIEW public.vw_followup_pendente AS
SELECT
  id,
  legacy_id,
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

CREATE OR REPLACE VIEW public.vw_leads_prioritarios AS
SELECT
  id,
  legacy_id,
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

CREATE OR REPLACE VIEW public.vw_pipeline_multi_evento AS
SELECT
  oe.id AS oportunidade_id,
  oe.legacy_id AS oportunidade_legacy_id,
  l.id AS lead_id,
  l.legacy_id AS lead_legacy_id,
  l.empresa,
  e.id AS evento_id,
  e.legacy_id AS evento_legacy_id,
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

CREATE OR REPLACE VIEW public.vw_show_rural_2027 AS
SELECT
  l.id,
  l.legacy_id,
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
  AND e.legacy_id IN (11, 33)
ORDER BY
  CASE oe.temperatura WHEN 'Quente' THEN 1 WHEN 'Morno' THEN 2 ELSE 3 END,
  oe.valor_proposta DESC,
  oe.data_proxima_acao ASC NULLS LAST;
