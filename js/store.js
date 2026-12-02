// Local data + sync with Supabase.
//
// Sessions are append-only and merged by id, so training on several devices
// never loses time. Settings and each trainer's own saved data use
// "newest change wins".
import { readJSON, writeJSON, dayKey, addDays, weekStartKey } from './util.js?v=4.0';
import { TRAINERS, byId, snapshotTrainer, restoreTrainer } from './registry.js?v=4.0';
import * as supa from './supa.js?v=4.0';

const K = { sessions: 'mb.sessions', settings: 'mb.settings', tmeta: 'mb.tstate', sync: 'mb.sync', owner: 'mb.owner' };

export const DEFAULT_SETTINGS = {
  dailyGoalMin: 30,
  weeklyGoalMin: 180,
  summitHours: 100,
  camps: [10, 25, 50, 75],
  weekStart: 0, // 0 Sunday, 1 Monday, 6 Saturday
  goalHistory: [],
};

let sessions = readJSON(K.sessions, {});
let settings = readJSON(K.settings, { data: { ...DEFAULT_SETTINGS }, updated_at: null, pending: false });
let tmeta = readJSON(K.tmeta, {});
let sync = readJSON(K.sync, { lastPull: null, pendingSessions: [], lastSyncAt: null, lastError: null });

const listeners = new Set();
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });

const save = {
  sessions: () => writeJSON(K.sessions, sessions),
  settings: () => writeJSON(K.settings, settings),
  tmeta: () => writeJSON(K.tmeta, tmeta),
  sync: () => writeJSON(K.sync, sync),
};

// If a different account signs in on this device, start this device clean.
export function claimForUser(userId) {
  const owner = localStorage.getItem(K.owner);
  if (owner && owner !== userId) {
    sessions = {};
    settings = { data: { ...DEFAULT_SETTINGS }, updated_at: null, pending: false };
    tmeta = {};
    sync = { lastPull: null, pendingSessions: [], lastSyncAt: null, lastError: null };
    TRAINERS.forEach((t) => restoreTrainer(t, {}));
    Object.values(save).forEach((f) => f());
  }
  localStorage.setItem(K.owner, userId);
}

// ---------- settings ----------
export const getSettings = () => ({ ...DEFAULT_SETTINGS, ...settings.data });

export function setSettings(patch) {
  const next = { ...getSettings(), ...patch };
  if ('dailyGoalMin' in patch || 'weeklyGoalMin' in patch) {
    const today = dayKey();
    const hist = (next.goalHistory || []).filter((h) => h.from !== today);
    hist.push({ from: today, daily: next.dailyGoalMin, weekly: next.weeklyGoalMin });
    hist.sort((a, b) => a.from.localeCompare(b.from));
    next.goalHistory = hist;
  }
  settings = { data: next, updated_at: new Date().toISOString(), pending: true };
  save.settings();
  emit();
  scheduleSync();
}

// The goals that applied on a given day (past days keep the goal they had).
export function goalsFor(day) {
  const s = getSettings();
  let g = { daily: s.dailyGoalMin, weekly: s.weeklyGoalMin };
  const hist = s.goalHistory || [];
  if (!hist.length) return g;
  let found = null;
  for (const h of hist) if (h.from <= day) found = h;
  return found ? { daily: found.daily, weekly: found.weekly } : { daily: hist[0].daily, weekly: hist[0].weekly };
}

// ---------- sessions ----------
let activeProvider = () => null; // set by the tracker: { trainer, seconds } for the session in progress
export const setActiveProvider = (fn) => { activeProvider = fn; };

export function addSession(rec) {
  sessions[rec.id] = rec;
  sync.pendingSessions = [...new Set([...(sync.pendingSessions || []), rec.id])];
  save.sessions();
  save.sync();
  emit();
  scheduleSync(800);
}

export function allSessions(trainer) {
  const list = Object.values(sessions).filter((s) => !trainer || s.trainer === trainer);
  return list.sort((a, b) => b.started_at.localeCompare(a.started_at));
}

function liveSecondsFor(trainer, day) {
  const a = activeProvider();
  if (!a) return 0;
  if (trainer && a.trainer !== trainer) return 0;
  if (day && a.day !== day) return 0;
  return a.seconds;
}

// Seconds trained, optionally for one trainer and/or within [fromDay, toDay].
export function secondsTrained({ trainer, fromDay, toDay } = {}) {
  let sec = 0;
  for (const s of Object.values(sessions)) {
    if (trainer && s.trainer !== trainer) continue;
    if (fromDay && s.day < fromDay) continue;
    if (toDay && s.day > toDay) continue;
    sec += s.duration_sec || 0;
  }
  const a = activeProvider();
  if (a && (!trainer || a.trainer === trainer) && (!fromDay || a.day >= fromDay) && (!toDay || a.day <= toDay)) sec += a.seconds;
  return sec;
}

export const todaySeconds = (trainer) => secondsTrained({ trainer, fromDay: dayKey(), toDay: dayKey() });

export function weekSeconds(trainer) {
  const today = dayKey();
  return secondsTrained({ trainer, fromDay: weekStartKey(today, getSettings().weekStart), toDay: today });
}

export const totalSeconds = (trainer) => secondsTrained({ trainer });

export function minutesByDay() {
  const m = {};
  for (const s of Object.values(sessions)) m[s.day] = (m[s.day] || 0) + (s.duration_sec || 0) / 60;
  const a = activeProvider();
  if (a) m[a.day] = (m[a.day] || 0) + a.seconds / 60;
  return m;
}

// A streak day is any day with at least one recorded session.
export function streaks() {
  const days = new Set(Object.values(sessions).map((s) => s.day));
  const a = activeProvider();
  if (a) days.add(a.day);
  const today = dayKey();
  let current = 0;
  let cursor = days.has(today) ? today : addDays(today, -1);
  while (days.has(cursor)) { current++; cursor = addDays(cursor, -1); }
  let best = 0;
  let run = 0;
  let prev = null;
  [...days].sort().forEach((d) => {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  });
  return { current, best: Math.max(best, current) };
}

export function levels(trainer) {
  const list = allSessions(trainer).filter((s) => s.level != null && !Number.isNaN(Number(s.level)));
  if (!list.length) return { latest: null, best: null };
  return { latest: Number(list[0].level), best: Math.max(...list.map((s) => Number(s.level))) };
}

// ---------- trainer saved data ----------
let openTrainer = null; // never overwrite the data of a trainer that is open right now
const OPEN_PUSH_EVERY = 3 * 60 * 1000;
const lastPush = {}; // trainer id → when its data was last uploaded from this device
export const setOpenTrainer = (id) => { openTrainer = id; };

export function markTrainerChanged(id) {
  tmeta[id] = { updated_at: new Date().toISOString(), pending: true };
  save.tmeta();
  scheduleSync(1500);
}

// ---------- sync ----------
let timer = null;
let running = null;
let rerun = false;

export function scheduleSync(delay = 1500) {
  clearTimeout(timer);
  timer = setTimeout(() => { syncNow().catch(() => {}); }, delay);
}

export const syncState = () => ({
  lastSyncAt: sync.lastSyncAt,
  lastError: sync.lastError,
  pending: (sync.pendingSessions || []).length + (settings.pending ? 1 : 0) + Object.values(tmeta).filter((m) => m.pending).length,
  running: !!running,
});

export function syncNow() {
  if (running) { rerun = true; return running; }
  running = doSync()
    .then(() => { sync.lastError = null; })
    .catch((e) => {
      sync.lastError = e instanceof supa.OfflineError ? 'offline' : e.message || String(e);
      throw e;
    })
    .finally(() => {
      save.sync();
      running = null;
      emit();
      if (rerun) { rerun = false; scheduleSync(300); }
    });
  emit();
  return running;
}

async function doSync() {
  if (!supa.isConfigured()) throw new Error('Supabase is not set up yet');
  const user = supa.getUser();
  if (!user) throw new Error('Not signed in');
  if (!navigator.onLine) throw new supa.OfflineError('offline');

  // 1. Settings: newest change wins.
  const rs = await supa.rest('settings?select=data,updated_at');
  const remote = rs && rs[0];
  if (remote && (!settings.updated_at || remote.updated_at > settings.updated_at)) {
    settings = { data: { ...DEFAULT_SETTINGS, ...remote.data }, updated_at: remote.updated_at, pending: false };
    save.settings();
  } else if (settings.pending) {
    await supa.rest('settings?on_conflict=user_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: { user_id: user.id, data: settings.data, updated_at: settings.updated_at },
    });
    settings.pending = false;
    save.settings();
  }

  // 2. Push sessions this device recorded.
  const pending = (sync.pendingSessions || []).filter((id) => sessions[id]);
  for (let i = 0; i < pending.length; i += 200) {
    const chunk = pending.slice(i, i + 200);
    await supa.rest('sessions?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: chunk.map((id) => {
        const s = sessions[id];
        return {
          id: s.id, user_id: user.id, trainer: s.trainer, day: s.day, started_at: s.started_at, ended_at: s.ended_at,
          duration_sec: s.duration_sec, level: s.level == null ? null : String(s.level), completed: s.completed,
          meta: s.meta || {}, device: s.device,
        };
      }),
    });
    sync.pendingSessions = (sync.pendingSessions || []).filter((id) => !chunk.includes(id));
    save.sync();
  }

  // 3. Pull sessions from other devices (with a little overlap; ids dedupe).
  let since = sync.lastPull ? new Date(new Date(sync.lastPull).getTime() - 120000).toISOString() : null;
  for (let guard = 0; guard < 50; guard++) {
    const q = `sessions?select=*&order=created_at.asc&limit=1000${since ? `&created_at=gte.${encodeURIComponent(since)}` : ''}`;
    const rows = await supa.rest(q);
    if (!rows || !rows.length) break;
    for (const r of rows) {
      sessions[r.id] = {
        id: r.id, trainer: r.trainer, day: r.day, started_at: r.started_at, ended_at: r.ended_at,
        duration_sec: r.duration_sec, level: r.level == null ? null : (Number.isNaN(Number(r.level)) ? r.level : Number(r.level)),
        completed: r.completed, meta: r.meta || {}, device: r.device,
      };
      if (!sync.lastPull || r.created_at > sync.lastPull) sync.lastPull = r.created_at;
    }
    save.sessions();
    if (rows.length < 1000) break;
    since = rows[rows.length - 1].created_at;
  }

  // 4. Each trainer's own saved data: newest change wins.
  const metas = (await supa.rest('trainer_state?select=trainer,updated_at')) || [];
  const remoteMeta = Object.fromEntries(metas.map((m) => [m.trainer, m.updated_at]));
  for (const t of TRAINERS) {
    const local = tmeta[t.id];
    const r = remoteMeta[t.id];
    if (r && (!local || r > local.updated_at)) {
      if (openTrainer === t.id) continue; // apply after it closes
      const rows = await supa.rest(`trainer_state?select=data,updated_at&trainer=eq.${encodeURIComponent(t.id)}`);
      if (rows && rows[0]) {
        restoreTrainer(t, rows[0].data || {});
        tmeta[t.id] = { updated_at: rows[0].updated_at, pending: false };
        save.tmeta();
      }
    } else if (local && local.pending) {
      // While a trainer is open its data changes after nearly every answer, and
      // some (Syllogimous's history) grows to megabytes: upload it at most every
      // few minutes then, and in full the moment you leave it.
      const since = Date.now() - (lastPush[t.id] || 0);
      if (openTrainer === t.id && since < OPEN_PUSH_EVERY) { scheduleSync(OPEN_PUSH_EVERY - since + 500); continue; }
      await supa.rest('trainer_state?on_conflict=user_id,trainer', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: { user_id: user.id, trainer: t.id, data: snapshotTrainer(t), updated_at: local.updated_at },
      });
      lastPush[t.id] = Date.now();
      // A change made while uploading stays waiting for the next upload.
      if (tmeta[t.id] === local) { tmeta[t.id] = { ...local, pending: false }; save.tmeta(); }
    }
  }

  sync.lastSyncAt = new Date().toISOString();
}

// Wait briefly for a sync (used before opening a trainer); never block for long offline.
export async function syncBriefly(ms = 3000) {
  try {
    await Promise.race([syncNow(), new Promise((r) => setTimeout(r, ms))]);
  } catch { /* offline or not signed in: train with what is on this device */ }
}

export { byId };
