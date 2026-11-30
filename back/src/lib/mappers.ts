/**
 * Mapeadores entre o schema normalizado do PostgreSQL (Supabase)
 * e os contratos JSON consumidos pelo front-end do Calendário.
 */

function calcDaysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((target.getTime() - todayUtc) / 86400000);
}

export function mapEventoRow(row: Record<string, any>) {
  return {
    id: row.id,
    nome_evento: row.nome_evento,
    sigla_ou_edicao: row.sigla_ou_edicao || '',
    periodo: {
      data_inicio: row.data_inicio,
      data_fim: row.data_fim,
      duracao_dias: row.duracao_dias,
      periodo_formatado: row.periodo_formatado || '',
      dias_para_o_evento: calcDaysUntil(row.data_inicio)
    },
    localizacao: {
      recinto: row.recinto || '',
      cidade: row.cidade || '',
      estado: row.estado || '',
      endereco: row.endereco || ''
    },
    segmento: row.segmento || '',
    promotora: {
      organizadora: row.organizadora || '',
      iniciativa: row.iniciativa || '',
      site_oficial: row.site_oficial || ''
    },
    estrategia_comercial: {
      prioridade: row.prioridade || 'Média',
      perfil_alvo_expositores: row.perfil_alvo_expositores || '',
      acao_comercial: row.acao_comercial || ''
    },
    observacoes: row.observacoes || null,
    fonte_url: row.fonte_url || null,
    ativo: row.ativo !== false
  };
}

export function mapPropostaRow(row: Record<string, any>) {
  return {
    id_proposta: row.id,
    codigo_evento: row.evento_id,
    codigo_lead: row.lead_id,
    estande: {
      tipo_estande: row.tipo_estande || null,
      metragem_m2: row.metragem_m2 !== null && row.metragem_m2 !== undefined ? Number(row.metragem_m2) : null,
      localizacao_estande: row.localizacao_estande || null,
      status_projeto: row.status_projeto || null
    },
    comercial: {
      estagio_proposta: row.status,
      temperatura: row.temperatura || 'Morno',
      valor_proposta: Number(row.valor_proposta || 0),
      probabilidade_fechamento_pct: Number(row.probabilidade_fechamento_pct || 0),
      valor_ponderado: Number(row.valor_ponderado || 0),
      data_previsao_fechamento: row.data_previsao_fechamento || null
    },
    briefing_resumo: row.briefing_resumo || null,
    proxima_acao: row.proxima_acao || null,
    data_proxima_acao: row.data_proxima_acao || null,
    responsavel: row.responsavel || 'Augusto E. da Silva',
    ativo: row.ativo !== false
  };
}

export function mapInteracaoRow(row: Record<string, any>) {
  return {
    id_interacao: row.id,
    lead_id: row.lead_id,
    codigo_evento: row.evento_id || null,
    id_proposta: row.oportunidade_id || null,
    empresa: row.empresa,
    contato: row.contato || null,
    data_interacao: row.data_interacao,
    canal: row.canal || 'Sistema / Mapeamento Interno',
    direcao: row.direcao || 'Interna (Registro de Sistema)',
    tipo_interacao: row.tipo || 'Follow-up Comercial',
    resumo: row.resumo,
    detalhes: row.detalhes || null,
    anexos: Array.isArray(row.anexos) ? row.anexos : [],
    proxima_acao_gerada: (row.proxima_acao || row.data_proxima_acao)
      ? { acao: row.proxima_acao || '', data_prevista: row.data_proxima_acao || null }
      : null,
    responsavel: row.responsavel || 'Augusto E. da Silva',
    ativo: row.ativo !== false
  };
}
