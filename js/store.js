(function () {
  'use strict';

  const STORAGE_KEY = 'agenda_iara_barreto_v2';
  const DB_NAME = 'AgendaIaraBarretoDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'kv';
  const DATA_RECORD_KEY = 'app_state_v2';
  const BACKUP_INTERVAL_DAYS = 30;
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  const PALETTE = [
    { id: 'olive', name: 'Verde-oliva', hex: '#4F6D5A' },
    { id: 'ochre', name: 'Ocre dourado', hex: '#A68338' },
    { id: 'terracotta', name: 'Terracota suave', hex: '#C4532E' },
    { id: 'plum', name: 'Malva terroso', hex: '#825760' },
    { id: 'slate', name: 'Azul sálvia', hex: '#4E6B73' },
    { id: 'bronze', name: 'Canela', hex: '#8C5A3C' }
  ];

  const WEEKDAYS_FULL = [
    'Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira',
    'Quinta-feira', 'Sexta-feira', 'Sábado'
  ];

  const WEEKDAYS_SHORT = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

  const MONTHS_FULL = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const MONTHS_SHORT = [
    'Jan.', 'Fev.', 'Mar.', 'Abr.', 'Mai.', 'Jun.',
    'Jul.', 'Ago.', 'Set.', 'Out.', 'Nov.', 'Dez.'
  ];

  function uid(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function toDateKey(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function todayKey() {
    return toDateKey(new Date());
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }

  function addDays(key, delta) {
    const dt = parseDateKey(key);
    dt.setDate(dt.getDate() + delta);
    return toDateKey(dt);
  }

  function getWeekStart(key) {
    const dt = parseDateKey(key);
    dt.setDate(dt.getDate() - dt.getDay()); // Sunday
    return toDateKey(dt);
  }

  function formatDayTitle(key) {
    const dt = parseDateKey(key);
    const weekday = WEEKDAYS_FULL[dt.getDay()];
    const day = dt.getDate();
    const month = MONTHS_FULL[dt.getMonth()].toLowerCase();
    return `${weekday}, ${day} de ${month}`;
  }

  function formatShortDate(key) {
    const dt = parseDateKey(key);
    return `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()}`;
  }

  function formatDateTimePt(isoString) {
    if (!isoString) return 'Nunca realizado';
    const dt = new Date(isoString);
    if (Number.isNaN(dt.getTime())) return 'Nunca realizado';
    return `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()} às ${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  }

  function formatWeekRange(weekStartKey) {
    const start = parseDateKey(weekStartKey);
    const end = parseDateKey(addDays(weekStartKey, 6));
    const s = `${start.getDate()} de ${MONTHS_SHORT[start.getMonth()]}`;
    const e = `${end.getDate()} de ${MONTHS_SHORT[end.getMonth()]}`;
    return `${s} – ${e}`;
  }

  function formatMonthTitle(year, monthIndex) {
    return `${MONTHS_FULL[monthIndex]} ${year}`;
  }

  function timeToMinutes(hhmm) {
    if (!hhmm || !hhmm.includes(':')) return 540;
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  function minutesToTime(mins) {
    const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(mins)));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    return `${pad(h)}:${pad(m)}`;
  }

  function addMinutesToTime(hhmm, durationMinutes) {
    return minutesToTime(timeToMinutes(hhmm) + (Number(durationMinutes) || 60));
  }

  function formatDuration(mins) {
    const m = Number(mins) || 0;
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem ? `${h}h ${rem}min` : `${h}h`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizePhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    return digits.startsWith('55') ? digits : '55' + digits;
  }

  function getFirstName(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/);
    return parts[0] || '';
  }

  function getInitials(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function defaultMeta() {
    return {
      installedAt: new Date().toISOString(),
      lastBackupAt: null,
      autoBackupEnabled: true,
      backupCount: 0
    };
  }

  function createEmptyData() {
    return {
      procedures: [],
      clients: [],
      appointments: [],
      meta: defaultMeta()
    };
  }

  /* ================= IndexedDB Local Database ================= */

  let dbInstance = null;
  let storageEngine = 'IndexedDB';
  let isPersisted = false;
  let data = createEmptyData();

  function openDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB indisponível'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function idbGet(db, key) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function idbPut(db, key, value) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  function save() {
    // Mirror to localStorage as extra safety net
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // Ignore quota errors if IndexedDB is primary
    }

    if (dbInstance) {
      idbPut(dbInstance, DATA_RECORD_KEY, data).catch((err) => {
        console.warn('Erro ao gravar no IndexedDB:', err);
      });
    }
  }

  function normalizeState(parsed) {
    return {
      procedures: Array.isArray(parsed.procedures) ? parsed.procedures : [],
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
      meta: { ...defaultMeta(), ...(parsed.meta || {}) }
    };
  }

  const readyPromise = (async function initStorage() {
    // Request persistent storage on Android so OS does not clear IndexedDB
    if (navigator.storage && navigator.storage.persist) {
      try {
        isPersisted = await navigator.storage.persist();
      } catch (e) {
        isPersisted = false;
      }
    }

    try {
      dbInstance = await openDB();
      storageEngine = 'IndexedDB';
      const stored = await idbGet(dbInstance, DATA_RECORD_KEY);
      if (stored && Array.isArray(stored.procedures)) {
        data = normalizeState(stored);
        return;
      }
    } catch (e) {
      console.warn('Fallback para localStorage:', e);
      storageEngine = 'localStorage';
    }

    // Migrate from localStorage if present
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.procedures)) {
          data = normalizeState(parsed);
          save();
          return;
        }
      }
    } catch (e) {
      console.warn('Erro ao migrar localStorage:', e);
    }

    data = createEmptyData();
    save();
  })();

  /* ================= Store API ================= */

  const Store = {
    PALETTE,
    WEEKDAYS_FULL,
    WEEKDAYS_SHORT,
    MONTHS_FULL,
    MONTHS_SHORT,
    BACKUP_INTERVAL_DAYS,

    ready() {
      return readyPromise;
    },

    // Helpers
    uid,
    toDateKey,
    todayKey,
    parseDateKey,
    addDays,
    getWeekStart,
    formatDayTitle,
    formatShortDate,
    formatDateTimePt,
    formatWeekRange,
    formatMonthTitle,
    timeToMinutes,
    minutesToTime,
    addMinutesToTime,
    formatDuration,
    escapeHtml,
    sanitizePhone,
    getFirstName,
    getInitials,

    // Procedures
    getProcedures() {
      return data.procedures.slice();
    },

    getProcedureById(id) {
      return data.procedures.find((p) => p.id === id) || null;
    },

    saveProcedure(proc) {
      if (proc.id) {
        const idx = data.procedures.findIndex((p) => p.id === proc.id);
        if (idx >= 0) {
          data.procedures[idx] = { ...data.procedures[idx], ...proc };
          data.appointments.forEach((a) => {
            if (a.procedureId === proc.id && a.status === 'scheduled') {
              a.color = proc.color;
            }
          });
          save();
          return data.procedures[idx];
        }
      }
      const created = {
        id: uid('proc'),
        name: proc.name.trim(),
        duration: Number(proc.duration) || 60,
        color: proc.color || PALETTE[0].hex
      };
      data.procedures.push(created);
      save();
      return created;
    },

    deleteProcedure(id) {
      data.procedures = data.procedures.filter((p) => p.id !== id);
      save();
    },

    // Clients
    getClients() {
      return data.clients.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    },

    getClientById(id) {
      return data.clients.find((c) => c.id === id) || null;
    },

    findClientByName(name) {
      const normalized = String(name || '').trim().toLowerCase();
      if (!normalized) return null;
      return data.clients.find((c) => c.name.trim().toLowerCase() === normalized) || null;
    },

    saveClient(client) {
      if (client.id) {
        const idx = data.clients.findIndex((c) => c.id === client.id);
        if (idx >= 0) {
          const oldName = data.clients[idx].name;
          data.clients[idx] = {
            ...data.clients[idx],
            name: client.name.trim(),
            phone: (client.phone || '').trim()
          };
          if (oldName !== data.clients[idx].name) {
            data.appointments.forEach((a) => {
              if (a.clientId === client.id) a.clientName = data.clients[idx].name;
            });
          }
          save();
          return data.clients[idx];
        }
      }
      const created = {
        id: uid('cli'),
        name: client.name.trim(),
        phone: (client.phone || '').trim()
      };
      data.clients.push(created);
      save();
      return created;
    },

    deleteClient(id) {
      data.clients = data.clients.filter((c) => c.id !== id);
      save();
    },

    getClientStats(clientId) {
      const list = data.appointments
        .filter((a) => a.clientId === clientId && a.status !== 'canceled')
        .sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime));
      return {
        count: list.length,
        lastVisit: list[0] ? list[0].date : null,
        history: data.appointments
          .filter((a) => a.clientId === clientId)
          .sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime))
      };
    },

    // Appointments
    getAppointments() {
      return data.appointments.slice();
    },

    getAppointmentById(id) {
      return data.appointments.find((a) => a.id === id) || null;
    },

    getAppointmentsByDate(dateKey) {
      return data.appointments
        .filter((a) => a.date === dateKey)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    },

    saveAppointment(appt) {
      if (appt.id) {
        const idx = data.appointments.findIndex((a) => a.id === appt.id);
        if (idx >= 0) {
          data.appointments[idx] = { ...data.appointments[idx], ...appt };
          save();
          return data.appointments[idx];
        }
      }
      const created = {
        id: uid('apt'),
        date: appt.date,
        startTime: appt.startTime,
        endTime: appt.endTime,
        clientId: appt.clientId || null,
        clientName: appt.clientName.trim(),
        procedureId: appt.procedureId || null,
        procedureName: appt.procedureName.trim(),
        color: appt.color || PALETTE[0].hex,
        status: appt.status || 'scheduled',
        notes: (appt.notes || '').trim()
      };
      data.appointments.push(created);
      save();
      return created;
    },

    updateAppointmentStatus(id, status) {
      const appt = data.appointments.find((a) => a.id === id);
      if (appt) {
        appt.status = status;
        save();
      }
      return appt;
    },

    deleteAppointment(id) {
      data.appointments = data.appointments.filter((a) => a.id !== id);
      save();
    },

    getFreeSlots(dateKey) {
      const busy = data.appointments
        .filter((a) => a.date === dateKey && a.status !== 'canceled')
        .map((a) => ({
          start: timeToMinutes(a.startTime),
          end: timeToMinutes(a.endTime)
        }));

      const slots = [];
      for (let m = 8 * 60; m <= 19 * 60; m += 60) {
        const overlaps = busy.some((b) => m >= b.start && m < b.end);
        if (!overlaps) {
          slots.push(minutesToTime(m));
        }
      }
      return slots;
    },

    getNextAvailableTime(dateKey) {
      const slots = this.getFreeSlots(dateKey);
      if (slots.length) {
        if (dateKey === todayKey()) {
          const now = new Date();
          const nowMins = now.getHours() * 60 + now.getMinutes();
          const upcoming = slots.find((s) => timeToMinutes(s) >= nowMins);
          if (upcoming) return upcoming;
        }
        return slots[0];
      }
      return '09:00';
    },

    /* ================= Monthly Backup & Restore ================= */

    getBackupStatus() {
      const meta = data.meta || defaultMeta();
      const refIso = meta.lastBackupAt || meta.installedAt || new Date().toISOString();
      const refMs = new Date(refIso).getTime();
      const elapsedDays = Math.max(0, Math.floor((Date.now() - refMs) / MS_PER_DAY));
      const daysUntilNext = Math.max(0, BACKUP_INTERVAL_DAYS - elapsedDays);
      const isDue = Boolean(meta.autoBackupEnabled) && elapsedDays >= BACKUP_INTERVAL_DAYS;

      return {
        lastBackupAt: meta.lastBackupAt,
        installedAt: meta.installedAt,
        autoBackupEnabled: meta.autoBackupEnabled !== false,
        backupCount: meta.backupCount || 0,
        elapsedDays,
        daysUntilNext,
        isDue,
        storageEngine,
        isPersisted,
        counts: {
          appointments: data.appointments.length,
          procedures: data.procedures.length,
          clients: data.clients.length
        }
      };
    },

    setAutoBackupEnabled(enabled) {
      data.meta = { ...(data.meta || defaultMeta()), autoBackupEnabled: Boolean(enabled) };
      save();
    },

    exportBackupPayload() {
      return {
        app: 'Agenda Studio Iara Barreto',
        version: 2,
        exportedAt: new Date().toISOString(),
        data: {
          procedures: data.procedures,
          clients: data.clients,
          appointments: data.appointments
        }
      };
    },

    async saveBackupToDevice(opts) {
      const options = opts || {};
      const payload = this.exportBackupPayload();
      const jsonStr = JSON.stringify(payload, null, 2);
      const fileName = `backup-agenda-iara-${todayKey()}.json`;
      const blob = new Blob([jsonStr], { type: 'application/json' });

      let method = 'download';

      if (options.preferShare && navigator.share && navigator.canShare) {
        try {
          const file = new File([blob], fileName, { type: 'application/json' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'Backup Mensal · Agenda Iara Barreto',
              text: `Backup da agenda realizado em ${formatShortDate(todayKey())}`,
              files: [file]
            });
            method = 'share';
          }
        } catch (err) {
          if (err && err.name === 'AbortError') {
            return { canceled: true };
          }
          // Fall back to direct download
        }
      }

      if (method === 'download') {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      }

      data.meta = {
        ...(data.meta || defaultMeta()),
        lastBackupAt: new Date().toISOString(),
        backupCount: ((data.meta && data.meta.backupCount) || 0) + 1
      };
      save();

      return { canceled: false, fileName, method };
    },

    importBackupJson(jsonText) {
      const parsed = JSON.parse(jsonText);
      const source = parsed && parsed.data ? parsed.data : parsed;
      if (
        !source ||
        !Array.isArray(source.procedures) ||
        !Array.isArray(source.clients) ||
        !Array.isArray(source.appointments)
      ) {
        throw new Error('Arquivo de backup inválido.');
      }

      data = {
        procedures: source.procedures,
        clients: source.clients,
        appointments: source.appointments,
        meta: {
          ...(data.meta || defaultMeta()),
          lastBackupAt: new Date().toISOString()
        }
      };
      save();

      return {
        appointments: data.appointments.length,
        procedures: data.procedures.length,
        clients: data.clients.length
      };
    }
  };

  window.AgendaApp = window.AgendaApp || {};
  window.AgendaApp.Store = Store;
})();
