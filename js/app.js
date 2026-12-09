(function () {
  'use strict';

  const { Store, Views, Modals } = window.AgendaApp;

  const state = {
    tab: 'agenda', // 'agenda' | 'procedimentos' | 'clientes'
    agendaView: 'day', // 'day' | 'week' | 'month' (Dia is default)
    selectedDate: Store.todayKey(),
    clientSearch: '',
    deferredInstallPrompt: null
  };

  function showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 2400);
  }

  function updateNavHighlight() {
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === state.tab);
    });
  }

  function render() {
    const main = document.getElementById('mainContent');
    if (!main) return;

    const activeEl = document.activeElement;
    const preserveSearchFocus = activeEl && activeEl.id === 'clientSearchInput';
    const selStart = preserveSearchFocus ? activeEl.selectionStart : null;

    if (state.tab === 'agenda') {
      main.innerHTML = Views.renderAgendaTab(state);
    } else if (state.tab === 'procedimentos') {
      main.innerHTML = Views.renderProceduresTab();
    } else if (state.tab === 'clientes') {
      main.innerHTML = Views.renderClientsTab(state);
    }

    updateNavHighlight();

    // Wire live client search
    const searchInput = document.getElementById('clientSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.clientSearch = e.target.value;
        render();
      });
      if (preserveSearchFocus) {
        searchInput.focus();
        if (selStart != null) {
          searchInput.setSelectionRange(selStart, selStart);
        }
      }
    }
  }

  function stepDate(direction) {
    if (state.agendaView === 'day') {
      state.selectedDate = Store.addDays(state.selectedDate, direction);
    } else if (state.agendaView === 'week') {
      state.selectedDate = Store.addDays(state.selectedDate, direction * 7);
    } else if (state.agendaView === 'month') {
      const dt = Store.parseDateKey(state.selectedDate);
      const next = new Date(dt.getFullYear(), dt.getMonth() + direction, 1, 12, 0, 0);
      state.selectedDate = Store.toDateKey(next);
    }
    render();
  }

  function openQuickBooking(opts) {
    const options = Object.assign({ date: state.selectedDate }, opts || {});
    Modals.openBookingModal(options, (saved, wasEdit) => {
      state.selectedDate = saved.date;
      if (state.tab !== 'agenda') {
        state.tab = 'agenda';
      }
      render();
      showToast(wasEdit ? 'Agendamento atualizado!' : 'Agendamento confirmado!');
    });
  }

  function handleAction(actionEl) {
    const action = actionEl.dataset.action;

    if (action === 'set-agenda-view') {
      state.agendaView = actionEl.dataset.view;
      render();
      return;
    }

    if (action === 'go-today') {
      state.selectedDate = Store.todayKey();
      render();
      return;
    }

    if (action === 'nav-prev') {
      stepDate(-1);
      return;
    }

    if (action === 'nav-next') {
      stepDate(1);
      return;
    }

    if (action === 'select-day') {
      state.selectedDate = actionEl.dataset.date;
      state.agendaView = 'day';
      render();
      return;
    }

    if (action === 'new-booking') {
      openQuickBooking({
        date: actionEl.dataset.date || state.selectedDate,
        startTime: actionEl.dataset.time || undefined
      });
      return;
    }

    if (action === 'open-appt') {
      Modals.openAppointmentDetail(actionEl.dataset.id, {
        onChange: (msg, newDate) => {
          if (newDate) state.selectedDate = newDate;
          render();
          showToast(msg);
        }
      });
      return;
    }

    if (action === 'new-procedure') {
      Modals.openProcedureModal(null, (msg) => {
        render();
        showToast(msg);
      });
      return;
    }

    if (action === 'edit-procedure') {
      Modals.openProcedureModal(actionEl.dataset.id, (msg) => {
        render();
        showToast(msg);
      });
      return;
    }

    if (action === 'delete-procedure') {
      const proc = Store.getProcedureById(actionEl.dataset.id);
      if (proc && window.confirm(`Deseja excluir o procedimento "${proc.name}"?`)) {
        Store.deleteProcedure(proc.id);
        render();
        showToast('Procedimento excluído');
      }
      return;
    }

    if (action === 'new-client') {
      Modals.openClientFormModal(null, (msg) => {
        render();
        showToast(msg);
      });
      return;
    }

    if (action === 'open-client') {
      Modals.openClientDetailModal(actionEl.dataset.id, {
        onChange: (msg) => {
          render();
          showToast(msg);
        },
        onBooked: (saved) => {
          state.selectedDate = saved.date;
          state.tab = 'agenda';
          state.agendaView = 'day';
          render();
          showToast('Agendamento confirmado!');
        }
      });
      return;
    }

    if (action === 'book-for-client') {
      openQuickBooking({ clientId: actionEl.dataset.id });
      return;
    }

    if (action === 'open-backup') {
      openBackupCenter();
      return;
    }

    if (action === 'quick-backup-now') {
      Store.saveBackupToDevice({ preferShare: false }).then((res) => {
        if (!res.canceled) {
          render();
          showToast(`Backup mensal salvo: ${res.fileName}`);
        }
      });
    }
  }

  function openBackupCenter() {
    Modals.openBackupModal({
      installPrompt: state.deferredInstallPrompt,
      onInstallHandled: () => {
        state.deferredInstallPrompt = null;
      },
      onChanged: (msg) => {
        render();
        showToast(msg);
      }
    });
  }

  async function init() {
    // Wait for IndexedDB local database to finish loading
    await Store.ready();

    // Register Service Worker for 100% offline Android PWA support
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service Worker não registrado:', err);
      });
    }

    // Capture Android native install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
    });

    // Tab navigation (both desktop sidebar & mobile bottom bar)
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tab = btn.dataset.tab;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Floating Action Button (+), Sidebar CTA & Sidebar Backup
    const fab = document.getElementById('fabNewBooking');
    if (fab) {
      fab.addEventListener('click', () => openQuickBooking());
    }
    const sidebarNewBtn = document.getElementById('sidebarNewBtn');
    if (sidebarNewBtn) {
      sidebarNewBtn.addEventListener('click', () => openQuickBooking());
    }
    const sidebarBackupBtn = document.getElementById('sidebarBackupBtn');
    if (sidebarBackupBtn) {
      sidebarBackupBtn.addEventListener('click', () => openBackupCenter());
    }

    // Event delegation for main content
    const main = document.getElementById('mainContent');
    if (main) {
      main.addEventListener('click', (e) => {
        const actionEl = e.target.closest('[data-action]');
        if (!actionEl) return;
        handleAction(actionEl);
      });
    }

    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
