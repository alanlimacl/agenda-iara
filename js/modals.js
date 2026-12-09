(function () {
  'use strict';

  const { Store } = window.AgendaApp;

  const CLOSE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;

  function getBackdrop() {
    return document.getElementById('modalBackdrop');
  }

  function getSheet() {
    return document.getElementById('modalSheet');
  }

  function closeModal() {
    const backdrop = getBackdrop();
    const sheet = getSheet();
    backdrop.hidden = true;
    backdrop.setAttribute('aria-hidden', 'true');
    sheet.innerHTML = '';
    document.body.style.overflow = '';
  }

  function openSheet(html) {
    const backdrop = getBackdrop();
    const sheet = getSheet();
    sheet.innerHTML = `<div class="modal-handle" aria-hidden="true"></div>${html}`;
    backdrop.hidden = false;
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const closeBtn = sheet.querySelector('[data-modal-close]');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }
  }

  /* =========================================================
     1. Fast Booking Modal (New / Edit / Reschedule)
     ========================================================= */

  function openBookingModal(opts, onSaved) {
    const options = opts || {};
    const editing = options.appointmentId ? Store.getAppointmentById(options.appointmentId) : null;
    const procedures = Store.getProcedures();
    const clients = Store.getClients();

    const initialDate = editing ? editing.date : (options.date || Store.todayKey());
    const initialStart = editing ? editing.startTime : (options.startTime || Store.getNextAvailableTime(initialDate));
    const preselectedClient = options.clientId ? Store.getClientById(options.clientId) : null;

    let selectedProcId = editing ? editing.procedureId : (procedures[0] ? procedures[0].id : '');
    const selectedProc = procedures.find((p) => p.id === selectedProcId) || procedures[0] || null;

    const initialEnd = editing
      ? editing.endTime
      : Store.addMinutesToTime(initialStart, selectedProc ? selectedProc.duration : 60);

    const initialClientName = editing
      ? editing.clientName
      : (preselectedClient ? preselectedClient.name : '');
    let selectedClientId = editing
      ? editing.clientId
      : (preselectedClient ? preselectedClient.id : null);

    const title = options.reschedule
      ? 'Reagendar horário'
      : editing
        ? 'Editar agendamento'
        : 'Novo agendamento';

    const subtitle = options.reschedule
      ? 'Escolha a nova data e horário'
      : 'Rápido e direto em poucos segundos';

    const procGridHtml = procedures.length
      ? `
        <div class="proc-picker-grid" id="bookingProcGrid">
          ${procedures.map((p) => `
            <button
              type="button"
              class="proc-pick-btn ${p.id === selectedProcId ? 'is-selected' : ''}"
              style="--card-accent:${Store.escapeHtml(p.color)}"
              data-proc-id="${Store.escapeHtml(p.id)}"
            >
              <span class="proc-pick-top">
                <span class="color-dot"></span>
                <span>${Store.escapeHtml(p.name)}</span>
              </span>
              <span class="proc-pick-meta">${Store.formatDuration(p.duration)}</span>
            </button>
          `).join('')}
        </div>
      `
      : `
        <input type="text" class="field-input" id="bookingManualProc" placeholder="Nome do procedimento" value="${Store.escapeHtml(editing ? editing.procedureName : '')}" required />
      `;

    openSheet(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">${title}</h2>
          <p class="modal-subtitle">${subtitle}</p>
        </div>
        <button type="button" class="modal-close" data-modal-close aria-label="Fechar">${CLOSE_ICON}</button>
      </div>

      <form class="form-stack" id="bookingForm" autocomplete="off">
        <!-- 1. Data e Horário -->
        <div class="form-row-3">
          <div class="field-group">
            <label class="field-label" for="bookingDate">Data</label>
            <input type="date" class="field-input tabular" id="bookingDate" value="${Store.escapeHtml(initialDate)}" required />
          </div>
          <div class="field-group">
            <label class="field-label" for="bookingStart">Início</label>
            <input type="time" class="field-input tabular" id="bookingStart" value="${Store.escapeHtml(initialStart)}" required />
          </div>
          <div class="field-group">
            <label class="field-label" for="bookingEnd">Término</label>
            <input type="time" class="field-input tabular" id="bookingEnd" value="${Store.escapeHtml(initialEnd)}" required />
          </div>
        </div>

        <!-- 2. Cliente com sugestão rápida -->
        <div class="field-group">
          <label class="field-label" for="bookingClientInput">
            <span>Cliente</span>
            <span class="field-label-hint">Digite para buscar ou cadastrar</span>
          </label>
          <input
            type="text"
            class="field-input"
            id="bookingClientInput"
            placeholder="Ex: Helena Duarte"
            value="${Store.escapeHtml(initialClientName)}"
            required
          />
          <div class="autocomplete-list" id="clientAutocomplete" hidden></div>
          <div id="newClientPhoneWrap" hidden style="margin-top:6px;">
            <div class="new-client-badge">+ Nova cliente será cadastrada automaticamente</div>
            <input
              type="tel"
              class="field-input"
              id="bookingClientPhone"
              placeholder="WhatsApp (opcional) — ex: (11) 99999-9999"
              style="margin-top:6px;"
            />
          </div>
        </div>

        <!-- 3. Procedimento -->
        <div class="field-group">
          <label class="field-label">
            <span>Procedimento</span>
            <span class="field-label-hint">Calcula o término automaticamente</span>
          </label>
          ${procGridHtml}
        </div>

        <!-- Observação -->
        <div class="field-group">
          <label class="field-label" for="bookingNotes">Observação <span class="field-label-hint">opcional</span></label>
          <input type="text" class="field-input" id="bookingNotes" placeholder="Ex: tom mel, encaixe..." value="${Store.escapeHtml(editing ? editing.notes : '')}" />
        </div>

        <button type="submit" class="btn-terracotta">
          ${editing ? 'Salvar Alterações' : 'Confirmar Agendamento'}
        </button>
      </form>
    `);

    const sheet = getSheet();
    const form = sheet.querySelector('#bookingForm');
    const dateInput = sheet.querySelector('#bookingDate');
    const startInput = sheet.querySelector('#bookingStart');
    const endInput = sheet.querySelector('#bookingEnd');
    const clientInput = sheet.querySelector('#bookingClientInput');
    const autocomplete = sheet.querySelector('#clientAutocomplete');
    const newClientPhoneWrap = sheet.querySelector('#newClientPhoneWrap');
    const phoneInput = sheet.querySelector('#bookingClientPhone');
    const notesInput = sheet.querySelector('#bookingNotes');
    const procGrid = sheet.querySelector('#bookingProcGrid');

    function getActiveProcedure() {
      return procedures.find((p) => p.id === selectedProcId) || null;
    }

    function recalcEndFromStart() {
      const proc = getActiveProcedure();
      const duration = proc ? proc.duration : 60;
      if (startInput.value) {
        endInput.value = Store.addMinutesToTime(startInput.value, duration);
      }
    }

    startInput.addEventListener('change', recalcEndFromStart);

    // Procedure selection
    if (procGrid) {
      procGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-proc-id]');
        if (!btn) return;
        selectedProcId = btn.dataset.procId;
        procGrid.querySelectorAll('.proc-pick-btn').forEach((b) => {
          b.classList.toggle('is-selected', b.dataset.procId === selectedProcId);
        });
        const proc = getActiveProcedure();
        if (proc) {
          recalcEndFromStart();
        }
      });
    }

    // Client autocomplete
    function updateClientSuggestions(showDropdown) {
      const val = clientInput.value.trim();
      const lower = val.toLowerCase();
      const exact = clients.find((c) => c.name.trim().toLowerCase() === lower);

      if (exact) {
        selectedClientId = exact.id;
        newClientPhoneWrap.hidden = true;
      } else {
        selectedClientId = null;
        newClientPhoneWrap.hidden = val.length < 2;
      }

      if (!showDropdown) {
        autocomplete.hidden = true;
        return;
      }

      const matches = lower
        ? clients.filter((c) => c.name.toLowerCase().includes(lower) || (c.phone || '').includes(val))
        : clients.slice(0, 6);

      if (!matches.length || (exact && matches.length === 1)) {
        autocomplete.hidden = true;
        return;
      }

      autocomplete.innerHTML = matches.slice(0, 6).map((c) => `
        <button type="button" class="autocomplete-item" data-pick-client="${Store.escapeHtml(c.id)}">
          <span>${Store.escapeHtml(c.name)}</span>
          <span class="autocomplete-phone">${Store.escapeHtml(c.phone || '')}</span>
        </button>
      `).join('');
      autocomplete.hidden = false;
    }

    clientInput.addEventListener('input', () => updateClientSuggestions(true));
    clientInput.addEventListener('click', () => updateClientSuggestions(true));

    autocomplete.addEventListener('mousedown', (e) => {
      const item = e.target.closest('[data-pick-client]');
      if (!item) return;
      e.preventDefault();
      const picked = clients.find((c) => c.id === item.dataset.pickClient);
      if (picked) {
        clientInput.value = picked.name;
        selectedClientId = picked.id;
        newClientPhoneWrap.hidden = true;
        autocomplete.hidden = true;
      }
    });

    clientInput.addEventListener('blur', () => {
      setTimeout(() => { autocomplete.hidden = true; }, 140);
    });

    if (options.reschedule) {
      dateInput.focus();
    } else if (!initialClientName) {
      clientInput.focus();
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const clientName = clientInput.value.trim();
      if (!clientName) {
        clientInput.focus();
        return;
      }

      // Resolve or create client
      let clientObj = selectedClientId
        ? Store.getClientById(selectedClientId)
        : Store.findClientByName(clientName);

      if (!clientObj) {
        clientObj = Store.saveClient({
          name: clientName,
          phone: phoneInput ? phoneInput.value.trim() : ''
        });
      }

      const proc = getActiveProcedure();
      const manualProcInput = sheet.querySelector('#bookingManualProc');
      const procedureName = proc
        ? proc.name
        : (manualProcInput ? manualProcInput.value.trim() : (editing ? editing.procedureName : 'Atendimento'));
      const color = proc ? proc.color : (editing ? editing.color : Store.PALETTE[0].hex);

      const saved = Store.saveAppointment({
        id: editing ? editing.id : undefined,
        date: dateInput.value,
        startTime: startInput.value,
        endTime: endInput.value || Store.addMinutesToTime(startInput.value, proc ? proc.duration : 60),
        clientId: clientObj.id,
        clientName: clientObj.name,
        procedureId: proc ? proc.id : (editing ? editing.procedureId : null),
        procedureName,
        color,
        status: editing ? editing.status : 'scheduled',
        notes: notesInput.value.trim()
      });

      closeModal();
      if (onSaved) onSaved(saved, Boolean(editing));
    });
  }

  /* =========================================================
     2. Appointment Quick-Actions Modal
     ========================================================= */

  function openAppointmentDetail(id, callbacks) {
    const appt = Store.getAppointmentById(id);
    if (!appt) return;
    const client = appt.clientId ? Store.getClientById(appt.clientId) : null;
    const whatsappDigits = client ? Store.sanitizePhone(client.phone) : '';
    const isCompleted = appt.status === 'completed';
    const isCanceled = appt.status === 'canceled';

    const statusBadge = isCompleted
      ? `<span class="status-badge is-completed">Concluído</span>`
      : isCanceled
        ? `<span class="status-badge is-canceled">Cancelado</span>`
        : `<span class="status-badge is-scheduled">Marcado</span>`;

    const waText = encodeURIComponent(
      `Olá ${Store.getFirstName(appt.clientName)}! Passando para confirmar seu horário de ${appt.procedureName} no dia ${Store.formatShortDate(appt.date)} às ${appt.startTime}. ✨`
    );

    openSheet(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">${Store.escapeHtml(appt.clientName)}</h2>
          <p class="modal-subtitle">${Store.formatDayTitle(appt.date)}</p>
        </div>
        <button type="button" class="modal-close" data-modal-close aria-label="Fechar">${CLOSE_ICON}</button>
      </div>

      <div class="detail-hero" style="--card-accent:${Store.escapeHtml(appt.color)}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <strong style="font-size:16px;">${Store.escapeHtml(appt.procedureName)}</strong>
          ${statusBadge}
        </div>
        ${appt.notes ? `<p style="margin:6px 0 0;font-size:13px;color:var(--text-secondary);">${Store.escapeHtml(appt.notes)}</p>` : ''}
        <div class="detail-meta-list">
          <div class="detail-meta-item">
            <span>Horário</span>
            <strong>${Store.escapeHtml(appt.startTime)} – ${Store.escapeHtml(appt.endTime)}</strong>
          </div>
          <div class="detail-meta-item">
            <span>Duração</span>
            <strong>${Store.formatDuration(Math.max(0, Store.timeToMinutes(appt.endTime) - Store.timeToMinutes(appt.startTime)))}</strong>
          </div>
        </div>
      </div>

      <div class="action-grid">
        <button type="button" class="btn-success-soft full-span" id="actToggleDone">
          ${isCompleted ? 'Reabrir como Marcado' : '✓ Marcar como Concluído'}
        </button>
        <button type="button" class="btn-secondary" id="actReschedule">Reagendar</button>
        <button type="button" class="btn-secondary" id="actEdit">Editar</button>
        ${whatsappDigits ? `
          <a class="btn-whatsapp full-span" href="https://wa.me/${whatsappDigits}?text=${waText}" target="_blank" rel="noopener noreferrer">
            Enviar lembrete no WhatsApp
          </a>
        ` : ''}
        ${!isCanceled
          ? `<button type="button" class="btn-danger-soft full-span" id="actCancel">Cancelar agendamento</button>`
          : `<button type="button" class="btn-danger-soft full-span" id="actDelete">Excluir definitivamente</button>`
        }
      </div>
    `);

    const sheet = getSheet();

    sheet.querySelector('#actToggleDone').addEventListener('click', () => {
      const nextStatus = isCompleted ? 'scheduled' : 'completed';
      Store.updateAppointmentStatus(appt.id, nextStatus);
      closeModal();
      callbacks.onChange(nextStatus === 'completed' ? 'Atendimento marcado como concluído' : 'Agendamento reaberto');
    });

    sheet.querySelector('#actReschedule').addEventListener('click', () => {
      openBookingModal({ appointmentId: appt.id, reschedule: true }, (saved) => {
        callbacks.onChange('Horário reagendado', saved.date);
      });
    });

    sheet.querySelector('#actEdit').addEventListener('click', () => {
      openBookingModal({ appointmentId: appt.id }, (saved) => {
        callbacks.onChange('Agendamento atualizado', saved.date);
      });
    });

    const cancelBtn = sheet.querySelector('#actCancel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        Store.updateAppointmentStatus(appt.id, 'canceled');
        closeModal();
        callbacks.onChange('Agendamento cancelado');
      });
    }

    const deleteBtn = sheet.querySelector('#actDelete');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        Store.deleteAppointment(appt.id);
        closeModal();
        callbacks.onChange('Agendamento excluído');
      });
    }
  }

  /* =========================================================
     3. Procedure Create / Edit Modal
     ========================================================= */

  function openProcedureModal(id, onSaved) {
    const editing = id ? Store.getProcedureById(id) : null;
    const durations = [30, 45, 60, 90, 120, 150, 180];
    let selectedColor = editing ? editing.color : Store.PALETTE[0].hex;
    let currentDuration = editing ? editing.duration : 60;

    openSheet(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">${editing ? 'Editar procedimento' : 'Novo procedimento'}</h2>
          <p class="modal-subtitle">Preencha os dados para agilizar seus agendamentos</p>
        </div>
        <button type="button" class="modal-close" data-modal-close aria-label="Fechar">${CLOSE_ICON}</button>
      </div>

      <form class="form-stack" id="procForm">
        <div class="field-group">
          <label class="field-label" for="procName">Nome do procedimento</label>
          <input type="text" class="field-input" id="procName" placeholder="Ex: Corte Feminino, Escova, Mechas..." value="${Store.escapeHtml(editing ? editing.name : '')}" required />
        </div>

        <div class="field-group">
          <label class="field-label" for="procDuration">Duração padrão (minutos)</label>
          <div class="chip-row" id="durationChips" style="margin-bottom:4px;">
            ${durations.map((d) => `
              <button type="button" class="quick-chip ${d === currentDuration ? 'is-active' : ''}" data-dur="${d}">${d} min</button>
            `).join('')}
          </div>
          <input type="number" min="10" max="480" step="5" class="field-input tabular" id="procDuration" value="${currentDuration}" required />
        </div>

        <div class="field-group">
          <label class="field-label">Cor do card na agenda</label>
          <div class="color-swatches" id="colorSwatches">
            ${Store.PALETTE.map((c) => `
              <button
                type="button"
                class="color-swatch ${c.hex.toLowerCase() === selectedColor.toLowerCase() ? 'is-selected' : ''}"
                style="background:${c.hex}"
                data-color="${c.hex}"
                title="${c.name}"
                aria-label="${c.name}"
              ></button>
            `).join('')}
          </div>
        </div>

        <button type="submit" class="btn-terracotta">
          ${editing ? 'Salvar procedimento' : 'Cadastrar procedimento'}
        </button>
      </form>
    `);

    const sheet = getSheet();
    const form = sheet.querySelector('#procForm');
    const nameInput = sheet.querySelector('#procName');
    const durInput = sheet.querySelector('#procDuration');
    const chips = sheet.querySelector('#durationChips');
    const swatches = sheet.querySelector('#colorSwatches');

    chips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dur]');
      if (!btn) return;
      const val = Number(btn.dataset.dur);
      durInput.value = val;
      chips.querySelectorAll('.quick-chip').forEach((c) => c.classList.toggle('is-active', Number(c.dataset.dur) === val));
    });

    durInput.addEventListener('input', () => {
      const val = Number(durInput.value);
      chips.querySelectorAll('.quick-chip').forEach((c) => c.classList.toggle('is-active', Number(c.dataset.dur) === val));
    });

    swatches.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-color]');
      if (!btn) return;
      selectedColor = btn.dataset.color;
      swatches.querySelectorAll('.color-swatch').forEach((s) => s.classList.toggle('is-selected', s.dataset.color === selectedColor));
    });

    nameInput.focus();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!nameInput.value.trim()) return;
      Store.saveProcedure({
        id: editing ? editing.id : undefined,
        name: nameInput.value.trim(),
        duration: Number(durInput.value) || 60,
        color: selectedColor
      });
      closeModal();
      if (onSaved) onSaved(editing ? 'Procedimento atualizado' : 'Procedimento cadastrado');
    });
  }

  /* =========================================================
     4. Client Form & Client History Modals
     ========================================================= */

  function openClientFormModal(id, onSaved) {
    const editing = id ? Store.getClientById(id) : null;

    openSheet(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">${editing ? 'Editar cliente' : 'Nova cliente'}</h2>
          <p class="modal-subtitle">Cadastro rápido para facilitar os agendamentos</p>
        </div>
        <button type="button" class="modal-close" data-modal-close aria-label="Fechar">${CLOSE_ICON}</button>
      </div>

      <form class="form-stack" id="clientForm">
        <div class="field-group">
          <label class="field-label" for="clientName">Nome completo</label>
          <input type="text" class="field-input" id="clientName" placeholder="Ex: Marina Vasconcelos" value="${Store.escapeHtml(editing ? editing.name : '')}" required />
        </div>
        <div class="field-group">
          <label class="field-label" for="clientPhone">WhatsApp <span class="field-label-hint">opcional</span></label>
          <input type="tel" class="field-input tabular" id="clientPhone" placeholder="(11) 99999-9999" value="${Store.escapeHtml(editing ? editing.phone : '')}" />
        </div>
        <button type="submit" class="btn-terracotta">
          ${editing ? 'Salvar dados' : 'Cadastrar cliente'}
        </button>
      </form>
    `);

    const sheet = getSheet();
    const form = sheet.querySelector('#clientForm');
    const nameInput = sheet.querySelector('#clientName');
    const phoneInput = sheet.querySelector('#clientPhone');
    nameInput.focus();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!nameInput.value.trim()) return;
      Store.saveClient({
        id: editing ? editing.id : undefined,
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim()
      });
      closeModal();
      if (onSaved) onSaved(editing ? 'Cliente atualizada' : 'Cliente cadastrada');
    });
  }

  function openClientDetailModal(id, callbacks) {
    const client = Store.getClientById(id);
    if (!client) return;
    const stats = Store.getClientStats(id);
    const waDigits = Store.sanitizePhone(client.phone);

    const historyHtml = stats.history.length
      ? stats.history.map((a) => `
          <div class="history-row">
            <div>
              <strong style="display:block;font-size:13.5px;">${Store.escapeHtml(a.procedureName)}</strong>
              <span style="font-size:12px;color:var(--text-muted);" class="tabular">${Store.formatShortDate(a.date)} · ${Store.escapeHtml(a.startTime)}</span>
            </div>
            <div style="text-align:right;">
              <span class="status-badge ${a.status === 'completed' ? 'is-completed' : a.status === 'canceled' ? 'is-canceled' : 'is-scheduled'}">${a.status === 'completed' ? 'Concluído' : a.status === 'canceled' ? 'Cancelado' : 'Marcado'}</span>
            </div>
          </div>
        `).join('')
      : `<p style="font-size:13px;color:var(--text-muted);margin:8px 0 0;">Nenhum atendimento registrado ainda.</p>`;

    openSheet(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">${Store.escapeHtml(client.name)}</h2>
          <p class="modal-subtitle">${client.phone ? Store.escapeHtml(client.phone) : 'Sem WhatsApp cadastrado'}</p>
        </div>
        <button type="button" class="modal-close" data-modal-close aria-label="Fechar">${CLOSE_ICON}</button>
      </div>

      <div class="booking-summary-bar" style="margin-bottom:14px;">
        <span>${stats.count} ${stats.count === 1 ? 'atendimento' : 'atendimentos'}</span>
        <strong>${stats.lastVisit ? 'Última visita: ' + Store.formatShortDate(stats.lastVisit) : 'Sem visitas'}</strong>
      </div>

      <div class="action-grid" style="margin-bottom:16px;">
        <button type="button" class="btn-terracotta full-span" id="cliBookBtn">+ Novo agendamento</button>
        ${waDigits ? `<a class="btn-whatsapp full-span" href="https://wa.me/${waDigits}" target="_blank" rel="noopener noreferrer">Conversar no WhatsApp</a>` : ''}
        <button type="button" class="btn-secondary" id="cliEditBtn">Editar</button>
        <button type="button" class="btn-danger-soft" id="cliDeleteBtn">Excluir</button>
      </div>

      <div>
        <span class="free-slots-title">Histórico</span>
        <div class="history-list">${historyHtml}</div>
      </div>
    `);

    const sheet = getSheet();

    sheet.querySelector('#cliBookBtn').addEventListener('click', () => {
      openBookingModal({ clientId: client.id }, (saved) => {
        callbacks.onBooked(saved);
      });
    });

    sheet.querySelector('#cliEditBtn').addEventListener('click', () => {
      openClientFormModal(client.id, (msg) => callbacks.onChange(msg));
    });

    sheet.querySelector('#cliDeleteBtn').addEventListener('click', () => {
      if (window.confirm(`Deseja excluir ${client.name} da lista de clientes?`)) {
        Store.deleteClient(client.id);
        closeModal();
        callbacks.onChange('Cliente removida');
      }
    });
  }

  /* =========================================================
     5. Monthly Backup, Restore & Android App Modal
     ========================================================= */

  function openBackupModal(opts) {
    const options = opts || {};
    const status = Store.getBackupStatus();
    const canShareFiles = Boolean(navigator.share && navigator.canShare);

    const nextText = status.isDue
      ? 'Pendente agora'
      : status.daysUntilNext === 0
        ? 'Hoje'
        : `Em ${status.daysUntilNext} ${status.daysUntilNext === 1 ? 'dia' : 'dias'}`;

    openSheet(`
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Backup & Aplicativo</h2>
          <p class="modal-subtitle">Banco local offline no celular com backup a cada 30 dias</p>
        </div>
        <button type="button" class="modal-close" data-modal-close aria-label="Fechar">${CLOSE_ICON}</button>
      </div>

      <div class="backup-stat-card">
        <div class="backup-stat-row">
          <span>Banco de dados local</span>
          <strong>${Store.escapeHtml(status.storageEngine)} (Offline)</strong>
        </div>
        <div class="backup-stat-row">
          <span>Registros salvos</span>
          <strong>${status.counts.appointments} agend. · ${status.counts.procedures} proc. · ${status.counts.clients} clientes</strong>
        </div>
        <div class="backup-stat-row">
          <span>Último backup</span>
          <strong>${Store.formatDateTimePt(status.lastBackupAt)}</strong>
        </div>
        <div class="backup-stat-row">
          <span>Próximo backup mensal</span>
          <strong style="color:${status.isDue ? 'var(--terracotta)' : 'var(--text)'}">${nextText}</strong>
        </div>
      </div>

      <label class="backup-toggle-row">
        <span>Lembrar de salvar backup a cada 30 dias</span>
        <input type="checkbox" id="autoBackupToggle" ${status.autoBackupEnabled ? 'checked' : ''} />
      </label>

      <div class="action-grid">
        <button type="button" class="btn-terracotta full-span" id="btnSaveBackupNow">
          Salvar backup no celular (.json)
        </button>
        ${canShareFiles ? `
          <button type="button" class="btn-secondary full-span" id="btnShareBackup">
            Enviar cópia (Drive / WhatsApp)
          </button>
        ` : ''}
        <button type="button" class="btn-secondary full-span" id="btnRestoreBackup">
          Restaurar backup do celular
        </button>
        <input type="file" id="restoreBackupInput" accept=".json,application/json" hidden />
        ${options.installPrompt ? `
          <button type="button" class="btn-success-soft full-span" id="btnInstallApp">
            Instalar aplicativo no Android
          </button>
        ` : ''}
      </div>

      ${!options.installPrompt ? `
        <p style="margin:14px 0 0;font-size:12px;color:var(--text-muted);text-align:center;">
          No Chrome do Android, toque no menu (⋮) e em <strong>"Instalar aplicativo"</strong> para usar em tela cheia sem internet.
        </p>
      ` : ''}
    `);

    const sheet = getSheet();

    sheet.querySelector('#autoBackupToggle').addEventListener('change', (e) => {
      Store.setAutoBackupEnabled(e.target.checked);
      if (options.onChanged) {
        options.onChanged(e.target.checked ? 'Lembrete mensal ativado (a cada 30 dias)' : 'Lembrete mensal desativado');
      }
    });

    sheet.querySelector('#btnSaveBackupNow').addEventListener('click', async () => {
      const res = await Store.saveBackupToDevice({ preferShare: false });
      if (!res.canceled) {
        closeModal();
        if (options.onChanged) options.onChanged(`Backup salvo: ${res.fileName}`);
      }
    });

    const shareBtn = sheet.querySelector('#btnShareBackup');
    if (shareBtn) {
      shareBtn.addEventListener('click', async () => {
        const res = await Store.saveBackupToDevice({ preferShare: true });
        if (!res.canceled) {
          closeModal();
          if (options.onChanged) options.onChanged('Backup compartilhado e registrado!');
        }
      });
    }

    const restoreBtn = sheet.querySelector('#btnRestoreBackup');
    const restoreInput = sheet.querySelector('#restoreBackupInput');
    restoreBtn.addEventListener('click', () => restoreInput.click());
    restoreInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const summary = Store.importBackupJson(String(reader.result || ''));
          closeModal();
          if (options.onChanged) {
            options.onChanged(`Backup restaurado (${summary.appointments} agendamentos)!`);
          }
        } catch (err) {
          window.alert('Não foi possível restaurar este arquivo. Verifique se é um backup válido (.json) da agenda.');
        }
      };
      reader.readAsText(file);
    });

    const installBtn = sheet.querySelector('#btnInstallApp');
    if (installBtn && options.installPrompt) {
      installBtn.addEventListener('click', async () => {
        options.installPrompt.prompt();
        const choice = await options.installPrompt.userChoice;
        if (options.onInstallHandled) options.onInstallHandled();
        closeModal();
        if (choice && choice.outcome === 'accepted' && options.onChanged) {
          options.onChanged('Aplicativo instalado no celular!');
        }
      });
    }
  }

  // Close when clicking backdrop or pressing Escape
  document.addEventListener('DOMContentLoaded', () => {
    const backdrop = getBackdrop();
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !backdrop.hidden) closeModal();
    });
  });

  window.AgendaApp.Modals = {
    closeModal,
    openBookingModal,
    openAppointmentDetail,
    openProcedureModal,
    openClientFormModal,
    openClientDetailModal,
    openBackupModal
  };
})();
