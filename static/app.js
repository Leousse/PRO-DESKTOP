'use strict';

/* ================================================================ Constantes */
const TYPES = {
  travail:     { label: 'Travail',     color: 'var(--c-travail)' },
  teletravail: { label: 'Télétravail', color: 'var(--c-tele)' },
  ecole:       { label: 'École',       color: 'var(--c-ecole)' },
  conge:       { label: 'CP',          color: 'var(--c-conge)' },
  ferie:       { label: 'Férié',       color: 'var(--c-ferie)' },
  recup:       { label: 'Récup',       color: 'var(--c-recup)' },
  rtt:         { label: 'RTT',         color: 'var(--c-rtt)' },
  formation:   { label: 'Formation',   color: 'var(--c-formation)' },
  maladie:     { label: 'Maladie',     color: 'var(--c-maladie)' },
  deplacement: { label: 'Déplacement', color: 'var(--c-depl)' },
};
const CREDITED = ['ecole', 'conge', 'ferie', 'rtt', 'formation', 'maladie'];
const REPEATS = { '': 'Ne se répète pas', weekdays: 'Chaque jour ouvré', weekly: 'Chaque semaine', biweekly: 'Toutes les 2 semaines', monthly: 'Chaque mois' };
const PORTIONS = { '': 'Journée entière', am: 'Matin', pm: 'Après-midi' };
const STATUSES = [
  { id: 'todo',    label: 'À faire',    color: 'var(--muted)' },
  { id: 'doing',   label: 'En cours',   color: 'var(--accent)' },
  { id: 'waiting', label: 'En attente', color: 'var(--warning)' },
  { id: 'done',    label: 'Fait',       color: 'var(--success)' },
];
const STATUS = Object.fromEntries(STATUSES.map((s) => [s.id, s]));
const PRIO = {
  urgent: { label: 'Urgente', color: 'var(--danger)',  rank: 0 },
  high:   { label: 'Haute',   color: 'var(--warning)', rank: 1 },
  normal: { label: 'Normale', color: 'var(--c-tele)',  rank: 2 },
  low:    { label: 'Basse',   color: 'var(--muted)',   rank: 3 },
};
const PROJECT_STATUS = { active: 'Actif', paused: 'En pause', done: 'Terminé' };
const PROJECT_COLORS = ['#7c88ff', '#a78bfa', '#22d3ee', '#34d399', '#fbbf24', '#fb923c', '#f472b6', '#f87171'];
const COUNTERS = [
  { id: 'total',    label: 'Postes au total' },
  { id: 'sans_rdv', label: 'Sans RDV' },
  { id: 'rdv',      label: 'RDV prévus' },
  { id: 'migres',   label: 'Migrés' },
];
const DAY_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const DAY_LETTER = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DONE_LIMIT = 10;

const PATHS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  kanban: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 7v8M12 7v4M16 7v10"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  download: '<path d="M12 4v11m-5-5 5 5 5-5M4 20h16"/>',
  template: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>',
  power: '<path d="M12 3v9M6.3 6.3a8 8 0 1 0 11.4 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  check: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/>',
  hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>',
  report: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3"/><path d="M4 4v4h4M20 20v-4h-4"/>',
  save: '<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8M7 21v-7h10v7"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  sync: '<path d="M21 12a9 9 0 0 1-15.5 6.2M3 12A9 9 0 0 1 18.5 5.8"/><path d="M18 2v4h-4M6 22v-4h4"/>',
  excel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  chart: '<path d="M4 20h16M7 20v-7M12 20V5M17 20v-10"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PATHS[n] || ''}</svg>`;

/* ================================================================ Utilitaires */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = (s) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mondayOf = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addDays(x, -((x.getDay() + 6) % 7)); };
const todayISO = () => iso(new Date());
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fmtH = (min) => { const s = min < 0 ? '−' : ''; min = Math.abs(Math.round(min)); return `${s}${Math.floor(min / 60)}h${pad(min % 60)}`; };
const fmtClock = (sec) => { sec = Math.max(0, Math.floor(sec)); return `${Math.floor(sec / 3600)}:${pad(Math.floor(sec / 60) % 60)}:${pad(sec % 60)}`; };
const fmtDay = (d, opts = { weekday: 'long', day: 'numeric', month: 'long' }) => d.toLocaleDateString('fr-FR', opts);
const fmtShort = (s) => parseISO(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const fmtDateTime = (s) => new Date(s).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// plural(3, 'tâche ouverte', 'tâches ouvertes') -> '3 tâches ouvertes'
const plural = (n, one, many) => `${n} ${n > 1 ? (many || one.split(' ').map((w) => w + 's').join(' ')) : one}`;
const isoWeek = (d) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 864e5 + 1) / 7);
};

async function api(path, { method = 'GET', body, raw } = {}) {
  const opts = { method, headers: {} };
  if (raw) {
    opts.headers['Content-Type'] = raw.type;
    opts.body = raw.data;
  } else if (method === 'POST' || method === 'PUT') {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body ?? {});
  }
  const res = await fetch('/api/' + path, opts);
  const data = (res.headers.get('content-type') || '').includes('json') ? await res.json() : null;
  if (!res.ok) throw new Error(data?.error || `Erreur ${res.status}`);
  return data;
}

function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 3400);
}
const fail = (e) => toast(e.message || String(e), 'err');

function hydrateIcons(root = document) {
  $$('[data-icon]', root).forEach((el) => {
    if (el.dataset.iconDone) return;
    el.insertAdjacentHTML('afterbegin', ic(el.dataset.icon));
    el.dataset.iconDone = '1';
  });
}

// Bouton "deux clics pour confirmer", sans boîte de dialogue bloquante
function armed(btn, label = 'Confirmer ?') {
  if (btn.dataset.armed) return true;
  btn.dataset.armed = '1';
  const old = btn.innerHTML;
  btn.classList.add('confirm');
  btn.textContent = label;
  setTimeout(() => {
    if (!btn.isConnected) return;
    delete btn.dataset.armed;
    btn.classList.remove('confirm');
    btn.innerHTML = old;
  }, 3000);
  return false;
}

/* ================================================================ État */
const S = {
  settings: null,
  info: null,
  timer: { running: false },
  weekStart: mondayOf(new Date()),
  week: [], cur: [], month: [],
  tasks: [], projects: [],
  page: 'accueil', projectId: null, projectLog: [],
  taskView: 'kanban',
  calMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  filter: { q: '', project: '', prio: '', who: '', svc: '' },
  showAllDone: false,
  drag: null,
  update: null,
  rdv: null, rdvError: '', rdvAt: 0, rdvLoading: false,
  av: null, avError: '', avAt: 0, avLoading: false, avCol: {}, avHidden: new Set(), avOrder: {}, avCustom: [], avEdit: false,
  avF: { period: 'all', type: '', status: '', service: '', tech: '', q: '', ping: '' },
  ping: {}, pingAt: '', pingBusy: false,
};
try {
  const lay = JSON.parse(localStorage.getItem('bureau-av-layout') || 'null');
  if (lay) { S.avHidden = new Set(lay.hidden || []); S.avOrder = lay.order || {}; S.avCustom = lay.custom || []; }
  else S.avHidden = new Set(JSON.parse(localStorage.getItem('bureau-av-hidden') || '[]'));
} catch (e) { /* ignore */ }
try { S.taskView = localStorage.getItem('bureau-task-view') || 'kanban'; } catch (e) { /* ignore */ }

const projById = (id) => S.projects.find((p) => p.id === id);
const taskById = (id) => S.tasks.find((t) => t.id === id);

/* ================================================================ Calculs heures */
function timerSeconds() {
  const t = S.timer;
  if (!t.running) return 0;
  const now = Date.now();
  let sec = (now - new Date(t.started_at).getTime()) / 1000 - t.entry.pause_min * 60;
  if (t.paused) sec -= (now - new Date(t.pause_since).getTime()) / 1000;
  return Math.max(0, sec);
}

function entryMinutes(e) {
  let full = S.settings.daily_target * 60;
  if (e.portion === 'am' || e.portion === 'pm') full /= 2;
  if (e.type === 'ecole') return full; // l'école compte toujours l'objectif : jamais d'heures supp
  if (!e.start) return CREDITED.includes(e.type) ? full : 0;
  if (!e.end) return S.timer.running && S.timer.entry.id === e.id ? timerSeconds() / 60 : 0;
  let d = toMin(e.end) - toMin(e.start);
  if (d < 0) d += 1440;
  return Math.max(0, d - (e.pause_min || 0));
}

const sumMin = (list) => list.reduce((a, e) => a + entryMinutes(e), 0);
const byDate = (list, day) => list.filter((e) => e.date === day);
const isWorkDay = (d) => S.settings.work_days.includes(((d.getDay() + 6) % 7) + 1);

function expectedToDate(weekStart) {
  const today = todayISO();
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStart, i);
    if (iso(d) > today) break;
    if (isWorkDay(d)) n++;
  }
  return n * S.settings.daily_target * 60;
}

/* ================================================================ Chargement */
async function loadWeek() {
  const from = iso(S.weekStart), to = iso(addDays(S.weekStart, 6));
  const curStart = mondayOf(new Date());
  const mid = addDays(S.weekStart, 3);
  const mFrom = iso(new Date(mid.getFullYear(), mid.getMonth(), 1));
  const mTo = iso(new Date(mid.getFullYear(), mid.getMonth() + 1, 0));
  [S.week, S.cur, S.month] = await Promise.all([
    api(`entries?from=${from}&to=${to}`),
    api(`entries?from=${iso(curStart)}&to=${iso(addDays(curStart, 6))}`),
    api(`entries?from=${mFrom}&to=${mTo}`),
  ]);
}

async function refresh() {
  try {
    const [timer, tasks, projects] = await Promise.all([api('timer'), api('tasks'), api('projects'), loadWeek()]);
    Object.assign(S, { timer, tasks, projects });
    if (S.page === 'projets' && S.projectId) S.projectLog = await api(`projects/${S.projectId}/log`);
    render();
  } catch (e) { fail(e); }
}

/* ================================================================ Chrono */
function timerHTML() {
  const t = S.timer;
  let state = 'Arrêté', sub = 'Prêt à démarrer', btns;
  if (!t.running) {
    btns = `<button class="btn primary big" data-timer-act="start">${ic('play')}Démarrer</button>`;
  } else if (t.paused) {
    state = 'En pause';
    sub = `Pause depuis ${t.pause_since.slice(11, 16)}`;
    btns = `<button class="btn success big" data-timer-act="resume">${ic('play')}Reprendre</button>
            <button class="btn ghost big" data-timer-act="stop">${ic('stop')}Terminer</button>`;
  } else {
    state = 'En cours';
    sub = `Démarré à ${t.entry.start}${t.entry.pause_min ? ` · ${t.entry.pause_min} min de pause` : ''}`;
    btns = `<button class="btn warn big" data-timer-act="pause">${ic('pause')}Pause</button>
            <button class="btn ghost big" data-timer-act="stop">${ic('stop')}Terminer</button>`;
  }
  return `<div class="timer-top"><span class="timer-label"><span class="pulse"></span>${state}</span><span class="muted">${esc(sub)}</span></div>
          <div class="timer-time" data-elapsed>${fmtClock(timerSeconds())}</div>
          <div class="timer-actions">${btns}</div>`;
}

function renderTimers() {
  $$('[data-timer]').forEach((el) => {
    el.className = `card timer-card${S.timer.running ? ' running' : ''}${S.timer.paused ? ' paused' : ''}`;
    el.innerHTML = timerHTML();
  });
  const mini = $('#miniTimer');
  mini.hidden = !S.timer.running;
  mini.className = `mini-timer${S.timer.paused ? ' paused' : ''}`;
  mini.innerHTML = `${ic(S.timer.paused ? 'pause' : 'clock')}<span data-elapsed>${fmtClock(timerSeconds())}</span>`;
}

async function timerAct(action) {
  try {
    S.timer = await api(`timer/${action}`, { method: 'POST' });
    const msg = { start: 'Chrono démarré', pause: 'Pause', resume: 'Reprise', stop: 'Session enregistrée' }[action];
    toast(msg, action === 'stop' ? 'ok' : '');
    await refresh();
  } catch (e) { fail(e); }
}

/* ================================================================ Graphique heures */
function chartHTML(weekStart, entries, compact = false) {
  const daily = S.settings.daily_target * 60;
  const today = todayISO();
  const days = [...Array(7)].map((_, i) => {
    const d = addDays(weekStart, i);
    const list = byDate(entries, iso(d));
    const segs = {};
    list.forEach((e) => { segs[e.type] = (segs[e.type] || 0) + entryMinutes(e); });
    return { d, total: sumMin(list), segs };
  });
  const max = Math.max(daily * 1.35, ...days.map((x) => x.total)) || 1;
  const targetPct = (daily / max) * 100;
  return days.map(({ d, total, segs }, i) => {
    const h = (total / max) * 100;
    const parts = Object.entries(segs).filter(([, m]) => m > 0)
      .map(([t, m]) => `<span style="flex:${m};background:${TYPES[t].color}" title="${TYPES[t].label} : ${fmtH(m)}"></span>`).join('');
    const cls = `${iso(d) === today ? ' today' : ''}${isWorkDay(d) ? '' : ' off'}`;
    const lbl = compact ? DAY_SHORT[i] : `${DAY_SHORT[i]} ${d.getDate()}`;
    return `<div class="bar-col${cls}">
      <div class="bar-val">${total ? fmtH(total) : ''}</div>
      <div class="bar-track">
        ${isWorkDay(d) ? `<div class="target-line" style="bottom:${targetPct}%"></div>` : ''}
        <div class="bar" style="height:${h}%">${parts}</div>
      </div>
      <div class="bar-lbl">${lbl}</div>
    </div>`;
  }).join('');
}

function statHTML(label, value, suffix, foot, progress) {
  const p = progress == null ? '' : progressHTML(progress);
  return `<div class="stat-label">${label}</div>
          <div class="stat-value">${value}${suffix ? `<small>${suffix}</small>` : ''}</div>
          ${p}<div class="stat-foot">${foot}</div>`;
}
const progressHTML = (ratio, color) =>
  `<div class="progress${ratio >= 1 ? ' over' : ''}"><span style="width:${Math.min(100, Math.max(0, ratio * 100))}%${color ? `;background:${color}` : ''}"></span></div>`;

/* ================================================================ Tâches : helpers */
function dueInfo(d, done) {
  if (!d) return null;
  const today = todayISO();
  const diff = Math.round((parseISO(d) - parseISO(today)) / 864e5);
  let label = diff === 0 ? "Aujourd'hui" : diff === 1 ? 'Demain' : diff === -1 ? 'Hier' : fmtShort(d);
  const cls = done ? '' : diff < 0 ? 'late' : diff === 0 ? 'today' : diff <= 2 ? 'soon' : '';
  return { label, cls };
}
const dueChip = (t) => {
  const d = dueInfo(t.due_date, t.status === 'done');
  return d ? `<span class="meta due ${d.cls}">${ic('calendar')}${d.label}${t.due_time ? ` · ${t.due_time}` : ''}</span>` : '';
};
const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
const nameHue = (n) => [...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const avatar = (n) => `<i class="avatar" style="--h:${nameHue(n)}">${esc(initials(n))}</i>`;
const whoChip = (t) => [
  t.assignee ? `<span class="meta who" data-tip="Assignée à ${esc(t.assignee)}">${avatar(t.assignee)}${esc(t.assignee.split(/\s+/)[0])}</span>` : '',
  (t.with_people || []).length ? `<span class="meta who" data-tip="Avec : ${esc(t.with_people.join(', '))}"><span class="avs">${t.with_people.slice(0, 3).map(avatar).join('')}</span>avec ${esc(t.with_people.map((n) => n.split(/\s+/)[0]).join(', '))}</span>` : '',
  svcChips(t.services),
].join('');
const BUILTIN_TPL = [{
  id: 'builtin-vm', name: 'Création de VM (exemple)', title: 'Création d\'une VM', description: '', priority: 'normal', tags: ['vm'],
  checklist: ['Valider la demande', 'Créer la VM', 'Configurer le réseau (IP, VLAN)', 'Installer l\'OS et les mises à jour', 'Ajouter à la supervision / sauvegarde', 'Livrer et clôturer le ticket'],
  fields: ['Demandeur', 'Nom de la VM', 'OS', 'CPU (vCPU)', 'RAM (Go)', 'Nombre de disques', 'Stockage total (Go)', 'Adresse IP', 'VLAN', 'Cluster / hôte'].map((label) => ({ label, value: '' })),
}];
const allTemplates = () => [...(S.settings?.task_templates || []), ...BUILTIN_TPL];
const svcList = () => S.settings?.services || [];
const svcColor = (n) => (svcList().find((s) => s.name.toLowerCase() === n.toLowerCase()) || {}).color || '#8a90a2';
const svcChips = (names) => (names || []).map((n) => `<span class="svc" style="--c:${svcColor(n)}">${esc(n)}</span>`).join('');
const svcMembers = (name) => (svcList().find((s) => s.name.toLowerCase() === name.toLowerCase()) || { members: [] }).members;
function svcPicker(boxSel, selected) {
  const box = $(boxSel);
  const draw = () => {
    const names = [...new Set([...svcList().map((s) => s.name), ...selected])];
    box.innerHTML = names.map((n) => `<button type="button" class="pick svc-pick${selected.includes(n) ? ' on' : ''}" style="--c:${svcColor(n)}" data-svc="${esc(n)}">${esc(n)}</button>`).join('')
      || '<span class="muted small">Aucun service : ajoute-les dans Paramètres → Services de la DSI.</span>';
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-svc]'); if (!b) return;
    const i = selected.indexOf(b.dataset.svc);
    if (i >= 0) selected.splice(i, 1); else selected.push(b.dataset.svc);
    draw();
  });
  draw();
}
const teamNames = () => [...new Set([...(S.settings?.colleagues || []), ...S.tasks.flatMap((t) => [t.assignee, ...(t.with_people || [])]).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'fr'));
const isOpen = (t) => t.status !== 'done';
const isLate = (t) => isOpen(t) && t.due_date && t.due_date < todayISO();
const isDueToday = (t) => isOpen(t) && t.due_date === todayISO();
const needsFollowUp = (t) => t.status === 'waiting' && t.follow_up && t.follow_up <= todayISO();
const sortByUrgency = (a, b) =>
  (a.due_date || '9999').localeCompare(b.due_date || '9999') || (a.due_time || '99:99').localeCompare(b.due_time || '99:99') || PRIO[a.priority].rank - PRIO[b.priority].rank;

function filteredTasks() {
  const { q, project, prio, who, svc } = S.filter;
  const needle = q.trim().toLowerCase();
  return S.tasks.filter((t) => {
    if (project === 'none' && t.project_id) return false;
    if (project && project !== 'none' && t.project_id !== Number(project)) return false;
    if (prio && t.priority !== prio) return false;
    const people = [t.assignee, ...(t.with_people || [])].filter(Boolean);
    if (who === '@me' && people.length) return false;
    if (who && who !== '@me' && !people.includes(who)) return false;
    if (svc) {
      const mem = svcMembers(svc).map((m) => m.toLowerCase());
      if (!(t.services || []).includes(svc) && !people.some((p) => mem.includes(p.toLowerCase()))) return false;
    }
    if (needle) {
      const hay = `${t.title} ${t.description} ${t.tags.join(' ')} ${t.waiting_for} ${t.assignee} ${(t.with_people || []).join(' ')}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

function taskCard(t, { compact = false } = {}) {
  const p = projById(t.project_id);
  const done = t.status === 'done';
  const clDone = t.checklist.filter((c) => c.done).length;
  const meta = [
    t.priority === 'urgent' || t.priority === 'high'
      ? `<span class="meta prio" style="--c:${PRIO[t.priority].color}">${ic('flag')}${PRIO[t.priority].label}</span>` : '',
    dueChip(t),
    t.repeat ? `<span class="meta" data-tip="${esc(REPEATS[t.repeat])} : la prochaine est recréée à la clôture">↻ ${esc(REPEATS[t.repeat].replace('Chaque ', '').replace('Toutes les ', ''))}</span>` : '',
    whoChip(t),
    (t.fields || []).length ? `<span class="meta" data-tip="${esc(t.fields.map((x) => x.label + ' : ' + x.value).join('\n'))}">${ic('report')}${t.fields.length}</span>` : '',
    t.checklist.length ? `<span class="meta${clDone === t.checklist.length ? ' ok' : ''}">${ic('check')}${clDone}/${t.checklist.length}</span>` : '',
    t.status === 'waiting' && (t.waiting_for || t.follow_up)
      ? `<span class="meta wait${needsFollowUp(t) ? ' late' : ''}">${ic('hourglass')}${esc(t.waiting_for)}${t.follow_up ? `${t.waiting_for ? ' · ' : ''}relance ${fmtShort(t.follow_up)}` : ''}</span>` : '',
    p && !compact ? `<span class="meta proj"><i class="pdot" style="--c:${p.color}"></i>${esc(p.name)}</span>` : '',
  ].join('');
  return `<div class="tcard${done ? ' done' : ''}" draggable="true" data-task="${t.id}" style="--p:${PRIO[t.priority].color}">
    <div class="tcard-title">${esc(t.title)}</div>
    ${t.tags.length ? `<div class="tags">${t.tags.map((x) => `<span class="tagchip">${esc(x)}</span>`).join('')}</div>` : ''}
    ${meta ? `<div class="tcard-meta">${meta}</div>` : ''}
  </div>`;
}

async function saveTask(id, patch, { silent = false } = {}) {
  // Mise à jour optimiste : l'interface réagit tout de suite
  const t = taskById(id);
  if (t) Object.assign(t, patch);
  render();
  try {
    const res = await api(`tasks/${id}`, { method: 'PUT', body: patch });
    Object.assign(taskById(id) || {}, res);
    if (res.spawned) toast('Tâche terminée : la prochaine occurrence est créée', 'ok');
    else if (!silent) toast('Tâche mise à jour', 'ok');
    await refresh();
  } catch (e) { fail(e); refresh(); }
}

/* ================================================================ Tâches : kanban */
function renderKanban() {
  const list = filteredTasks();
  $('#kanban').innerHTML = STATUSES.map((s) => {
    let items = list.filter((t) => t.status === s.id);
    let more = '';
    if (s.id === 'done') {
      items.sort((a, b) => (b.done_at || '').localeCompare(a.done_at || ''));
      if (!S.showAllDone && items.length > DONE_LIMIT) {
        more = `<button class="show-more" data-show-done>Afficher les ${items.length - DONE_LIMIT} autres</button>`;
        items = items.slice(0, DONE_LIMIT);
      }
    } else {
      items.sort((a, b) => a.position - b.position || a.id - b.id);
    }
    const count = list.filter((t) => t.status === s.id).length;
    return `<div class="kcol" data-status="${s.id}">
      <div class="kcol-head"><span class="dot" style="--c:${s.color}"></span>${s.label}<span class="count">${count}</span></div>
      <div class="kcol-body" data-status="${s.id}">
        ${items.map((t) => taskCard(t)).join('') || '<div class="kcol-empty">Glisse une tâche ici</div>'}
      </div>
      ${more}
      <form class="quick-add" data-status="${s.id}">
        <input name="title" placeholder="+ Ajouter une tâche" autocomplete="off" maxlength="300">
      </form>
    </div>`;
  }).join('');
}

function cardAfter(body, y) {
  return $$('.tcard:not(.dragging)', body).find((c) => {
    const r = c.getBoundingClientRect();
    return y < r.top + r.height / 2;
  });
}

function placeholder() {
  let ph = $('.drop-ph');
  if (!ph) { ph = document.createElement('div'); ph.className = 'drop-ph'; }
  return ph;
}

function bindTaskDnD() {
  const page = $('#page-taches');
  page.addEventListener('dragstart', (e) => {
    const c = e.target.closest('[data-task]');
    if (!c) return;
    S.drag = Number(c.dataset.task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', c.dataset.task);
    requestAnimationFrame(() => c.classList.add('dragging'));
  });
  page.addEventListener('dragend', () => {
    S.drag = null;
    $$('.dragging').forEach((x) => x.classList.remove('dragging'));
    $$('.drop-ph').forEach((x) => x.remove());
    $$('.over').forEach((x) => x.classList.remove('over'));
  });
  page.addEventListener('dragover', (e) => {
    if (S.drag == null) return;
    const body = e.target.closest('.kcol-body');
    const cell = e.target.closest('.cal-cell');
    if (!body && !cell) return;
    e.preventDefault();
    $$('.over').forEach((x) => x.classList.remove('over'));
    if (cell) { cell.classList.add('over'); return; }
    body.closest('.kcol').classList.add('over');
    const ph = placeholder();
    const after = cardAfter(body, e.clientY);
    $('.kcol-empty', body)?.remove();
    if (after) body.insertBefore(ph, after); else body.appendChild(ph);
  });
  page.addEventListener('drop', (e) => {
    if (S.drag == null) return;
    const id = S.drag;
    const cell = e.target.closest('.cal-cell');
    if (cell) {
      e.preventDefault();
      if (taskById(id).due_date !== cell.dataset.date) saveTask(id, { due_date: cell.dataset.date }, { silent: true });
      return;
    }
    const body = e.target.closest('.kcol-body');
    if (!body) return;
    e.preventDefault();
    const ph = $('.drop-ph');
    const sib = (el, dir) => { while (el && (!el.dataset.task || el.classList.contains('dragging'))) el = el[dir]; return el; };
    const prev = ph && sib(ph.previousElementSibling, 'previousElementSibling');
    const next = ph && sib(ph.nextElementSibling, 'nextElementSibling');
    const pp = prev && taskById(Number(prev.dataset.task)).position;
    const np = next && taskById(Number(next.dataset.task)).position;
    const position = prev && next ? (pp + np) / 2 : prev ? pp + 1 : next ? np - 1 : 1;
    const status = body.dataset.status;
    const t = taskById(id);
    if (t.status === status && t.position === position) return render();
    saveTask(id, { status, position }, { silent: true });
    if (status === 'done' && t.status !== 'done') toast('Bravo, tâche terminée', 'ok');
  });
}

/* ================================================================ Tâches : calendrier */
function renderCalendar() {
  const m = S.calMonth;
  const start = mondayOf(m);
  const today = todayISO();
  const list = filteredTasks();
  const noDue = list.filter((t) => isOpen(t) && !t.due_date).length;
  const cells = [...Array(42)].map((_, i) => {
    const d = addDays(start, i);
    const day = iso(d);
    const items = list.filter((t) => t.due_date === day)
      .sort((a, b) => (a.status === 'done') - (b.status === 'done') || (a.due_time || '99:99').localeCompare(b.due_time || '99:99') || PRIO[a.priority].rank - PRIO[b.priority].rank);
    const shown = items.slice(0, 4);
    const cls = [d.getMonth() !== m.getMonth() && 'out', day === today && 'today', !isWorkDay(d) && 'weekend'].filter(Boolean).join(' ');
    return `<div class="cal-cell ${cls}" data-date="${day}">
      <div class="cal-num">${d.getDate()}</div>
      ${shown.map((t) => `<div class="cal-task${t.status === 'done' ? ' done' : ''}${isLate(t) ? ' late' : ''}" draggable="true" data-task="${t.id}" style="--p:${PRIO[t.priority].color}" title="${esc(t.title)}">${t.due_time ? `<b>${t.due_time}</b> ` : ''}${esc(t.title)}</div>`).join('')}
      ${items.length > 4 ? `<div class="cal-more">+${items.length - 4}</div>` : ''}
    </div>`;
  }).join('');
  $('#calendar').innerHTML = `
    <div class="cal-head">
      <div class="seg">
        <button type="button" data-cal="-1" aria-label="Mois précédent">${ic('left')}</button>
        <button type="button" data-cal="0">Aujourd'hui</button>
        <button type="button" data-cal="1" aria-label="Mois suivant">${ic('right')}</button>
      </div>
      <h2>${cap(m.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</h2>
      <span class="muted">${noDue ? `${plural(noDue, 'tâche ouverte')} sans échéance` : ''}</span>
    </div>
    <div class="cal-grid">
      ${DAY_SHORT.map((d) => `<div class="cal-dow">${d}</div>`).join('')}
      ${cells}
    </div>
    <p class="hint" style="margin-top:10px">Clique sur un jour pour créer une tâche avec cette échéance, ou glisse une tâche vers un autre jour.</p>`;
}

function renderTasks() {
  const open = S.tasks.filter(isOpen).length;
  const late = S.tasks.filter(isLate).length;
  $('#taskSub').innerHTML = `${plural(open, 'tâche ouverte')}${late ? ` · <span class="neg">${late} en retard</span>` : ''}`;
  const sel = $('#filterProject');
  const cur = S.filter.project;
  sel.innerHTML = `<option value="">Tous les projets</option><option value="none">Sans projet</option>` +
    S.projects.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  sel.value = cur;
  const who = $('#filterWho');
  who.innerHTML = `<option value="">Toute l'équipe</option><option value="@me">Moi</option>${teamNames().map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}`;
  who.value = S.filter.who;
  const sv = $('#filterSvc');
  sv.innerHTML = `<option value="">Tous les services</option>${svcList().map((s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join('')}`;
  sv.hidden = !svcList().length;
  sv.value = S.filter.svc;
  if (sv.value !== S.filter.svc) { S.filter.svc = ''; sv.value = ''; }
  if (who.value !== S.filter.who) { S.filter.who = ''; who.value = ''; }
  $('#viewKanban').classList.toggle('on', S.taskView === 'kanban');
  $('#viewCal').classList.toggle('on', S.taskView === 'calendar');
  $('#kanban').hidden = S.taskView !== 'kanban';
  $('#calendar').hidden = S.taskView !== 'calendar';
  if (S.taskView === 'kanban') renderKanban(); else renderCalendar();
}

/* ================================================================ Tâches : formulaire */
function openTaskForm(task = null, defaults = {}) {
  const t = task ? structuredClone(task) : {
    title: '', description: '', status: 'todo', priority: 'normal', due_date: '',
    project_id: S.page === 'projets' ? S.projectId : (S.filter.project && S.filter.project !== 'none' ? Number(S.filter.project) : null),
    tags: [], checklist: [], waiting_for: '', follow_up: '',
    assignee: '', services: S.filter.svc ? [S.filter.svc] : [], with_people: S.filter.who && S.filter.who !== '@me' ? [S.filter.who] : [], due_time: '', repeat: '', ...defaults,
  };
  const checklist = t.checklist.map((c) => ({ ...c }));
  const fields = (t.fields || []).map((x) => ({ ...x }));
  const withList = [...(t.with_people || [])];
  const svcSel = [...(t.services || [])];
  const opt = (obj, cur) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${v.label || v}</option>`).join('');
  openModal(`
    <div class="modal-head">
      <h2>${task ? 'Modifier la tâche' : 'Nouvelle tâche'}</h2>
      ${task ? `<span class="muted small">Créée le ${fmtDateTime(task.created_at)}${task.done_at ? ` · terminée le ${fmtDateTime(task.done_at)}` : ''}</span>` : ''}
    </div>
    <form id="taskForm" class="wide">
      ${!task ? `<label>Partir d'un modèle<select id="tplPick"><option value="">— Aucun —</option>${allTemplates().map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>` : ''}
      <label>Titre<input name="title" required maxlength="300" value="${esc(t.title)}" placeholder="Ex. : Migrer les postes du service compta"></label>
      <div class="f-row"><label>Description<textarea name="description" rows="3" placeholder="Détails, liens, numéros de ticket…">${esc(t.description)}</textarea></label></div>
      <div class="f-row">
        <label>Statut<select name="status">${opt(Object.fromEntries(STATUSES.map((s) => [s.id, s])), t.status)}</select></label>
        <label>Priorité<select name="priority">${opt(PRIO, t.priority)}</select></label>
        <label>Échéance<input type="date" name="due_date" value="${esc(t.due_date || '')}"></label>
        <label>Heure (facultatif)<input type="time" name="due_time" value="${esc(t.due_time || '')}"></label>
        <label>Répétition<select name="repeat">${Object.entries(REPEATS).map(([k, l]) => `<option value="${k}" ${k === (t.repeat || '') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <div class="f-row">
        <label>Projet<select name="project_id"><option value="">Aucun</option>${S.projects.map((p) => `<option value="${p.id}" ${p.id === t.project_id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
        <label>Assignée à<input name="assignee" list="colleagueList" maxlength="80" autocomplete="off" value="${esc(t.assignee || '')}" placeholder="Moi (vide) ou un collègue"><datalist id="colleagueList">${teamNames().map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label>
        <label>Étiquettes<input name="tags" value="${esc(t.tags.join(', '))}" placeholder="intune, réseau, urgent…"></label>
      </div>
      <div class="with-box"><span class="lbl">Avec (fait ensemble, sans leur assigner)</span><div id="withPick" class="who-pick"></div>
        <input id="withNew" maxlength="80" placeholder="+ Ajouter une personne (Entrée)" autocomplete="off"></div>
      <div class="with-box"><span class="lbl">Services concernés</span><div id="svcPick" class="who-pick"></div></div>
      <div class="f-row waiting-box" id="waitBox">
        <label>En attente de<input name="waiting_for" maxlength="200" value="${esc(t.waiting_for)}" placeholder="Ex. : retour du fournisseur, validation N+1"></label>
        <label>Relancer le<input type="date" name="follow_up" value="${esc(t.follow_up || '')}"></label>
      </div>
      <div class="ticket-fields">
        <div class="checklist-head"><h4>Détails du ticket</h4><span class="muted small">CPU, RAM, IP… (champs libres)</span></div>
        <div id="fieldRows"></div>
        <div class="f-actions-l"><button type="button" class="btn ghost small" id="fieldAdd">+ Ajouter un champ</button><button type="button" class="btn ghost small" id="fieldCopy">Copier les détails</button></div>
      </div>
      <div class="checklist">
        <div class="checklist-head"><h4>Checklist</h4><span class="muted small" id="clCount"></span></div>
        <div id="clProgress"></div>
        <div id="clItems"></div>
        <input id="clNew" placeholder="+ Ajouter un élément (Entrée)" maxlength="300">
      </div>
      <div class="f-actions split">
        <div class="f-actions-l">${task ? `<button type="button" class="btn danger" id="delTask">${ic('trash')}Supprimer</button>` : ''}<button type="button" class="btn ghost" id="saveTpl" title="Garde le titre, la description, la priorité, les étiquettes et la checklist pour créer d'autres tâches identiques">Enregistrer comme modèle</button></div>
        <div class="f-actions-r">
          <button type="button" class="btn ghost" data-close>Annuler</button>
          <button type="submit" class="btn primary">Enregistrer</button>
        </div>
      </div>
    </form>`);
  const f = $('#taskForm');
  const updWait = () => { $('#waitBox').hidden = f.status.value !== 'waiting'; };
  f.status.addEventListener('change', updWait);
  updWait();

  const renderCl = () => {
    const done = checklist.filter((c) => c.done).length;
    $('#clCount').textContent = checklist.length ? `${done}/${checklist.length}` : '';
    $('#clProgress').innerHTML = checklist.length ? progressHTML(done / checklist.length) : '';
    $('#clItems').innerHTML = checklist.map((c, i) => `
      <div class="cl-item${c.done ? ' done' : ''}">
        <input type="checkbox" data-cl-check="${i}" ${c.done ? 'checked' : ''}>
        <input class="cl-text" data-cl-text="${i}" value="${esc(c.text)}" maxlength="300">
        <button type="button" class="icon-btn" data-cl-del="${i}" title="Retirer">${ic('x')}</button>
      </div>`).join('');
  };
  const renderWith = () => {
    const names = [...new Set([...teamNames(), ...withList])];
    $('#withPick').innerHTML = names.map((n) => `<button type="button" class="pick${withList.includes(n) ? ' on' : ''}" data-name="${esc(n)}">${avatar(n)}${esc(n)}</button>`).join('')
      || '<span class="muted small">Aucun collègue pour l\'instant : tape un nom ci-dessous.</span>';
  };
  const addWith = () => {
    const v = $('#withNew').value.trim();
    if (v && !withList.some((n) => n.toLowerCase() === v.toLowerCase())) withList.push(teamNames().find((n) => n.toLowerCase() === v.toLowerCase()) || v);
    $('#withNew').value = '';
    renderWith();
  };
  renderWith();
  svcPicker('#svcPick', svcSel);
  $('#withPick').addEventListener('click', (e) => {
    const b = e.target.closest('[data-name]');
    if (!b) return;
    const i = withList.indexOf(b.dataset.name);
    if (i >= 0) withList.splice(i, 1); else withList.push(b.dataset.name);
    renderWith();
  });
  $('#withNew').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addWith(); } });
  renderCl();
  $('#clItems').addEventListener('change', (e) => {
    const i = e.target.dataset.clCheck;
    if (i != null) { checklist[i].done = e.target.checked; renderCl(); }
  });
  $('#clItems').addEventListener('input', (e) => {
    const i = e.target.dataset.clText;
    if (i != null) checklist[i].text = e.target.value;
  });
  $('#clItems').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cl-del]');
    if (b) { checklist.splice(Number(b.dataset.clDel), 1); renderCl(); }
  });
  $('#clNew').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const v = e.target.value.trim();
    if (v) { checklist.push({ text: v, done: false }); e.target.value = ''; renderCl(); }
  });

  const renderFields = () => {
    $('#fieldRows').innerHTML = fields.map((x, i) => `<div class="field-row" data-i="${i}"><input data-f="label" value="${esc(x.label)}" placeholder="Champ" maxlength="60"><input data-f="value" value="${esc(x.value)}" placeholder="Valeur" maxlength="500"><button type="button" class="icon-btn" data-f-del title="Retirer ce champ">${ic('trash')}</button></div>`).join('');
  };
  renderFields();
  $('#fieldRows').addEventListener('input', (e) => {
    const row = e.target.closest('.field-row'); if (!row || !e.target.dataset.f) return;
    fields[Number(row.dataset.i)][e.target.dataset.f] = e.target.value;
  });
  $('#fieldRows').addEventListener('click', (e) => {
    const row = e.target.closest('.field-row');
    if (row && e.target.closest('[data-f-del]')) { fields.splice(Number(row.dataset.i), 1); renderFields(); }
  });
  $('#fieldAdd').addEventListener('click', () => { fields.push({ label: '', value: '' }); renderFields(); $$('#fieldRows [data-f=label]').pop()?.focus(); });
  $('#fieldCopy').addEventListener('click', () => {
    const txt = fields.filter((x) => x.label.trim()).map((x) => `${x.label.trim()} : ${x.value.trim()}`).join('\n');
    if (!txt) return toast('Aucun détail à copier', 'err');
    copyText(txt, 'Détails copiés');
  });

  $('#tplPick')?.addEventListener('change', (e) => {
    const tp = allTemplates().find((x) => x.id === e.target.value);
    if (!tp) return;
    f.title.value = tp.title || tp.name;
    f.description.value = tp.description || '';
    f.priority.value = tp.priority || 'normal';
    f.tags.value = (tp.tags || []).join(', ');
    checklist.splice(0, checklist.length, ...(tp.checklist || []).map((x) => ({ text: x, done: false })));
    fields.splice(0, fields.length, ...(tp.fields || []).map((x) => ({ ...x })));
    renderCl(); renderFields();
  });
  $('#saveTpl').addEventListener('click', async () => {
    const title = f.title.value.trim();
    if (!title) return toast('Donne d\'abord un titre à la tâche', 'err');
    const tpl = {
      id: `tpl-${Date.now()}`, name: title, title, description: f.description.value, priority: f.priority.value,
      tags: f.tags.value.split(',').map((x) => x.trim()).filter(Boolean),
      checklist: checklist.map((c) => c.text.trim()).filter(Boolean),
      fields: fields.filter((x) => x.label.trim()),
    };
    try {
      S.settings = await api('settings', { method: 'PUT', body: { task_templates: [...(S.settings.task_templates || []), tpl] } });
      toast(`Modèle « ${title} » enregistré`, 'ok');
    } catch (err) { fail(err); }
  });

  $('#delTask')?.addEventListener('click', async (e) => {
    if (!armed(e.currentTarget, 'Confirmer la suppression')) return;
    try {
      await api(`tasks/${task.id}`, { method: 'DELETE' });
      closeModal();
      toast('Tâche supprimée', 'ok');
      refresh();
    } catch (err) { fail(err); }
  });

  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const pending = $('#clNew').value.trim();
    if (pending) checklist.push({ text: pending, done: false });
    const pendingWith = $('#withNew').value.trim();
    if (pendingWith && !withList.some((n) => n.toLowerCase() === pendingWith.toLowerCase())) withList.push(pendingWith);
    const body = {
      title: f.title.value.trim(), description: f.description.value,
      status: f.status.value, priority: f.priority.value,
      due_date: f.due_date.value || null,
      project_id: f.project_id.value ? Number(f.project_id.value) : null,
      tags: f.tags.value.split(',').map((x) => x.trim()).filter(Boolean),
      checklist: checklist.filter((c) => c.text.trim()),
      waiting_for: f.waiting_for.value, follow_up: f.follow_up.value || null,
      assignee: f.assignee.value.trim(), with_people: withList, services: svcSel, fields: fields.filter((x) => x.label.trim()), due_time: f.due_time.value || null, repeat: f.repeat.value,
    };
    try {
      const fresh = [body.assignee, ...withList].filter((n) => n && !teamNames().some((x) => x.toLowerCase() === n.toLowerCase()));
      if (fresh.length) S.settings = await api('settings', { method: 'PUT', body: { colleagues: [...(S.settings.colleagues || []), ...fresh] } });
      if (task) await api(`tasks/${task.id}`, { method: 'PUT', body });
      else await api('tasks', { method: 'POST', body });
      closeModal();
      toast(task ? 'Tâche modifiée' : 'Tâche créée', 'ok');
      refresh();
    } catch (err) { fail(err); }
  });
}

/* ================================================================ Projets */
function projectProgress(p) {
  const c = p.counters || {};
  if (c.total > 0) return { ratio: (c.migres || 0) / c.total, label: `${c.migres || 0} / ${c.total} postes migrés` };
  if (p.tasks.total > 0) return { ratio: p.tasks.done / p.tasks.total, label: `${p.tasks.done} / ${p.tasks.total} tâches terminées` };
  return null;
}
const pct = (r) => `${Math.round(r * 100)} %`;
const statusChip = (s) => `<span class="pstatus st-${s}">${PROJECT_STATUS[s]}</span>`;

function projectCard(p, mini = false) {
  const pr = projectProgress(p);
  const open = p.tasks.total - p.tasks.done;
  return `<a class="card pcard${mini ? ' mini' : ''}" href="#/projets/${p.id}" style="--c:${p.color}">
    <div class="pcard-head"><i class="pdot big"></i><h3>${esc(p.name)}</h3>${statusChip(p.status)}</div>
    ${(p.services || []).length ? `<div class="svc-row">${svcChips(p.services)}</div>` : ''}
    ${!mini && p.description ? `<p class="muted clamp">${esc(p.description)}</p>` : ''}
    ${pr ? `<div class="pcard-progress"><div class="pp-label"><span>${pr.label}</span><b>${pct(pr.ratio)}</b></div>${progressHTML(pr.ratio, p.color)}</div>`
         : '<p class="muted small">Pas encore de suivi</p>'}
    <div class="pcard-foot">
      <span>${plural(open, 'tâche ouverte')}</span>
      ${p.tasks.waiting ? `<span class="warn-txt">${p.tasks.waiting} en attente</span>` : ''}
      ${p.tasks.overdue ? `<span class="neg">${p.tasks.overdue} en retard</span>` : ''}
      ${p.end_date ? `<span class="push">${ic('flag')}${fmtShort(p.end_date)}</span>` : ''}
    </div>
  </a>`;
}

function renderProjects() {
  const detail = S.projectId != null;
  $('#projectsList').hidden = detail;
  $('#projectDetail').hidden = !detail;
  if (detail) return renderProjectDetail();
  $('#projectsGrid').innerHTML = S.projects.length
    ? S.projects.map((p) => projectCard(p)).join('')
    : `<div class="empty-state card span-all">
        <div class="soon-icon big">${ic('folder')}</div>
        <h3>Aucun projet pour l'instant</h3>
        <p>Crée un projet pour suivre une migration (Windows 11, Intune, Exchange Online…), y rattacher des tâches et tenir un journal de bord.</p>
        <button class="btn primary" type="button" data-new-project>${ic('plus')}Créer mon premier projet</button>
      </div>`;
}

function renderProjectDetail() {
  const p = projById(S.projectId);
  const el = $('#projectDetail');
  if (!p) { el.innerHTML = '<p class="muted">Projet introuvable.</p>'; return; }
  const c = p.counters || {};
  const hasCounters = COUNTERS.some((k) => c[k.id] != null);
  const ex = p.excel || {};
  const excelReady = ex.path && ex.sheet && Object.keys(ex.cells || {}).length;
  const pr = projectProgress(p);
  const tasks = S.tasks.filter((t) => t.project_id === p.id);

  const tracking = hasCounters || excelReady ? `
      <div class="counter-grid">
        ${COUNTERS.map((k) => `<div class="counter"><span>${k.label}</span><b>${c[k.id] ?? '–'}</b></div>`).join('')}
      </div>
      ${c.total > 0 ? `<div class="pcard-progress"><div class="pp-label"><span>Avancement</span><b>${pct((c.migres || 0) / c.total)}</b></div>${progressHTML((c.migres || 0) / c.total, p.color)}</div>` : ''}
      <div class="sync-row">
        ${excelReady
          ? `<span class="muted small">${ic('excel')}${esc(ex.path.split(/[\\/]/).pop())} · feuille « ${esc(ex.sheet)} »${p.synced_at ? ` · synchronisé le ${fmtDateTime(p.synced_at)}` : ' · jamais synchronisé'}</span>
             <button class="btn ghost" type="button" id="syncBtn">${ic('sync')}Synchroniser</button>`
          : '<span class="muted small">Compteurs saisis à la main. Tu peux les relier à ton fichier Excel dans « Modifier ».</span>'}
      </div>`
    : `<p class="muted">Pas de suivi de postes pour ce projet. Clique sur « Modifier » pour saisir les compteurs ou les relier à ton fichier Excel de suivi.</p>`;

  const taskGroups = STATUSES.map((s) => {
    const items = tasks.filter((t) => t.status === s.id).sort(sortByUrgency);
    if (!items.length) return '';
    return `<div class="ptask-group"><div class="ptask-title"><span class="dot" style="--c:${s.color}"></span>${s.label}<span class="count">${items.length}</span></div>
      ${items.map((t) => taskLine(t)).join('')}</div>`;
  }).join('');

  el.innerHTML = `
    <header class="page-head">
      <div>
        <a class="back" href="#/projets">${ic('back')}Projets</a>
        <h1 class="ptitle"><i class="pdot big" style="--c:${p.color}"></i>${esc(p.name)} ${statusChip(p.status)}</h1>
        ${(p.services || []).length ? `<div class="svc-row">${svcChips(p.services)}</div>` : ''}
        ${p.description ? `<p class="sub pre">${esc(p.description)}</p>` : ''}
        ${p.start_date || p.end_date ? `<p class="sub small">${p.start_date ? `Début : ${fmtShort(p.start_date)}` : ''}${p.start_date && p.end_date ? ' · ' : ''}${p.end_date ? `Fin prévue : ${fmtShort(p.end_date)}` : ''}</p>` : ''}
      </div>
      <div class="actions">
        ${p.avancement && modOn('avancement') ? `<a class="btn ghost" href="#/projets/${p.id}/avancement">${ic('chart')}Avancement</a>` : ''}
        <button type="button" class="btn ghost" id="editProject">${ic('edit')}Modifier</button>
        <button type="button" class="btn primary" data-new-task>${ic('plus')}Tâche</button>
      </div>
    </header>
    <div class="g-detail">
      <div class="col">
        <div class="card"><div class="card-head"><h3>Suivi des postes</h3>${pr && !c.total ? `<span class="muted">${pr.label}</span>` : ''}</div>${tracking}</div>
        <div class="card">
          <div class="card-head"><h3>Tâches du projet</h3><span class="muted">${plural(tasks.filter(isOpen).length, 'ouverte')}</span></div>
          ${taskGroups || '<p class="muted">Aucune tâche rattachée.</p>'}
          <form class="quick-add inline" id="projQuickAdd"><input name="title" placeholder="+ Ajouter une tâche à ce projet" autocomplete="off" maxlength="300"></form>
        </div>
      </div>
      <div class="splitter" id="pdSplit" title="Glisse pour changer la largeur (double-clic : par défaut)"></div>
      <div class="col">
        <div class="card">
          <div class="card-head"><h3>Journal de bord</h3></div>
          <form id="logForm" class="log-form">
            <div class="f-row"><label>Date<input type="date" name="date" value="${todayISO()}"></label></div>
            <textarea name="text" rows="3" placeholder="Ce qui a été fait, décisions, points bloquants…" required></textarea>
            <div class="f-actions"><button class="btn primary" type="submit">${ic('plus')}Ajouter</button></div>
          </form>
          <div class="log-list">
            ${S.projectLog.map((l) => `<div class="log-item">
                <div class="log-date">${cap(fmtDay(parseISO(l.date), { weekday: 'short', day: 'numeric', month: 'short' }))}</div>
                <div class="log-text pre">${esc(l.text)}</div>
                <span class="log-btns"><button class="icon-btn" data-log-edit="${l.id}" title="Modifier">${ic('edit')}</button>
                <button class="icon-btn" data-log-del="${l.id}" title="Supprimer">${ic('trash')}</button></span>
              </div>`).join('') || '<p class="muted">Aucune note pour l\'instant.</p>'}
          </div>
        </div>
      </div>
    </div>`;
}

function taskLine(t, showProject = false) {
  const p = showProject && projById(t.project_id);
  return `<div class="tline${t.status === 'done' ? ' done' : ''}" data-task="${t.id}">
    <input type="checkbox" class="tcheck" data-toggle="${t.id}" ${t.status === 'done' ? 'checked' : ''} title="Marquer comme fait">
    <span class="tline-title" style="--p:${PRIO[t.priority].color}">${esc(t.title)}</span>
    <span class="tline-meta">
      ${t.status === 'waiting' && t.waiting_for ? `<span class="meta wait${needsFollowUp(t) ? ' late' : ''}">${ic('hourglass')}${esc(t.waiting_for)}</span>` : ''}
      ${t.status === 'waiting' && t.follow_up ? `<span class="meta${needsFollowUp(t) ? ' late' : ''}">relance ${fmtShort(t.follow_up)}</span>` : ''}
      ${dueChip(t)}
      ${whoChip(t)}
      ${p ? `<span class="meta proj"><i class="pdot" style="--c:${p.color}"></i>${esc(p.name)}</span>` : ''}
    </span>
  </div>`;
}

function openProjectForm(p = null) {
  const v = p ? structuredClone(p) : { name: '', description: '', color: PROJECT_COLORS[S.projects.length % PROJECT_COLORS.length], status: 'active', start_date: '', end_date: '', counters: {}, excel: { path: '', sheet: '', rdv_sheet: '', cells: {} } };
  const ex = v.excel || { cells: {} };
  openModal(`
    <div class="modal-head"><h2>${p ? 'Modifier le projet' : 'Nouveau projet'}</h2></div>
    <form id="projectForm" class="wide">
      <label>Nom<input name="name" required maxlength="120" value="${esc(v.name)}" placeholder="Ex. : Migration Windows 11"></label>
      <div class="f-row"><label>Description<textarea name="description" rows="2" placeholder="Objectif, périmètre, contacts…">${esc(v.description)}</textarea></label></div>
      <div class="f-row">
        <label>Statut<select name="status">${Object.entries(PROJECT_STATUS).map(([k, l]) => `<option value="${k}" ${k === v.status ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Début<input type="date" name="start_date" value="${esc(v.start_date || '')}"></label>
        <label>Fin prévue<input type="date" name="end_date" value="${esc(v.end_date || '')}"></label>
      </div>
      <h4>Couleur</h4>
      <div class="swatches">${PROJECT_COLORS.map((c) => `<label><input type="radio" name="color" value="${c}" ${c === v.color ? 'checked' : ''}><span style="--c:${c}"></span></label>`).join('')}</div>

      <div class="with-box"><span class="lbl">Services concernés</span><div id="svcPick" class="who-pick"></div></div>
      <details class="fold" ${Object.keys(v.counters || {}).length ? 'open' : ''}>
        <summary>Suivi des postes <span class="muted">(optionnel)</span></summary>
        <div class="f-row">${COUNTERS.map((k) => `<label>${k.label}<input type="number" min="0" name="c_${k.id}" value="${v.counters?.[k.id] ?? ''}"></label>`).join('')}</div>
      </details>

      <details class="fold" ${ex.path ? 'open' : ''}>
        <summary>Lien avec ton fichier Excel <span class="muted">(optionnel)</span></summary>
        <p class="hint">Le bouton « Synchroniser » lit ces cellules dans ton classeur (.xlsx ou .xlsm) et met à jour les compteurs. Le fichier n'est jamais modifié et peut rester ouvert par un collègue. Astuce : Maj + clic droit sur le fichier, puis « Copier en tant que chemin d'accès ».</p>
        <label>Chemin du fichier<input name="x_path" value="${esc(ex.path || '')}" placeholder="\\\\serveur\\partage\\Informatique\\Avancement.xlsm"></label>
        <div class="f-row"><label>Nom de la feuille des compteurs<input name="x_sheet" value="${esc(ex.sheet || '')}" placeholder="Avancement"></label><label>Feuille du calendrier des RDV (si différente)<input name="x_rdv" value="${esc(ex.rdv_sheet || '')}" placeholder="Même feuille par défaut"></label></div>
        <div class="f-row">${COUNTERS.map((k) => `<label>Cellule « ${k.label} »<input name="x_${k.id}" value="${esc(ex.cells?.[k.id] || '')}" placeholder="ex. B4" maxlength="10"></label>`).join('')}</div>
      </details>

      <div class="f-actions split">
        <div>${p ? `<button type="button" class="btn danger" id="delProject">${ic('trash')}Supprimer</button>` : ''}</div>
        <div class="f-actions-r">
          <button type="button" class="btn ghost" data-close>Annuler</button>
          <button type="submit" class="btn primary">Enregistrer</button>
        </div>
      </div>
    </form>`);
  const f = $('#projectForm');
  $('#delProject')?.addEventListener('click', async (e) => {
    if (!armed(e.currentTarget, 'Confirmer (les tâches sont gardées)')) return;
    try {
      await api(`projects/${p.id}`, { method: 'DELETE' });
      closeModal();
      toast('Projet supprimé', 'ok');
      location.hash = '#/projets';
      refresh();
    } catch (err) { fail(err); }
  });
  const svcSel = [...(v.services || [])];
  svcPicker('#svcPick', svcSel);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const counters = {}, cells = {};
    COUNTERS.forEach((k) => {
      if (f[`c_${k.id}`].value !== '') counters[k.id] = Number(f[`c_${k.id}`].value);
      if (f[`x_${k.id}`].value.trim()) cells[k.id] = f[`x_${k.id}`].value.trim();
    });
    const body = {
      name: f.name.value, description: f.description.value, status: f.status.value,
      color: f.color.value, start_date: f.start_date.value || null, end_date: f.end_date.value || null,
      services: svcSel, counters, excel: { path: f.x_path.value.trim(), sheet: f.x_sheet.value.trim(), rdv_sheet: f.x_rdv.value.trim(), cells },
    };
    try {
      const res = p ? await api(`projects/${p.id}`, { method: 'PUT', body }) : await api('projects', { method: 'POST', body });
      closeModal();
      toast(p ? 'Projet modifié' : 'Projet créé', 'ok');
      if (!p) location.hash = `#/projets/${res.id}`;
      refresh();
    } catch (err) { fail(err); }
  });
}

/* ================================================================ Accueil */
function renderHome() {
  const h = new Date().getHours();
  $('#greet').textContent = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  $('#todayLabel').textContent = cap(fmtDay(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));

  const total = sumMin(S.cur);
  const target = S.settings.weekly_target * 60;
  const wk = $('#homeWeek');
  wk.className = 'card home-week';
  wk.innerHTML = `<h3>Cette semaine</h3>
    <div class="big-num">${fmtH(total)} <small>/ ${fmtH(target)}</small></div>
    ${progressHTML(total / target)}
    <div class="chart compact">${chartHTML(mondayOf(new Date()), S.cur, true)}</div>`;

  renderRdv();

  const urgent = S.tasks.filter((t) => isLate(t) || isDueToday(t)).sort(sortByUrgency);
  const doing = S.tasks.filter((t) => t.status === 'doing' && !urgent.includes(t)).sort(sortByUrgency);
  const todayList = [...urgent, ...doing].slice(0, 7);
  $('#homeToday').innerHTML = `
    <div class="card-head"><h3>À traiter</h3><a class="link" href="#/taches">Toutes les tâches</a></div>
    ${urgent.length ? `<p class="small ${S.tasks.some(isLate) ? 'neg' : 'muted'}">${S.tasks.filter(isLate).length ? `${S.tasks.filter(isLate).length} en retard · ` : ''}${S.tasks.filter(isDueToday).length} pour aujourd'hui</p>` : ''}
    ${todayList.map((t) => taskLine(t, true)).join('') || '<div class="empty-mini">Rien d\'urgent. Les tâches en retard, du jour et en cours apparaîtront ici.</div>'}`;

  const waiting = S.tasks.filter((t) => t.status === 'waiting')
    .sort((a, b) => (a.follow_up || '9999').localeCompare(b.follow_up || '9999'));
  const due = waiting.filter(needsFollowUp).length;
  $('#homeFollow').innerHTML = `
    <div class="card-head"><h3>Relances</h3>${due ? `<span class="badge warn">${due} à relancer</span>` : ''}</div>
    ${waiting.slice(0, 7).map((t) => taskLine(t, true)).join('') || '<div class="empty-mini">Aucune tâche en attente. Mets une tâche « En attente » avec une date de relance pour la voir ici.</div>'}`;

  const active = S.projects.filter((p) => p.status === 'active');
  $('#homeProjects').innerHTML = `
    <div class="card-head"><h3>Projets actifs</h3><a class="link" href="#/projets">Tous les projets</a></div>
    ${active.length ? `<div class="projects-grid mini">${active.map((p) => projectCard(p, true)).join('')}</div>`
      : `<div class="empty-mini">Aucun projet actif. <a class="link" href="#/projets">Créer un projet</a></div>`}`;
}

/* ================================================================ RDV du jour (fichier Avancement) */
function rdvRows(items) {
  return `<div class="rdv-table">
    <div class="rdv-row head"><span>Heure</span><span>Personne</span><span>Poste</span><span>Service</span><span>Type</span></div>
    ${items.map((i) => `<div class="rdv-row"><span class="rdv-time">${esc(i.time) || '–'}</span><span>${esc(i.person)}</span><span class="mono">${pingDot(i.pc)}${esc(i.pc)}</span><span>${esc(i.service)}</span><span>${i.type ? `<span class="chip" style="--c:var(--accent)">${esc(i.type)}</span>` : ''}</span></div>`).join('')}
  </div>`;
}

function renderRdv() {
  const el = $('#homeRdv');
  if (!el) return;
  const head = (right = '') => `<div class="card-head"><h3>Interventions</h3><span class="rdv-actions">${right}<button class="icon-btn${S.rdvLoading ? ' spinning' : ''}" id="rdvRefresh" title="Relire le fichier">${ic('sync')}</button></span></div>`;
  const r = S.rdv;
  if (S.rdvError) {
    el.innerHTML = `${head()}<div class="empty-mini">${esc(S.rdvError)}</div>`;
    return;
  }
  if (!r) { el.innerHTML = `${head()}<div class="empty-mini">Lecture du fichier…</div>`; return; }
  if (!r.configured) {
    el.innerHTML = `<div class="card-head"><h3>Interventions</h3></div><div class="empty-mini">Relie un fichier Excel d'avancement à un projet (bouton « Modifier » du projet) pour voir ici les RDV du jour. <a class="link" href="#/projets">Ouvrir les projets</a></div>`;
    return;
  }
  const nextLabel = cap(fmtDay(parseISO(r.next_date), { weekday: 'long' }));
  const isTomorrow = r.next_date === iso(addDays(new Date(), 1));
  const allRdv = [...r.items_today, ...r.items_next];
  el.innerHTML = `${head(`${pingSummary(allRdv)}<button type="button" class="btn ghost small" data-ping-btn data-ping-scope="home">${ic('sync')}Vérifier les PC</button><button type="button" class="btn ghost small" data-pc-list>Liste…</button><span class="muted small">${esc(r.file)} · lu à ${r.read_at.slice(11, 16)}</span>`)}
    <div class="rdv-block"><div class="rdv-title">Aujourd'hui <span class="count">${r.items_today.length}</span></div>
      ${r.items_today.length ? rdvRows(r.items_today) : '<div class="empty-mini">Aucune intervention aujourd\'hui.</div>'}</div>
    <div class="rdv-block"><div class="rdv-title">${isTomorrow ? 'Demain' : nextLabel} <span class="count">${r.items_next.length}</span></div>
      ${r.items_next.length ? rdvRows(r.items_next) : '<div class="empty-mini">Rien de prévu.</div>'}</div>
    ${r.upcoming ? `<p class="muted small">${plural(r.upcoming, 'autre RDV planifié')} après.</p>` : ''}`;
}

/* ================================================================ Agenda (Outlook / .ics) et Obsidian */
async function loadAgenda({ force = false } = {}) {
  if (S.settings?.agenda_source === 'off' || !S.settings) { S.agenda = null; return renderAgenda(); }
  if (S.agendaLoading || (!force && Date.now() - (S.agendaAt || 0) < 60000)) return;
  S.agendaLoading = true;
  try { S.agenda = await api('agenda?days=7'); S.agendaError = ''; } catch (e) { S.agendaError = e.msg || e.message; }
  S.agendaLoading = false; S.agendaAt = Date.now();
  if (S.page === 'accueil') renderAgenda();
}
function renderAgenda() {
  const el = $('#homeAgenda'); if (!el) return;
  const on = S.settings?.agenda_source && S.settings.agenda_source !== 'off';
  el.hidden = !on;
  if (!on) return;
  const head = `<div class="card-head"><h3>Agenda</h3><button type="button" class="btn ghost small" data-agenda-refresh>${ic('sync')}Actualiser</button></div>`;
  if (S.agendaError) { el.innerHTML = `${head}<p class="neg">${esc(S.agendaError)}</p>`; return; }
  if (!S.agenda) { el.innerHTML = `${head}<p class="muted">Chargement…</p>`; return; }
  const byDay = {};
  S.agenda.events.forEach((e) => { (byDay[e.start.slice(0, 10)] ||= []).push(e); });
  const days = Object.keys(byDay).sort();
  el.innerHTML = head + (days.length ? days.map((d) => `<div class="ag-day"><b>${d === todayISO() ? 'Aujourd\'hui' : esc(cap(fmtDay(parseISO(d), { weekday: 'long', day: 'numeric', month: 'short' })))}</b>
      ${byDay[d].map((e) => `<div class="ag-ev"><span class="mono">${e.allday ? 'Journée' : esc(e.start.slice(11))}${!e.allday && e.end.slice(11) !== e.start.slice(11) ? '–' + esc(e.end.slice(11)) : ''}</span><span>${esc(e.title)}${e.location ? ` <span class="muted small">· ${esc(e.location)}</span>` : ''}</span></div>`).join('')}</div>`).join('')
    : '<p class="muted">Aucun rendez-vous dans les 7 prochains jours.</p>');
}
async function agendaTest(b) {
  const f = $('#settingsForm'), out = $('#agendaTestRes');
  out.textContent = 'Test en cours…'; b.disabled = true;
  try {
    S.settings = await api('settings', { method: 'PUT', body: { agenda_source: f.agenda_source.value, ics_path: f.ics_path.value } });
    S.agendaAt = 0;
    const r = await api('agenda?days=7');
    out.textContent = r.source === 'off' ? 'Agenda désactivé.' : `OK : ${r.events.length} rendez-vous dans les 7 prochains jours.`;
  } catch (e) { out.textContent = e.msg || e.message; }
  b.disabled = false;
}
async function obsExport(btn, out) {
  if (btn) btn.disabled = true;
  try {
    if (out) S.settings = await api('settings', { method: 'PUT', body: { obsidian_path: $('#settingsForm').obsidian_path.value } });
    const r = await api('obsidian/export', { method: 'POST', body: {} });
    const msg = `${r.files} fichiers écrits dans ${r.folder}`;
    if (out) out.textContent = msg;
    toast(msg, 'ok');
  } catch (e) { if (out) out.textContent = ''; fail(e); }
  if (btn) btn.disabled = false;
}

async function loadRdv({ force = false } = {}) {
  if (S.rdvLoading || (!force && Date.now() - S.rdvAt < 60000)) return;
  S.rdvLoading = true;
  try {
    S.rdv = await api('rdv');
    S.rdvError = '';
  } catch (e) {
    S.rdvError = e.message;
  } finally {
    S.rdvLoading = false;
    S.rdvAt = Date.now();
    if (S.page === 'accueil') renderRdv();
  }
}

/* ================================================================ Heures */
function renderHours() {
  const ws = S.weekStart, we = addDays(ws, 6);
  const isCurrent = iso(ws) === iso(mondayOf(new Date()));
  $('#weekLabel').textContent = `Semaine ${isoWeek(ws)} · du ${fmtDay(ws, { day: 'numeric', month: 'long' })} au ${fmtDay(we, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  $('#thisWeek').classList.toggle('on', isCurrent);

  const daily = S.settings.daily_target * 60;
  const weekly = S.settings.weekly_target * 60;
  const todayMin = sumMin(byDate(S.cur, todayISO()));
  const weekMin = sumMin(S.week);
  const balance = weekMin - expectedToDate(ws);
  const rest = weekly - weekMin;

  $('#statToday').innerHTML = statHTML("Aujourd'hui", fmtH(todayMin), `/ ${fmtH(daily)}`,
    todayMin >= daily ? 'Objectif du jour atteint' : `Encore ${fmtH(daily - todayMin)}`, todayMin / daily);
  $('#statWeek').innerHTML = statHTML(isCurrent ? 'Cette semaine' : `Semaine ${isoWeek(ws)}`, fmtH(weekMin), `/ ${fmtH(weekly)}`,
    rest > 0 ? `Reste ${fmtH(rest)}` : `${fmtH(-rest)} au-delà de l'objectif`, weekMin / weekly);
  $('#statBalance').innerHTML = statHTML('Solde à date',
    `<span class="${balance >= 0 ? 'pos' : 'neg'}">${balance >= 0 ? '+' : ''}${fmtH(balance)}</span>`, '',
    `Attendu : ${fmtH(expectedToDate(ws))}`, null);

  const mid = addDays(ws, 3);
  $('#monthTotal').textContent = `${cap(fmtDay(mid, { month: 'long' }))} : ${fmtH(sumMin(S.month))}`;
  $('#chart').innerHTML = chartHTML(ws, S.week);

  const used = new Set(S.week.map((e) => e.type));
  $('#legend').innerHTML = Object.entries(TYPES).filter(([k]) => used.has(k) || k === 'travail')
    .map(([, t]) => `<span><i style="--c:${t.color}"></i>${t.label}</span>`).join('') +
    `<span><i class="tl"></i>Objectif journalier</span>`;

  renderDays();
}

function renderDays() {
  const today = todayISO();
  const html = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(S.weekStart, i);
    const day = iso(d);
    const list = byDate(S.week, day);
    if (!list.length && !isWorkDay(d)) continue;
    const rows = list.map((e) => {
      const live = S.timer.running && S.timer.entry.id === e.id;
      const times = e.start
        ? `${e.start} → ${e.end || (live ? '<span class="pulse"></span>en cours' : '…')}`
        : `<span class="muted">${PORTIONS[e.portion || '']}</span>`;
      return `<div class="row${live ? ' live' : ''}" data-id="${e.id}">
        <span class="chip" style="--c:${TYPES[e.type].color}">${TYPES[e.type].label}</span>
        <span class="times">${times}</span>
        <span class="pause" title="${e.lunch_start ? `Midi ${e.lunch_start}–${e.lunch_end} + pauses courtes ${e.breaks_min} min` : ''}">${e.type === 'ecole' ? '= objectif' : e.pause_min ? `pause ${e.pause_min} min` : ''}</span>
        <span class="note" title="${esc(e.note)}">${esc(e.note)}</span>
        <span class="dur">${fmtH(entryMinutes(e))}</span>
        <span class="row-tools">
          <button class="icon-btn" data-act="edit" title="Modifier">${ic('edit')}</button>
          <button class="icon-btn" data-act="del" title="Supprimer">${ic('trash')}</button>
        </span>
      </div>`;
    }).join('');
    html.push(`<div class="card day${day === today ? ' today' : ''}" data-date="${day}">
      <div class="day-head">
        <div class="day-title">${cap(fmtDay(d))}${day === today ? '<span class="badge">Aujourd\'hui</span>' : ''}</div>
        <div class="day-tools">
          <span class="day-total">${list.length ? fmtH(sumMin(list)) : ''}</span>
          <button class="icon-btn" data-act="mark" title="Marquer la journée comme… (CP, RTT, école…)">${ic('flag')}</button>
          <button class="icon-btn" data-act="template" title="Remplir avec la journée type">${ic('template')}</button>
          <button class="icon-btn" data-act="add" title="Ajouter une entrée">${ic('plus')}</button>
        </div>
      </div>
      ${list.length ? `<div class="rows">${rows}</div>` : '<div class="day-empty">Aucune entrée</div>'}
    </div>`);
  }
  $('#days').innerHTML = html.join('');
}

function typeHint(type, hasTimes) {
  const h = fmtH(S.settings.daily_target * 60);
  if (type === 'ecole') return `L'école compte toujours ${h} (objectif journalier), quelles que soient les heures saisies : elle ne génère jamais d'heures supp.`;
  if (type === 'recup') return "Une journée de récup compte 0 h : elle consomme ton solde d'heures.";
  if (CREDITED.includes(type) && !hasTimes) return `Sans horaires, ce type compte pour ${h} (objectif journalier), ou la moitié pour une demi-journée.`;
  if (CREDITED.includes(type)) return 'Laisse les horaires vides pour compter une journée complète.';
  return '';
}

const lunchDefault = () => { const sch = S.settings.schedule; return sch.length >= 2 ? [sch[0][1], sch[1][0]] : null; };
const addMin = (hm, m) => { const t = (toMin(hm) + m + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };

function openEntryForm(entry = null, defaults = {}) {
  const e = entry || { date: todayISO(), type: 'travail', start: '', end: '', pause_min: 0, note: '', lunch_start: null, lunch_end: null, breaks_min: 0, portion: '', ...defaults };
  const legacy = entry && !entry.lunch_start && !entry.breaks_min && entry.pause_min > 0; // ancienne pause saisie en minutes
  const lunchDef = lunchDefault();
  const options = Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${k === e.type ? 'selected' : ''}>${t.label}</option>`).join('');
  openModal(`
    <div class="modal-head"><h2>${entry ? "Modifier l'entrée" : 'Nouvelle entrée'}</h2></div>
    <form id="entryForm">
      <div class="f-row">
        <label>Date<input type="date" name="date" value="${esc(e.date)}" required></label>
        <label>Type<select name="type">${options}</select></label>
        <label id="portionBox">Durée<select name="portion">${Object.entries(PORTIONS).map(([k, l]) => `<option value="${k}" ${k === (e.portion || '') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <div class="f-row">
        <label>Début<input type="time" name="start" value="${esc(e.start || '')}"></label>
        <label>Fin<input type="time" name="end" value="${esc(e.end || '')}"></label>
        <label>Pauses courtes (min)<input type="number" name="breaks_min" min="0" max="600" step="5" value="${entry ? (legacy ? entry.pause_min : (entry.breaks_min || 0)) : S.settings.short_breaks_min}"></label>
      </div>
      <div class="lunch-box">
        <span class="lbl">Pause du midi</span>
        <div class="lunch-row">
          <input type="time" name="lunch_start" value="${esc(e.lunch_start || '')}" aria-label="Début de la pause du midi">
          <span>→</span>
          <input type="time" name="lunch_end" value="${esc(e.lunch_end || '')}" aria-label="Fin de la pause du midi">
          <span class="quick">
            ${[30, 45, 60, 90].map((m) => `<button type="button" data-lunch="${m}">${m >= 60 ? `${m / 60 === 1 ? '1 h' : '1 h 30'}` : `${m} min`}</button>`).join('')}
            <button type="button" data-lunch="0">Aucune</button>
          </span>
        </div>
      </div>
      <div class="f-row"><label>Note<textarea name="note" rows="2" placeholder="Ex. : intervention sur site, réunion migration…">${esc(e.note)}</textarea></label></div>
      <p class="sum" id="entrySum"></p>
      <p class="hint" id="typeHint" style="margin-top:6px"></p>
      <div class="f-actions">
        <button type="button" class="btn ghost" data-close>Annuler</button>
        <button type="submit" class="btn primary">Enregistrer</button>
      </div>
    </form>`);
  const f = $('#entryForm');
  let touched = !!entry; // l'ajustement automatique ne s'applique qu'aux nouvelles entrées
  const read = () => {
    const hasSpan = f.start.value && f.end.value;
    const lunchOn = hasSpan && f.lunch_start.value && f.lunch_end.value;
    return {
      date: f.date.value, type: f.type.value, start: f.start.value || null, end: f.end.value || null,
      lunch_start: lunchOn ? f.lunch_start.value : null, lunch_end: lunchOn ? f.lunch_end.value : null,
      breaks_min: Number(f.breaks_min.value || 0), portion: CREDITED.includes(f.type.value) || f.type.value === 'recup' ? f.portion.value : '', note: f.note.value.trim(),
    };
  };
  const auto = () => {
    if (touched) return;
    const s = f.start.value, en = f.end.value;
    if (lunchDef && s && en && toMin(s) <= toMin(lunchDef[0]) && toMin(en) >= toMin(lunchDef[1])) {
      [f.lunch_start.value, f.lunch_end.value] = lunchDef;
    } else { f.lunch_start.value = ''; f.lunch_end.value = ''; }
    let span = s && en ? toMin(en) - toMin(s) : null;
    if (span !== null && span < 0) span += 1440;
    const full = S.settings.short_breaks_min;
    f.breaks_min.value = span === null || span >= 360 ? full : span >= 180 ? Math.round(full / 2) : 0;
  };
  const upd = () => {
    const b = read();
    const lunch = b.lunch_start ? toMin(b.lunch_end) - toMin(b.lunch_start) : 0;
    const pause = Math.max(0, lunch) + b.breaks_min;
    $('#portionBox').hidden = !(CREDITED.includes(b.type) || b.type === 'recup');
    const m = entryMinutes({ ...b, pause_min: pause, id: -1 });
    let txt = '';
    if (b.start && b.end) txt = `Pause totale : ${pause} min (midi ${Math.max(0, lunch)} + pauses courtes ${b.breaks_min}) · Temps compté : ${fmtH(m)}`;
    else if (CREDITED.includes(b.type) || b.type === 'recup') txt = `Temps compté : ${fmtH(m)}`;
    $('#entrySum').textContent = txt;
    $('#typeHint').textContent = typeHint(b.type, !!b.start);
  };
  f.addEventListener('input', (ev) => {
    if (['lunch_start', 'lunch_end', 'breaks_min'].includes(ev.target.name)) touched = true;
    else if (['start', 'end', 'type'].includes(ev.target.name)) auto();
    upd();
  });
  f.addEventListener('click', (ev) => {
    const q = ev.target.closest('[data-lunch]');
    if (!q) return;
    touched = true;
    const m = Number(q.dataset.lunch);
    if (!m) { f.lunch_start.value = ''; f.lunch_end.value = ''; } else {
      const st = f.lunch_start.value || (lunchDef ? lunchDef[0] : '12:30');
      f.lunch_start.value = st;
      f.lunch_end.value = addMin(st, m);
    }
    upd();
  });
  auto();
  upd();
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const body = read();
    if (body.end && !body.start) return toast('Indique une heure de début', 'err');
    if (!!f.lunch_start.value !== !!f.lunch_end.value) return toast('Indique le début et la fin de la pause du midi', 'err');
    if (body.lunch_start && (toMin(body.lunch_start) < toMin(body.start) || toMin(body.lunch_end) > toMin(body.end))) {
      return toast('La pause du midi doit tenir entre le début et la fin de la journée', 'err');
    }
    try {
      if (entry) await api(`entries/${entry.id}`, { method: 'PUT', body });
      else await api('entries', { method: 'POST', body });
      closeModal();
      toast(entry ? 'Entrée modifiée' : 'Entrée ajoutée', 'ok');
      await refresh();
    } catch (err) { fail(err); }
  });
}

function openMarkDay(day) {
  const kinds = ['conge', 'rtt', 'ecole', 'formation', 'maladie', 'ferie', 'recup'];
  openModal(`
    <div class="modal-head"><h2>Marquer la journée</h2><span class="muted small">${esc(cap(fmtDay(parseISO(day))))}</span></div>
    <form id="markForm">
      <div class="f-row">
        <label>Comme…<select name="type">${kinds.map((k) => `<option value="${k}">${TYPES[k].label}</option>`).join('')}</select></label>
        <label>Durée<select name="portion">${Object.entries(PORTIONS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      </div>
      <p class="hint" id="markHint"></p>
      <div class="f-actions">
        <button type="button" class="btn ghost" data-close>Annuler</button>
        <button type="submit" class="btn primary">Marquer</button>
      </div>
    </form>`);
  const f = $('#markForm');
  const upd = () => {
    const m = entryMinutes({ type: f.type.value, portion: f.portion.value, start: null });
    $('#markHint').textContent = f.type.value === 'recup' ? "Une récup compte 0 h : elle consomme ton solde d'heures." : `Comptera ${fmtH(m)}${f.type.value === 'ecole' ? ' (l\'école ne génère pas d\'heures supp)' : ''}.`;
  };
  f.addEventListener('input', upd);
  upd();
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    try {
      await api('entries', { method: 'POST', body: { date: day, type: f.type.value, portion: f.portion.value, start: null, end: null, pause_min: 0, note: '' } });
      closeModal();
      toast('Journée marquée', 'ok');
      await refresh();
    } catch (err) { fail(err); }
  });
}

function openExport() {
  const mid = addDays(S.weekStart, 3);
  const from = iso(new Date(mid.getFullYear(), mid.getMonth(), 1));
  const to = iso(new Date(mid.getFullYear(), mid.getMonth() + 1, 0));
  openModal(`
    <div class="modal-head"><h2>Exporter les heures</h2></div>
    <p class="hint">Fichier CSV lisible directement dans Excel.</p>
    <form id="exportForm">
      <div class="f-row">
        <label>Du<input type="date" name="from" value="${from}" required></label>
        <label>Au<input type="date" name="to" value="${to}" required></label>
      </div>
      <div class="f-actions">
        <button type="button" class="btn ghost" data-close>Annuler</button>
        <button type="submit" class="btn primary">${ic('download')}Télécharger</button>
      </div>
    </form>`);
  $('#exportForm').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.target;
    if (f.from.value > f.to.value) return toast('La date de début doit précéder la date de fin', 'err');
    window.location.href = `/api/export.csv?from=${f.from.value}&to=${f.to.value}`;
    closeModal();
  });
}

async function applyTemplate(day) {
  if (byDate(S.week, day).length) return toast('Cette journée contient déjà des entrées', 'err');
  const sch = S.settings.schedule;
  if (!sch.length) return toast('Renseigne ta journée type dans les paramètres', 'err');
  const lunch = lunchDefault();
  try {
    await api('entries', { method: 'POST', body: {
      date: day, type: 'travail', start: sch[0][0], end: sch[sch.length - 1][1],
      lunch_start: lunch ? lunch[0] : null, lunch_end: lunch ? lunch[1] : null,
      breaks_min: S.settings.short_breaks_min, note: '',
    } });
    toast('Journée type ajoutée', 'ok');
    await refresh();
  } catch (e) { fail(e); }
}

/* ================================================================ Rapport hebdo */
function buildReport() {
  const ws = S.weekStart, we = addDays(ws, 6);
  const from = iso(ws), to = iso(we);
  const lines = [];
  lines.push(`Rapport — semaine ${isoWeek(ws)} (du ${fmtDay(ws, { day: 'numeric', month: 'long' })} au ${fmtDay(we, { day: 'numeric', month: 'long', year: 'numeric' })})`);
  lines.push('');
  const weekMin = sumMin(S.week);
  const bal = weekMin - expectedToDate(ws);
  lines.push(`HEURES : ${fmtH(weekMin)} / ${fmtH(S.settings.weekly_target * 60)} (solde à date : ${bal >= 0 ? '+' : ''}${fmtH(bal)})`);
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i);
    const list = byDate(S.week, iso(d));
    if (!list.length) continue;
    const types = [...new Set(list.map((e) => TYPES[e.type].label))].join(', ');
    lines.push(`  - ${cap(fmtDay(d, { weekday: 'long', day: 'numeric' }))} : ${fmtH(sumMin(list))} (${types})`);
  }
  const pname = (t) => { const p = projById(t.project_id); return p ? `[${p.name}] ` : ''; };
  const done = S.tasks.filter((t) => t.done_at && t.done_at.slice(0, 10) >= from && t.done_at.slice(0, 10) <= to);
  const doing = S.tasks.filter((t) => t.status === 'doing');
  const waiting = S.tasks.filter((t) => t.status === 'waiting');
  const section = (title, list, extra = () => '') => {
    lines.push('');
    lines.push(`${title} (${list.length})`);
    if (!list.length) lines.push('  - aucune');
    list.forEach((t) => lines.push(`  - ${pname(t)}${t.title}${t.assignee ? ` (${t.assignee})` : ''}${(t.with_people || []).length ? ` (avec ${t.with_people.join(', ')})` : ''}${extra(t)}`));
  };
  section('TÂCHES TERMINÉES', done);
  section('EN COURS', doing, (t) => (t.due_date ? ` — échéance ${fmtShort(t.due_date)}` : ''));
  section('EN ATTENTE', waiting, (t) => (t.waiting_for ? ` — attente : ${t.waiting_for}` : ''));
  const active = S.projects.filter((p) => p.status === 'active');
  if (active.length) {
    lines.push('');
    lines.push('PROJETS');
    active.forEach((p) => {
      const pr = projectProgress(p);
      lines.push(`  - ${p.name} : ${pr ? `${pr.label} (${pct(pr.ratio)})` : 'pas de suivi'}`);
    });
  }
  return lines.join('\n');
}

function openReport() {
  const txt = buildReport();
  openModal(`
    <div class="modal-head"><h2>Rapport de la semaine</h2></div>
    <p class="hint">Semaine affichée dans l'onglet Heures. Tu peux modifier le texte avant de le copier dans un mail ou un compte rendu.</p>
    <textarea class="report" id="reportText" rows="18">${esc(txt)}</textarea>
    <div class="f-actions">
      <button type="button" class="btn ghost" data-close>Fermer</button>
      <button type="button" class="btn primary" id="copyReport">${ic('copy')}Copier</button>
    </div>`);
  $('#copyReport').addEventListener('click', async () => {
    const ta = $('#reportText');
    try { await navigator.clipboard.writeText(ta.value); }
    catch (e) { ta.select(); document.execCommand('copy'); }
    toast('Rapport copié dans le presse-papiers', 'ok');
  });
}

/* ================================================================ Paramètres */
function renderTplList() {
  const list = S.settings.task_templates || [];
  $('#tplList').innerHTML = list.length
    ? list.map((x) => `<div class="tpl-row"><span><b>${esc(x.name)}</b><span class="muted small"> · ${plural((x.checklist || []).length, 'étape')}${(x.fields || []).length ? ` · ${plural(x.fields.length, 'champ')}` : ''}</span></span><button type="button" class="btn ghost small" data-tpl-del="${esc(x.id)}">Supprimer</button></div>`).join('')
    : '<p class="muted small">Aucun modèle pour l\'instant. Dans le formulaire d\'une tâche, le bouton « Enregistrer comme modèle » en crée un.</p>';
}

const SET_TABS = [['temps', 'Temps de travail'], ['modules', 'Modules'], ['equipe', 'Équipe et services'], ['agenda', 'Agenda et notes'], ['migrations', 'Migrations'], ['systeme', 'Mise à jour et données']];
function setTab(name) {
  const tabs = SET_TABS.filter(([k]) => k !== 'migrations' || modOn('migrations'));
  if (!tabs.some(([k]) => k === name)) name = tabs[0][0];
  S.setTab = name;
  $('#setTabs').innerHTML = tabs.map(([k, l]) => `<button type="button" class="set-tab${k === name ? ' on' : ''}" data-set-tab="${k}" aria-current="${k === name}">${l}</button>`).join('');
  $$('#page-parametres .set-panel').forEach((el) => { el.hidden = el.dataset.tab !== name; });
  $('#settingsForm').hidden = name === 'systeme';   // l'onglet Mise à jour n'a rien à enregistrer
}
function renderSettings() {
  const f = $('#settingsForm');
  const s = S.settings;
  setTab(S.setTab || 'temps');
  f.weekly_target.value = s.weekly_target;
  f.daily_target.value = s.daily_target;
  f.short_breaks_min.value = s.short_breaks_min;
  renderModPick();
  f.colleagues.value = (s.colleagues || []).join('\n');
  f.agenda_source.value = s.agenda_source || 'off';
  f.ics_path.value = s.ics_path || '';
  f.obsidian_path.value = s.obsidian_path || '';
  MAIL_KEYS.forEach((k) => { if (f[k]) f[k].value = s[k] ?? ''; });
  if (f.mig_auto_import) f.mig_auto_import.checked = !!s.mig_auto_import;
  S.svcDraft = JSON.parse(JSON.stringify(s.services || []));
  renderSvcList();
  renderTplList();
  const [m = ['', ''], a = ['', '']] = s.schedule;
  [f.m_start.value, f.m_end.value, f.a_start.value, f.a_end.value] = [m[0], m[1], a[0], a[1]];
  $('#dayPick').innerHTML = DAY_LETTER.map((l, i) =>
    `<label title="${DAY_SHORT[i]}"><input type="checkbox" value="${i + 1}" ${s.work_days.includes(i + 1) ? 'checked' : ''}><span>${l}</span></label>`).join('');
  api('info').then((info) => {
    S.info = info;
    $('#dbPath').textContent = info.db_path;
    $('#backupDir').textContent = info.backup_dir;
    $('#backupInfo').textContent = info.backups ? `(${plural(info.backups, 'sauvegarde')}, dernière : ${info.last_backup})` : '';
    $('#versionLabel').textContent = `Bureau version ${info.version}`;
    $('#updateRepo').textContent = info.update_repo ? `github.com/${info.update_repo}` : 'Aucun dépôt configuré';
    $('#checkUpdateBtn').disabled = !info.update_repo;
    if (S.update) renderUpdateStatus(S.update);
  }).catch(() => {});
}

function waitForRestart(version) {
  openModal(`<div class="restart"><div class="spinner"></div><h2>Installation de la version ${esc(version)}</h2><p class="muted">Redémarrage en cours, la page va se recharger toute seule…</p></div>`);
  const t0 = Date.now();
  const poll = async () => {
    try {
      const info = await api('info');
      if (info.version === version) { location.reload(); return; }
    } catch (e) { /* serveur en cours de redémarrage */ }
    if (Date.now() - t0 > 30000) {
      $('#modalBox').innerHTML = '<div class="restart"><h2>Le redémarrage prend du temps</h2><p class="muted">Relance Bureau avec lancer.bat. La nouvelle version est déjà installée.</p></div>';
      return;
    }
    setTimeout(poll, 1000);
  };
  setTimeout(poll, 1500);
}

async function installUpdate() {
  const file = $('#updateFile').files[0];
  if (!file) return;
  const btn = $('#updateBtn');
  btn.disabled = true;
  try {
    const res = await api('update', { method: 'POST', raw: { type: 'application/zip', data: file } });
    waitForRestart(res.version);
  } catch (e) { fail(e); btn.disabled = false; }
}

function renderUpdateStatus(rel) {
  const box = $('#updateStatus');
  if (!rel.newer) {
    box.innerHTML = `<div class="update-box"><h4>Tu as la dernière version (${esc(rel.current)})</h4><p class="muted small">Dernière publication : ${esc(rel.latest)}${rel.published_at ? `, le ${fmtDateTime(rel.published_at)}` : ''}</p></div>`;
    return;
  }
  box.innerHTML = `<div class="update-box new">
    <h4>Version ${esc(rel.latest)} disponible</h4>
    <p class="muted small">Tu as la ${esc(rel.current)}${rel.published_at ? ` · publiée le ${fmtDateTime(rel.published_at)}` : ''}</p>
    ${rel.notes ? `<div class="notes">${esc(rel.notes)}</div>` : ''}
    <div class="f-actions"><button class="btn primary" type="button" id="installGithubBtn">${ic('download')}Installer la ${esc(rel.latest)}</button></div>
  </div>`;
  $('#installGithubBtn').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.classList.add('spinning');
    try {
      const res = await api('update/github', { method: 'POST' });
      waitForRestart(res.version);
    } catch (err) { fail(err); btn.disabled = false; btn.classList.remove('spinning'); }
  });
}

async function checkUpdate({ silent = false } = {}) {
  const btn = $('#checkUpdateBtn');
  if (!silent) { btn.disabled = true; btn.classList.add('spinning'); }
  try {
    const rel = await api('update/check');
    S.update = rel;
    $('#navUpdate').hidden = !rel.newer;
    if (!silent) renderUpdateStatus(rel);
    else if (rel.newer) toast(`Nouvelle version ${rel.latest} disponible (Paramètres)`);
    try { localStorage.setItem('bureau-update-check', todayISO()); } catch (e) { /* ignore */ }
  } catch (e) {
    if (!silent) $('#updateStatus').innerHTML = `<div class="update-box"><h4>Vérification impossible</h4><p class="muted small">${esc(e.message)}</p></div>`;
  } finally {
    btn.disabled = false;
    btn.classList.remove('spinning');
  }
}

/* ================================================================ Rendu global */
const MODS = [['heures', 'Heures', 'Suivi du temps, pauses, absences, rapport'], ['taches', 'Tâches', 'Kanban, calendrier, récurrence, modèles'], ['projets', 'Projets', 'Fiches projet, journal, compteurs'], ['avancement', 'Avancement', 'Lecture d\'un fichier Excel d\'un projet (graphiques, RDV)'], ['migrations', 'Migrations hors siège', 'Suivi des migrations des personnes hors du siège']];
const modOn = (k) => (S.settings?.modules || {})[k] !== false;
const NAV_OPEN_KEY = 'bureau-nav-open';
const navOpen = () => { try { return localStorage.getItem(NAV_OPEN_KEY) !== '0'; } catch (e) { return true; } };
function renderModPick() {
  $('#modPick').innerHTML = MODS.map(([k, l, d]) => `<label class="check-row"><input type="checkbox" value="${k}"${modOn(k) ? ' checked' : ''}><span><b>${l}</b><span class="muted small"> · ${d}</span></span></label>`).join('');
}
const readMods = (sel) => Object.fromEntries($$(`${sel} input`).map((i) => [i.value, i.checked]));

function renderNav() {
  const nav = $('#nav');
  if (!nav || !S.settings) return;
  const hash = location.hash || '#/accueil';
  const link = (href, icon, label, extra = '', cls = '') => `<a class="nav-link${cls}${hash === href ? ' active' : ''}" href="${href}">${ic(icon)}<span>${label}</span>${extra}</a>`;
  let h = link('#/accueil', 'home', 'Accueil');
  if (modOn('heures')) h += link('#/heures', 'clock', 'Heures');
  if (modOn('taches')) h += link('#/taches', 'kanban', 'Tâches', '<span class="tag" id="navTaskCount" hidden></span>');
  if (modOn('migrations')) h += link('#/migrations', 'template', 'Migrations hors siège');
  h += link('#/notes', 'edit', 'Notes');
  if (modOn('projets')) {
    const open = navOpen();
    const list = S.projects.filter((p) => p.status !== 'done');
    const inProj = hash.startsWith('#/projets');
    h += `<div class="nav-group"><a class="nav-link${hash === '#/projets' ? ' active' : ''}" href="#/projets">${ic('folder')}<span>Projets</span>${list.length ? `<button type="button" class="nav-caret${open ? ' open' : ''}" data-nav-toggle aria-label="Déplier les projets">${ic('right')}</button>` : ''}</a>`;
    if (open || (inProj && false)) {
      h += list.map((p) => {
        const sub = p.avancement && modOn('avancement');
        const own = hash === `#/projets/${p.id}`;
        return `<a class="nav-link sub${own ? ' active' : ''}" href="#/projets/${p.id}"><i class="pdot" style="--c:${p.color}"></i><span>${esc(p.name)}</span></a>`
          + (sub ? `<a class="nav-link sub2${hash === `#/projets/${p.id}/avancement` ? ' active' : ''}" href="#/projets/${p.id}/avancement">${ic('chart')}<span>Avancement</span></a>` : '');
      }).join('');
    }
    h += '</div>';
  }
  nav.innerHTML = h;
  renderNavBadge();
}

function renderNavBadge() {
  const b = $('#navTaskCount');
  if (!b) return;
  const n = S.tasks.filter((t) => isLate(t) || isDueToday(t)).length;
  b.hidden = !n;
  b.textContent = n;
  b.classList.toggle('hot', S.tasks.some(isLate));
}

function applyModules() {
  const m = modOn;
  const hide = (sel, off) => $$(sel).forEach((e) => { e.hidden = off; });
  hide('[data-report]', !m('heures'));
  hide('#homeWeek', !m('heures'));
  hide('[data-timer]', !m('heures'));
  hide('#miniTimer', !m('heures') || !S.timer.running);
  hide('[data-new-task]', !m('taches'));
  hide('#homeToday, #homeFollow', !m('taches'));
  hide('#homeProjects', !m('projets'));
  hide('#homeRdv', !(m('avancement') && m('projets')));
}

function render() {
  if (!S.settings) return;
  renderTimers();
  renderNav();
  applyModules();
  if (S.page === 'accueil') renderHome();
  if (S.page === 'heures') renderHours();
  if (S.page === 'taches') renderTasks();
  if (S.page === 'projets') renderProjects();
  if (S.page === 'avancement') renderAv();
  if (S.page === 'notes') renderNotes();
  if (S.page === 'migrations') renderMigs();
  if (S.page === 'projets' && S.projectId) applySplit();
}

/* ================================================================ Avancement (toute la feuille + graphiques) */
const normS = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const fmtNum = (n, d = 1) => { const r = Math.round(n * 10 ** d) / 10 ** d; return String(r).replace('.', ','); };
const AV_PERIODS = [['all', 'Toute la période'], ['upcoming', "À partir d'aujourd'hui"], ['past', 'Passés'], ['week', 'Cette semaine'], ['next7', '7 prochains jours']];
const AV_BLANK = 'Non renseigné';
const AV_FIELDS = [['type', 'Type'], ['status', 'Statut'], ['service', 'Service'], ['tech', 'Technicien'], ['person', 'Personne'], ['pc', 'Poste'], ['weekday', 'Jour de la semaine']];
const avSave = () => { try { localStorage.setItem('bureau-av-layout', JSON.stringify({ hidden: [...S.avHidden], order: S.avOrder, custom: S.avCustom })); } catch (e) { /* stockage indisponible */ } };

/* Une section = une grille de blocs (defs : {id, title, half, html, custom}) ; en mode « Personnaliser » chaque bloc a sa barre d'outils. */
function avWidgets(section, defs) {
  const saved = S.avOrder[section] || [];
  const rank = (d) => { const i = saved.indexOf(d.id); return i < 0 ? 1000 + defs.indexOf(d) : i; };
  const list = defs.filter((d) => d.html).sort((a, b) => rank(a) - rank(b));
  const out = list.map((d, k) => {
    const off = S.avHidden.has(d.id);
    if (off && !S.avEdit) return '';
    const bar = S.avEdit ? `<div class="av-bar"><span>${esc(d.title)}</span><span class="av-bar-btns">
        <button type="button" data-av-move="${d.id}|-1" title="Monter" ${k === 0 ? 'disabled' : ''}>↑</button>
        <button type="button" data-av-move="${d.id}|1" title="Descendre" ${k === list.length - 1 ? 'disabled' : ''}>↓</button>
        <button type="button" data-av-toggle="${d.id}">${off ? 'Afficher' : 'Masquer'}</button>
        ${d.custom ? `<button type="button" class="danger" data-av-del="${d.id}">Supprimer</button>` : ''}</span></div>` : '';
    return `<div class="av-w${d.half ? '' : ' full'}${off ? ' off' : ''}" data-w="${d.id}">${bar}${off ? '<div class="empty-mini">Masqué — clique sur « Afficher » pour le remettre</div>' : d.html}</div>`;
  }).join('');
  return `<div class="av-grid" data-sec="${section}">${out}</div>`;
}

async function loadAv({ force = false } = {}) {
  if (S.avFor !== S.avProject) { S.av = null; S.avError = ''; force = true; }
  if (S.avLoading || (!force && S.av && Date.now() - S.avAt < 60000)) { if (S.page === 'avancement') renderAv(); return; }
  S.avLoading = true;
  if (S.page === 'avancement') renderAv();
  try {
    S.avFor = S.avProject;
    S.av = await api('avancement' + (S.avProject ? `?project=${S.avProject}` : ''));
    S.avError = '';
    S.avColors = {};
  } catch (e) {
    S.avError = e.message;
  } finally {
    S.avLoading = false;
    S.avAt = Date.now();
    if (S.page === 'avancement') renderAv();
  }
}

/* ---- briques de graphique (HTML/CSS, texte jamais coupé, couleurs = variables du thème) */
function hbars(rows, { max, fmt = (v) => v, color = 'var(--s1)' } = {}) {
  const m = max || Math.max(1, ...rows.map((r) => r.value));
  return `<div class="hb">${rows.map((r) => `<div class="hb-row" data-tip="${esc(r.label)} : ${esc(fmt(r.value))}">
    <span class="hb-l">${esc(r.label)}</span><span class="hb-t"><i style="width:${Math.max(0, Math.min(100, (r.value / m) * 100))}%;--c:${color}"></i></span><span class="hb-v">${esc(fmt(r.value))}</span></div>`).join('')}</div>`;
}

function donut(rows, centerLabel) {
  const total = rows.reduce((a, r) => a + r.value, 0) || 1;
  const R = 56, C = 2 * Math.PI * R;
  let start = 0;
  const segs = rows.map((r) => {
    const len = (r.value / total) * C;
    const s = `<circle class="seg" cx="75" cy="75" r="${R}" style="--c:${r.color}" stroke-dasharray="${Math.max(len - (rows.length > 1 ? 2 : 0), 0.5)} ${C}" stroke-dashoffset="${-start}" data-tip="${esc(r.label)} : ${r.value} (${Math.round((r.value / total) * 100)} %)"/>`;
    start += len;
    return s;
  }).join('');
  return `<div class="donut-wrap">
    <svg class="donut" viewBox="0 0 150 150" role="img" aria-label="${esc(centerLabel)}"><g transform="rotate(-90 75 75)">${segs}</g>
      <text class="c" x="75" y="77" text-anchor="middle">${total === 1 && !rows.length ? 0 : rows.reduce((a, r) => a + r.value, 0)}</text><text class="l" x="75" y="95" text-anchor="middle">${esc(centerLabel)}</text></svg>
    <div class="dleg">${rows.map((r) => `<div><i style="--c:${r.color}"></i><span>${esc(r.label)}</span><b>${r.value}</b><em>${Math.round((r.value / total) * 100)} %</em></div>`).join('')}</div></div>`;
}

/* ---- tableaux de synthèse du haut de la feuille */
function avTableHtml(t) {
  const head = t.has_header ? `<thead><tr>${t.header.map((h, i) => `<th class="${t.numeric.includes(i) ? 'n' : ''}">${esc(h)}</th>`).join('')}</tr></thead>` : '';
  const rows = t.rows.map((r) => `<tr class="${r.total ? 'total' : ''}">${r.cells.map((c) => (c.k === 'pct' && c.n != null
    ? `<td class="pct"><span class="pbar" style="width:${Math.max(0, Math.min(100, c.n))}%"></span><b>${esc(c.v)}</b></td>`
    : `<td class="${c.n != null ? 'n' : ''}">${esc(c.v)}</td>`)).join('')}</tr>`).join('');
  return `<div class="av-table-wrap"><table class="av-table">${head}<tbody>${rows}</tbody></table></div>
    ${t.truncated ? `<p class="muted small">Affichage limité aux 400 premières lignes sur ${t.total_rows}.</p>` : ''}`;
}

function avStats(t) {
  if (!t.has_header) return null;
  const body = t.rows.filter((r) => !r.total);
  const total = t.rows.find((r) => r.total);
  if (!body.length) return null;
  const nums = t.numeric.filter((i) => i > 0);
  const isPct = (i) => { const cs = body.map((r) => r.cells[i]).filter((c) => c.n != null); return cs.length && cs.filter((c) => c.k === 'pct').length * 2 >= cs.length; };
  const pctCols = nums.filter(isPct);
  const numCols = nums.filter((i) => !pctCols.includes(i));
  const wCol = numCols.find((i) => normS(t.header[i]).includes('poste'));
  const sum = (i) => body.reduce((a, r) => a + (r.cells[i].n || 0), 0);
  const tiles = numCols.slice(0, 4).map((i) => {
    const tn = total && total.cells[i].n != null ? total.cells[i].n : sum(i);
    return { label: t.header[i], value: fmtNum(tn, 2), pct: null };
  });
  const weighted = pctCols.slice(0, 8).map((i, k) => {
    let num = 0, den = 0;
    body.forEach((r) => { const c = r.cells[i]; if (c.n == null) return; const w = wCol != null ? (r.cells[wCol].n || 0) : 1; num += c.n * w; den += w; });
    return { label: t.header[i], value: den ? num / den : 0, pct: true, k };
  });
  return { body, numCols, pctCols, wCol, tiles, weighted };
}

function avTableSection(t) {
  const st = avStats(t);
  const defs = [];
  let tiles = '', one = '', multi = '';
  if (st) {
    tiles = `<div class="av-tiles" style="margin:0">${st.tiles.map((x) => `<div class="av-tile"><div class="k">${esc(x.label)}</div><div class="v">${esc(x.value)}</div></div>`).join('')}
      ${st.weighted.map((x) => `<div class="av-tile" data-tip="${st.wCol != null ? 'Moyenne pondérée par le nombre de postes de chaque ligne' : 'Moyenne simple des lignes'}"><div class="k">${esc(x.label)}</div><div class="v">${fmtNum(x.value)}<small>%</small></div><div class="meter"><i style="width:${Math.min(100, x.value)}%;--c:var(--s${x.k + 1})"></i></div></div>`).join('')}</div>`;
    const cols = [...st.pctCols, ...st.numCols];
    if (st.body.length >= 2 && cols.length) {
      const sel = cols.includes(S.avCol[t.id]) ? S.avCol[t.id] : cols[0];
      const isP = st.pctCols.includes(sel);
      const rows = st.body.filter((r) => r.cells[sel].n != null).map((r) => ({ label: r.cells[0].v || '—', value: r.cells[sel].n })).sort((a, b) => b.value - a.value);
      const chips = cols.length > 1 ? `<div class="seg" style="flex-wrap:wrap">${cols.map((i) => `<button type="button" class="${i === sel ? 'on' : ''}" data-av-col="${t.id}:${i}">${esc(t.header[i])}</button>`).join('')}</div>` : '';
      one = `<div class="card"><div class="card-head"><h3>${esc(t.header[sel])} par ${esc((t.header[0] || 'ligne').toLowerCase())}</h3>${chips}</div>
        ${hbars(rows, { max: isP ? 100 : 0, fmt: (v) => (isP ? `${fmtNum(v)} %` : fmtNum(v, 2)) })}</div>`;
      const mc = st.pctCols.slice(0, 8);
      if (mc.length >= 2) {
        multi = `<div class="card"><div class="card-head"><h3>Comparatif par ${esc((t.header[0] || 'ligne').toLowerCase())}</h3></div>
          <div class="legend">${mc.map((i, k) => `<span style="--c:var(--s${k + 1})">${esc(t.header[i])}</span>`).join('')}</div>
          <div class="hb-multi">${st.body.map((r) => `<span class="hb-l">${esc(r.cells[0].v || '—')}</span><span class="hb-t">${mc.map((i, k) => `<i style="width:${Math.max(0, Math.min(100, r.cells[i].n || 0))}%;--c:var(--s${k + 1})" data-tip="${esc(r.cells[0].v)} · ${esc(t.header[i])} : ${esc(r.cells[i].v)}"></i>`).join('')}</span>`).join('')}</div></div>`;
      }
    }
  }
  defs.push({ id: `t${t.id}:tiles`, title: 'Compteurs et pourcentages', html: tiles });
  defs.push({ id: `t${t.id}:table`, title: 'Tableau', html: `<div class="card" style="padding:14px">${avTableHtml(t)}</div>` });
  defs.push({ id: `t${t.id}:col`, title: 'Graphique par colonne', half: true, html: one });
  defs.push({ id: `t${t.id}:multi`, title: 'Graphique comparatif', half: true, html: multi });
  return `<div class="av-sec"><h2>${esc(t.title || 'Synthèse')}</h2>${avWidgets(`t${t.id}`, defs)}</div>`;
}

/* ---- RDV du CALENDRIER : filtres + graphiques */
function avColorMap(field) {
  S.avColors = S.avColors || {};
  if (S.avColors[field]) return S.avColors[field];
  const counts = {};
  S.av.rdv.forEach((i) => { const k = i[field] || ''; counts[k] = (counts[k] || 0) + 1; });
  const order = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  const map = {};
  order.forEach((k, n) => { map[k] = k && n < 8 ? `var(--s${n + 1})` : 'var(--s-other)'; });
  S.avColors[field] = map;
  return map;
}

const PING_LBL = { up: 'En ligne', down: 'Injoignable', dns: 'Nom inconnu' };
function pingDot(pc) {
  const r = S.ping[pc];
  if (!pc || !r) return '';
  const tip = `${PING_LBL[r.state]}${r.state === 'up' ? (r.via === 'tcp' ? ' (ping bloqué, répond en TCP)' : r.ms != null ? ` · ${r.ms} ms` : '') : ''}`;
  return `<i class="ping-dot ${r.state}" data-tip="${esc(tip)}"></i>`;
}
async function checkPCs(items) {
  if (S.pingBusy) return;
  const hosts = [...new Set(items.map((i) => i.pc).filter(Boolean))];
  if (!hosts.length) return toast('Aucun poste à vérifier', 'ok');
  S.pingBusy = true; renderPingUI();
  try {
    const res = await api('ping', { method: 'POST', body: { project: S.avProject || null, hosts } });
    Object.assign(S.ping, res.results);
    S.pingAt = res.at;
  } catch (e) { fail(e); }
  S.pingBusy = false;
  renderPingUI();
  if (S.page === 'avancement') renderAvCal();
  if (S.page === 'accueil') renderRdv();
}
function pingSummary(items) {
  const hosts = [...new Set(items.map((i) => i.pc).filter(Boolean))];
  const n = (st) => hosts.filter((h) => S.ping[h]?.state === st).length;
  const tested = hosts.filter((h) => S.ping[h]).length;
  if (!tested) return '';
  return `<span class="ping-sum"><i class="ping-dot up"></i>${n('up')} en ligne · <i class="ping-dot down"></i>${n('down') + n('dns')} éteints${tested < hosts.length ? ` · ${hosts.length - tested} non testés` : ''} <span class="muted small">(à ${S.pingAt.slice(11, 16)})</span></span>`;
}
function renderPingUI() {
  $$('[data-ping-btn]').forEach((b) => { b.disabled = S.pingBusy; b.innerHTML = `${ic('sync')}${S.pingBusy ? 'Vérification…' : 'Vérifier les PC'}`; });
}

function avFiltered() {
  const f = S.avF, today = todayISO();
  const mon = iso(mondayOf(new Date())), sun = iso(addDays(parseISO(mon), 6)), in7 = iso(addDays(new Date(), 7));
  const q = normS(f.q);
  return S.av.rdv.filter((i) => {
    if (f.period === 'upcoming' && i.date < today) return false;
    if (f.period === 'past' && i.date >= today) return false;
    if (f.period === 'week' && (i.date < mon || i.date > sun)) return false;
    if (f.period === 'next7' && (i.date < today || i.date > in7)) return false;
    if (f.type && i.type !== f.type) return false;
    if (f.status && i.status !== f.status) return false;
    if (f.service && i.service !== f.service) return false;
    if (f.tech && i.tech !== f.tech) return false;
    if (f.ping) {
      const st = S.ping[i.pc]?.state;
      if (f.ping === 'down' && !(st === 'down' || st === 'dns')) return false;
      if (f.ping === 'up' && st !== 'up') return false;
      if (f.ping === 'untested' && st) return false;
    }
    if (q && !normS(`${i.pc} ${i.person} ${i.service} ${i.type} ${i.tech} ${i.status}`).includes(q)) return false;
    return true;
  });
}

const avVal = (i, field) => (field === 'weekday' ? cap(fmtDay(parseISO(i.date), { weekday: 'long' })) : i[field]);
function countBy(items, field, limit = 8) {
  const c = {};
  items.forEach((i) => { const k = avVal(i, field) || AV_BLANK; c[k] = (c[k] || 0) + 1; });
  let rows = Object.entries(c).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  if (rows.length > limit) {
    const rest = rows.slice(limit - 1);
    rows = [...rows.slice(0, limit - 1), { label: `Autres (${rest.length})`, value: rest.reduce((a, r) => a + r.value, 0) }];
  }
  return rows;
}

function daysChart(items) {
  if (!items.length) return '<div class="empty-mini">Aucun RDV pour ces filtres.</div>';
  const per = {};
  items.forEach((i) => { per[i.date] = (per[i.date] || 0) + 1; });
  const keys = Object.keys(per).sort();
  let a = parseISO(keys[0]), b = parseISO(keys[keys.length - 1]);
  let windowed = false;
  if ((b - a) / 864e5 > 61) {
    windowed = true;
    a = new Date(Math.max(a, addDays(new Date(), -21)));
    b = new Date(Math.min(b, addDays(a, 61)));
  }
  const days = [];
  for (let d = a; d <= b; d = addDays(d, 1)) {
    const k = iso(d), wk = d.getDay() === 0 || d.getDay() === 6;
    if (wk && !per[k]) continue;
    days.push({ d, k, n: per[k] || 0 });
  }
  const max = Math.max(1, ...days.map((x) => x.n)), today = todayISO();
  const cols = days.map((x) => {
    const wd = fmtDay(x.d, { weekday: 'short' });
    const label = x.n ? `${x.n} RDV` : 'aucun RDV';
    return `<div class="col${x.k === today ? ' today' : ''}${x.k < today ? ' past' : ''}${x.n ? '' : ' zero'}${x.d.getDay() === 1 ? ' sep' : ''}" data-tip="${esc(cap(fmtDay(x.d)))}\n${label}">
      <div class="plot"><div style="display:flex;flex-direction:column;align-items:center;width:100%;justify-content:flex-end;height:100%">
      ${x.n && (x.n === max || x.k === today) ? `<span class="cv">${x.n}</span>` : ''}<i style="height:${(x.n / max) * (x.n === max || x.k === today ? 86 : 100)}%"></i></div></div>
      <span class="cl">${x.d.getDate()}<br>${esc(wd.charAt(0).toUpperCase())}</span></div>`;
  }).join('');
  return `<div class="cols" style="--n:${days.length}">${cols}</div>
    <p class="muted small" style="margin:8px 0 0">Du ${fmtShort(iso(a))} au ${fmtShort(iso(b))} · jours sans RDV du week-end masqués · jours passés en teinte atténuée${windowed ? ' · fenêtre autour d\'aujourd\'hui (période plus longue que 2 mois)' : ''}</p>`;
}

function renderAvCal() {
  const el = $('#avCalBody');
  if (!el || !S.av) return;
  const items = avFiltered(), today = todayISO();
  const stMap = avColorMap('status');
  const nToday = items.filter((i) => i.date === today).length;
  const nFut = items.filter((i) => i.date > today).length;
  const nPast = items.filter((i) => i.date < today).length;
  const stRows = countBy(items, 'status', 8).map((r) => ({ ...r, color: stMap[r.label === AV_BLANK ? '' : r.label] || 'var(--s-other)' }));
  const tbl = items.map((i) => `<tr class="${i.date === today ? 'today' : ''}"><td>${esc(cap(fmtDay(parseISO(i.date), { weekday: 'short', day: '2-digit', month: '2-digit' })))}</td><td class="mono">${esc(i.time) || '–'}</td><td class="mono">${pingDot(i.pc)}${esc(i.pc)}</td><td>${esc(i.person)}</td><td>${esc(i.service)}</td><td>${esc(i.type)}</td><td>${esc(i.tech)}</td><td>${i.status ? `<span class="chip" style="--c:${stMap[i.status] || 'var(--s-other)'}">${esc(i.status)}</span>` : ''}</td></tr>`).join('');
  const empty = '<div class="empty-mini">Rien à afficher.</div>';
  const card = (title, inner) => `<div class="card"><div class="card-head"><h3>${title}</h3></div>${inner}</div>`;
  const defs = [
    { id: 'c:tiles', title: 'Compteurs', html: `<div class="av-tiles" style="margin:0">
      <div class="av-tile"><div class="k">RDV (filtres actifs)</div><div class="v">${items.length}</div></div>
      <div class="av-tile"><div class="k">Aujourd'hui</div><div class="v">${nToday}</div></div>
      <div class="av-tile"><div class="k">À venir</div><div class="v">${nFut}</div></div>
      <div class="av-tile"><div class="k">Passés</div><div class="v">${nPast}</div></div></div>` },
    { id: 'c:days', title: 'RDV par jour', html: card('RDV par jour', daysChart(items)) },
    { id: 'c:status', title: 'Par statut', half: true, html: card('Par statut', items.length ? donut(stRows, 'RDV') : empty) },
    { id: 'c:type', title: 'Par type', half: true, html: card('Par type', items.length ? hbars(countBy(items, 'type')) : empty) },
    { id: 'c:service', title: 'Par service', half: true, html: card('Par service', items.length ? hbars(countBy(items, 'service')) : empty) },
    { id: 'c:tech', title: 'Par technicien', half: true, html: card('Par technicien', items.length ? hbars(countBy(items, 'tech')) : empty) },
    ...S.avCustom.map((c) => {
      const label = (AV_FIELDS.find((f) => f[0] === c.field) || AV_FIELDS[0])[1];
      const rows = countBy(items, c.field);
      const body = !items.length ? empty : c.kind === 'donut'
        ? donut(rows.map((r, k) => ({ ...r, color: r.label.startsWith('Autres (') ? 'var(--s-other)' : `var(--s${k + 1})` })), 'RDV')
        : hbars(rows);
      const ctl = S.avEdit ? `<span class="av-ctl"><select data-av-cf="${c.id}|field" aria-label="Donnée">${AV_FIELDS.map(([v, l]) => `<option value="${v}"${v === c.field ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <select data-av-cf="${c.id}|kind" aria-label="Forme"><option value="bars"${c.kind !== 'donut' ? ' selected' : ''}>Barres</option><option value="donut"${c.kind === 'donut' ? ' selected' : ''}>Anneau</option></select></span>` : '';
      return { id: c.id, title: `Graphique perso : par ${label.toLowerCase()}`, half: true, custom: true,
        html: `<div class="card"><div class="card-head"><h3>Par ${esc(label.toLowerCase())}</h3>${ctl}</div>${body}</div>` };
    }),
    { id: 'c:list', title: 'Liste de tous les RDV', html: `<div class="card" style="padding:14px"><div class="card-head"><h3>Tous les RDV</h3><span class="muted small">${plural(items.length, 'ligne')}</span></div>
      ${items.length ? `<div class="av-table-wrap"><table class="av-table"><thead><tr><th>Date</th><th>Heure</th><th>Poste</th><th>Personne(s)</th><th>Service</th><th>Type</th><th>Technicien</th><th>Statut</th></tr></thead><tbody>${tbl}</tbody></table></div>` : '<div class="empty-mini">Aucun RDV ne correspond aux filtres.</div>'}</div>` },
  ];
  el.innerHTML = avWidgets('cal', defs);
  const ps = $('#avPingSum');
  if (ps) ps.innerHTML = pingSummary(items);
}

function renderAv() {
  const body = $('#avBody');
  if (!body) return;
  const btn = $('#avRefresh');
  if (btn) btn.disabled = S.avLoading;
  const opt = $('#avOptions');
  if (opt && opt.closest('.actions')) opt.innerHTML = S.avEdit ? `${ic('check')}Terminer` : `${ic('sliders')}Personnaliser`;
  if (S.avError) { body.innerHTML = `<div class="card"><div class="empty-mini">${esc(S.avError)}</div></div>`; return; }
  if (!S.av) { body.innerHTML = '<div class="card"><div class="empty-mini">Lecture du fichier…</div></div>'; return; }
  const a = S.av;
  if (!a.configured) {
    body.innerHTML = `<div class="card"><div class="empty-mini">Ce projet n'a pas de fichier Excel relié. Ouvre le projet puis « Modifier » → « Lien avec ton fichier Excel ». <a class="link" href="#/projets">Ouvrir les projets</a></div></div>`;
    return;
  }
  $('#avSub').textContent = `${a.file} · feuille « ${a.sheet} » · lu à ${a.read_at.slice(11, 16)}`;
  const uniq = (f) => [...new Set(a.rdv.map((i) => i[f]).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'fr'));
  const sel = (key, label, vals) => `<select data-av-f="${key}" aria-label="${label}"><option value="">${label}</option>${vals.map((v) => `<option${S.avF[key] === v ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
  const cal = a.rdv_error
    ? `<div class="card"><div class="empty-mini">${esc(a.rdv_error)}</div></div>`
    : `<div class="av-filters">
        <select data-av-f="period" aria-label="Période">${AV_PERIODS.map(([v, l]) => `<option value="${v}"${S.avF.period === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
        ${sel('type', 'Tous les types', uniq('type'))}${sel('status', 'Tous les statuts', uniq('status'))}${sel('service', 'Tous les services', uniq('service'))}${sel('tech', 'Tous les techniciens', uniq('tech'))}
        <select data-av-f="ping" aria-label="État des PC">${[['', 'Tous les PC'], ['down', 'Éteints'], ['up', 'En ligne'], ['untested', 'Non testés']].map(([v, l]) => `<option value="${v}"${S.avF.ping === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <input data-av-f="q" type="search" placeholder="Rechercher (poste, personne…)" value="${esc(S.avF.q)}">
        <button type="button" class="btn ghost" data-ping-btn data-ping-scope="av">${ic('sync')}Vérifier les PC</button><button type="button" class="btn ghost" id="avCopyDown">Copier les éteints</button><button type="button" class="btn ghost" data-pc-list>Coller une liste</button><span id="avPingSum"></span>
      </div><div id="avCalBody"></div>`;
  const banner = S.avEdit ? `<div class="av-edit-banner"><span><b>Mode personnalisation</b> — chaque bloc a sa barre : monter, descendre, masquer. Le rendu reste visible pendant que tu changes.</span>
      <span class="av-bar-btns"><button type="button" class="btn ghost" id="avAll">Tout réafficher</button><button type="button" class="btn primary" id="avEditDone">Terminer</button></span></div>` : '';
  const addBtn = S.avEdit && !a.rdv_error ? `<button type="button" class="btn ghost" id="avAdd">${ic('plus')}Ajouter un graphique</button>` : '';
  body.innerHTML = `${banner}${a.tables.map(avTableSection).join('')}
    <div class="av-sec"><h2>Calendrier des interventions ${addBtn}</h2>${cal}</div>
    ${!a.tables.length && a.rdv_error ? '<div class="card"><div class="empty-mini">Aucune donnée lisible dans cette feuille. Vérifie le nom de la feuille dans les paramètres.</div></div>' : ''}`;
  renderAvCal();
}

function bindAv() {
  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.hidden = true;
  document.body.append(tip);
  document.addEventListener('mousemove', (ev) => {
    const t = ev.target.closest ? ev.target.closest('[data-tip]') : null;
    if (!t) { tip.hidden = true; return; }
    tip.textContent = t.dataset.tip;
    tip.hidden = false;
    tip.style.left = `${Math.max(8, Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 8))}px`;
    tip.style.top = `${Math.min(ev.clientY + 16, innerHeight - tip.offsetHeight - 8)}px`;
  });
  document.addEventListener('change', (ev) => {
    const cf = ev.target.closest ? ev.target.closest('[data-av-cf]') : null;
    if (!cf) return;
    const [id, key] = cf.dataset.avCf.split('|');
    const c = S.avCustom.find((x) => x.id === id);
    if (c) { c[key] = cf.value; avSave(); renderAv(); }
  });
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('#avOptions, #avEditDone')) { S.avEdit = !S.avEdit; renderAv(); return; }
    if (ev.target.closest('#avAll')) { S.avHidden.clear(); avSave(); renderAv(); return; }
    if (ev.target.closest('#avAdd')) {
      S.avCustom.push({ id: `x:${Date.now()}`, field: 'person', kind: 'bars' });
      avSave(); renderAv(); return;
    }
    const tg = ev.target.closest('[data-av-toggle]');
    if (tg) {
      const id = tg.dataset.avToggle;
      if (S.avHidden.has(id)) S.avHidden.delete(id); else S.avHidden.add(id);
      avSave(); renderAv(); return;
    }
    const del = ev.target.closest('[data-av-del]');
    if (del) {
      S.avCustom = S.avCustom.filter((c) => c.id !== del.dataset.avDel);
      S.avHidden.delete(del.dataset.avDel);
      avSave(); renderAv(); return;
    }
    const mv = ev.target.closest('[data-av-move]');
    if (mv) {
      const [id, dir] = mv.dataset.avMove.split('|');
      const grid = mv.closest('.av-grid');
      const ids = $$('.av-w', grid).map((w) => w.dataset.w);
      const i = ids.indexOf(id), j = i + Number(dir);
      if (i >= 0 && j >= 0 && j < ids.length) { [ids[i], ids[j]] = [ids[j], ids[i]]; S.avOrder[grid.dataset.sec] = ids; avSave(); renderAv(); }
      return;
    }
    if (ev.target.closest('#avRefresh')) return loadAv({ force: true });
    if (ev.target.closest('[data-pc-list]')) return openPcList();
    if (ev.target.closest('[data-mig-new]')) return openMigForm();
    if (ev.target.closest('[data-mig-import]')) return openMigImport();
    if (ev.target.closest('[data-mig-ping]')) return migPing(ev.target.closest('[data-mig-ping]'));
    const stab = ev.target.closest('[data-set-tab]');
    if (stab) return setTab(stab.dataset.setTab);
    if (ev.target.closest('[data-mig-mail]')) return openMigMail();
    if (ev.target.closest('[data-mig-agenda]')) return openMigAgenda();
    if (ev.target.closest('[data-av-report]')) return openSiegeReport('');
    const mr = ev.target.closest('[data-mig-rdv]');
    if (mr) return openMigRdv((S.migs || []).find((x) => String(x.id) === mr.dataset.migRdv));
    const me = ev.target.closest('[data-mig-edit]');
    if (me) return openMigForm((S.migs || []).find((x) => String(x.id) === me.dataset.migEdit));
    if (ev.target.closest('[data-agenda-refresh]')) return loadAgenda({ force: true });
    if (ev.target.closest('[data-obs-export]')) return obsExport(ev.target.closest('[data-obs-export]'));
    if (ev.target.closest('#obsExport')) return obsExport(ev.target.closest('#obsExport'), $('#obsRes'));
    if (ev.target.closest('#agendaTest')) return agendaTest(ev.target.closest('#agendaTest'));
    if (ev.target.closest('#openSearch')) return openSearch();
    if (ev.target.closest('#avCopyDown')) {
      const down = [...new Set(avFiltered().map((i) => i.pc).filter((h) => h && ['down', 'dns'].includes(S.ping[h]?.state)))];
      return down.length ? copyText(down.join('\n'), `${down.length} PC copiés`) : toast('Aucun PC éteint à copier (lance d\'abord la vérification)', 'ok');
    }
    const na = ev.target.closest('[data-note-act]');
    if (na) return noteAct(na);
    const pb = ev.target.closest('[data-ping-btn]');
    if (pb) {
      if (pb.dataset.pingScope === 'home' && S.rdv?.configured) return checkPCs([...S.rdv.items_today, ...S.rdv.items_next]);
      if (S.av?.configured) return checkPCs(avFiltered());
      return;
    }
    const chip = ev.target.closest('[data-av-col]');
    if (chip) {
      const [id, i] = chip.dataset.avCol.split(':');
      S.avCol[id] = Number(i);
      renderAv();
    }
  });
  document.addEventListener('input', (ev) => {
    const f = ev.target.closest ? ev.target.closest('[data-av-f]') : null;
    if (!f) return;
    S.avF[f.dataset.avF] = f.value;
    renderAvCal();
  });
}

/* ================================================================ Modale */
function openModal(html) {
  $('#modalBox').innerHTML = html;
  $('#modal').hidden = false;
  const first = $('input:not([type=checkbox]):not([type=radio]), select, textarea', $('#modalBox'));
  if (first) first.focus();
}
function closeModal() { $('#modal').hidden = true; $('#modalBox').innerHTML = ''; }

/* ================================================================ Largeur des colonnes d'un projet */
const SPLIT_KEY = 'bureau-proj-split';
function applySplit() {
  const g = $('.g-detail'); if (!g) return;
  let v = null; try { v = localStorage.getItem(SPLIT_KEY); } catch (e) { /* ignore */ }
  if (v) g.style.setProperty('--l', v + '%'); else g.style.removeProperty('--l');
}
document.addEventListener('mousedown', (ev) => {
  const h = ev.target.closest('#pdSplit'); if (!h) return;
  ev.preventDefault();
  const g = h.parentElement, r = g.getBoundingClientRect();
  const move = (e) => {
    const pct = Math.max(30, Math.min(75, ((e.clientX - r.left) / r.width) * 100));
    g.style.setProperty('--l', pct.toFixed(1) + '%');
    try { localStorage.setItem(SPLIT_KEY, pct.toFixed(1)); } catch (x) { /* ignore */ }
  };
  const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); document.body.classList.remove('resizing'); };
  document.body.classList.add('resizing');
  document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
});
document.addEventListener('dblclick', (ev) => {
  if (!ev.target.closest('#pdSplit')) return;
  try { localStorage.removeItem(SPLIT_KEY); } catch (e) { /* ignore */ }
  applySplit();
});

/* ================================================================ Services (Paramètres) */
function renderSvcList() {
  const el = $('#svcList'); if (!el) return;
  const team = [...new Set([...(S.settings?.colleagues || []), ...S.svcDraft.flatMap((s) => s.members)])].sort((a, b) => a.localeCompare(b, 'fr'));
  el.innerHTML = S.svcDraft.map((s, i) => `<div class="svc-card" data-i="${i}">
      <div class="svc-head"><input type="color" data-svc-color value="${esc(s.color)}"><input data-svc-name maxlength="60" value="${esc(s.name)}" placeholder="Nom du service">
        <button type="button" class="icon-btn" data-svc-del title="Supprimer ce service">${ic('trash')}</button></div>
      <div class="who-pick">${team.map((n) => `<button type="button" class="pick${s.members.includes(n) ? ' on' : ''}" data-svc-mem="${esc(n)}">${avatar(n)}${esc(n)}</button>`).join('') || '<span class="muted small">Ajoute d\'abord des collègues dans « Équipe » (puis enregistre).</span>'}</div>
    </div>`).join('') || '<p class="muted small">Aucun service pour l\'instant.</p>';
}
document.addEventListener('input', (e) => {
  const card = e.target.closest('.svc-card'); if (!card || !S.svcDraft) return;
  const s = S.svcDraft[Number(card.dataset.i)];
  if (e.target.matches('[data-svc-name]')) s.name = e.target.value;
  if (e.target.matches('[data-svc-color]')) s.color = e.target.value;
});
document.addEventListener('click', (e) => {
  if (e.target.closest('#svcAdd')) { S.svcDraft.push({ name: '', color: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'][S.svcDraft.length % 6], members: [] }); renderSvcList(); $$('[data-svc-name]').pop()?.focus(); return; }
  const card = e.target.closest('.svc-card'); if (!card || !S.svcDraft) return;
  const i = Number(card.dataset.i), s = S.svcDraft[i];
  const mem = e.target.closest('[data-svc-mem]');
  if (mem) { const n = mem.dataset.svcMem, k = s.members.indexOf(n); if (k >= 0) s.members.splice(k, 1); else s.members.push(n); renderSvcList(); return; }
  if (e.target.closest('[data-svc-del]')) { S.svcDraft.splice(i, 1); renderSvcList(); }
});

/* ================================================================ Migrations hors siège */
const MIG_STATES = ['', 'A FAIRE', 'EN COURS', 'OK', 'NON', 'N/A', 'PREVU'];
const MIG_STEPS = [['compat', 'Compatible'], ['trend', 'Supp. Trend Micro'], ['backup', 'Sauvegarde'], ['backup_manual', 'Sauvegarde (manuel)'], ['w11', 'Windows 11'], ['m365', '365'], ['teams', 'Teams'], ['intune', 'Intune'], ['exchange', 'Exchange']];
const MIG_FOLLOW = [['contact', 'Contact'], ['relance', 'Relance']];
const migStClass = (v) => 'st-' + (v ? v.toLowerCase().replace('/', '').replace(' ', '-') : 'vide');
const migName = (m) => `${m.firstname} ${m.lastname}`.trim() || m.pc;
const migProgress = (m) => MIG_STEPS.filter(([k]) => m[k] === 'OK' || m[k] === 'N/A').length;
// Terminé = Windows 11 OK + 365 OK ou N/A + Intune OK (Teams, Exchange… ne comptent pas pour l'instant)
const migDone = (m) => m.w11 === 'OK' && (m.m365 === 'OK' || m.m365 === 'N/A') && m.intune === 'OK';
const in7 = () => iso(addDays(new Date(), 7));
S.migF = { q: '', tech: '', view: '', service: '' };
async function loadMigs() {
  try { S.migs = await api('migs'); } catch (e) { fail(e); }
  if (S.page === 'migrations') { renderMigs(); if (Date.now() - (S.migAgendaAt || 0) > 300000) migAgendaCheck(); }
}
function migSelect(m, k) {
  return `<select class="st ${migStClass(m[k])}" data-mig-state="${k}" data-id="${m.id}" aria-label="${esc(k)}">${MIG_STATES.map((s) => `<option value="${s}"${m[k] === s ? ' selected' : ''}>${s || '—'}</option>`).join('')}</select>`;
}
const migStart = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return iso(addDays(t, -((t.getDay() + 6) % 7) - 7)); };   // lundi de la semaine dernière
const migArchived = (m) => !!m.interv_date && m.interv_date < migStart();                                                        // intervention avant la semaine dernière
function migsFiltered() {
  const { q, tech, view } = S.migF, needle = normS(q), soon = in7();
  return (S.migs || []).filter((m) => {
    if (view !== 'all' && view !== 'archive' && migArchived(m)) return false;
    if (view === 'archive' && !migArchived(m)) return false;
    if (tech && m.technician !== tech) return false;
    if (S.migF.service && m.service !== S.migF.service) return false;
    if (view === 'open' && migDone(m)) return false;
    if (view === 'soon' && !(m.interv_date && m.interv_date >= todayISO() && m.interv_date <= soon)) return false;
    if (view === 'follow' && m.relance !== 'A FAIRE' && m.contact !== 'A FAIRE') return false;
    if (needle && !normS(`${m.firstname} ${m.lastname} ${m.pc} ${m.mail} ${m.uid} ${m.technician} ${m.pc_model} ${m.service}`).includes(needle)) return false;
    return true;
  });
}
function renderMigs() {
  const all = S.migs || [], rows = migsFiltered();
  const techs = [...new Set(all.map((m) => m.technician).filter(Boolean))].sort();
  const arch = all.filter(migArchived).length, live = all.filter((m) => !migArchived(m));
  const done = live.filter(migDone).length;
  const soon = live.filter((m) => m.interv_date && m.interv_date >= todayISO() && m.interv_date <= in7()).length;
  const follow = live.filter((m) => m.relance === 'A FAIRE' || m.contact === 'A FAIRE').length;
  $('#migSub').textContent = `${live.length} à suivre${arch ? ` · ${arch} archivée${arch > 1 ? 's' : ''} (menu « Archivées »)` : ''}`;
  $('#migSum').innerHTML = [['Terminées', `${done}/${live.length}`], ['Intervention cette semaine', soon], ['À contacter / relancer', follow]]
    .map(([l, v]) => `<div class="mig-stat"><b>${v}</b><span>${l}</span></div>`).join('');
  const hadFocus = document.activeElement?.matches?.('[data-mig-f=q]');
  $('#migFilters').innerHTML = `<input type="search" data-mig-f="q" placeholder="Rechercher (nom, PC, mail, ID…)" value="${esc(S.migF.q)}">
    <select data-mig-f="service"><option value="">Tous les services</option>${migServices().map((t) => `<option${S.migF.service === t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
    <select data-mig-f="tech"><option value="">Tous les techniciens</option>${techs.map((t) => `<option${S.migF.tech === t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
    <select data-mig-f="view">${[['', 'À suivre (semaine dernière et à venir)'], ['open', 'Pas terminées'], ['soon', 'Intervention dans 7 jours'], ['follow', 'À contacter / relancer'], ['archive', 'Archivées (avant la semaine dernière)'], ['all', 'Toutes les lignes']].map(([v, l]) => `<option value="${v}"${S.migF.view === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
  if (hadFocus) { const n = $('[data-mig-f=q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
  if (!all.length) { $('#migTable').innerHTML = '<div class="empty-mini">Aucune migration pour l\'instant. Clique sur « Nouvelle ligne » ou « Importer depuis Excel ».</div>'; return; }
  $('#migTable').innerHTML = `<table class="mig-table"><thead><tr><th>Personne</th><th>Service</th><th>PC</th><th>Intervention</th><th>Technicien</th>${MIG_FOLLOW.concat(MIG_STEPS).map(([, l]) => `<th>${esc(l)}</th>`).join('')}<th>Avancement</th><th></th></tr></thead>
    <tbody>${rows.map((m) => `<tr>
      <td><button type="button" class="link-btn" data-mig-edit="${m.id}">${esc(migName(m))}</button>${m.source === 'agenda' ? ' <span class="ag-tag" title="Ajouté depuis ton agenda">agenda</span>' : ''}</td>
      <td>${esc(m.service)}</td>
      <td class="mono">${pingDot(m.pc)}${esc(m.pc)}</td>
      <td>${m.interv_date ? `${esc(fmtDay(parseISO(m.interv_date), { day: '2-digit', month: '2-digit' }))}${m.interv_time ? ' ' + esc(m.interv_time) : ''}` : '<span class="muted">—</span>'}</td>
      <td>${esc(m.technician)}</td>
      ${MIG_FOLLOW.concat(MIG_STEPS).map(([k]) => `<td>${migSelect(m, k)}</td>`).join('')}
      <td><span class="mig-prog">${migProgress(m)}/${MIG_STEPS.length}</span></td>
      <td><button type="button" class="btn ghost small" data-mig-rdv="${m.id}" title="Créer le rendez-vous Outlook">${ic('calendar')}RDV</button></td></tr>`).join('') || `<tr><td colspan="${MIG_FOLLOW.length + MIG_STEPS.length + 7}" class="muted">Aucun résultat avec ces filtres.</td></tr>`}</tbody></table>`;
}
function openMigForm(m) {
  const v = m || { firstname: '', lastname: '', mail: '', uid: '', pc: '', pc_model: '', technician: '', ou_w11: '', license: '', m365_attrs: '', note: '', interv_date: '', interv_time: '', service: '' };
  const inp = (k, l) => `<label>${l}<input name="${k}" value="${esc(v[k] || '')}" autocomplete="off"></label>`;
  const sel = (k, l) => `<label>${l}<select name="${k}">${MIG_STATES.map((s) => `<option value="${s}"${(v[k] || '') === s ? ' selected' : ''}>${s || '—'}</option>`).join('')}</select></label>`;
  openModal(`<div class="modal-head"><h2>${m ? 'Modifier la migration' : 'Nouvelle migration'}</h2></div>
    <form id="migForm">
      <div class="f-row">${inp('firstname', 'Prénom')}${inp('lastname', 'Nom')}</div>
      <div class="f-row">${inp('mail', 'Mail')}${inp('uid', 'ID')}<label>Service<input name="service" list="migSvcList" value="${esc(v.service || '')}" autocomplete="off"><datalist id="migSvcList">${migServices(true).map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label></div>
      <div class="f-row">${inp('pc', 'PC')}${inp('pc_model', 'Modèle du PC')}</div>
      <div class="f-row">${inp('technician', 'Technicien')}<label>Date d'intervention<input type="date" name="interv_date" value="${esc(v.interv_date || '')}"></label><label>Heure<input type="time" name="interv_time" value="${esc(v.interv_time || '')}"></label></div>
      <h4>Suivi</h4>
      <div class="f-row">${MIG_FOLLOW.map(([k, l]) => sel(k, l)).join('')}</div>
      <div class="f-row mig-steps">${MIG_STEPS.map(([k, l]) => sel(k, l)).join('')}</div>
      <h4>Windows 11 et Microsoft 365</h4>
      <div class="f-row">${inp('ou_w11', 'OU Win 11')}${inp('license', 'Licence')}${inp('m365_attrs', 'Attributs M365')}</div>
      <div class="f-row one"><label>Note<textarea name="note" rows="3">${esc(v.note || '')}</textarea></label></div>
      <div class="f-actions split"><div>${m ? `<button type="button" class="btn danger" id="migDel">${ic('trash')}Supprimer</button>` : ''}</div>
        <div class="f-actions-r">${m ? `<button type="button" class="btn ghost" id="migRdvBtn">${ic('calendar')}Créer le rendez-vous</button>` : ''}<button type="button" class="btn ghost" data-close>Annuler</button><button type="submit" class="btn primary">Enregistrer</button></div></div>
    </form>`);
  $('#migForm [name=firstname]').focus();
  $('#migRdvBtn')?.addEventListener('click', () => openMigRdv(m));
  $('#migDel')?.addEventListener('click', async (e) => {
    if (!armed(e.currentTarget, 'Confirmer la suppression')) return;
    try { await api(`migs/${m.id}`, { method: 'DELETE' }); closeModal(); await loadMigs(); } catch (er) { fail(er); }
  });
  $('#migForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const body = Object.fromEntries(new FormData(ev.target).entries());
    try {
      await api(m ? `migs/${m.id}` : 'migs', { method: m ? 'PUT' : 'POST', body });
      closeModal(); await loadMigs();
    } catch (er) { fail(er); }
  });
}
const MIG_ORDER = ['firstname', 'lastname', 'mail', 'uid', 'pc', 'pc_model', 'compat', 'trend', 'contact', 'relance', 'interv_date', 'interv_time', 'technician', 'backup', 'backup_manual', 'w11', 'ou_w11', 'license', 'm365_attrs', 'm365', 'teams', 'intune', 'exchange', 'service'];
const MIG_ALIAS = { prenom: 'firstname', nom: 'lastname', mail: 'mail', id: 'uid', pc: 'pc', modelepc: 'pc_model', compatible: 'compat', supptrendmicro: 'trend', contact: 'contact', relance: 'relance', datedintervention: 'interv_date', heuredintervention: 'interv_time', technicien: 'technician', sauvegarde: 'backup', sauvegardemanuel: 'backup_manual', windows11: 'w11', ouwin11: 'ou_w11', licence: 'license', atrtibutsm365: 'm365_attrs', attributsm365: 'm365_attrs', '365': 'm365', teams: 'teams', intune: 'intune', exchange: 'exchange', service: 'service', services: 'service' };
function parseMigPaste(txt) {
  const key = (s) => normS(s);
  const lines = txt.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  let cols = MIG_ORDER, start = 0;
  const first = lines[0].split('\t').map(key);
  if (first.filter((c) => MIG_ALIAS[c]).length >= 3) { cols = first.map((c) => MIG_ALIAS[c] || null); start = 1; }
  const STATE_KEYS = ['compat', 'trend', 'contact', 'relance', 'backup', 'backup_manual', 'w11', 'm365', 'teams', 'intune', 'exchange'];
  return lines.slice(start).map((ln) => {
    const o = {};
    ln.split('\t').forEach((cell, i) => {
      const k = cols[i]; if (!k) return;
      let c = cell.trim();
      if (STATE_KEYS.includes(k)) {
        c = c.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
        if (c === 'NA') c = 'N/A';
        if (!MIG_STATES.includes(c)) c = '';
      } else if (k === 'interv_date') {
        const m = c.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
        c = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : /^\d{4}-\d{2}-\d{2}/.test(c) ? c.slice(0, 10) : '';
      } else if (k === 'interv_time') {
        const m = c.match(/^(\d{1,2})\s*[h:](\d{2})?/i);
        c = m ? `${m[1].padStart(2, '0')}:${m[2] || '00'}` : '';
      }
      o[k] = c;
    });
    return o;
  }).filter((o) => Object.values(o).some(Boolean));
}
function openMigImport() {
  openModal(`<div class="modal-head"><h2>Importer depuis Excel</h2></div>
    <form id="migImp"><p class="hint">Dans Excel, sélectionne tes lignes (avec la ligne d'en-têtes si tu veux), copie (Ctrl+C) puis colle ici (Ctrl+V). Sans en-têtes, l'ordre des colonnes doit être : Prénom, Nom, Mail, ID, PC, Modèle PC, Compatible, Supp Trend Micro, Contact, Relance, Date d'intervention, Heure d'intervention, Technicien, Sauvegarde, Sauvegarde (manuel), Windows 11, OU Win 11, Licence, Attributs M365, 365, Teams, Intune, Exchange, Service (en dernier).</p>
      <textarea id="migPaste" rows="8" placeholder="Colle ici…"></textarea>
      <p class="muted small" id="migPreview"></p>
      <div class="f-actions"><button type="button" class="btn ghost" data-close>Annuler</button><button type="submit" class="btn primary">Importer</button></div></form>`);
  $('#migPaste').focus();
  $('#migPaste').addEventListener('input', () => { const n = parseMigPaste($('#migPaste').value).length; $('#migPreview').textContent = n ? `${n} ligne${n > 1 ? 's' : ''} détectée${n > 1 ? 's' : ''}.` : ''; });
  $('#migImp').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const rows = parseMigPaste($('#migPaste').value);
    if (!rows.length) return toast('Rien à importer', 'err');
    try {
      const r = await api('migs/import', { method: 'POST', body: { rows } });
      closeModal(); toast(`${r.added} ligne${r.added > 1 ? 's' : ''} importée${r.added > 1 ? 's' : ''}${r.skipped ? `, ${r.skipped} ignorée(s)` : ''}`, 'ok'); await loadMigs();
    } catch (er) { fail(er); }
  });
}
async function migPing(btn) {
  const hosts = [...new Set((S.migs || []).map((m) => m.pc).filter(Boolean))];
  if (!hosts.length) return toast('Aucun PC à vérifier', 'ok');
  btn.disabled = true;
  try {
    const res = await api('ping', { method: 'POST', body: { free: true, hosts } });
    Object.assign(S.ping, res.results); S.pingAt = res.at;
    const down = hosts.filter((h) => res.results[h] && res.results[h].state !== 'up').length;
    toast(`${hosts.length - down} en ligne, ${down} éteints ou introuvables`, 'ok');
  } catch (e) { fail(e); }
  btn.disabled = false; renderMigs();
}
document.addEventListener('change', async (ev) => {
  const sel = ev.target.closest('[data-mig-state]');
  if (sel) {
    try {
      const upd = await api(`migs/${sel.dataset.id}`, { method: 'PUT', body: { [sel.dataset.migState]: sel.value } });
      const i = S.migs.findIndex((x) => x.id === upd.id); if (i >= 0) S.migs[i] = upd;
      renderMigs();
    } catch (e) { fail(e); loadMigs(); }
    return;
  }
  const f = ev.target.closest('[data-mig-f]');
  if (f) { S.migF[f.dataset.migF] = f.value; renderMigs(); }
});
document.addEventListener('input', (ev) => {
  const f = ev.target.closest('[data-mig-f=q]');
  if (!f) return;
  S.migF.q = f.value; renderMigs();
});

/* ---------- Rendez-vous de migration détectés dans l'agenda */
async function migAgendaCheck() {
  const s = S.settings || {};
  const box = $('#migAgenda');
  if (!box || !s.agenda_source || s.agenda_source === 'off' || !(s.mig_siege_path || '').trim()) return;
  S.migAgendaAt = Date.now();
  try {
    let r = await api('migs/agenda');
    if (s.mig_auto_import && r.new.length) {
      const done = await api('migs/agenda', { method: 'POST', body: { keys: r.new.map((x) => x.key), ignore: [] } });
      if (done.added) { toast(`${plural(done.added, 'rendez-vous', 'rendez-vous')} importé${done.added > 1 ? 's' : ''} depuis l'agenda`, 'ok'); S.migs = await api('migs'); if (S.page === 'migrations') renderMigs(); }
      r = { ...r, new: [] };
    }
    const b = $('#migAgenda');
    if (!b) return;
    b.innerHTML = r.new.length ? `<div class="mig-banner"><span><b>${plural(r.new.length, 'nouveau rendez-vous', 'nouveaux rendez-vous')}</b> de migration détecté${r.new.length > 1 ? 's' : ''} dans ton agenda.</span><button type="button" class="btn primary small" data-mig-agenda>Voir et importer</button></div>` : '';
  } catch (e) { /* silencieux : l'erreur s'affiche si tu ouvres « RDV de l'agenda » */ }
}
/* ---- Rapport par service (migrations siège) : tout est lu dans le fichier du projet (Windows 11 OK = fait, sinon on regarde la date) */
const SG_BUCKETS = [['fait', 'Faites', 'Windows 11 sur OK'], ['aujourdhui', "Prévues aujourd'hui", 'pas encore OK, date du jour'], ['reporte', 'Reportées / à venir', 'pas OK, date plus tard'],
  ['replanifier', 'À replanifier', 'pas OK, date dépassée'], ['echec', 'Échecs', 'Windows 11 sur NON'], ['sans_date', 'Sans date', 'pas OK, pas de date']];
async function openSiegeReport(service) {
  openModal(`<div class="modal-head"><h2>Rapport par service</h2></div><div id="sgBody"><p class="muted">Lecture du classeur siège…</p></div>`);
  let r;
  try { r = await api('avancement/rapport?' + (S.avProject ? `project=${S.avProject}&` : '') + (service ? 'service=' + encodeURIComponent(service) : '')); }
  catch (e) { $('#sgBody').innerHTML = `<p class="hint">${esc(e.message || String(e))}</p><div class="f-actions"><button type="button" class="btn ghost" data-close>Fermer</button></div>`; return; }
  const dfmt = (d) => d ? fmtDay(parseISO(d), { day: 'numeric', month: 'short' }) : '—';
  const g = r.services.find((x) => x.service === service);
  const opts = `<option value="">Choisis un service…</option>` + r.services.map((x) => `<option value="${esc(x.service)}"${x.service === service ? ' selected' : ''}>${esc(x.service)} (${x.total})</option>`).join('');
  let body = '';
  if (!r.services.length) body = `<p class="hint">Aucun tableau reconnu dans « ${esc(r.file)} » (${plural(r.sheets_read, 'feuille lue', 'feuilles lues')}). Je cherche une ligne d'en-têtes avec « Windows 11 » et « Date d'intervention ».</p>`;
  else if (g) {
    const pctDone = g.total ? Math.round(g.fait / g.total * 100) : 0;
    const tiles = [['Total des postes', g.total], ...SG_BUCKETS.filter(([k]) => g[k] || k === 'fait').map(([k, l, h]) => [l, g[k], h])];
    const lines = [`Rapport migrations Windows 11 : ${g.service} (au ${dfmt(r.today)})`, `Total des postes : ${g.total}`, `Faites : ${g.fait} (${pctDone} %)`];
    SG_BUCKETS.slice(1).forEach(([k, l]) => { if (g[k]) lines.push(`${l} : ${g[k]}`); });
    const by = (k) => r.rows.filter((x) => x.bucket === k);
    const detail = (k, l) => { const rows = by(k); if (!rows.length) return ''; rows.forEach((x) => lines.push(`- ${x.name || x.pc}${x.pc && x.name ? ' (' + x.pc + ')' : ''} : ${l.toLowerCase()}${x.date ? ' le ' + dfmt(x.date) : ''}`));
      return `<details class="ag-others"${k === 'fait' ? '' : ' open'}><summary>${esc(l)} (${rows.length})</summary><ul class="ag-orgs">${rows.map((x) => `<li><span><b>${esc(x.name || x.pc)}</b> <span class="muted small">${x.pc && x.name ? '· ' + esc(x.pc) : ''}${x.tech ? ' · ' + esc(x.tech) : ''}${x.date ? ' · ' + (k === 'reporte' ? 'reporté au ' : '') + esc(dfmt(x.date)) : ''}</span></span></li>`).join('')}</ul></details>`; };
    const details = SG_BUCKETS.slice(1).map(([k, l]) => detail(k, l)).join('');
    const doneList = detail('fait', 'Faites');
    S.sgText = lines.join('\n');
    body = `<div class="mig-sum">${tiles.map(([l, v, h]) => `<div class="mig-stat"${h ? ` title="${esc(h)}"` : ''}><b>${v}</b><span>${esc(l)}</span></div>`).join('')}</div>
      <div class="pp-label"><span>Avancement du service</span><b>${pctDone} %</b></div>${progressHTML(g.total ? g.fait / g.total : 0)}
      <div style="margin-top:12px">${details}${doneList}</div>
      <div class="f-actions"><button type="button" class="btn ghost" id="sgCopy">Copier le rapport</button></div>`;
  } else body = `<p class="muted">Choisis un service pour voir son rapport.</p>`;
  $('#sgBody').innerHTML = `<label>Service<select id="sgSel">${opts}</select></label><p class="muted small">Lu dans « ${esc(r.path || r.file)} » (${plural(r.sheets_read, 'feuille', 'feuilles')}). Le fichier n'est jamais modifié.</p>${body}`;
  $('#sgSel').addEventListener('change', (ev) => openSiegeReport(ev.target.value));
  const cp = $('#sgCopy'); if (cp) cp.addEventListener('click', () => copyText(S.sgText, 'Rapport copié'));
}

async function openMigAgenda() {
  openModal(`<div class="modal-head"><h2>RDV de l'agenda</h2></div><div id="agBody"><p class="muted">Lecture de ton agenda…</p></div>`);
  let r;
  try { r = await api('migs/agenda'); } catch (e) { $('#agBody').innerHTML = `<p class="hint">${esc(e.message || String(e))}</p><div class="f-actions"><button type="button" class="btn ghost" data-close>Fermer</button></div>`; return; }
  const when = (x) => `${fmtDay(parseISO(x.start.slice(0, 10)), { weekday: 'short', day: 'numeric', month: 'short' })}${x.allday ? '' : ' à ' + frHour(x.start.slice(11, 16))}`;
  $('#agBody').innerHTML = `
    <p class="hint">Rendez-vous de la semaine dernière et des 60 prochains jours dont l'objet contient un mot-clé et dont la personne n'est pas dans ton classeur siège. Rien n'est modifié dans Outlook.</p>
    ${r.new.length ? `<form id="agForm"><div class="mail-who ag-list">${r.new.map((x) => `<label class="check"><input type="checkbox" data-key="${x.key}" checked> <span><b>${esc(x.title)}</b><br><span class="muted small">${esc(when(x))} · demandé par ${esc(x.organizer || '?')} · ${x.firstname || x.lastname ? 'personne : ' + esc(`${x.firstname} ${x.lastname}`.trim()) : 'personne à compléter'}${x.mail ? ' · ' + esc(x.mail) : ''}${x.pc ? ' · PC ' + esc(x.pc) : ''}${x.pc_model ? ' (' + esc(x.pc_model) + ')' : ''}${x.service ? ' · ' + esc(x.service) : ''}</span></span></label>`).join('')}</div>
      <div class="f-actions"><button type="button" class="btn ghost" id="agIgnore">Ne plus proposer les non cochés</button><button type="submit" class="btn primary" id="agGo">Importer la sélection</button></div></form>`
      : `<p>Aucun nouveau rendez-vous à importer.${r.known ? ` (${plural(r.known, 'rendez-vous déjà traité', 'rendez-vous déjà traités')})` : ''}</p>`}
    <details class="ag-others"><summary>Tester la lecture du classeur siège</summary><form id="agTest" class="f-row"><label>Cherche un nom (comme « Durand Marie »)<input name="q" autocomplete="off"></label><button class="btn ghost small" type="submit">Chercher</button></form><div id="agTestOut"></div></details>
    ${r.siege_count || r.intable_count ? `<p class="muted small">${r.siege_count ? plural(r.siege_count, 'rendez-vous', 'rendez-vous') + ' du siège ignoré' + (r.siege_count > 1 ? 's' : '') + ' (personne présente dans ton classeur siège)' : ''}${r.siege_count && r.intable_count ? ', ' : ''}${r.intable_count ? plural(r.intable_count, 'rendez-vous', 'rendez-vous') + ' déjà dans le tableau' : ''}.</p>` : ''}
    ${r.known_list.length ? `<details class="ag-others"${r.known_list.some((x) => x.differs || x.status === 'ignored' || x.mig_id === null) ? ' open' : ''}><summary>${plural(r.known_list.length, 'rendez-vous déjà traité', 'rendez-vous déjà traités')} (importés ou écartés auparavant)</summary><ul class="ag-orgs">${r.known_list.map((x) => `<li><span><b>${esc(x.title)}</b> <span class="muted small">· ${esc(fmtDay(parseISO(x.start.slice(0, 10)), { day: 'numeric', month: 'short' }))} · ${x.status === 'ignored' ? 'ignoré' : x.mig_id === null ? 'importé puis ligne supprimée' : 'ligne « ' + esc(x.row_name || '?') + ' »'}${x.differs ? ` · le rendez-vous indique « ${esc(`${x.firstname} ${x.lastname}`.trim() || x.pc || '?')} »` : ''}</span></span>${x.differs ? `<button type="button" class="btn ghost small" data-ag-fix="${x.key}">Corriger la ligne</button>` : (x.status === 'ignored' || x.mig_id === null) ? `<button type="button" class="btn ghost small" data-ag-restore="${x.key}">Remettre dans la liste</button>` : ''}</li>`).join('')}</ul>${r.known_list.some((x) => x.differs) ? '<p class="muted small">« Corriger » remplace le nom, le mail, l\'ID, le PC, le modèle et le service de la ligne par ce que dit le rendez-vous.</p>' : ''}${r.known_list.filter((x) => x.differs).length > 1 ? '<div class="f-actions"><button type="button" class="btn primary small" data-ag-fix="">Corriger toutes les lignes</button></div>' : ''}</details>` : ''}
    ${r.new.length ? '' : '<div class="f-actions"><button type="button" class="btn ghost" data-close>Fermer</button></div>'}`;
  const agTest = $('#agTest');
  if (agTest) agTest.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const out = $('#agTestOut'), q = agTest.q.value.trim();
    if (!q) return;
    out.textContent = 'Recherche…';
    try {
      const t = await api('migs/siege-test?q=' + encodeURIComponent(q));
      out.innerHTML = `<p class="muted small">Classeur lu : ${plural(t.sheets, 'feuille', 'feuilles')}, ${plural(t.rows, 'ligne non vide', 'lignes non vides')}${t.skipped.length ? ` (feuilles sautées : ${esc(t.skipped.join(', '))})` : ''}.</p>`
        + (t.hits.length ? `<ul class="ag-orgs">${t.hits.map((h) => `<li><span><b>${esc(h.sheet)}</b> <span class="muted small">ligne ${h.row} : ${esc(h.cells.join(' | '))}</span></span></li>`).join('')}</ul>` : '<p class="hint">Aucune ligne du classeur ne contient tous ces mots.</p>');
    } catch (e) { out.innerHTML = `<p class="hint">${esc(e.message || String(e))}</p>`; }
  });
  $$('#agBody [data-ag-fix]').forEach((b) => b.addEventListener('click', async () => {
    try { const d = await api('migs/agenda/refresh', { method: 'POST', body: { keys: b.dataset.agFix ? [b.dataset.agFix] : [] } }); toast(`${plural(d.updated, 'ligne')} corrigée${d.updated > 1 ? 's' : ''}`, 'ok'); await loadMigs(); openMigAgenda(); } catch (e) { fail(e); }
  }));
  $$('#agBody [data-ag-restore]').forEach((b) => b.addEventListener('click', async () => {
    try { await api('migs/agenda/restore', { method: 'POST', body: { keys: [b.dataset.agRestore] } }); S.migAgendaAt = 0; openMigAgenda(); } catch (e) { fail(e); }
  }));
  const f = $('#agForm');
  if (!f) return;
  const split = () => ({ keys: $$('#agForm [data-key]:checked').map((i) => i.dataset.key), ignore: $$('#agForm [data-key]:not(:checked)').map((i) => i.dataset.key) });
  const send = async (body) => {
    try {
      const d = await api('migs/agenda', { method: 'POST', body });
      closeModal(); if (d.added) toast(`${plural(d.added, 'migration')} ajoutée${d.added > 1 ? 's' : ''} (catégorie hors siège)`, 'ok');
      S.migAgendaAt = 0; await loadMigs();
    } catch (e) { fail(e); }
  };
  f.addEventListener('submit', (ev) => { ev.preventDefault(); const x = split(); if (!x.keys.length) return toast('Rien de coché', 'err'); send({ keys: x.keys, ignore: [] }); });
  $('#agIgnore').addEventListener('click', () => { const x = split(); if (!x.ignore.length) return toast('Tout est coché', 'err'); send({ keys: x.keys, ignore: x.ignore }); });
}

/* ---------- Mails et rendez-vous (brouillons Outlook, jamais envoyés) */
const MAIL_KEYS = ['mig_keywords', 'mig_siege_path', 'mig_siege_sheet', 'my_name', 'mail_cc', 'mail_attach', 'tpl_dispo_subject', 'tpl_dispo_body', 'tpl_rdv_subject', 'tpl_rdv_body', 'rdv_minutes', 'rdv_location'];
const MAIL_RE = /^[^@\s;,<>"]+@[^@\s;,<>"]+\.[^@\s;,<>"]+$/;
const tplFill = (str, vars) => String(str || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (all, k) => (k in vars ? vars[k] : all)).replace(/[ \t]{2,}/g, ' ').replace(/ +([.,])/g, '$1').replace(/[ \t]+\n/g, '\n');
function migServices(withSettings) {
  const set = new Set((S.migs || []).map((m) => m.service).filter(Boolean));
  if (withSettings) (S.settings?.services || []).forEach((x) => set.add(x.name));
  return [...set].sort((a, b) => a.localeCompare(b, 'fr'));
}
function weekOptions() {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const dow = (t.getDay() + 6) % 7;
  const thisMon = addDays(t, -dow);
  const first = dow > 2 ? addDays(thisMon, 7) : thisMon;   // à partir de jeudi, la semaine en cours est trop tard
  return [0, 1, 2, 3].map((i) => {
    const a = addDays(first, 7 * i), b = addDays(a, 4);
    const mo = (d) => d.toLocaleDateString('fr-FR', { month: 'long' });
    const label = a.getMonth() === b.getMonth() ? `du ${a.getDate()} au ${b.getDate()} ${mo(b)}` : `du ${a.getDate()} ${mo(a)} au ${b.getDate()} ${mo(b)}`;
    const rel = Math.round((a - thisMon) / 604800000);
    return { value: iso(a), label, tag: rel === 0 ? ' (cette semaine)' : rel === 1 ? ' (semaine prochaine)' : '' };
  });
}
const frHour = (t) => (t || '').replace(':', 'h');
function mailResult(r, what) {
  if (r.method === 'outlook') toast(`${what} ouvert dans Outlook : relis-le puis envoie-le.`, 'ok');
  else if (r.opened) toast(`Outlook classique indisponible : ${what} ouvert depuis un fichier (${r.path.split(/[\\/]/).pop()}).`, 'ok');
  else toast(`Fichier créé : ${r.path} (ouvre-le avec Outlook).`, 'ok');
}
function openMigMail() {
  const all = S.migs || [], svcs = migServices();
  if (!all.length) return toast('Ajoute d\'abord des personnes dans le tableau', 'err');
  const weeks = weekOptions(), s = S.settings || {};
  const startSvc = S.migF.service || svcs[0] || '';
  const attach = (s.mail_attach || '').split('\n').filter(Boolean);
  openModal(`<div class="modal-head"><h2>Demander les disponibilités</h2></div>
    <form id="mailForm">
      <p class="hint">Un seul mail : personne dans « À », ta cheffe en Cc, et toutes les personnes cochées en Cci (elles ne se voient pas et ne peuvent pas répondre à tous). Il est créé en brouillon : rien ne part tant que tu n'as pas cliqué sur Envoyer dans Outlook.</p>
      <div class="f-row"><label>Service<select name="service">${svcs.map((x) => `<option${x === startSvc ? ' selected' : ''}>${esc(x)}</option>`).join('')}<option value="">Toutes les personnes (sans filtre)</option></select></label>
        <label>Semaine<select name="week">${weeks.map((w) => `<option value="${w.value}" data-label="${esc(w.label)}">Semaine ${esc(w.label)}${w.tag}</option>`).join('')}</select></label></div>
      <div id="mailWho" class="mail-who"></div>
      <div class="f-row one"><label>Cc (ta cheffe)<input name="cc" value="${esc(s.mail_cc || '')}" placeholder="prenom.nom@entreprise.fr" autocomplete="off"></label></div>
      <div class="f-row one"><label>Objet<input name="subject" autocomplete="off"></label></div>
      <div class="f-row one"><label>Texte<textarea name="body" rows="9"></textarea></label></div>
      ${attach.length ? `<label class="check"><input type="checkbox" name="attach" checked> Joindre : ${esc(attach.map((x) => x.split(/[\\/]/).pop()).join(', '))}</label>`
        : '<p class="muted small">Aucune pièce jointe réglée (Paramètres, « Mails et rendez-vous »).</p>'}
      <label class="check"><input type="checkbox" name="mark" checked> Passer « Contact » à EN COURS pour les personnes cochées</label>
      <div class="f-actions"><button type="button" class="btn ghost" data-close>Annuler</button><button type="submit" class="btn primary" id="mailGo">Créer le brouillon dans Outlook</button></div>
    </form>`);
  const f = $('#mailForm');
  let dirty = false;
  const people = () => all.filter((m) => !f.service.value || m.service === f.service.value);
  const vars = () => ({ semaine: f.week.selectedOptions[0].dataset.label, service: f.service.value || 'DSI', moi: s.my_name || '' });
  const fillText = () => {
    if (dirty) return;
    f.subject.value = tplFill(s.tpl_dispo_subject, vars());
    f.body.value = tplFill(s.tpl_dispo_body, vars());
  };
  const drawWho = () => {
    const list = people();
    $('#mailWho').innerHTML = list.length ? list.map((m) => {
      const ok = MAIL_RE.test(m.mail || ''), fresh = !m.contact || m.contact === 'A FAIRE';
      return `<label class="check${ok ? '' : ' off'}"><input type="checkbox" data-who="${m.id}"${ok && fresh ? ' checked' : ''}${ok ? '' : ' disabled'}> ${esc(migName(m))} <span class="muted small">${ok ? esc(m.mail) : 'pas d\'adresse mail'}${ok && !fresh ? ` · déjà « ${esc(m.contact)} »` : ''}</span></label>`;
    }).join('') : '<p class="muted small">Personne dans ce service.</p>';
    count();
  };
  const checked = () => $$('#mailWho [data-who]:checked').map((i) => all.find((m) => String(m.id) === i.dataset.who));
  const count = () => { const n = checked().length; $('#mailGo').disabled = !n; $('#mailGo').textContent = n ? `Créer le brouillon (${plural(n, 'personne')} en Cci)` : 'Aucune personne cochée'; };
  f.service.addEventListener('change', () => { drawWho(); fillText(); });
  f.week.addEventListener('change', fillText);
  [f.subject, f.body].forEach((el) => el.addEventListener('input', () => { dirty = true; }));
  $('#mailWho').addEventListener('change', count);
  drawWho(); fillText();
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const who = checked();
    if (!who.length) return;
    const ccList = f.cc.value.split(/[;,\s]+/).filter(Boolean);
    if (ccList.some((x) => !MAIL_RE.test(x))) return toast('Adresse de la cheffe invalide', 'err');
    const btn = $('#mailGo'); btn.disabled = true;
    try {
      if (f.cc.value.trim() !== (s.mail_cc || '').trim()) S.settings = await api('settings', { method: 'PUT', body: { mail_cc: f.cc.value } });
      const r = await api('mail/draft', { method: 'POST', body: { to: [], cc: ccList, bcc: who.map((m) => m.mail), subject: f.subject.value, body: f.body.value, attach: !!f.attach?.checked } });
      if (f.mark.checked) await api('migs/bulk', { method: 'POST', body: { ids: who.map((m) => m.id), field: 'contact', value: 'EN COURS' } });
      closeModal(); mailResult(r, 'Brouillon'); await loadMigs();
    } catch (e) { btn.disabled = false; fail(e); }
  });
}
function openMigRdv(m) {
  if (!m) return;
  if (!m.interv_date || !m.interv_time) { toast('Renseigne d\'abord la date et l\'heure d\'intervention de cette ligne', 'err'); return openMigForm(m); }
  if (!MAIL_RE.test(m.mail || '')) { toast('Cette ligne n\'a pas d\'adresse mail valide', 'err'); return openMigForm(m); }
  const s = S.settings || {};
  const vars = { prenom: m.firstname, nom: m.lastname, mail: m.mail, id: m.uid, pc: m.pc, modele_pc: m.pc_model, technicien: m.technician, service: m.service,
    date: fmtDay(parseISO(m.interv_date), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), heure: frHour(m.interv_time), moi: s.my_name || '' };
  openModal(`<div class="modal-head"><h2>Créer le rendez-vous</h2></div>
    <form id="rdvForm">
      <p class="hint">${esc(migName(m))} · ${esc(vars.date)} à ${esc(vars.heure)}. L'invitation s'ouvre dans Outlook : relis-la puis clique sur Envoyer.</p>
      <div class="f-row one"><label>Objet<input name="subject" value="${esc(tplFill(s.tpl_rdv_subject, vars))}" autocomplete="off"></label></div>
      <div class="f-row"><label>Lieu<input name="location" value="${esc(s.rdv_location || '')}" autocomplete="off"></label><label>Durée (min)<input type="number" name="minutes" min="5" max="480" step="5" value="${esc(s.rdv_minutes || 60)}"></label></div>
      <div class="f-row one"><label>Texte de l'invitation<textarea name="body" rows="9">${esc(tplFill(s.tpl_rdv_body, vars))}</textarea></label></div>
      <label class="check"><input type="checkbox" name="mark" checked> Passer « Contact » à PREVU</label>
      <div class="f-actions"><button type="button" class="btn ghost" data-close>Annuler</button><button type="submit" class="btn primary" id="rdvGo">Créer l'invitation dans Outlook</button></div>
    </form>`);
  $('#rdvForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target, btn = $('#rdvGo'); btn.disabled = true;
    try {
      const r = await api('mail/meeting', { method: 'POST', body: { to: [m.mail], subject: f.subject.value, body: f.body.value, location: f.location.value, minutes: Number(f.minutes.value), date: m.interv_date, time: m.interv_time } });
      if (f.mark.checked) await api('migs/bulk', { method: 'POST', body: { ids: [m.id], field: 'contact', value: 'PREVU' } });
      closeModal(); mailResult(r, 'Rendez-vous'); await loadMigs();
    } catch (e) { btn.disabled = false; fail(e); }
  });
}

/* ================================================================ Notes rapides */
async function loadNotes() {
  try { S.notes = await api('notes'); } catch (e) { fail(e); }
  if (S.page === 'notes') renderNotes();
}
function renderNotes() {
  const el = $('#noteList');
  if (!el) return;
  const list = S.notes || [];
  el.innerHTML = list.length ? list.map((n) => `<div class="note-row${n.done ? ' done' : ''}" data-note="${n.id}">
      <button type="button" class="note-check" data-note-act="toggle" aria-label="Fait">${n.done ? ic('check') : ''}</button>
      <span class="note-text pre">${esc(n.text)}</span>
      <span class="note-btns"><button type="button" class="btn ghost small" data-note-act="task">${ic('plus')}Tâche</button>
      <button type="button" class="btn ghost small" data-note-act="del">${ic('trash')}</button></span></div>`).join('')
    : '<div class="empty-mini">Aucune note. Tape-en une ci-dessus.</div>';
}
async function noteAct(btn) {
  const id = btn.closest('[data-note]').dataset.note;
  const n = (S.notes || []).find((x) => String(x.id) === id);
  if (!n) return;
  try {
    const act = btn.dataset.noteAct;
    if (act === 'toggle') await api(`notes/${id}`, { method: 'PUT', body: { done: !n.done } });
    if (act === 'del') { if (!armed(btn, 'Confirmer ?')) return; await api(`notes/${id}`, { method: 'DELETE' }); }
    if (act === 'task') {
      await api('tasks', { method: 'POST', body: { title: n.text.split('\n')[0].slice(0, 300), description: n.text.includes('\n') ? n.text : '' } });
      await api(`notes/${id}`, { method: 'PUT', body: { done: true } });
      toast('Tâche créée', 'ok'); await refresh();
    }
    await loadNotes();
  } catch (e) { fail(e); }
}

/* ================================================================ Recherche globale */
function openSearch() {
  openModal(`<div class="modal-head"><h2>Rechercher</h2></div>
    <div class="search-box"><input id="gsInput" type="search" placeholder="Tâche, projet, journal, note, poste, personne…" autocomplete="off"></div>
    <div id="gsRes" class="gs-res"><div class="empty-mini">Tape au moins 2 lettres.</div></div>`);
  const inp = $('#gsInput'); inp.focus();
  let timer, seq = 0, hits = [], cur = 0;
  const ICON = { task: 'kanban', project: 'folder', log: 'edit', note: 'edit', rdv: 'chart', mig: 'template' };
  const draw = () => {
    $('#gsRes').innerHTML = hits.length ? hits.map((x, k) => `<button type="button" class="gs-item${k === cur ? ' cur' : ''}" data-gs="${k}">${ic(ICON[x.type] || 'search')}<span><b>${esc(x.title)}</b><span class="muted small">${esc(x.sub)}</span></span></button>`).join('')
      : `<div class="empty-mini">${inp.value.trim().length < 2 ? 'Tape au moins 2 lettres.' : 'Aucun résultat.'}</div>`;
  };
  const go = (x) => {
    closeModal();
    if (x.type === 'task') { const t = S.tasks.find((y) => y.id === x.id); location.hash = '#/taches'; if (t) setTimeout(() => openTaskForm(t), 150); }
    else if (x.type === 'project' || x.type === 'log') location.hash = `#/projets/${x.id}`;
    else if (x.type === 'rdv') location.hash = `#/projets/${x.id}/avancement`;
    else if (x.type === 'mig') { location.hash = '#/migrations'; setTimeout(() => { const m = (S.migs || []).find((y) => y.id === x.id); if (m) openMigForm(m); }, 400); }
    else location.hash = '#/notes';
  };
  inp.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const q = inp.value.trim(), my = ++seq;
      if (q.length < 2) { hits = []; return draw(); }
      try { const r = await api(`search?q=${encodeURIComponent(q)}`); if (my === seq) { hits = r; cur = 0; draw(); } } catch (e) { /* ignore */ }
    }, 200);
  });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { cur = (cur + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; draw(); $('.gs-item.cur')?.scrollIntoView({ block: 'nearest' }); } }
    if (e.key === 'Enter' && hits[cur]) { e.preventDefault(); go(hits[cur]); }
  });
  $('#gsRes').addEventListener('click', (e) => { const b = e.target.closest('[data-gs]'); if (b) go(hits[Number(b.dataset.gs)]); });
}

/* ================================================================ Liste de PC collée */
function openPcList() {
  openModal(`<div class="modal-head"><h2>Vérifier une liste de PC</h2></div>
    <form id="pcForm">
      <p class="hint">Colle des noms de PC (un par ligne, ou séparés par des espaces, virgules ou points-virgules).</p>
      <textarea id="pcText" rows="6" placeholder="PC-RENNES-001&#10;PC-RENNES-002"></textarea>
      <div class="f-actions"><button type="submit" class="btn primary" id="pcGo">${ic('sync')}Vérifier</button></div>
    </form><div id="pcRes"></div>`);
  $('#pcText').focus();
  $('#pcForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const hosts = [...new Set($('#pcText').value.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean))];
    if (!hosts.length) return;
    const go = $('#pcGo'); go.disabled = true; go.textContent = 'Vérification…';
    try {
      const res = await api('ping', { method: 'POST', body: { free: true, hosts } });
      Object.assign(S.ping, res.results);
      const rows = hosts.map((h) => ({ h, r: res.results[h] }));
      const down = rows.filter((x) => !x.r || x.r.state !== 'up').map((x) => x.h);
      $('#pcRes').innerHTML = `<p class="ping-sum">${rows.length - down.length} en ligne · ${down.length} éteints ou invalides</p>
        <div class="pc-list">${rows.map((x) => `<div><i class="ping-dot ${x.r ? x.r.state : 'down'}"></i><span class="mono">${esc(x.h)}</span><span class="muted small">${x.r ? PING_LBL[x.r.state] + (x.r.ms != null ? ` · ${x.r.ms} ms` : '') : 'Nom invalide'}</span></div>`).join('')}</div>
        ${down.length ? `<div class="f-actions"><button type="button" class="btn ghost" id="pcCopy">Copier les éteints (${down.length})</button></div>` : ''}`;
      $('#pcCopy')?.addEventListener('click', () => copyText(down.join('\n'), `${down.length} PC copiés`));
    } catch (e) { fail(e); }
    go.disabled = false; go.innerHTML = `${ic('sync')}Vérifier`;
  });
}
async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg, 'ok'); } catch (e) { toast('Copie impossible', 'err'); }
}

/* ================================================================ Assistant de premier lancement */
const PROFILES = {
  all: ['Tout', { heures: 1, taches: 1, projets: 1, avancement: 1, migrations: 1 }],
  ht: ['Heures + tâches', { heures: 1, taches: 1, projets: 0, avancement: 0 }],
  tp: ['Tâches + projets', { heures: 0, taches: 1, projets: 1, avancement: 1 }],
  t: ['Tâches seules', { heures: 0, taches: 1, projets: 0, avancement: 0 }],
};
function openSetup() {
  openModal(`
    <div class="modal-head"><h2>Bienvenue dans Bureau</h2></div>
    <form id="setupForm">
      <p class="hint">Choisis ce qui t'est utile : le menu et l'accueil s'adaptent. Tu pourras tout changer plus tard dans Paramètres → Modules.</p>
      <div class="profile-pick">${Object.entries(PROFILES).map(([k, [l]]) => `<button type="button" class="btn ghost" data-profile="${k}">${l}</button>`).join('')}</div>
      <div id="setupMods" class="mod-pick"></div>
      <div class="f-actions split"><div></div><div class="f-actions-r">
        <button type="button" class="btn ghost" id="setupLater">Plus tard</button>
        <button type="submit" class="btn primary">Commencer</button></div></div>
    </form>`);
  const box = $('#setupMods');
  box.innerHTML = MODS.map(([k, l, d]) => `<label class="check-row"><input type="checkbox" value="${k}" checked><span><b>${l}</b><span class="muted small"> · ${d}</span></span></label>`).join('');
  $$('[data-profile]').forEach((b) => b.addEventListener('click', () => {
    const prof = PROFILES[b.dataset.profile][1];
    $$('#setupMods input').forEach((i) => { i.checked = !!prof[i.value]; });
  }));
  const save = async (modules) => {
    try {
      S.settings = await api('settings', { method: 'PUT', body: { modules, setup_done: true } });
      closeModal(); renderNav(); render(); route();
    } catch (e) { fail(e); }
  };
  $('#setupLater').addEventListener('click', () => save(Object.fromEntries(MODS.map(([k]) => [k, modOn(k)]))));
  $('#setupForm').addEventListener('submit', (ev) => { ev.preventDefault(); save(readMods('#setupMods')); });
}

/* ================================================================ Navigation */
async function route() {
  let [page, sub, sub2] = location.hash.replace('#/', '').split('/');
  if (page === 'avancement') {
    const p = S.projects.find((x) => x.avancement && x.status !== 'done') || S.projects.find((x) => x.avancement);
    location.replace(p ? `#/projets/${p.id}/avancement` : '#/projets');
    return;
  }
  S.page = $(`#page-${page}`) ? page : 'accueil';
  if (S.settings && ['heures', 'taches', 'projets', 'migrations'].includes(S.page) && !modOn(S.page)) { location.replace('#/accueil'); return; }
  S.projectId = S.page === 'projets' && sub ? Number(sub) : null;
  S.avProject = null;
  if (S.projectId && sub2 === 'avancement') {
    if (S.settings && !modOn('avancement')) { location.replace(`#/projets/${S.projectId}`); return; }
    S.page = 'avancement';
    S.avProject = S.projectId;
    S.projectId = null;
  }
  $$('.page').forEach((p) => p.classList.toggle('active', p.id === `page-${S.page}`));
  if (S.page === 'parametres' && S.settings) renderSettings();
  if (S.projectId) {
    S.projectLog = [];
    try { S.projectLog = await api(`projects/${S.projectId}/log`); } catch (e) { fail(e); }
  }
  if (S.page === 'avancement') {
    const p = projById(S.avProject);
    $('#avTitle').textContent = p ? `Avancement · ${p.name}` : 'Avancement';
    const back = $('#avBack');
    back.href = `#/projets/${S.avProject}`;
    back.innerHTML = `${ic('back')}${esc(p ? p.name : 'Projets')}`;
  }
  render();
  if (S.page === 'accueil') { loadRdv(); loadAgenda(); }
  if (S.page === 'avancement') loadAv();
  if (S.page === 'notes') loadNotes();
  if (S.page === 'migrations') loadMigs();
  window.scrollTo(0, 0);
}

function toggleTheme() {
  const html = document.documentElement;
  const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
  document.body.classList.add('theme-anim');
  html.dataset.theme = next;
  try { localStorage.setItem('bureau-theme', next); } catch (e) { /* stockage indisponible */ }
  setTimeout(() => document.body.classList.remove('theme-anim'), 350);
}

/* ================================================================ Événements */
function bind() {
  window.addEventListener('hashchange', route);
  $('#themeToggle').addEventListener('click', toggleTheme);
  bindAv();

  // Délégation globale
  document.addEventListener('click', (ev) => {
    const tgt = ev.target;
    const timerBtn = tgt.closest('[data-timer-act]');
    if (timerBtn) return timerAct(timerBtn.dataset.timerAct);
    if (tgt.closest('[data-close]') || tgt.id === 'modal') return closeModal();
    const tg = tgt.closest('[data-nav-toggle]');
    if (tg) { ev.preventDefault(); try { localStorage.setItem(NAV_OPEN_KEY, navOpen() ? '0' : '1'); } catch (e) { /* ignore */ } return renderNav(); }
    if (tgt.closest('[data-new-task]')) return openTaskForm();
    if (tgt.closest('[data-report]')) return openReport();
    if (tgt.closest('[data-new-project]')) return openProjectForm();
    if (tgt.closest('[data-show-done]')) { S.showAllDone = true; return render(); }

    const toggle = tgt.closest('[data-toggle]');
    if (toggle) {
      const t = taskById(Number(toggle.dataset.toggle));
      saveTask(t.id, { status: toggle.checked ? 'done' : 'todo' }, { silent: true });
      if (toggle.checked) toast('Tâche terminée', 'ok');
      return;
    }
    const calNav = tgt.closest('[data-cal]');
    if (calNav) {
      const n = Number(calNav.dataset.cal);
      const m = S.calMonth;
      S.calMonth = n === 0 ? new Date(new Date().getFullYear(), new Date().getMonth(), 1) : new Date(m.getFullYear(), m.getMonth() + n, 1);
      return renderTasks();
    }
    const taskEl = tgt.closest('[data-task]');
    if (taskEl && !tgt.closest('input, button')) return openTaskForm(taskById(Number(taskEl.dataset.task)));
    const cell = tgt.closest('.cal-cell');
    if (cell) return openTaskForm(null, { due_date: cell.dataset.date });

    const logEdit = tgt.closest('[data-log-edit]');
    if (logEdit) {
      const l = S.projectLog.find((x) => String(x.id) === logEdit.dataset.logEdit);
      if (!l) return;
      openModal(`<div class="modal-head"><h2>Modifier l'entrée du journal</h2></div>
        <form id="logEditForm">
          <div class="f-row"><label>Date<input type="date" name="date" value="${esc(l.date)}" required></label></div>
          <textarea name="text" rows="8" required maxlength="5000">${esc(l.text)}</textarea>
          <div class="f-actions"><button type="button" class="btn ghost" data-close>Annuler</button><button type="submit" class="btn primary">Enregistrer</button></div>
        </form>`);
      $('#logEditForm textarea').focus();
      $('#logEditForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        try { await api(`log/${l.id}`, { method: 'PUT', body: { text: f.text.value, date: f.date.value } }); closeModal(); await refresh(); } catch (er) { fail(er); }
      });
      return;
    }
    const logDel = tgt.closest('[data-log-del]');
    if (logDel) {
      if (!armed(logDel, 'Supprimer ?')) return;
      return api(`log/${logDel.dataset.logDel}`, { method: 'DELETE' }).then(refresh).catch(fail);
    }
    if (tgt.closest('#editProject')) return openProjectForm(projById(S.projectId));
    if (tgt.closest('#newProject')) return openProjectForm();
    if (tgt.closest('#syncBtn')) return syncProject(tgt.closest('#syncBtn'));
    if (tgt.closest('#rdvRefresh')) { S.rdvLoading || (loadRdv({ force: true }), renderRdv()); return; }
  });

  // Ajouts rapides (kanban et page projet) + journal
  document.addEventListener('submit', async (ev) => {
    const qa = ev.target.id === 'noteForm' ? null : ev.target.closest('.quick-add');
    if (qa) {
      ev.preventDefault();
      const title = qa.title.value.trim();
      if (!title) return;
      const body = { title, status: qa.dataset.status || 'todo' };
      if (qa.id === 'projQuickAdd') body.project_id = S.projectId;
      else if (S.filter.project && S.filter.project !== 'none') body.project_id = Number(S.filter.project);
      try {
        await api('tasks', { method: 'POST', body });
        await refresh();
        const again = qa.id === 'projQuickAdd' ? $('#projQuickAdd input') : $(`.quick-add[data-status="${body.status}"] input`);
        again?.focus();
      } catch (e) { fail(e); }
      return;
    }
    if (ev.target.id === 'logForm') {
      ev.preventDefault();
      const f = ev.target;
      try {
        await api(`projects/${S.projectId}/log`, { method: 'POST', body: { date: f.date.value, text: f.text.value } });
        toast('Note ajoutée', 'ok');
        await refresh();
      } catch (e) { fail(e); }
    }
  });

  document.addEventListener('keydown', (ev) => {
    const modalOpen = !$('#modal').hidden;
    if (ev.key === 'Escape' && modalOpen) return closeModal();
    if (modalOpen && ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) {
      $('#modalBox form')?.requestSubmit();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); if (modalOpen) closeModal(); return openSearch(); }
    const typing = ev.target.closest('input, textarea, select, [contenteditable]');
    if (!modalOpen && !typing && ev.key === '/') { ev.preventDefault(); return openSearch(); }
    if (!modalOpen && !typing && !ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.key.toLowerCase() === 'n' && modOn('taches')) {
      ev.preventDefault();
      openTaskForm();
    }
  });

  $('#noteForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target, text = f.text.value.trim();
    if (!text) return;
    try { await api('notes', { method: 'POST', body: { text } }); f.reset(); await loadNotes(); } catch (e) { fail(e); }
  });

  // Heures
  $('#prevWeek').addEventListener('click', () => { S.weekStart = addDays(S.weekStart, -7); refresh(); });
  $('#nextWeek').addEventListener('click', () => { S.weekStart = addDays(S.weekStart, 7); refresh(); });
  $('#thisWeek').addEventListener('click', () => { S.weekStart = mondayOf(new Date()); refresh(); });
  $('#addEntry').addEventListener('click', () => {
    const today = todayISO();
    const inWeek = today >= iso(S.weekStart) && today <= iso(addDays(S.weekStart, 6));
    openEntryForm(null, { date: inWeek ? today : iso(S.weekStart), start: inWeek ? nowHM() : '' });
  });
  $('#exportBtn').addEventListener('click', openExport);
  $('#days').addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const day = btn.closest('.day').dataset.date;
    const row = btn.closest('.row');
    const entry = row && S.week.find((e) => e.id === Number(row.dataset.id));
    switch (btn.dataset.act) {
      case 'add': openEntryForm(null, { date: day }); break;
      case 'template': applyTemplate(day); break;
      case 'mark': openMarkDay(day); break;
      case 'edit': openEntryForm(entry); break;
      case 'del':
        if (!armed(btn, 'Supprimer ?')) return;
        try { await api(`entries/${entry.id}`, { method: 'DELETE' }); toast('Entrée supprimée', 'ok'); refresh(); } catch (e) { fail(e); }
        break;
    }
  });

  // Tâches
  $('#viewKanban').addEventListener('click', () => setTaskView('kanban'));
  $('#viewCal').addEventListener('click', () => setTaskView('calendar'));
  $('#taskSearch').addEventListener('input', (e) => { S.filter.q = e.target.value; renderTasks(); });
  $('#filterProject').addEventListener('change', (e) => { S.filter.project = e.target.value; renderTasks(); });
  $('#filterSvc').addEventListener('change', (e) => { S.filter.svc = e.target.value; renderTasks(); });
  $('#filterWho').addEventListener('change', (e) => { S.filter.who = e.target.value; renderTasks(); });
  $('#filterPrio').addEventListener('change', (e) => { S.filter.prio = e.target.value; renderTasks(); });
  bindTaskDnD();

  // Paramètres
  $('#settingsForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const schedule = [[f.m_start.value, f.m_end.value], [f.a_start.value, f.a_end.value]].filter(([a, b]) => a && b);
    const work_days = $$('#dayPick input:checked').map((i) => Number(i.value));
    try {
      S.settings = await api('settings', { method: 'PUT', body: {
        weekly_target: Number(f.weekly_target.value), daily_target: Number(f.daily_target.value), short_breaks_min: Number(f.short_breaks_min.value || 0), schedule, work_days,
        modules: readMods('#modPick'),
        colleagues: f.colleagues.value.split('\n'),
        services: S.svcDraft.filter((x) => x.name.trim()),
        agenda_source: f.agenda_source.value, ics_path: f.ics_path.value, obsidian_path: f.obsidian_path.value,
        ...Object.fromEntries(MAIL_KEYS.map((k) => [k, f[k].value])), mig_auto_import: f.mig_auto_import.checked,
      } });
      S.agendaAt = 0;
      toast('Paramètres enregistrés', 'ok');
      renderNav(); render(); route();
    } catch (e) { fail(e); }
  });
  $('#redoSetup').addEventListener('click', () => openSetup());
  $('#tplList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-tpl-del]');
    if (!b || !armed(b, 'Confirmer ?')) return;
    try {
      S.settings = await api('settings', { method: 'PUT', body: { task_templates: S.settings.task_templates.filter((x) => x.id !== b.dataset.tplDel) } });
      renderTplList();
    } catch (err) { fail(err); }
  });
  $('#updateFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    $('#updateFileName').textContent = file ? file.name : 'Choisir un fichier .zip…';
    $('#updateBtn').disabled = !file;
  });
  $('#updateBtn').addEventListener('click', installUpdate);
  $('#checkUpdateBtn').addEventListener('click', () => checkUpdate());
  $('#backupBtn').addEventListener('click', async () => {
    try {
      const res = await api('backup', { method: 'POST' });
      toast(`Sauvegarde créée : ${res.path.split(/[\\/]/).pop()}`, 'ok');
      renderSettings();
    } catch (e) { fail(e); }
  });
  $('#shutdownBtn').addEventListener('click', async (ev) => {
    if (!armed(ev.currentTarget, "Confirmer l'arrêt")) return;
    try {
      await api('shutdown', { method: 'POST' });
      document.body.innerHTML = '<main style="display:grid;place-items:center;height:100vh"><div class="card" style="text-align:center"><h2>Serveur arrêté</h2><p class="muted" style="margin-top:8px">Tu peux fermer cette fenêtre. Relance avec lancer.bat.</p></div></main>';
    } catch (e) { fail(e); }
  });
}

function setTaskView(v) {
  S.taskView = v;
  try { localStorage.setItem('bureau-task-view', v); } catch (e) { /* ignore */ }
  renderTasks();
}

async function syncProject(btn) {
  btn.disabled = true;
  btn.classList.add('spinning');
  try {
    await api(`projects/${S.projectId}/sync`, { method: 'POST' });
    toast('Compteurs mis à jour depuis Excel', 'ok');
    await refresh();
  } catch (e) { fail(e); btn.disabled = false; btn.classList.remove('spinning'); }
}

/* ================================================================ Boucle */
let tickCount = 0;
function tick() {
  if (S.timer.running) {
    const txt = fmtClock(timerSeconds());
    $$('[data-elapsed]').forEach((el) => { el.textContent = txt; });
    // Toutes les 30 s, on met à jour les totaux d'heures (sans toucher à une modale ouverte)
    if (++tickCount % 30 === 0 && !S.timer.paused && (S.page === 'heures' || S.page === 'accueil') && S.drag == null) render();
  }
}

/* ================================================================ Démarrage */
(async function init() {
  hydrateIcons();
  bind();
  try {
    S.settings = await api('settings');
    await refresh();
  } catch (e) { fail(e); }
  await route();
  if (S.settings && !S.settings.setup_done) openSetup();
  setInterval(tick, 1000);
  // Vérification discrète des mises à jour, une fois par jour
  let last = null;
  try { last = localStorage.getItem('bureau-update-check'); } catch (e) { /* ignore */ }
  if (last !== todayISO()) api('info').then((i) => { if (i.update_repo) checkUpdate({ silent: true }); }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { refresh(); if (S.page === 'accueil') loadRdv(); } });
  setInterval(() => { if (S.page === 'accueil' && !document.hidden) loadRdv({ force: true }); }, 5 * 60 * 1000);
})();
