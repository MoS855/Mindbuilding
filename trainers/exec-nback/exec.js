// Executive N-back — the same task, rules, timing, scoring and adaptive
// protocol as the original Executive N-Back (abu-exec-nback.vercel.app),
// restyled for Mindbuilding and reporting sessions to the app through MB.

// ============ STIMULI DATA ============
const STIMULI = {
  days: {
    items: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    type: 'text', label: 'Days',
    rule: (n) => `Press the Days key when the current day is the day <strong>immediately after</strong> the day shown ${n} position${n > 1 ? 's' : ''} ago.`,
    example: () => `Example (2-back): MON → FRI → <strong>TUE</strong> = press (Tuesday comes after Monday)`,
  },
  months: {
    items: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
    type: 'text', label: 'Months',
    rule: (n) => `Press the Months key when the current month is the month <strong>immediately after</strong> the month shown ${n} position${n > 1 ? 's' : ''} ago.`,
    example: () => `Example (2-back): MAR → NOV → <strong>APR</strong> = press (April comes after March)`,
  },
  alphabet: {
    items: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'],
    type: 'text', label: 'Alphabet',
    rule: (n) => `Press the Alphabet key when the current letter is the letter that comes <strong>immediately after</strong> the letter shown ${n} position${n > 1 ? 's' : ''} ago.`,
    example: () => `Example (2-back): G → R → <strong>H</strong> = press (H comes after G)`,
  },
  shapes: {
    type: 'shape', label: 'Shapes',
    items: [
      { name: 'Circle', gradient: ['#8b5cf6', '#6d28d9'], svg: '<circle cx="50" cy="50" r="32" fill="url(#shapeGrad)" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>' },
      { name: 'Square', gradient: ['#3b82f6', '#1d4ed8'], svg: '<rect x="20" y="20" width="60" height="60" rx="4" fill="url(#shapeGrad)" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>' },
      { name: 'Triangle', gradient: ['#10b981', '#047857'], svg: '<polygon points="50,18 82,78 18,78" fill="url(#shapeGrad)" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>' },
      { name: 'Diamond', gradient: ['#f59e0b', '#b45309'], svg: '<polygon points="50,12 88,50 50,88 12,50" fill="url(#shapeGrad)" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>' },
      { name: 'Pentagon', gradient: ['#ef4444', '#b91c1c'], svg: '<polygon points="50,12 89,40 74,86 26,86 11,40" fill="url(#shapeGrad)" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>' },
      { name: 'Hexagon', gradient: ['#ec4899', '#be185d'], svg: '<polygon points="50,10 87,30 87,70 50,90 13,70 13,30" fill="url(#shapeGrad)" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>' },
      { name: 'Star', gradient: ['#06b6d4', '#0e7490'], svg: '<polygon points="50,10 61,38 92,38 67,57 76,85 50,68 24,85 33,57 8,38 39,38" fill="url(#shapeGrad)" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>' },
      { name: 'Cross', gradient: ['#a3e635', '#4d7c0f'], svg: '<path d="M35,12 h30 v23 h23 v30 h-23 v23 h-30 v-23 h-23 v-30 h23 z" fill="url(#shapeGrad)" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>' },
    ],
    rule: (n) => `Press the Shapes key when the current shape is the shape that comes <strong>immediately after</strong> the shape shown ${n} position${n > 1 ? 's' : ''} ago in the sequence.`,
    example: () => `Example (2-back): Circle → Triangle → <strong>Square</strong> = press (Square follows Circle in the sequence)`,
  },
};
const SHAPE_SEQUENCE = ['Circle', 'Square', 'Triangle', 'Diamond', 'Pentagon', 'Hexagon', 'Star', 'Cross'];
const SETTINGS_KEY = 'mb.exec.settings';
const TELEMETRY_KEY = 'mb.exec.telemetry';

// ============ AUDIO ENGINE ============
class AudioEngine {
  constructor() { this.enabled = true; this.ctx = null; this.initialized = false; }
  init() {
    if (this.initialized) return;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.initialized = true; } catch (e) { /* no audio */ }
  }
  playTone(freq, duration, type = 'sine', volume = 0.15, delay = 0) {
    if (!this.enabled || !state.feedbackEnabled || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
    gain.gain.setValueAtTime(volume, this.ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(this.ctx.currentTime + delay);
    osc.stop(this.ctx.currentTime + delay + duration);
  }
  playCorrect() {
    this.playTone(523.25, 0.15, 'sine', 0.12); this.playTone(659.25, 0.15, 'sine', 0.12, 0.08);
    this.playTone(783.99, 0.25, 'sine', 0.14, 0.16); this.playTone(1046.5, 0.3, 'sine', 0.1, 0.24);
  }
  playWrong() { this.playTone(200, 0.2, 'sawtooth', 0.08); this.playTone(150, 0.3, 'sawtooth', 0.08, 0.1); }
  playMiss() { this.playTone(300, 0.15, 'triangle', 0.1); this.playTone(250, 0.2, 'triangle', 0.1, 0.1); }
  playStart() { this.playTone(440, 0.1, 'sine', 0.1); this.playTone(554.37, 0.1, 'sine', 0.1, 0.1); this.playTone(659.25, 0.2, 'sine', 0.12, 0.2); }
  playBlockComplete() { this.playTone(523.25, 0.12, 'sine', 0.1); this.playTone(783.99, 0.2, 'sine', 0.12, 0.1); }
  playSessionComplete() { [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5].forEach((f, i) => this.playTone(f, 0.2, 'sine', 0.1, i * 0.1)); }
}
const audio = new AudioEngine();

// ============ TELEMETRY ============
const emptyTelemetry = () => ({ sessions: [], totalBlocks: 0, totalTrials: 0, totalCorrect: 0, totalTimeMs: 0, bestN: 0, bestStreak: 0, recentScores: [] });
class Telemetry {
  constructor() { this.data = this.load(); }
  load() {
    try { const s = localStorage.getItem(TELEMETRY_KEY); if (s) return JSON.parse(s); } catch (e) { /* fresh */ }
    return emptyTelemetry();
  }
  save() { try { localStorage.setItem(TELEMETRY_KEY, JSON.stringify(this.data)); } catch (e) { /* full */ } MB.saved(); }
  recordSession(d) {
    this.data.sessions.push({ date: new Date().toISOString(), ...d });
    this.data.totalBlocks += d.blocksCompleted;
    this.data.totalTrials += d.totalTrials;
    this.data.totalCorrect += d.totalCorrect;
    this.data.totalTimeMs += d.durationMs;
    if (d.finalN > this.data.bestN) this.data.bestN = d.finalN;
    if (d.bestStreak > this.data.bestStreak) this.data.bestStreak = d.bestStreak;
    this.data.recentScores.push(...d.blockScores);
    if (this.data.recentScores.length > 50) this.data.recentScores = this.data.recentScores.slice(-50);
    if (this.data.sessions.length > 50) this.data.sessions = this.data.sessions.slice(-50);
    this.save();
  }
  getStats() {
    const avgAcc = this.data.totalTrials > 0 ? Math.round((this.data.totalCorrect / this.data.totalTrials) * 100) : 0;
    return { sessions: this.data.sessions.length, blocks: this.data.totalBlocks, accuracy: avgAcc, bestN: this.data.bestN, bestStreak: this.data.bestStreak, time: Math.round(this.data.totalTimeMs / 60000) };
  }
  getRecentScores() { return this.data.recentScores.slice(-20); }
  getSessionHistory() { return this.data.sessions.slice(-10).reverse(); }
  getMaxNHistory() { return this.data.sessions.slice(-10).map((s) => ({ date: s.date, maxN: (typeof s.maxN === 'number' ? s.maxN : s.finalN) || 1 })); }
  clearAll() { this.data = emptyTelemetry(); this.save(); }
}
const telemetry = new Telemetry();

// ============ GAME STATE ============
const state = {
  nLevel: 2, stimulusDuration: 1500, isiDuration: 2500,
  responseVisual: 'cross', responseImageURL: '',
  blocksPerSession: 20, targetsPerBlock: 6, sessionMinutes: 15,
  activeMs: 0, segStart: null, clockTimer: null,
  activeModes: ['days', 'months', 'alphabet', 'shapes'],
  modeKeys: { days: 'j', months: 'k', alphabet: 's', shapes: 'd' },
  modePresentation: { days: 'visual', months: 'visual', alphabet: 'visual', shapes: 'visual' },
  lastSessionN: null,
  feedbackEnabled: true,
  isRunning: false, isPaused: false, blockNumber: 0, sessionStartTime: 0, sessionMaxN: 1,
  sequence: [], currentIndex: 0, scoredCount: 0, blockScore: 0, blockCorrectRejections: 0, blockTargetsSeen: 0,
  totalScore: 0, totalTrials: 0, totalCorrect: 0, blockScores: [],
  bestStreak: 0, currentStreak: 0,
  timer: null, isiTimer: null, respTimer: null, introTimer: null, blockEndTimer: null, pendingNext: null,
  canRespond: false, responded: false, isTarget: false, currentMode: null,
};

const $ = (id) => document.getElementById(id);
const els = {
  nLevel: $('nLevel'), nValue: $('nValue'), nHeadline: $('nHeadline'), modesSummary: $('modesSummary'),
  stimulusDuration: $('stimulusDuration'), durationValue: $('durationValue'),
  isiDuration: $('isiDuration'), isiValue: $('isiValue'),
  responseVisualDisplay: $('responseVisualDisplay'), responseVisualSelect: $('responseVisual'), responseImageURL: $('responseImageURL'),
  sessionMinutes: $('sessionMinutes'), minutesValue: $('minutesValue'), timeLeft: $('timeLeft'),
  feedbackToggleSetting: $('feedbackToggleSetting'), soundToggleSetting: $('soundToggleSetting'), soundSettingGroup: $('soundSettingGroup'),
  blockNum: $('blockNum'), trialNum: $('trialNum'), score: $('score'), accuracy: $('accuracy'), streak: $('streak'),
  stimulus: $('stimulus'), feedback: $('feedback'), progressCircle: $('progressCircle'),
  ruleText: $('ruleText'), ruleExample: $('ruleExample'), activeKeys: $('activeKeys'),
  startBtn: $('startBtn'), pauseBtn: $('pauseBtn'), quitBtn: $('quitBtn'), restartBtn: $('restartBtn'), menuBtn: $('menuBtn'),
  mainMenu: $('mainMenu'), gameArea: $('gameArea'), summaryCard: $('summaryCard'),
  finalN: $('finalN'), finalScore: $('finalScore'), finalAccuracy: $('finalAccuracy'),
  telSessions: $('telSessions'), telBlocks: $('telBlocks'), telAccuracy: $('telAccuracy'), telBestN: $('telBestN'), telStreak: $('telStreak'), telTime: $('telTime'),
  performanceChart: $('performanceChart'), maxNChart: $('maxNChart'), maxNChartLabels: $('maxNChartLabels'), historyList: $('historyList'),
  lastSessionBadge: $('lastSessionBadge'), resetStudyBtn: $('resetStudyBtn'), clearDataBtn: $('clearDataBtn'),
  comboDisplay: $('comboDisplay'), comboValue: $('comboValue'), nbackIndicator: $('nbackIndicator'), nbackIndicatorValue: $('nbackIndicatorValue'),
};

// ============ HELPERS ============
function getAllItems() {
  let items = [];
  for (const mode of state.activeModes) items = items.concat(STIMULI[mode].items);
  return items;
}

function getModeForItem(item) {
  for (const mode of state.activeModes) {
    const set = STIMULI[mode];
    if (set.type === 'shape') { if (set.items.find((s) => s.name === item.name)) return mode; }
    else if (set.items.includes(item)) return mode;
  }
  return state.activeModes[0];
}

function getNextItem(item) {
  for (const mode of state.activeModes) {
    const set = STIMULI[mode];
    if (set.type === 'shape') {
      const idx = set.items.findIndex((s) => s.name === item.name);
      if (idx !== -1) { const si = SHAPE_SEQUENCE.indexOf(item.name); return set.items.find((s) => s.name === SHAPE_SEQUENCE[(si + 1) % SHAPE_SEQUENCE.length]); }
    } else {
      const idx = set.items.indexOf(item);
      if (idx !== -1) return set.items[(idx + 1) % set.items.length];
    }
  }
  return item;
}

function isCurrentTarget(sequence, index, n) {
  if (index < n) return false;
  const nBackItem = sequence[index - n];
  const currentItem = sequence[index];
  const nextAfterNBack = getNextItem(nBackItem);
  if (typeof currentItem === 'object') return currentItem.name === nextAfterNBack.name;
  return currentItem === nextAfterNBack;
}

// Exactly `targetCount` targets inside the 20 scored positions, no accidental ones.
function generateSequence(n, targetCount) {
  const items = getAllItems();
  const totalLength = n + 20;
  const scoredStart = n, scoredEnd = totalLength;
  const sameItem = (a, b) => ((a && typeof a === 'object') ? a.name === b.name : a === b);
  const pool = [];
  for (let i = scoredStart; i < scoredEnd; i++) pool.push(i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
  }
  const chosen = new Set(pool.slice(0, Math.min(targetCount, pool.length)));
  const sequence = [];
  for (let i = 0; i < totalLength; i++) {
    if (chosen.has(i)) { sequence.push(getNextItem(sequence[i - n])); continue; }
    let cand = null;
    if (i >= scoredStart) {
      const forbidden = getNextItem(sequence[i - n]);
      for (let t = 0; t < 60 && cand === null; t++) {
        const c = items[Math.floor(Math.random() * items.length)];
        if (!sameItem(c, forbidden)) cand = c;
      }
      if (cand === null) { for (const c of items) { if (!sameItem(c, forbidden)) { cand = c; break; } } }
    }
    if (cand === null) cand = items[Math.floor(Math.random() * items.length)];
    sequence.push(cand);
  }
  return sequence;
}

function renderStimulus(item) {
  if (typeof item === 'object' && item.svg) {
    els.stimulus.innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="${item.name}"><defs><linearGradient id="shapeGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:${item.gradient[0]}"/><stop offset="100%" style="stop-color:${item.gradient[1]}"/></linearGradient></defs>${item.svg}</svg>`;
  } else {
    els.stimulus.textContent = item;
  }
}

// ============ AUDITORY PRESENTATION ============
const SPEECH_TEXT = {
  MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday',
  JAN: 'January', FEB: 'February', MAR: 'March', APR: 'April', MAY: 'May', JUN: 'June',
  JUL: 'July', AUG: 'August', SEP: 'September', OCT: 'October', NOV: 'November', DEC: 'December',
};
function speakStimulus(item) {
  if (!('speechSynthesis' in window)) return;
  try {
    const text = (item && typeof item === 'object') ? item.name : (SPEECH_TEXT[item] || String(item));
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.rate = 0.95; u.pitch = 1; u.lang = 'en-US';
    window.speechSynthesis.speak(u);
  } catch (e) { /* no speech */ }
}
function stopSpeech() { try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }

function updateProgressRing(progress) {
  const c = 2 * Math.PI * 100;
  els.progressCircle.style.strokeDashoffset = c * (1 - progress);
}

// Active session time (pauses excluded) and the chosen limit.
function elapsedMs() { return state.activeMs + (state.segStart ? Date.now() - state.segStart : 0); }
function limitMs() { return state.sessionMinutes * 60000; }
function blockEstimateMs() { return (state.nLevel + 20) * (state.stimulusDuration + state.isiDuration) + 2700; }
function fmtLeft(ms) { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }

function updateStats() {
  els.blockNum.textContent = state.blockNumber;
  els.timeLeft.textContent = state.isRunning ? fmtLeft(limitMs() - elapsedMs()) : '--';
  els.trialNum.textContent = `${state.scoredCount}/20`;
  els.score.textContent = state.totalScore;
  els.streak.textContent = state.currentStreak;
  els.accuracy.textContent = state.totalTrials > 0 ? `${Math.round((state.totalCorrect / state.totalTrials) * 100)}%` : '--';
  els.nbackIndicatorValue.textContent = `${state.nLevel}-back`;
}

function updateRuleInfo() {
  const set = STIMULI[state.activeModes[0]];
  els.ruleText.innerHTML = set.rule(state.nLevel);
  els.ruleExample.innerHTML = set.example();
  els.nHeadline.textContent = `${state.nLevel}-back`;
  els.modesSummary.textContent = state.activeModes.map((m) => STIMULI[m].label).join(' · ');
}

function updateActiveKeysDisplay() {
  els.activeKeys.innerHTML = state.activeModes.map((mode) =>
    `<div class="active-key-item" data-mode="${mode}">${STIMULI[mode].label} <kbd>${(state.modeKeys[mode] || '').toUpperCase()}</kbd></div>`).join('');
}

function showFeedback(text, type) {
  if (!state.feedbackEnabled) return;
  els.feedback.textContent = text;
  els.feedback.className = `feedback show ${type}`;
  setTimeout(() => els.feedback.classList.remove('show'), 800);
}

function flashStimulus(cls) {
  if (!state.feedbackEnabled) return;
  els.stimulus.classList.remove('target-flash', 'miss-flash');
  void els.stimulus.offsetWidth;
  els.stimulus.classList.add(cls);
  setTimeout(() => els.stimulus.classList.remove(cls), 300);
}

function updateCombo() {
  if (state.currentStreak >= 3) { els.comboValue.textContent = state.currentStreak; els.comboDisplay.classList.add('show'); }
  else els.comboDisplay.classList.remove('show');
}

function triggerCorrectVFX() {
  if (!state.feedbackEnabled) return;
  flashStimulus('target-flash');
  els.stimulus.classList.add('pulse'); setTimeout(() => els.stimulus.classList.remove('pulse'), 400);
}
function triggerWrongVFX() { flashStimulus('miss-flash'); }
function triggerMissVFX() { flashStimulus('miss-flash'); }

// ============ SETTINGS PERSISTENCE ============
function saveSettings() {
  const settings = {
    v: 3, nLevel: state.nLevel, stimulusDuration: state.stimulusDuration, isiDuration: state.isiDuration,
    responseVisual: state.responseVisual, responseImageURL: state.responseImageURL,
    blocksPerSession: state.blocksPerSession, targetsPerBlock: state.targetsPerBlock, sessionMinutes: state.sessionMinutes,
    activeModes: state.activeModes, modeKeys: state.modeKeys, modePresentation: state.modePresentation,
    lastSessionN: state.lastSessionN, feedbackEnabled: state.feedbackEnabled, soundEnabled: audio.enabled,
  };
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* full */ }
  MB.saved();
}

function loadSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (!saved) return;
    const s = JSON.parse(saved);
    if (s.nLevel) state.nLevel = s.nLevel;
    if (s.stimulusDuration) state.stimulusDuration = s.stimulusDuration;
    if (s.isiDuration) state.isiDuration = s.isiDuration;
    if (s.responseVisual) state.responseVisual = s.responseVisual;
    if (s.responseImageURL !== undefined) state.responseImageURL = s.responseImageURL;
    if (s.blocksPerSession) state.blocksPerSession = s.blocksPerSession;
    if (s.targetsPerBlock) state.targetsPerBlock = s.targetsPerBlock;
    if (s.sessionMinutes) state.sessionMinutes = Math.min(30, Math.max(5, s.sessionMinutes));
    if (s.activeModes && s.activeModes.length > 0) state.activeModes = s.activeModes;
    if (s.modeKeys) state.modeKeys = { ...state.modeKeys, ...s.modeKeys };
    if (s.modePresentation) state.modePresentation = { ...state.modePresentation, ...s.modePresentation };
    if (s.lastSessionN !== undefined) state.lastSessionN = s.lastSessionN;
    if (s.feedbackEnabled !== undefined) state.feedbackEnabled = s.feedbackEnabled;
    if (s.soundEnabled !== undefined) audio.enabled = s.soundEnabled;
  } catch (e) { /* defaults */ }
}

function setSwitch(el, on) { el.classList.toggle('active', on); el.setAttribute('aria-checked', String(on)); }

function applySettingsToUI() {
  els.nLevel.value = state.nLevel;
  els.nValue.textContent = `${state.nLevel}-back`;
  els.stimulusDuration.value = state.stimulusDuration;
  els.durationValue.textContent = `${state.stimulusDuration} ms`;
  els.isiDuration.value = state.isiDuration;
  els.isiValue.textContent = `${state.isiDuration} ms`;
  els.responseVisualSelect.value = state.responseVisual;
  els.responseImageURL.value = state.responseImageURL;
  els.responseImageURL.style.display = state.responseVisual === 'custom' ? 'block' : 'none';
  els.sessionMinutes.value = state.sessionMinutes;
  els.minutesValue.textContent = `${state.sessionMinutes} min`;
  setSwitch(els.feedbackToggleSetting, state.feedbackEnabled);
  setSwitch(els.soundToggleSetting, audio.enabled);
  els.soundSettingGroup.style.opacity = state.feedbackEnabled ? '1' : '0.4';
  els.soundSettingGroup.style.pointerEvents = state.feedbackEnabled ? 'auto' : 'none';
  document.querySelectorAll('.mode-item').forEach((item) => {
    const mode = item.dataset.mode;
    const on = state.activeModes.includes(mode);
    item.classList.toggle('active', on);
    item.querySelector('.mode-toggle').setAttribute('aria-pressed', String(on));
    const keyBtn = item.querySelector('.mode-key');
    if (keyBtn) keyBtn.textContent = (state.modeKeys[mode] || '').toUpperCase();
  });
  updatePresentationUI();
  updateLastSessionBadge();
  updateRuleInfo();
}

function updatePresentationUI() {
  document.querySelectorAll('.mode-pres').forEach((group) => {
    const current = state.modePresentation[group.dataset.mode] || 'visual';
    group.querySelectorAll('.pres-btn').forEach((b) => { const on = b.dataset.pres === current; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  });
}

function updateLastSessionBadge() {
  els.lastSessionBadge.textContent = state.lastSessionN ? `Last session: ${state.lastSessionN}-back` : 'Last session: —';
}

// ============ GAME FLOW ============
function clearAllTimers() {
  clearTimeout(state.timer); clearTimeout(state.isiTimer); clearTimeout(state.respTimer);
  clearTimeout(state.introTimer); clearTimeout(state.blockEndTimer);
}

function startSession() {
  audio.init(); audio.playStart();
  clearAllTimers();
  state.pendingNext = null;
  state.isRunning = true; state.isPaused = false;
  state.blockNumber = 0; state.totalScore = 0; state.totalTrials = 0; state.totalCorrect = 0;
  state.blockScores = []; state.currentStreak = 0; state.bestStreak = 0;
  state.sessionStartTime = Date.now();
  state.activeMs = 0; state.segStart = Date.now();
  clearInterval(state.clockTimer);
  state.clockTimer = setInterval(() => { if (state.isRunning) els.timeLeft.textContent = fmtLeft(limitMs() - elapsedMs()); }, 500);
  state.sessionMaxN = state.nLevel;
  document.body.classList.add('session-active');
  els.mainMenu.classList.add('hidden'); els.summaryCard.classList.add('hidden');
  els.gameArea.classList.remove('hidden');
  els.pauseBtn.textContent = 'Pause';
  updateRuleInfo(); updateStats(); updateActiveKeysDisplay();
  MB.start();
  MB.level(state.nLevel);
  nextBlock();
}

function nextBlock() {
  state.blockNumber++;
  // A new block starts only if it can finish within the chosen time (the first block always runs).
  if (state.blockNumber > 1 && elapsedMs() + blockEstimateMs() > limitMs()) { endSession(); return; }
  state.sequence = generateSequence(state.nLevel, state.targetsPerBlock);
  state.currentIndex = 0; state.scoredCount = 0; state.blockScore = 0; state.blockCorrectRejections = 0; state.blockTargetsSeen = 0;
  updateStats(); updateRuleInfo();
  showFeedback(`Block ${state.blockNumber} — ${state.nLevel}-back`, 'correct');
  state.pendingNext = 'trial';
  state.introTimer = setTimeout(() => { state.pendingNext = null; if (state.isRunning && !state.isPaused) presentNext(); }, 1200);
}

const RESPONSE_VISUALS = {
  cross: '<svg viewBox="0 0 100 100" aria-hidden="true"><line x1="50" y1="16" x2="50" y2="84" stroke="currentColor" stroke-width="9" stroke-linecap="round"/><line x1="16" y1="50" x2="84" y2="50" stroke="currentColor" stroke-width="9" stroke-linecap="round"/></svg>',
  dot: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="13" fill="currentColor"/></svg>',
  ring: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="26" fill="none" stroke="currentColor" stroke-width="9"/></svg>',
  star: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 12 L61 40 L91 40 L67 58 L76 87 L50 69 L24 87 L33 58 L9 40 L39 40 Z" fill="currentColor"/></svg>',
  diamond: '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,14 86,50 50,86 14,50" fill="currentColor"/></svg>',
  blank: '',
};

function showResponseVisual() {
  const v = state.responseVisual || 'cross';
  if (v === 'custom') {
    els.responseVisualDisplay.innerHTML = '';
    if (state.responseImageURL) {
      const img = document.createElement('img');
      img.alt = '';
      img.src = state.responseImageURL;
      img.onerror = () => { img.style.display = 'none'; };
      els.responseVisualDisplay.appendChild(img);
    } else {
      els.responseVisualDisplay.innerHTML = RESPONSE_VISUALS.cross;
    }
  } else {
    els.responseVisualDisplay.innerHTML = RESPONSE_VISUALS[v] !== undefined ? RESPONSE_VISUALS[v] : RESPONSE_VISUALS.cross;
  }
  els.responseVisualDisplay.classList.add('active');
}

function hideResponseVisual() {
  els.responseVisualDisplay.classList.remove('active');
  els.responseVisualDisplay.innerHTML = '';
}

function presentNext() {
  if (!state.isRunning || state.isPaused) return;
  if (state.currentIndex >= state.sequence.length) { endBlock(); return; }
  const item = state.sequence[state.currentIndex];
  state.currentMode = getModeForItem(item);
  const isWarmUp = state.currentIndex < state.nLevel;
  state.isTarget = !isWarmUp && isCurrentTarget(state.sequence, state.currentIndex, state.nLevel);
  if (state.isTarget) state.blockTargetsSeen++;
  state.responded = false; state.canRespond = true;
  stopSpeech();
  if ((state.modePresentation[state.currentMode] || 'visual') === 'auditory') {
    els.stimulus.innerHTML = '';
    speakStimulus(item);
  } else {
    renderStimulus(item);
  }
  els.stimulus.classList.add('active');
  hideResponseVisual();
  updateProgressRing(state.currentIndex / state.sequence.length);
  // Phase 1 — stimulus on screen (answers accepted)
  state.timer = setTimeout(() => {
    els.stimulus.classList.remove('active');
    els.stimulus.innerHTML = '';
    // Phase 2 — response symbol for exactly the inter-stimulus interval
    showResponseVisual();
    state.respTimer = setTimeout(() => {
      state.canRespond = false;
      hideResponseVisual();
      if (!isWarmUp) {
        if (state.isTarget && !state.responded) {
          state.totalTrials++; state.currentStreak = 0; updateCombo();
          showFeedback('Missed!', 'miss'); triggerMissVFX(); audio.playMiss(); updateStats();
        } else if (!state.isTarget && !state.responded) {
          state.blockCorrectRejections++;
          state.totalTrials++; state.totalCorrect++;
          state.blockScore++; state.totalScore++;
          state.currentStreak++; if (state.currentStreak > state.bestStreak) state.bestStreak = state.currentStreak;
          updateCombo();
        }
      }
      state.currentIndex++;
      if (state.currentIndex > state.nLevel && state.currentIndex <= state.nLevel + 20) state.scoredCount++;
      updateStats();
      presentNext();
    }, state.isiDuration);
  }, state.stimulusDuration);
}

function handleResponse(mode) {
  if (!state.isRunning || !state.canRespond || state.responded || state.isPaused) return;
  if (mode !== state.currentMode) return;
  state.responded = true;
  if (state.isTarget) {
    state.blockScore++; state.totalScore++; state.totalTrials++; state.totalCorrect++;
    state.currentStreak++; if (state.currentStreak > state.bestStreak) state.bestStreak = state.currentStreak;
    showFeedback('Correct!', 'correct'); triggerCorrectVFX(); audio.playCorrect(); updateCombo();
  } else {
    state.totalTrials++; state.currentStreak = 0;
    showFeedback('False alarm!', 'wrong'); triggerWrongVFX(); audio.playWrong(); updateCombo();
  }
  updateStats();
}

function endBlock() {
  state.blockScores.push(state.blockScore);
  audio.playBlockComplete();
  // >90% correct → N+1 | ≥25% incorrect → N−1 | otherwise N stays
  const correctPct = state.blockScore / 20;
  const incorrectPct = 1 - correctPct;
  let newN = state.nLevel;
  if (correctPct > 0.9) newN = state.nLevel + 1;
  else if (incorrectPct >= 0.25) newN = Math.max(1, state.nLevel - 1);
  if (newN !== state.nLevel) {
    const direction = newN > state.nLevel ? 'up' : 'down';
    state.nLevel = newN;
    if (state.nLevel > state.sessionMaxN) state.sessionMaxN = state.nLevel;
    els.nbackIndicator.classList.remove('level-up', 'level-down');
    void els.nbackIndicator.offsetWidth;
    els.nbackIndicator.classList.add(direction === 'up' ? 'level-up' : 'level-down');
    showFeedback(`N adjusted to ${newN}-back`, 'correct');
    setTimeout(() => els.nbackIndicator.classList.remove('level-up', 'level-down'), 2000);
    saveSettings();
    MB.level(state.nLevel);
  }
  updateStats();
  state.pendingNext = 'block';
  state.blockEndTimer = setTimeout(() => { state.pendingNext = null; if (state.isRunning) nextBlock(); }, 1500);
}

function endSession() {
  state.isRunning = false;
  clearInterval(state.clockTimer);
  document.body.classList.remove('session-active');
  clearAllTimers();
  state.pendingNext = null;
  hideResponseVisual(); stopSpeech();
  const duration = Date.now() - state.sessionStartTime;
  const finalAcc = state.totalTrials > 0 ? Math.round((state.totalCorrect / state.totalTrials) * 100) : 0;
  const maxN = Math.max(state.sessionMaxN, state.nLevel);
  telemetry.recordSession({
    blocksCompleted: state.blockNumber - 1, totalTrials: state.totalTrials, totalCorrect: state.totalCorrect,
    finalN: state.nLevel, bestStreak: state.bestStreak, blockScores: state.blockScores, durationMs: duration,
    modes: [...state.activeModes], maxN,
  });
  state.lastSessionN = state.nLevel;
  saveSettings();
  updateLastSessionBadge();
  MB.end({ completed: true, level: state.nLevel, meta: { maxN, score: state.totalScore, accuracy: finalAcc, blocks: state.blockNumber - 1, modes: [...state.activeModes] } });
  els.gameArea.classList.add('hidden'); els.summaryCard.classList.remove('hidden');
  els.finalN.textContent = state.nLevel; els.finalScore.textContent = state.totalScore; els.finalAccuracy.textContent = `${finalAcc}%`;
  audio.playSessionComplete(); refreshTelemetry();
}

function togglePause() {
  if (!state.isRunning) return;
  state.isPaused = !state.isPaused;
  if (state.isPaused) {
    clearAllTimers();
    if (state.segStart) { state.activeMs += Date.now() - state.segStart; state.segStart = null; }
    els.stimulus.classList.remove('active'); hideResponseVisual(); stopSpeech(); els.pauseBtn.textContent = 'Resume';
    MB.pause();
  } else {
    els.pauseBtn.textContent = 'Pause';
    state.segStart = Date.now();
    MB.resume();
    if (state.pendingNext === 'block') { state.pendingNext = null; nextBlock(); }
    else { state.pendingNext = null; presentNext(); }
  }
}

// Leaving before the last block: N stays where it is; "Last session" only updates on completion.
function quitToMenu() {
  const wasRunning = state.isRunning;
  state.isRunning = false; state.isPaused = false;
  clearInterval(state.clockTimer);
  document.body.classList.remove('session-active');
  clearAllTimers();
  state.pendingNext = null;
  hideResponseVisual(); stopSpeech();
  saveSettings();
  if (wasRunning) MB.end({ completed: false, level: state.nLevel, meta: { blocks: Math.max(0, state.blockNumber - 1), score: state.totalScore } });
  applySettingsToUI();
  els.gameArea.classList.add('hidden'); els.summaryCard.classList.add('hidden');
  els.mainMenu.classList.remove('hidden');
  refreshTelemetry();
}

// ============ STATS UI ============
function refreshTelemetry() {
  const s = telemetry.getStats();
  els.telSessions.textContent = s.sessions; els.telBlocks.textContent = s.blocks;
  els.telAccuracy.textContent = s.sessions > 0 ? `${s.accuracy}%` : '--';
  els.telBestN.textContent = s.bestN > 0 ? s.bestN : '--';
  els.telStreak.textContent = s.bestStreak; els.telTime.textContent = `${s.time}m`;
  const empty = '<div class="muted" style="font-size:12px;padding:8px">Finish a session to see this</div>';
  const scores = telemetry.getRecentScores();
  els.performanceChart.innerHTML = scores.length
    ? scores.map((v) => `<div class="chart-bar" style="height:${Math.max(4, (v / Math.max(...scores, 20)) * 100)}%" title="${v}/20"></div>`).join('')
    : empty;
  const history = telemetry.getSessionHistory();
  els.historyList.innerHTML = history.length
    ? `<table class="history-table"><thead><tr><th>Date</th><th>N</th><th>Score</th><th>Acc</th><th>Streak</th><th>Time</th></tr></thead><tbody>${history.map((x) => {
      const d = new Date(x.date);
      const a = x.totalTrials > 0 ? Math.round((x.totalCorrect / x.totalTrials) * 100) : 0;
      return `<tr><td>${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td><td>${x.finalN}</td><td class="${a >= 70 ? 'good' : a < 50 ? 'bad' : ''}">${x.totalCorrect}/${x.totalTrials}</td><td>${a}%</td><td>${x.bestStreak}</td><td>${formatDuration(x.durationMs)}</td></tr>`;
    }).join('')}</tbody></table>`
    : empty;
  const maxNs = telemetry.getMaxNHistory();
  if (maxNs.length) {
    const peak = Math.max(...maxNs.map((x) => x.maxN), 1);
    els.maxNChart.innerHTML = maxNs.map((x) => `<div class="chart-bar" style="height:${Math.max(4, (x.maxN / peak) * 100)}%" title="${new Date(x.date).toLocaleDateString([], { month: 'short', day: 'numeric' })} — ${x.maxN}-back"></div>`).join('');
    els.maxNChartLabels.innerHTML = maxNs.map((x) => `<span>${new Date(x.date).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>`).join('');
  } else {
    els.maxNChart.innerHTML = empty;
    els.maxNChartLabels.innerHTML = '';
  }
}

function formatDuration(ms) {
  if (!ms || ms <= 0) return '--';
  const totalSec = Math.round(ms / 1000);
  const h = Math.floor(totalSec / 3600), m = Math.floor((totalSec % 3600) / 60), sec = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

// ============ SETTINGS EVENTS ============
els.nLevel?.addEventListener('input', (e) => { state.nLevel = parseInt(e.target.value, 10); els.nValue.textContent = `${state.nLevel}-back`; updateRuleInfo(); saveSettings(); });
els.stimulusDuration?.addEventListener('input', (e) => { state.stimulusDuration = parseInt(e.target.value, 10); els.durationValue.textContent = `${state.stimulusDuration} ms`; saveSettings(); });
els.isiDuration?.addEventListener('input', (e) => { state.isiDuration = parseInt(e.target.value, 10); els.isiValue.textContent = `${state.isiDuration} ms`; saveSettings(); });
els.responseVisualSelect?.addEventListener('change', (e) => {
  state.responseVisual = e.target.value;
  els.responseImageURL.style.display = state.responseVisual === 'custom' ? 'block' : 'none';
  saveSettings();
});
els.responseImageURL?.addEventListener('input', (e) => { state.responseImageURL = e.target.value.trim(); saveSettings(); });
els.sessionMinutes?.addEventListener('input', (e) => { state.sessionMinutes = parseInt(e.target.value, 10); els.minutesValue.textContent = `${state.sessionMinutes} min`; saveSettings(); });
els.feedbackToggleSetting?.addEventListener('click', () => {
  state.feedbackEnabled = !state.feedbackEnabled;
  setSwitch(els.feedbackToggleSetting, state.feedbackEnabled);
  els.soundSettingGroup.style.opacity = state.feedbackEnabled ? '1' : '0.4';
  els.soundSettingGroup.style.pointerEvents = state.feedbackEnabled ? 'auto' : 'none';
  saveSettings();
});
els.soundToggleSetting?.addEventListener('click', () => { audio.enabled = !audio.enabled; setSwitch(els.soundToggleSetting, audio.enabled); saveSettings(); });

document.querySelectorAll('.mode-item').forEach((item) => {
  item.querySelector('.mode-toggle').addEventListener('click', () => {
    const mode = item.dataset.mode;
    if (item.classList.contains('active')) {
      if (state.activeModes.length <= 1) return; // at least one mode stays on
      state.activeModes = state.activeModes.filter((m) => m !== mode);
    } else {
      state.activeModes.push(mode);
    }
    applySettingsToUI();
    saveSettings();
  });
});

let listeningForKey = null;
document.querySelectorAll('.mode-key').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    document.querySelectorAll('.mode-key.listening').forEach((b) => { b.classList.remove('listening'); b.textContent = (state.modeKeys[b.dataset.mode] || '').toUpperCase(); });
    listeningForKey = btn.dataset.mode;
    btn.textContent = '…';
    btn.classList.add('listening');
  });
});

document.addEventListener('keydown', (e) => {
  if (listeningForKey) {
    e.preventDefault();
    const btn = document.querySelector(`.mode-key[data-mode="${listeningForKey}"]`);
    if (e.key !== 'Escape' && e.key !== ' ' && e.key.length === 1) state.modeKeys[listeningForKey] = e.key.toLowerCase();
    if (btn) { btn.textContent = (state.modeKeys[listeningForKey] || '').toUpperCase(); btn.classList.remove('listening'); }
    listeningForKey = null;
    saveSettings();
    return;
  }
  if (state.isRunning && !state.isPaused) {
    const mode = Object.keys(state.modeKeys).find((m) => state.modeKeys[m] === e.key.toLowerCase());
    if (mode && state.activeModes.includes(mode)) { e.preventDefault(); flashKeyPress(mode); handleResponse(mode); }
  }
  if (e.key === ' ' && state.isRunning) { e.preventDefault(); togglePause(); }
  if (e.key === 'Escape' && state.isRunning) quitToMenu();
});

function flashKeyPress(mode) {
  const k = els.activeKeys.querySelector(`[data-mode="${mode}"] kbd`);
  if (k) { k.classList.add('pressed'); setTimeout(() => k.classList.remove('pressed'), 200); }
}

document.querySelectorAll('.pres-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    state.modePresentation[btn.dataset.mode] = btn.dataset.pres;
    updatePresentationUI();
    saveSettings();
  });
});

// Tapping or clicking the game area answers for the current item's mode.
els.gameArea.addEventListener('pointerdown', (e) => {
  if (!state.isRunning || state.isPaused) return;
  if (e.target.closest('button')) return;
  if (!state.currentMode) return;
  const already = state.responded;
  handleResponse(state.currentMode);
  if (state.responded && !already) flashKeyPress(state.currentMode);
});

els.resetStudyBtn?.addEventListener('click', () => {
  const ok = confirm('Reset all settings to the standard study settings?\n\n'
    + '• N-back level: 1 (where the study began)\n• 30-minute sessions, 6 targets per block\n'
    + '• Stimulus 500 ms, response symbol 2,500 ms\n• Fixation cross, feedback and sound on\n'
    + '• Only Days active, visual\n• Keys J · K · S · D\n\nYour progress is kept.');
  if (!ok) return;
  Object.assign(state, {
    nLevel: 1, stimulusDuration: 500, isiDuration: 2500, blocksPerSession: 20, targetsPerBlock: 6, sessionMinutes: 30,
    responseVisual: 'cross', responseImageURL: '', feedbackEnabled: true, activeModes: ['days'],
    modePresentation: { days: 'visual', months: 'visual', alphabet: 'visual', shapes: 'visual' },
    modeKeys: { days: 'j', months: 'k', alphabet: 's', shapes: 'd' },
  });
  audio.enabled = true;
  saveSettings();
  applySettingsToUI();
  els.resetStudyBtn.textContent = 'Reset done';
  setTimeout(() => { els.resetStudyBtn.textContent = 'Reset to study settings'; }, 1500);
});

els.clearDataBtn?.addEventListener('click', () => {
  const ok = confirm('Clear this trainer\'s stats and history?\n\nThis deletes the block-score chart and session history shown here. Your settings, your Mindbuilding time and your levels in the app are kept.');
  if (!ok) return;
  telemetry.clearAll();
  refreshTelemetry();
});

els.startBtn?.addEventListener('click', startSession);
els.pauseBtn?.addEventListener('click', togglePause);
els.quitBtn?.addEventListener('click', quitToMenu);
els.restartBtn?.addEventListener('click', startSession);
els.menuBtn?.addEventListener('click', quitToMenu);

// ============ INIT ============
loadSettings();
applySettingsToUI();
updateStats();
refreshTelemetry();
