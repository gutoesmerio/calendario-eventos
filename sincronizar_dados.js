const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
const eventosPath = path.join(dataDir, 'eventos_ativos.json');
const propostasPath = path.join(dataDir, 'propostas_ativas.json');
const interacoesPath = path.join(dataDir, 'interacoes.json');
const leadsPath = path.join(dataDir, 'leads.json');

try {
  const eventos = JSON.parse(fs.readFileSync(eventosPath, 'utf8'));
  const propostas = JSON.parse(fs.readFileSync(propostasPath, 'utf8'));
  const interacoes = JSON.parse(fs.readFileSync(interacoesPath, 'utf8'));
  const leads = fs.existsSync(leadsPath) ? JSON.parse(fs.readFileSync(leadsPath, 'utf8')) : [];

  console.log(`\n======================================================`);
  console.log(` Sincronizador de Dados - Calendário de Eventos`);
  console.log(`======================================================`);
  console.log(` -> ${eventos.length} Eventos encontrados em eventos_ativos.json`);
  console.log(` -> ${propostas.length} Propostas encontradas em propostas_ativas.json`);
  console.log(` -> ${interacoes.length} Interações encontradas em interacoes.json`);
  console.log(` -> ${leads.length} Leads encontrados em leads.json`);

  const dataJsHeader = `/**\n * data.js - Repositório de dados e manipulador de eventos, propostas, leads e interações\n */\n\n// Dados base de eventos ativos (carregamento garantido mesmo via file:///)\nconst DEFAULT_EVENTS = ` + JSON.stringify(eventos, null, 2) + `;\n\n// Dados base de propostas ativas (carregamento garantido mesmo via file:///)\nconst DEFAULT_PROPOSTAS = ` + JSON.stringify(propostas, null, 2) + `;\n\n// Dados base de leads comerciais (carregamento garantido mesmo via file:///)\nconst DEFAULT_LEADS = ` + JSON.stringify(leads, null, 2) + `;\n\n// Dados base de interações (carregamento garantido mesmo via file:///)\nconst DEFAULT_INTERACOES = ` + JSON.stringify(interacoes, null, 2) + `;\n\n`;

  const classesAndLogic = `const API_CONFIG = {
  baseUrl: "https://back-calendario-sandy.vercel.app/api",
  apiKey: "usuariofront"
};

function sameId(a, b) {
  return a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b);
}

function compareIdsDesc(a, b) {
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && String(a).trim() !== "" && String(b).trim() !== "") {
    return nb - na;
  }
  return String(b || "").localeCompare(String(a || ""));
}

window.sameId = sameId;
window.compareIdsDesc = compareIdsDesc;

class EventStore {
  constructor() {
    this.events = [...DEFAULT_EVENTS];
    this.listeners = [];
  }

  getEvents() {
    return this.events;
  }

  getEventById(id) {
    return this.events.find(ev => sameId(ev.id, id));
  }

  setEvents(newEvents) {
    if (!Array.isArray(newEvents)) {
      throw new Error("O payload deve ser uma lista (array) de eventos.");
    }
    this.events = newEvents;
    this.notifyListeners();
  }

  subscribe(callback) {
    this.listeners.push(callback);
  }

  notifyListeners() {
    this.listeners.forEach(cb => cb(this.events));
  }
}

class LeadsStore {
  constructor() {
    this.leads = [...DEFAULT_LEADS];
    this.listeners = [];
  }

  getLeads(onlyActive = true) {
    if (onlyActive) {
      return this.leads.filter(l => l.ativo !== false);
    }
    return this.leads;
  }

  getLeadById(id) {
    if (id === null || id === undefined) return null;
    return this.leads.find(l => sameId(l.id, id)) || null;
  }

  setLeads(newLeads) {
    if (!Array.isArray(newLeads)) {
      throw new Error("O payload deve ser uma lista (array) de leads.");
    }
    this.leads = newLeads;
    this.notifyListeners();
  }

  subscribe(callback) {
    this.listeners.push(callback);
  }

  notifyListeners() {
    this.listeners.forEach(cb => cb(this.leads));
  }
}

class PropostasStore {
  constructor() {
    this.propostas = [...DEFAULT_PROPOSTAS];
    this.listeners = [];
  }

  getPropostas(onlyActive = true) {
    if (onlyActive) {
      return this.propostas.filter(p => p.ativo !== false);
    }
    return this.propostas;
  }

  getPropostasByEventoId(codigoEvento, onlyActive = true) {
    return this.getPropostas(onlyActive).filter(p => sameId(p.codigo_evento, codigoEvento));
  }

  setPropostas(newPropostas) {
    if (!Array.isArray(newPropostas)) {
      throw new Error("O payload deve ser uma lista (array) de propostas.");
    }
    this.propostas = newPropostas;
    this.notifyListeners();
  }

  subscribe(callback) {
    this.listeners.push(callback);
  }

  notifyListeners() {
    this.listeners.forEach(cb => cb(this.propostas));
  }
}

class InteracoesStore {
  constructor() {
    this.interacoes = [...DEFAULT_INTERACOES];
    this.listeners = [];
  }

  getInteracoes(onlyActive = true) {
    if (onlyActive) {
      return this.interacoes.filter(item => item.ativo !== false);
    }
    return this.interacoes;
  }

  /**
   * Retorna as interações filtradas para uma proposta específica
   * Conecta por id_proposta OU (codigo_lead/lead_id + codigo_evento)
   */
  getInteracoesByProposta(prop, onlyActive = true) {
    if (!prop) return [];
    const propLeadId = prop.codigo_lead ?? prop.cliente?.lead_id;
    return this.getInteracoes(onlyActive).filter(item => {
      if (item.id_proposta && prop.id_proposta && sameId(item.id_proposta, prop.id_proposta)) {
        return true;
      }
      if (item.lead_id && propLeadId && sameId(item.lead_id, propLeadId)) {
        if (!item.codigo_evento || sameId(item.codigo_evento, prop.codigo_evento)) {
          return true;
        }
      }
      return false;
    }).sort((a, b) => {
      const diff = (b.data_interacao || "").localeCompare(a.data_interacao || "");
      if (diff !== 0) return diff;
      return compareIdsDesc(a.id_interacao, b.id_interacao);
    });
  }

  setInteracoes(newInteracoes) {
    if (!Array.isArray(newInteracoes)) {
      throw new Error("O payload deve ser uma lista (array) de interações.");
    }
    this.interacoes = newInteracoes;
    this.notifyListeners();
  }

  subscribe(callback) {
    this.listeners.push(callback);
  }

  notifyListeners() {
    this.listeners.forEach(cb => cb(this.interacoes));
  }
}

window.eventStore = new EventStore();
window.leadsStore = new LeadsStore();
window.propostasStore = new PropostasStore();
window.interacoesStore = new InteracoesStore();

async function fetchEndpointWithFallback(apiPath, localPath) {
  try {
    const resApi = await fetch(\`\${API_CONFIG.baseUrl}\${apiPath}\`, {
      headers: { "x-api-key": API_CONFIG.apiKey }
    });
    if (resApi.ok) {
      const data = await resApi.json();
      if (Array.isArray(data)) {
        return { source: "api", data };
      }
    }
  } catch (err) {
    console.info(\`[DataStore] API indisponível para \${apiPath}, tentando arquivo local:\`, err.message);
  }

  try {
    const resLocal = await fetch(localPath);
    if (resLocal.ok) {
      const data = await resLocal.json();
      if (Array.isArray(data)) {
        return { source: "local", data };
      }
    }
  } catch (err) {
    console.info(\`[DataStore] Fetch local de \${localPath} indisponível:\`, err.message);
  }

  return null;
}

/**
 * Carrega automaticamente os dados da API REST (Next.js + PostgreSQL)
 * com fallback automático para os arquivos JSON locais em data/
 */
async function loadDataFromFiles() {
  const [eventosRes, leadsRes, propostasRes, interacoesRes] = await Promise.all([
    fetchEndpointWithFallback("/eventos", "data/eventos_ativos.json"),
    fetchEndpointWithFallback("/leads", "data/leads.json"),
    fetchEndpointWithFallback("/propostas", "data/propostas_ativas.json"),
    fetchEndpointWithFallback("/interacoes", "data/interacoes.json")
  ]);

  if (eventosRes) {
    window.eventStore.setEvents(eventosRes.data);
    console.log(\`[DataStore] \${eventosRes.data.length} eventos carregados (\${eventosRes.source})\`);
  }
  if (leadsRes) {
    window.leadsStore.setLeads(leadsRes.data);
    console.log(\`[DataStore] \${leadsRes.data.length} leads carregados (\${leadsRes.source})\`);
  }
  if (propostasRes) {
    window.propostasStore.setPropostas(propostasRes.data);
    console.log(\`[DataStore] \${propostasRes.data.length} propostas carregadas (\${propostasRes.source})\`);
  }
  if (interacoesRes) {
    window.interacoesStore.setInteracoes(interacoesRes.data);
    console.log(\`[DataStore] \${interacoesRes.data.length} interações carregadas (\${interacoesRes.source})\`);
  }
}

window.loadDataFromFiles = loadDataFromFiles;
`;

  fs.writeFileSync(path.join(__dirname, 'js', 'data.js'), dataJsHeader + classesAndLogic, 'utf8');
  console.log(` -> js/data.js atualizado com sucesso!`);
  console.log(`======================================================\n`);
} catch (err) {
  console.error(`Erro ao sincronizar dados:`, err.message);
}
