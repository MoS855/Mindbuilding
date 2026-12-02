// Times your training. A trainer running inside the app tells the shell when a
// session starts, pauses, resumes and ends; the shell counts only the time the
// session is running and the app is on screen, then records it.
import { uuid, dayKey, deviceLabel, readJSON, writeJSON } from './util.js?v=5.0';
import * as store from './store.js?v=5.0';

const ACTIVE_KEY = 'mb.active';
const MIN_SECONDS = 30; // shorter sessions (accidental taps) are not recorded
const DEVICE = deviceLabel();

let active = null;   // the session in progress
let frameWin = null; // the trainer's window we accept messages from
let currentTrainer = null;
let sittingMode = false; // the open trainer works in rounds (see bridge.js)
const tickListeners = new Set();
export const onTick = (fn) => { tickListeners.add(fn); return () => tickListeners.delete(fn); };

function now() { return Date.now(); }

function seconds() {
  if (!active) return 0;
  const run = active.runningSince ? now() - active.runningSince : 0;
  return Math.floor((active.activeMs + run) / 1000);
}

store.setActiveProvider(() => (active ? { trainer: active.trainer, day: active.day, seconds: seconds() } : null));

function checkpoint() {
  if (!active) { localStorage.removeItem(ACTIVE_KEY); return; }
  writeJSON(ACTIVE_KEY, { ...active, activeMs: seconds() * 1000, runningSince: null, checkpointAt: new Date().toISOString() });
}

function pauseClock() {
  if (active && active.runningSince) {
    active.activeMs += now() - active.runningSince;
    active.runningSince = null;
  }
}

function resumeClock() {
  if (active && !active.runningSince && !active.pausedByTrainer && document.visibilityState === 'visible') {
    active.runningSince = now();
  }
}

function start(trainer) {
  if (active) finish({ completed: false });
  active = {
    id: uuid(), trainer, day: dayKey(), startedAt: new Date().toISOString(),
    activeMs: 0, runningSince: null, pausedByTrainer: false, level: null, meta: {},
  };
  resumeClock();
  checkpoint();
}

function finish({ completed = true, level, meta } = {}) {
  if (!active) return null;
  pauseClock();
  const dur = Math.floor(active.activeMs / 1000);
  const rec = {
    id: active.id,
    trainer: active.trainer,
    day: active.day,
    started_at: active.startedAt,
    ended_at: new Date().toISOString(),
    duration_sec: dur,
    level: level ?? active.level,
    completed,
    meta: { ...active.meta, ...(meta || {}) },
    device: DEVICE,
  };
  active = null;
  localStorage.removeItem(ACTIVE_KEY);
  if (dur >= MIN_SECONDS) store.addSession(rec);
  tickListeners.forEach((fn) => fn());
  return rec;
}

// Messages from the trainer page inside the app.
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || !frameWin || e.source !== frameWin) return;
  const m = e.data || {};
  if (typeof m.type !== 'string' || !m.type.startsWith('mb:')) return;
  switch (m.type) {
    case 'mb:sitting': sittingMode = true; break;
    case 'mb:start':
      if (active && active.sitting && active.trainer === currentTrainer) { active.pausedByTrainer = false; resumeClock(); }
      else { start(currentTrainer); if (sittingMode) active.sitting = true; }
      break;
    case 'mb:pause': if (active) { active.pausedByTrainer = true; pauseClock(); checkpoint(); } break;
    case 'mb:resume': if (active) { active.pausedByTrainer = false; resumeClock(); } break;
    case 'mb:level': if (active && m.level != null) { active.level = m.level; checkpoint(); } break;
    case 'mb:end': finish({ completed: m.completed !== false, level: m.level, meta: m.meta }); break;
    case 'mb:saved': store.markTrainerChanged(currentTrainer); break;
    default: break;
  }
  tickListeners.forEach((fn) => fn());
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { pauseClock(); checkpoint(); }
  else resumeClock();
});
window.addEventListener('pagehide', () => { pauseClock(); checkpoint(); });

let lastCheckpoint = 0;
setInterval(() => {
  if (!active) return;
  tickListeners.forEach((fn) => fn());
  if (now() - lastCheckpoint > 10000) { checkpoint(); lastCheckpoint = now(); }
}, 1000);

// Called when a trainer's page is shown / left.
export function attach(trainerId, win) {
  currentTrainer = trainerId;
  sittingMode = false;
  frameWin = win;
  store.setOpenTrainer(trainerId);
}

export function detach() {
  if (active) finish({ completed: !!active.sitting }); // a sitting ends normally when you leave
  sittingMode = false;
  const t = currentTrainer;
  currentTrainer = null;
  frameWin = null;
  store.setOpenTrainer(null);
  if (t) store.markTrainerChanged(t); // its saved data may have changed while open
}

export const isActive = () => !!active;
export const isRunning = () => !!(active && active.runningSince);
export const activeSeconds = seconds;

// If the app was closed in the middle of a session, keep the time it ran.
export function recover() {
  const saved = readJSON(ACTIVE_KEY, null);
  if (!saved) return;
  localStorage.removeItem(ACTIVE_KEY);
  const dur = Math.floor((saved.activeMs || 0) / 1000);
  if (dur < MIN_SECONDS) return;
  store.addSession({
    id: saved.id,
    trainer: saved.trainer,
    day: saved.day,
    started_at: saved.startedAt,
    ended_at: saved.checkpointAt || new Date().toISOString(),
    duration_sec: dur,
    level: saved.level,
    completed: false,
    meta: saved.meta || {},
    device: DEVICE,
  });
}
