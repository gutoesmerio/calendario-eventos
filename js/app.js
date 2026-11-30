/**
 * app.js - Ponto de entrada e orquestração da aplicação
 * Gerencia a alternância de views sob demanda (Calendário vs Interações)
 */

document.addEventListener("DOMContentLoaded", async () => {
  // Elementos de Navegação Principal no Topo
  const navBtnCalendar = document.getElementById("nav-btn-calendar");
  const navBtnInteracoes = document.getElementById("nav-btn-interacoes");
  const navInteracoesCount = document.getElementById("nav-interacoes-count");
  const navBtnClientes = document.getElementById("nav-btn-clientes");
  const navClientesCount = document.getElementById("nav-clientes-count");
  const calendarControlsWrapper = document.getElementById("calendar-header-controls");

  const calendarContainer = document.getElementById("calendar-container");
  const interacoesContainer = document.getElementById("interacoes-container");
  const clientesContainer = document.getElementById("clientes-container");

  // Elementos de Controle do Calendário
  const periodTitleEl = document.getElementById("current-period-title");
  const prevBtn = document.getElementById("btn-prev-period");
  const nextBtn = document.getElementById("btn-next-period");
  const todayBtn = document.getElementById("btn-today");
  const viewBtns = document.querySelectorAll(".view-btn");

  // Gerenciadores de Modais e Views
  const modalManager = new window.ModalManager();

  let activeAppView = "calendar"; // 'calendar' ou 'interacoes'

  // Instância do Mecanismo de Renderização do Calendário
  const calendar = new window.CalendarRenderer("calendar-container", {
    initialDate: new Date(2027, 4, 1), // Maio de 2027
    initialView: "1m",
    maxVisibleTracks: 3,
    onEventClick: (event) => {
      // Carrega sob demanda somente os dados daquele evento no modal
      modalManager.showEventDetails(event);
    },
    onMoreClick: ({ dateStr, events }) => {
      modalManager.showDayEvents(dateStr, events);
    },
    onDayClick: ({ dateStr, events }) => {
      if (events.length > 0) {
        modalManager.showDayEvents(dateStr, events);
      }
    },
    onViewChange: (viewMode) => {
      updateActiveViewButton(viewMode);
      updatePeriodLabel();
    }
  });

  // Instância do Gerenciador de Interações
  const interacoesView = new window.InteracoesViewManager({
    onCardClick: (interacaoItem, opts) => {
      // Abre o modal flutuante com a linha do tempo do cliente naquele evento específico
      modalManager.showClienteInteracoesModal(interacaoItem, opts);
    }
  });

  // Instância do Gerenciador de Clientes
  const clientesView = new window.ClientesViewManager({
    onCardClick: (lead) => {
      modalManager.showClienteEventosModal(lead);
    }
  });

  function updatePeriodLabel() {
    if (periodTitleEl && calendar) {
      periodTitleEl.textContent = calendar.getCurrentPeriodLabel();
    }
  }

  function updateActiveViewButton(viewMode) {
    viewBtns.forEach(btn => {
      if (btn.getAttribute("data-view") === viewMode) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
  }

  function updateNavBadge() {
    if (navInteracoesCount && window.interacoesStore) {
      navInteracoesCount.textContent = window.interacoesStore.getInteracoes().length;
    }
    if (navClientesCount && window.leadsStore) {
      navClientesCount.textContent = window.leadsStore.getLeads().length;
    }
  }

  /**
   * Alterna entre as views principais com ciclo de vida sob demanda (carregamento e descarregamento)
   */
  function switchAppView(targetView) {
    if (activeAppView === targetView) return;

    activeAppView = targetView;

    navBtnCalendar.classList.toggle("active", activeAppView === "calendar");
    navBtnInteracoes.classList.toggle("active", activeAppView === "interacoes");
    if (navBtnClientes) {
      navBtnClientes.classList.toggle("active", activeAppView === "clientes");
    }

    if (calendarControlsWrapper) {
      calendarControlsWrapper.style.display = activeAppView === "calendar" ? "flex" : "none";
    }

    if (activeAppView !== "calendar") calendar.destroy();
    if (activeAppView !== "interacoes") interacoesView.destroy();
    if (activeAppView !== "clientes") clientesView.destroy();

    if (activeAppView === "calendar") {
      calendar.render();
      updatePeriodLabel();
    } else if (activeAppView === "interacoes") {
      interacoesView.render(interacoesContainer);
    } else if (activeAppView === "clientes") {
      clientesView.render(clientesContainer);
    }
  }

  // Event Listeners dos Botões de Navegação no Topo
  navBtnCalendar.addEventListener("click", () => {
    switchAppView("calendar");
  });

  navBtnInteracoes.addEventListener("click", () => {
    switchAppView("interacoes");
  });

  if (navBtnClientes) {
    navBtnClientes.addEventListener("click", () => {
      switchAppView("clientes");
    });
  }

  // Controles de Navegação Anterior / Próximo do Calendário
  prevBtn.addEventListener("click", () => {
    if (activeAppView === "calendar") {
      calendar.prev();
      updatePeriodLabel();
    }
  });

  nextBtn.addEventListener("click", () => {
    if (activeAppView === "calendar") {
      calendar.next();
      updatePeriodLabel();
    }
  });

  todayBtn.addEventListener("click", () => {
    if (activeAppView === "calendar") {
      calendar.today();
      updatePeriodLabel();
    }
  });

  // Alternância de Visões do Calendário (1 Mês, 3 Meses, 6 Meses, 1 Ano)
  viewBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      if (activeAppView === "calendar") {
        const selectedView = btn.getAttribute("data-view");
        calendar.setView(selectedView);
        updatePeriodLabel();
      }
    });
  });

  // Inscrições reativas nas Stores de dados
  window.eventStore.subscribe(() => {
    if (activeAppView === "calendar") {
      calendar.render();
    }
  });

  window.propostasStore.subscribe(() => {
    if (modalManager.currentEvent) {
      modalManager.showEventDetails(modalManager.currentEvent);
    }
  });

  if (window.leadsStore) {
    window.leadsStore.subscribe(() => {
      updateNavBadge();
      if (modalManager.currentEvent) {
        modalManager.showEventDetails(modalManager.currentEvent);
      }
      if (activeAppView === "clientes") {
        clientesView.renderCardsOnly();
      }
    });
  }

  window.interacoesStore.subscribe(() => {
    updateNavBadge();
    if (activeAppView === "interacoes") {
      interacoesView.renderCardsOnly();
    } else if (activeAppView === "clientes") {
      clientesView.renderCardsOnly();
    }
  });

  // Render inicial: Calendário ativo
  updateNavBadge();
  calendar.render();
  updatePeriodLabel();

  // Carregar dados de arquivos locais se disponível
  if (typeof window.loadDataFromFiles === "function") {
    await window.loadDataFromFiles();
    updateNavBadge();
    if (activeAppView === "calendar") {
      updatePeriodLabel();
    }
  }
});
