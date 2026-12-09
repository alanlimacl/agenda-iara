(function () {
  'use strict';

  const { Store } = window.AgendaApp;

  const ICONS = {
    chevronLeft: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>`,
    chevronRight: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>`,
    plus: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
    edit: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`,
    trash: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>`,
    search: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
    clock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
    backup: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`
  };

  function statusLabel(status) {
    if (status === 'completed') return { text: 'Concluído', cls: 'is-completed' };
    if (status === 'canceled') return { text: 'Cancelado', cls: 'is-canceled' };
    return { text: 'Marcado', cls: 'is-scheduled' };
  }

  function renderAppointmentCard(appt) {
    const st = statusLabel(appt.status);
    const cardStateCls = appt.status === 'completed'
      ? 'is-completed'
      : appt.status === 'canceled'
        ? 'is-canceled'
        : '';

    return `
      <button type="button" class="appt-card ${cardStateCls}" style="--card-accent: ${Store.escapeHtml(appt.color)}" data-action="open-appt" data-id="${Store.escapeHtml(appt.id)}">
        <div class="appt-card-top">
          <span class="appt-time-group">
            <span class="color-dot"></span>
            <span>${Store.escapeHtml(appt.startTime)} – ${Store.escapeHtml(appt.endTime)}</span>
          </span>
          <span class="status-badge ${st.cls}">${st.text}</span>
        </div>
        <div class="appt-client">${Store.escapeHtml(appt.clientName)}</div>
        <div class="appt-card-bottom">
          <span class="appt-procedure">${Store.escapeHtml(appt.procedureName)}</span>
        </div>
        ${appt.notes ? `<div class="appt-note-preview">${Store.escapeHtml(appt.notes)}</div>` : ''}
      </button>
    `;
  }

  function renderDayStrip(dateKey, opts) {
    const options = opts || {};
    const dt = Store.parseDateKey(dateKey);
    const isToday = dateKey === Store.todayKey();
    const weekday = Store.WEEKDAYS_FULL[dt.getDay()].toUpperCase();
    const dayNum = dt.getDate();
    const activeCount = Store.getAppointmentsByDate(dateKey).filter((a) => a.status !== 'canceled').length;
    const countLabel = activeCount === 0 ? 'Livre' : activeCount === 1 ? '1 atendimento' : `${activeCount} atendimentos`;

    return `
      <div class="day-strip">
        <div class="day-strip-left" ${options.clickableDate ? `data-action="select-day" data-date="${dateKey}" style="cursor:pointer"` : ''}>
          <span class="day-weekday">${weekday}</span>
          <span class="day-number-badge ${isToday ? 'is-today' : ''}">${dayNum}</span>
        </div>
        <div class="day-strip-right">
          <span class="total-pill ${activeCount === 0 ? 'is-zero' : ''}">${countLabel}</span>
          <button type="button" class="day-add-btn" data-action="new-booking" data-date="${dateKey}" aria-label="Agendar neste dia" title="Adicionar encaixe neste dia">
            ${ICONS.plus}
          </button>
        </div>
      </div>
    `;
  }

  /* ================= AGENDA: DIA ================= */

  function renderDayView(dateKey) {
    const appts = Store.getAppointmentsByDate(dateKey);
    const freeSlots = Store.getFreeSlots(dateKey);

    const cardsHtml = appts.length
      ? `<div class="cards-stack">${appts.map(renderAppointmentCard).join('')}</div>`
      : `
        <div class="empty-day-box">
          <p>Nenhum agendamento para este dia ainda.</p>
          <button type="button" class="btn-primary-soft" data-action="new-booking" data-date="${dateKey}">
            ${ICONS.plus}
            <span>Agendar primeiro horário</span>
          </button>
        </div>
      `;

    const freeSlotsHtml = freeSlots.length
      ? `
        <div class="free-slots-section">
          <div class="free-slots-header">
            <span class="free-slots-title">Horários livres</span>
            <span class="free-slots-hint">Toque para encaixar</span>
          </div>
          <div class="free-slots-grid">
            ${freeSlots.map((slot) => `
              <button type="button" class="slot-chip" data-action="new-booking" data-date="${dateKey}" data-time="${slot}">
                <span class="slot-chip-plus">+</span>
                <span>${slot}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `
      : '';

    return `
      <div class="agenda-surface">
        <div class="date-nav-bar">
          <button type="button" class="date-nav-btn" data-action="nav-prev" aria-label="Dia anterior">${ICONS.chevronLeft}</button>
          <h2 class="date-nav-title">${Store.formatDayTitle(dateKey)}</h2>
          <button type="button" class="date-nav-btn" data-action="nav-next" aria-label="Próximo dia">${ICONS.chevronRight}</button>
        </div>
        ${renderDayStrip(dateKey)}
        ${cardsHtml}
        ${freeSlotsHtml}
      </div>
    `;
  }

  /* ================= AGENDA: SEMANAL ================= */

  function renderWeekView(selectedDate) {
    const weekStart = Store.getWeekStart(selectedDate);
    const days = Array.from({ length: 7 }, (_, i) => Store.addDays(weekStart, i));
    const today = Store.todayKey();

    // Mobile vertical list grouped by day
    const mobileGroupsHtml = days.map((dateKey) => {
      const appts = Store.getAppointmentsByDate(dateKey);
      const body = appts.length
        ? `<div class="cards-stack">${appts.map(renderAppointmentCard).join('')}</div>`
        : `
          <div class="week-day-empty">
            <span>Dia livre</span>
            <button type="button" class="week-day-empty-btn" data-action="new-booking" data-date="${dateKey}">+ Encaixar</button>
          </div>
        `;
      return `
        <section class="week-day-group">
          ${renderDayStrip(dateKey, { clickableDate: true })}
          ${body}
        </section>
      `;
    }).join('');

    // Desktop hourly grid (08:00 to 20:00 -> 13 hours, 64px per hour)
    const START_HOUR = 8;
    const END_HOUR = 20;
    const HOUR_HEIGHT = 64;
    const hours = [];
    for (let h = START_HOUR; h <= END_HOUR; h++) {
      hours.push(h);
    }

    const headerCols = days.map((dateKey) => {
      const dt = Store.parseDateKey(dateKey);
      const isToday = dateKey === today;
      const activeCount = Store.getAppointmentsByDate(dateKey).filter((a) => a.status !== 'canceled').length;
      const countText = activeCount === 0 ? 'Livre' : activeCount === 1 ? '1 atend.' : `${activeCount} atend.`;
      return `
        <div class="week-col-head" data-action="select-day" data-date="${dateKey}" title="Abrir visão do dia">
          <div class="week-col-head-top">
            <span class="day-weekday">${Store.WEEKDAYS_SHORT[dt.getDay()]}</span>
            <span class="day-number-badge ${isToday ? 'is-today' : ''}" style="width:26px;height:26px;font-size:12.5px;">${dt.getDate()}</span>
          </div>
          <span class="week-col-total ${activeCount === 0 ? 'is-zero' : ''}">${countText}</span>
        </div>
      `;
    }).join('');

    const timeLabels = hours.map((h) => `
      <div class="week-time-label">${String(h).padStart(2, '0')}:00</div>
    `).join('');

    const dayCols = days.map((dateKey) => {
      const isToday = dateKey === today;
      const appts = Store.getAppointmentsByDate(dateKey);

      const hourSlots = hours.map((h) => {
        const hhmm = `${String(h).padStart(2, '0')}:00`;
        return `<div class="week-hour-slot" data-action="new-booking" data-date="${dateKey}" data-time="${hhmm}" title="Agendar às ${hhmm}"></div>`;
      }).join('');

      const eventsHtml = appts.map((appt) => {
        const startM = Store.timeToMinutes(appt.startTime);
        const endM = Math.max(startM + 30, Store.timeToMinutes(appt.endTime));
        const clampedStart = Math.max(START_HOUR * 60, startM);
        const topPx = ((clampedStart - START_HOUR * 60) / 60) * HOUR_HEIGHT;
        const heightPx = Math.max(36, ((endM - clampedStart) / 60) * HOUR_HEIGHT - 4);
        const canceledCls = appt.status === 'canceled' ? 'is-canceled' : '';

        return `
          <button
            type="button"
            class="week-event-card ${canceledCls}"
            style="top:${topPx}px;height:${heightPx}px;--card-accent:${Store.escapeHtml(appt.color)}"
            data-action="open-appt"
            data-id="${Store.escapeHtml(appt.id)}"
            title="${Store.escapeHtml(appt.startTime)}–${Store.escapeHtml(appt.endTime)} · ${Store.escapeHtml(appt.clientName)} (${Store.escapeHtml(appt.procedureName)})"
          >
            <div class="week-event-time">
              <span class="color-dot" style="width:6px;height:6px;"></span>
              <span>${Store.escapeHtml(appt.startTime)}</span>
            </div>
            <div class="week-event-client">${Store.escapeHtml(appt.clientName)}</div>
            ${heightPx >= 52 ? `<div class="week-event-proc">${Store.escapeHtml(appt.procedureName)}</div>` : ''}
          </button>
        `;
      }).join('');

      return `
        <div class="week-day-col ${isToday ? 'is-today' : ''}">
          ${hourSlots}
          ${eventsHtml}
        </div>
      `;
    }).join('');

    return `
      <div class="agenda-surface">
        <div class="date-nav-bar">
          <button type="button" class="date-nav-btn" data-action="nav-prev" aria-label="Semana anterior">${ICONS.chevronLeft}</button>
          <h2 class="date-nav-title">${Store.formatWeekRange(weekStart)}</h2>
          <button type="button" class="date-nav-btn" data-action="nav-next" aria-label="Próxima semana">${ICONS.chevronRight}</button>
        </div>

        <div class="week-mobile-list">
          ${mobileGroupsHtml}
        </div>

        <div class="week-desktop-grid">
          <div class="week-grid-header">
            <div class="week-grid-corner"></div>
            ${headerCols}
          </div>
          <div class="week-grid-body">
            <div class="week-time-axis">${timeLabels}</div>
            ${dayCols}
          </div>
        </div>
      </div>
    `;
  }

  /* ================= AGENDA: MENSAL ================= */

  function renderMonthView(selectedDate) {
    const dt = Store.parseDateKey(selectedDate);
    const year = dt.getFullYear();
    const month = dt.getMonth();
    const today = Store.todayKey();

    const firstDay = new Date(year, month, 1, 12, 0, 0);
    const startOffset = firstDay.getDay(); // 0 = Sun
    const gridStart = new Date(year, month, 1 - startOffset, 12, 0, 0);

    const lastDay = new Date(year, month + 1, 0, 12, 0, 0);
    const totalDays = startOffset + lastDay.getDate();
    const totalCells = Math.ceil(totalDays / 7) * 7;

    const cellsHtml = [];
    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i, 12, 0, 0);
      const key = Store.toDateKey(cellDate);
      const isOutside = cellDate.getMonth() !== month;
      const isToday = key === today;
      const appts = Store.getAppointmentsByDate(key).filter((a) => a.status !== 'canceled');
      const maxVisible = 3;
      const visible = appts.slice(0, maxVisible);
      const extra = appts.length - visible.length;

      const miniCards = visible.map((a) => `
        <div class="month-mini-card" style="--card-accent:${Store.escapeHtml(a.color)}">
          <span class="month-mini-time">
            <span class="color-dot"></span>
            <span>${Store.escapeHtml(a.startTime)}</span>
          </span>
          <span class="month-mini-name">${Store.escapeHtml(Store.getFirstName(a.clientName))}</span>
        </div>
      `).join('');

      cellsHtml.push(`
        <button type="button" class="month-cell ${isOutside ? 'is-outside' : ''}" data-action="select-day" data-date="${key}">
          <span class="month-day-num ${isToday ? 'is-today' : ''}">${cellDate.getDate()}</span>
          ${miniCards}
          ${extra > 0 ? `<span class="month-more-badge">+${extra} mais</span>` : ''}
        </button>
      `);
    }

    return `
      <div class="agenda-surface">
        <div class="date-nav-bar">
          <button type="button" class="date-nav-btn" data-action="nav-prev" aria-label="Mês anterior">${ICONS.chevronLeft}</button>
          <h2 class="date-nav-title">${Store.formatMonthTitle(year, month)}</h2>
          <button type="button" class="date-nav-btn" data-action="nav-next" aria-label="Próximo mês">${ICONS.chevronRight}</button>
        </div>

        <div class="month-weekdays">
          ${Store.WEEKDAYS_SHORT.map((w) => `<div class="month-weekday-cell">${w}</div>`).join('')}
        </div>

        <div class="month-grid">
          ${cellsHtml.join('')}
        </div>
      </div>
    `;
  }

  /* ================= TAB 1: AGENDA ================= */

  function renderAgendaTab(state) {
    const viewMode = state.agendaView; // 'day' | 'week' | 'month'
    const backup = Store.getBackupStatus();
    const body = viewMode === 'day'
      ? renderDayView(state.selectedDate)
      : viewMode === 'week'
        ? renderWeekView(state.selectedDate)
        : renderMonthView(state.selectedDate);

    const backupBanner = backup.isDue
      ? `
        <div class="backup-banner" role="region" aria-label="Lembrete de backup mensal">
          <div class="backup-banner-text">
            <strong>Hora do backup mensal da agenda</strong>
            <span>Já se passaram ${backup.elapsedDays} dias. Salve uma cópia segura no seu celular.</span>
          </div>
          <button type="button" class="btn-primary-soft" data-action="quick-backup-now">
            Salvar backup agora
          </button>
        </div>
      `
      : '';

    return `
      <header class="page-header">
        <div class="page-header-top" style="width:100%;">
          <div>
            <span class="page-eyebrow">Agenda inteligente</span>
            <h1 class="page-title">Agenda</h1>
          </div>
          <button type="button" class="backup-icon-btn" data-action="open-backup" aria-label="Backup mensal e banco local" title="Backup mensal e aplicativo">
            ${ICONS.backup}
            ${backup.isDue ? '<span class="backup-due-dot" aria-hidden="true"></span>' : ''}
          </button>
        </div>
        <div class="header-controls">
          <div class="view-switcher" role="tablist" aria-label="Modo de visualização">
            <button type="button" role="tab" aria-selected="${viewMode === 'day'}" class="view-pill ${viewMode === 'day' ? 'is-active' : ''}" data-action="set-agenda-view" data-view="day">Dia</button>
            <button type="button" role="tab" aria-selected="${viewMode === 'week'}" class="view-pill ${viewMode === 'week' ? 'is-active' : ''}" data-action="set-agenda-view" data-view="week">Semanal</button>
            <button type="button" role="tab" aria-selected="${viewMode === 'month'}" class="view-pill ${viewMode === 'month' ? 'is-active' : ''}" data-action="set-agenda-view" data-view="month">Mensal</button>
          </div>
          <button type="button" class="btn-today" data-action="go-today">Hoje</button>
        </div>
      </header>
      ${backupBanner}
      ${body}
    `;
  }

  /* ================= TAB 2: PROCEDIMENTOS ================= */

  function renderProceduresTab() {
    const procedures = Store.getProcedures();

    const listHtml = procedures.length
      ? `
        <div class="procedures-grid">
          ${procedures.map((proc) => `
            <article class="proc-card" style="--card-accent: ${Store.escapeHtml(proc.color)}">
              <div class="proc-info">
                <div class="proc-name">
                  <span class="color-dot"></span>
                  <span>${Store.escapeHtml(proc.name)}</span>
                </div>
                <div class="proc-meta">
                  <span style="display:inline-flex;align-items:center;gap:4px;">${ICONS.clock} ${Store.formatDuration(proc.duration)}</span>
                </div>
              </div>
              <div class="proc-actions">
                <button type="button" class="icon-btn" data-action="edit-procedure" data-id="${Store.escapeHtml(proc.id)}" aria-label="Editar procedimento" title="Editar">
                  ${ICONS.edit}
                </button>
                <button type="button" class="icon-btn is-danger" data-action="delete-procedure" data-id="${Store.escapeHtml(proc.id)}" aria-label="Excluir procedimento" title="Excluir">
                  ${ICONS.trash}
                </button>
              </div>
            </article>
          `).join('')}
        </div>
      `
      : `
        <div class="agenda-surface">
          <div class="empty-day-box">
            <p>Nenhum procedimento cadastrado ainda.</p>
            <button type="button" class="btn-primary-soft" data-action="new-procedure">
              ${ICONS.plus}
              <span>Cadastrar primeiro procedimento</span>
            </button>
          </div>
        </div>
      `;

    return `
      <header class="page-header">
        <div>
          <span class="page-eyebrow">Catálogo de serviços</span>
          <h1 class="page-title">Procedimentos</h1>
        </div>
        <button type="button" class="btn-primary" data-action="new-procedure">
          ${ICONS.plus}
          <span>Novo procedimento</span>
        </button>
      </header>
      ${listHtml}
    `;
  }

  /* ================= TAB 3: CLIENTES ================= */

  function renderClientsTab(state) {
    const query = (state.clientSearch || '').trim().toLowerCase();
    const allClients = Store.getClients();
    const filtered = query
      ? allClients.filter((c) => c.name.toLowerCase().includes(query) || (c.phone || '').toLowerCase().includes(query))
      : allClients;

    const listHtml = filtered.length
      ? `
        <div class="clients-grid">
          ${filtered.map((client) => {
            const stats = Store.getClientStats(client.id);
            const visitsText = stats.count === 0
              ? 'Sem atendimentos'
              : stats.count === 1
                ? '1 visita'
                : `${stats.count} visitas`;
            return `
              <div class="client-card">
                <button type="button" class="client-main" data-action="open-client" data-id="${Store.escapeHtml(client.id)}">
                  <div class="client-avatar">${Store.escapeHtml(Store.getInitials(client.name))}</div>
                  <div class="client-details">
                    <div class="client-name">${Store.escapeHtml(client.name)}</div>
                    <div class="client-sub">
                      ${client.phone ? Store.escapeHtml(client.phone) + ' · ' : ''}${visitsText}
                    </div>
                  </div>
                </button>
                <div class="client-actions">
                  <button type="button" class="btn-mini-book" data-action="book-for-client" data-id="${Store.escapeHtml(client.id)}">+ Agendar</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `
      : `
        <div class="agenda-surface">
          <div class="empty-day-box">
            <p>${query ? 'Nenhuma cliente encontrada para esta busca.' : 'Nenhuma cliente cadastrada ainda.'}</p>
            <button type="button" class="btn-primary-soft" data-action="new-client">
              ${ICONS.plus}
              <span>Cadastrar cliente</span>
            </button>
          </div>
        </div>
      `;

    return `
      <header class="page-header">
        <div>
          <span class="page-eyebrow">Histórico & contatos</span>
          <h1 class="page-title">Clientes</h1>
        </div>
        <button type="button" class="btn-primary" data-action="new-client">
          ${ICONS.plus}
          <span>Nova cliente</span>
        </button>
      </header>

      <div class="section-toolbar">
        <div class="search-box">
          ${ICONS.search}
          <input
            type="search"
            class="search-input"
            id="clientSearchInput"
            placeholder="Buscar cliente por nome ou WhatsApp..."
            value="${Store.escapeHtml(state.clientSearch || '')}"
            autocomplete="off"
          />
        </div>
      </div>

      ${listHtml}
    `;
  }

  window.AgendaApp.Views = {
    renderAgendaTab,
    renderProceduresTab,
    renderClientsTab
  };
})();
