/**
 * clientes-view.js - Gerenciador da visualização de clientes (leads)
 * Ordena os clientes pelo último contato registrado em interações (decrescente)
 */

class ClientesViewManager {
  constructor(options = {}) {
    this.container = null;
    this.onCardClick = options.onCardClick || null;
    this.searchQuery = "";
    this.onlyActive = true;
    this.boundSearchHandler = null;
    this.boundActiveHandler = null;
  }

  formatDateBR(dateStr) {
    if (!dateStr) return "Sem registro";
    const parts = String(dateStr).split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  }

  escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /**
   * Agrupa estatísticas de interações por cliente e ordena pelo último contato em interações
   */
  getLeadsSortedByLastInteraction() {
    const leads = window.leadsStore ? window.leadsStore.getLeads(this.onlyActive) : [];
    const interacoes = window.interacoesStore ? window.interacoesStore.getInteracoes(this.onlyActive) : [];

    const statsByLeadId = new Map();
    const statsByEmpresa = new Map();

    interacoes.forEach(item => {
      const dataStr = item.data_interacao || "";
      const idInt = item.id_interacao ?? "";

      const updateEntry = (map, key) => {
        if (!key) return;
        let entry = map.get(key);
        if (!entry) {
          entry = {
            lastDate: "",
            lastId: "",
            lastResumo: "",
            count: 0,
            eventos: new Set()
          };
          map.set(key, entry);
        }
        entry.count += 1;
        entry.eventos.add(item.codigo_evento ? String(item.codigo_evento) : "geral");

        const cmp = dataStr.localeCompare(entry.lastDate);
        const idBetter = window.compareIdsDesc ? window.compareIdsDesc(entry.lastId, idInt) > 0 : false;
        if (cmp > 0 || (cmp === 0 && idBetter)) {
          entry.lastDate = dataStr;
          entry.lastId = idInt;
          entry.lastResumo = item.resumo || "";
        }
      };

      if (item.lead_id !== undefined && item.lead_id !== null) {
        updateEntry(statsByLeadId, String(item.lead_id));
      }
      if (item.empresa) {
        updateEntry(statsByEmpresa, item.empresa.trim().toLowerCase());
      }
    });

    return leads.map(lead => {
      const byId = statsByLeadId.get(String(lead.id));
      const byEmp = lead.empresa ? statsByEmpresa.get(lead.empresa.trim().toLowerCase()) : null;
      const stats = byId || byEmp || {
        lastDate: "",
        lastId: "",
        lastResumo: "",
        count: 0,
        eventos: new Set()
      };

      const effectiveLastDate = stats.lastDate || lead.data_ultimo_contato || "";

      return {
        lead,
        lastInteractionDate: stats.lastDate,
        effectiveLastDate,
        lastInteractionId: stats.lastId,
        lastResumo: stats.lastResumo || lead.contexto_ultimo_contato || "",
        interacoesCount: stats.count,
        eventosCount: stats.eventos.size
      };
    }).sort((a, b) => {
      // Clientes com interação registrada em interacoes.json ordenados pelo último contato (decrescente)
      const dateCmp = (b.effectiveLastDate || "").localeCompare(a.effectiveLastDate || "");
      if (dateCmp !== 0) return dateCmp;

      if (window.compareIdsDesc) {
        const idCmp = window.compareIdsDesc(a.lastInteractionId, b.lastInteractionId);
        if (idCmp !== 0) return idCmp;
        return window.compareIdsDesc(a.lead.id, b.lead.id);
      }
      return 0;
    });
  }

  getFilteredLeads() {
    const all = this.getLeadsSortedByLastInteraction();
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return all;

    return all.filter(({ lead, lastResumo }) => {
      const fields = [
        lead.empresa,
        lead.contato_nome,
        lead.cargo,
        lead.email,
        lead.telefone,
        lead.evento_interesse,
        lead.status,
        lastResumo
      ];
      return fields.some(f => (f || "").toLowerCase().includes(q));
    });
  }

  render(container) {
    this.container = container;
    if (!this.container) return;

    const allLeads = this.getLeadsSortedByLastInteraction();

    this.container.innerHTML = `
      <section class="interacoes-feed-wrapper">
        <div class="interacoes-toolbar">
          <div class="interacoes-toolbar-info">
            <h2 class="interacoes-view-title">
              <span>👥</span> Carteira de Clientes
            </h2>
            <p class="interacoes-view-subtitle">
              Clientes ordenados do último contato registrado em interações para o mais antigo.
            </p>
          </div>

          <div class="interacoes-toolbar-controls">
            <div class="interacoes-search-box">
              <span class="search-icon">🔍</span>
              <input
                type="search"
                id="input-clientes-search"
                class="interacoes-search-input"
                placeholder="Buscar por empresa, contato, cargo, e-mail ou evento..."
                value="${this.escapeHtml(this.searchQuery)}"
              />
            </div>

            <label class="interacoes-active-toggle" title="Quando marcado, retorna apenas clientes ativos; desmarque para exibir todos">
              <input type="checkbox" id="checkbox-clientes-ativos" ${this.onlyActive ? "checked" : ""} />
              <span>Somente ativos</span>
            </label>
          </div>
        </div>

        <div class="interacoes-status-bar">
          <span id="clientes-counter" class="interacoes-counter-badge">
            Exibindo ${allLeads.length} clientes
          </span>
          <span class="interacoes-hint-text">
            💡 Dica: Clique em qualquer cliente para visualizar os eventos relacionados e o histórico de interações.
          </span>
        </div>

        <div id="clientes-cards-container" class="interacoes-cards-grid"></div>
      </section>
    `;

    const searchInput = this.container.querySelector("#input-clientes-search");
    if (searchInput) {
      this.boundSearchHandler = (e) => {
        this.searchQuery = e.target.value;
        this.renderCardsOnly();
      };
      searchInput.addEventListener("input", this.boundSearchHandler);
    }

    const activeCheckbox = this.container.querySelector("#checkbox-clientes-ativos");
    if (activeCheckbox) {
      this.boundActiveHandler = (e) => {
        this.onlyActive = e.target.checked;
        this.renderCardsOnly();
      };
      activeCheckbox.addEventListener("change", this.boundActiveHandler);
    }

    this.renderCardsOnly();
  }

  renderCardsOnly() {
    const cardsContainer = this.container?.querySelector("#clientes-cards-container");
    const counterEl = this.container?.querySelector("#clientes-counter");
    if (!cardsContainer) return;

    const totalBase = this.getLeadsSortedByLastInteraction().length;
    const filtered = this.getFilteredLeads();

    if (counterEl) {
      counterEl.textContent = `Exibindo ${filtered.length} de ${totalBase} clientes`;
    }

    if (filtered.length === 0) {
      cardsContainer.innerHTML = `
        <div class="interacoes-empty-state">
          <span class="empty-icon">🔍</span>
          <h3>Nenhum cliente encontrado</h3>
          <p>Tente ajustar os termos da busca.</p>
        </div>
      `;
      return;
    }

    let html = "";
    filtered.forEach((entry, index) => {
      const { lead, effectiveLastDate, lastResumo, interacoesCount, eventosCount } = entry;
      const isInactive = lead.ativo === false;
      const tempClass = {
        "Quente": "temp-hot",
        "Morno": "temp-warm",
        "Frio": "temp-cold"
      }[lead.temperatura] || "temp-default";

      html += `
        <article class="interacao-feed-card cliente-feed-card${isInactive ? " is-inactive" : ""}" data-index="${index}">
          <div class="card-meta-header">
            <span class="card-date-badge" title="Data do último contato">
              📅 Último contato: ${this.formatDateBR(effectiveLastDate)}
            </span>
            <div class="card-meta-right">
              ${isInactive ? `<span class="card-inactive-badge">Inativo</span>` : ""}
              ${lead.prioridade ? `<span class="cliente-prio-badge">Prio ${this.escapeHtml(lead.prioridade)}</span>` : ""}
              ${lead.temperatura ? `<span class="temp-badge ${tempClass}">${this.escapeHtml(lead.temperatura)}</span>` : ""}
            </div>
          </div>

          <div class="card-content-body">
            <div class="card-company-row">
              <h3 class="card-company-name">${this.escapeHtml(lead.empresa)}</h3>
              ${lead.status ? `<span class="card-type-tag">${this.escapeHtml(lead.status)}</span>` : ""}
            </div>

            <div class="cliente-info-list">
              ${lead.contato_nome ? `<p class="card-contact-name">👤 <strong>Contato:</strong> ${this.escapeHtml(lead.contato_nome)}${lead.cargo ? ` (${this.escapeHtml(lead.cargo)})` : ""}</p>` : ""}
              ${lead.telefone ? `<p class="card-contact-name">📞 <strong>Telefone:</strong> ${this.escapeHtml(lead.telefone)}</p>` : ""}
              ${lead.email ? `<p class="card-contact-name">✉️ <strong>E-mail:</strong> ${this.escapeHtml(lead.email)}</p>` : ""}
              ${lead.canal_preferencial ? `<p class="card-contact-name">💬 <strong>Canal preferencial:</strong> ${this.escapeHtml(lead.canal_preferencial)}</p>` : ""}
            </div>

            ${lastResumo ? `<p class="card-details-snippet">${this.escapeHtml(lastResumo)}</p>` : ""}
          </div>

          <div class="card-action-footer">
            <span class="card-author-info">${eventosCount} evento(s) • ${interacoesCount} interação(ões)</span>
            <button class="btn btn-sm btn-primary btn-open-history">
              Ver eventos do cliente →
            </button>
          </div>
        </article>
      `;
    });

    cardsContainer.innerHTML = html;

    cardsContainer.querySelectorAll(".cliente-feed-card").forEach(card => {
      card.addEventListener("click", () => {
        const idx = card.getAttribute("data-index");
        const entry = filtered[idx];
        if (typeof this.onCardClick === "function" && entry) {
          this.onCardClick(entry.lead);
        }
      });
    });
  }

  destroy() {
    if (this.container) {
      const searchInput = this.container.querySelector("#input-clientes-search");
      if (searchInput && this.boundSearchHandler) {
        searchInput.removeEventListener("input", this.boundSearchHandler);
      }
      const activeCheckbox = this.container.querySelector("#checkbox-clientes-ativos");
      if (activeCheckbox && this.boundActiveHandler) {
        activeCheckbox.removeEventListener("change", this.boundActiveHandler);
      }
      this.container.innerHTML = "";
      this.container = null;
    }
  }
}

window.ClientesViewManager = ClientesViewManager;
