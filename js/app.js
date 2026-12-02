// Mindbuilding shell: screens, navigation, login and settings.
import * as supa from './supa.js?v=4.0';
import * as store from './store.js?v=4.0';
import * as tracker from './tracker.js?v=4.0';
import { TRAINERS, byId } from './registry.js?v=4.0';
import { trailHTML, layoutTrails } from './trail.js?v=4.0';
import { fmtMinutes, fmtClock, fmtTime, fmtDate, esc, clamp, dayKey, parseDay } from './util.js?v=4.0';

const VERSION = '4.0 · all six trainers';
const app = document.getElementById('app');

// ---------- icons (inline, stroke) ----------
const I = {
  flame: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-2-1-4 0-7z"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  chev: '<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  path: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20l6-11 4 6 3-4 5 9z"/></svg>',
  train: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  progress: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  timeline: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  summit: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#E8A33D" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M2 20l7-12 4 6 3-4 6 10z"/><path d="M16 10V4l3 1.5L16 7"/></svg>',
};

// ---------- small UI helpers ----------
let toastTimer = null;
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 2600);
}

const min = (sec) => sec / 60;
const pct = (a, b) => (b > 0 ? clamp((a / b) * 100, 0, 100) : 0);

function nav(active) {
  const item = (href, key, label) =>
    `<a href="${href}" class="${active === key ? 'on' : ''}" ${active === key ? 'aria-current="page"' : ''}>${I[key]}<span>${label}</span></a>`;
  return `<nav class="nav" aria-label="Main"><div class="nav-inner">
    ${item('#/', 'path', 'Path')}${item('#/train', 'train', 'Train')}${item('#/progress', 'progress', 'Progress')}${item('#/timeline', 'timeline', 'Timeline')}
  </div></nav>`;
}

function trainerRow(t, i) {
  if (!t.ready) {
    return `<div class="trainer-row soon"><div class="num">${i + 1}</div><div class="info"><div class="name">${esc(t.name)}</div><div class="sub">Arrives in stage ${t.stage}</div></div></div>`;
  }
  const lv = store.levels(t.id);
  return `<a class="trainer-row" href="#/t/${t.id}" style="text-decoration:none;color:inherit">
    <div class="num">${i + 1}</div>
    <div class="info"><div class="name">${esc(t.name)}</div>
      <div class="sub">Today ${fmtMinutes(min(store.todaySeconds(t.id)))} · All-time ${fmtMinutes(min(store.totalSeconds(t.id)))}</div></div>
    <div class="side">${lv.latest != null ? esc(t.levelLabel(lv.latest)) : ''}</div>${I.chev}
  </a>`;
}

// ---------- screens ----------
function viewPath() {
  const s = store.getSettings();
  const total = min(store.totalSeconds());
  const summitMin = s.summitHours * 60;
  const today = min(store.todaySeconds());
  const week = min(store.weekSeconds());
  const g = store.goalsFor(dayKey());
  const st = store.streaks();
  const trail = trailHTML({
    you: { f: summitMin ? total / summitMin : 0, label: `You · ${fmtMinutes(total)}` },
    marks: s.camps.filter((c) => c > 0 && c < s.summitHours).map((c) => ({ f: c / s.summitHours, label: `${c} h` })),
    base: 'Start',
    summit: `Summit · ${s.summitHours} h`,
    ariaLabel: `Trail: ${fmtMinutes(total)} of ${s.summitHours} hours trained`,
  });
  return `<main class="screen">
    <div class="topline">
      <div class="brand">MINDBUILDING</div>
      <div style="display:flex;gap:8px;align-items:center">
        <span class="pill" title="Best streak ${st.best} days"><span style="color:var(--accent);display:flex">${I.flame}</span>${st.current} day${st.current === 1 ? '' : 's'}</span>
        <a class="icon-btn" href="#/settings" aria-label="Settings">${I.gear}</a>
      </div>
    </div>

    <section class="card" style="margin-top:18px" aria-label="Your summit">
      <div class="eyebrow">Your summit</div>
      <div class="big-title">${s.summitHours} hours of training</div>
      <div class="bar"><i style="width:${pct(total, summitMin)}%"></i></div>
      <div class="bar-meta"><span>Trained so far: <b>${fmtMinutes(total)}</b></span><span>${Math.floor(pct(total, summitMin))}%</span></div>
    </section>

    ${trail}

    <div class="grid2" style="margin-top:10px">
      <section class="card stat-card">
        <div class="eyebrow">Today</div>
        <div class="value">${fmtMinutes(today)} <small>/ ${fmtMinutes(g.daily)}</small></div>
        <div class="bar thin"><i style="width:${pct(today, g.daily)}%"></i></div>
        <div class="bar-meta">${today >= g.daily && g.daily > 0 ? '<b>Daily goal reached</b>' : `${fmtMinutes(Math.max(0, g.daily - today))} to go`}</div>
      </section>
      <section class="card stat-card">
        <div class="eyebrow">This week</div>
        <div class="value">${fmtMinutes(week)} <small>/ ${fmtMinutes(g.weekly)}</small></div>
        <div class="bar thin"><i style="width:${pct(week, g.weekly)}%"></i></div>
        <div class="bar-meta">${week >= g.weekly && g.weekly > 0 ? '<b>Weekly goal reached</b>' : `${fmtMinutes(Math.max(0, g.weekly - week))} to go`}</div>
      </section>
    </div>

    <div class="section-title"><h2>Your climbs</h2><span>Any trainer, any order</span></div>
    <div class="stack">${TRAINERS.map(trainerRow).join('')}</div>
  </main>${nav('path')}`;
}

function viewTrain() {
  return `<main class="screen">
    <div class="topline"><h1 style="font-size:24px">Train</h1><a class="icon-btn" href="#/settings" aria-label="Settings">${I.gear}</a></div>
    <p class="lead">Every minute in any trainer counts toward your summit and your goals.</p>
    <div class="stack" style="margin-top:16px">${TRAINERS.map(trainerRow).join('')}</div>
  </main>${nav('train')}`;
}

function viewTrainer(id) {
  const t = byId(id);
  if (!t || !t.ready) return viewNotFound();
  const lv = store.levels(t.id);
  const c = t.climb;
  const cur = lv.latest ?? c.from;
  const f = (v) => (v - c.from) / (c.to - c.from);
  const trail = trailHTML({
    you: { f: f(cur), label: `You · ${t.levelLabel(cur)}` },
    marks: c.camps.map((v) => ({ f: f(v), label: t.levelLabel(v) })),
    base: t.levelLabel(c.from),
    summit: t.levelLabel(c.to),
    ariaLabel: `${t.name} climb: currently ${t.levelLabel(cur)}`,
  });
  const recent = store.allSessions(t.id).slice(0, 12);
  return `<main class="screen">
    <div class="page-head"><a class="icon-btn" href="#/train" aria-label="Back to Train">${I.back}</a><h1>${esc(t.name)}</h1></div>
    <p class="lead">${esc(t.blurb)}</p>

    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px">
      <section class="card stat-card" style="padding:12px"><div class="eyebrow">Today</div><div class="value">${fmtMinutes(min(store.todaySeconds(t.id)))}</div></section>
      <section class="card stat-card" style="padding:12px"><div class="eyebrow">This week</div><div class="value">${fmtMinutes(min(store.weekSeconds(t.id)))}</div></section>
      <button class="card stat-card" style="padding:12px" data-action="breakdown" aria-label="All-time: ${fmtMinutes(min(store.totalSeconds(t.id)))}. Show all exercises">
        <div class="eyebrow">All-time</div><div class="value">${fmtMinutes(min(store.totalSeconds(t.id)))}</div><div class="tap-hint">All exercises ›</div>
      </button>
    </div>

    <section class="card" style="margin-top:12px">
      <div class="eyebrow">Your climb</div>
      <div class="big-title">${lv.latest != null ? esc(t.levelLabel(lv.latest)) : 'Not started yet'}</div>
      ${trail}
      <div class="bar-meta"><span>Best: <b>${lv.best != null ? esc(t.levelLabel(lv.best)) : '—'}</b></span><span>${(() => { const n = store.allSessions(t.id).length; return `${n} session${n === 1 ? '' : 's'}`; })()}</span></div>
    </section>

    <a class="btn btn-primary btn-block" style="margin-top:14px" href="#/play/${t.id}">Start training</a>

    <div class="section-title"><h2>Recent sessions</h2></div>
    ${recent.length ? `<div class="card" style="padding:4px 16px"><div class="list">${recent.map((s) => sessionItem(s, false)).join('')}</div></div>` : '<div class="empty">Your sessions will show up here.</div>'}
  </main>${nav('train')}`;
}

function sessionItem(s, showTrainer = true) {
  const t = byId(s.trainer);
  const lvl = s.level != null && t ? t.levelLabel(s.level) : null;
  return `<div class="list-item">
    <div class="grow">
      <div class="t1">${showTrainer ? esc(t ? t.name : s.trainer) : fmtDate(s.started_at, { weekday: 'short', month: 'short', day: 'numeric' })}</div>
      <div class="t2">${fmtTime(s.started_at)} · ${esc(s.device || '')}${lvl ? ` · ${esc(lvl)}` : ''}${s.completed ? '' : ' · stopped early'}</div>
    </div>
    <div class="end">${fmtMinutes(s.duration_sec / 60)}</div>
  </div>`;
}

function breakdownSheet() {
  const rows = TRAINERS.map((t) => ({ t, sec: store.totalSeconds(t.id) }));
  const max = Math.max(1, ...rows.map((r) => r.sec));
  const total = rows.reduce((a, r) => a + r.sec, 0);
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="All-time training">
    <div class="sheet-head"><h2>All-time training</h2><button class="icon-btn" data-close aria-label="Close">${I.close}</button></div>
    <div class="eyebrow">All exercises</div>
    <div class="big-title" style="margin-bottom:10px">${fmtMinutes(min(total))}</div>
    ${rows.map((r) => `<div class="hbar"><div class="lbl">${esc(r.t.short)}</div><div class="track"><i style="width:${(r.sec / max) * 100}%"></i></div><div class="val">${fmtMinutes(min(r.sec))}</div></div>`).join('')}
  </div>`;
  const close = () => wrap.remove();
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', function onKey(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } });
  document.body.appendChild(wrap);
  wrap.querySelector('[data-close]').focus();
}

function viewProgress() {
  const st = store.streaks();
  const days = Object.keys(store.minutesByDay()).length;
  return `<main class="screen">
    <div class="topline"><h1 style="font-size:24px">Progress</h1><a class="icon-btn" href="#/settings" aria-label="Settings">${I.gear}</a></div>
    <div class="grid2" style="margin-top:16px">
      <section class="card stat-card"><div class="eyebrow">Total</div><div class="value">${fmtMinutes(min(store.totalSeconds()))}</div></section>
      <section class="card stat-card"><div class="eyebrow">Days trained</div><div class="value">${days}</div></section>
      <section class="card stat-card"><div class="eyebrow">Streak</div><div class="value">${st.current} <small>days</small></div></section>
      <section class="card stat-card"><div class="eyebrow">Best streak</div><div class="value">${st.best} <small>days</small></div></section>
    </div>
    <div class="card" style="margin-top:12px"><p class="prose" style="margin:0">The full progress views (levels over time, the year chart of every day you trained, and the projection to your summit) arrive in <b>stage 5</b>, built from the sessions you record from now on.</p></div>
  </main>${nav('progress')}`;
}

function viewTimeline() {
  const list = store.allSessions().slice(0, 300);
  let html = '';
  let cur = null;
  for (const s of list) {
    if (s.day !== cur) {
      if (cur) html += '</div></div>';
      cur = s.day;
      const dayMin = list.filter((x) => x.day === s.day).reduce((a, x) => a + x.duration_sec, 0) / 60;
      html += `<div class="day-head">${parseDay(s.day).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })} · ${fmtMinutes(dayMin)}</div><div class="card" style="padding:4px 16px"><div class="list">`;
    }
    html += sessionItem(s, true);
  }
  if (cur) html += '</div></div>';
  return `<main class="screen">
    <div class="topline"><h1 style="font-size:24px">Timeline</h1><a class="icon-btn" href="#/settings" aria-label="Settings">${I.gear}</a></div>
    ${list.length ? html : '<div class="empty">No sessions yet. Every session you finish, on any device, lands here.</div>'}
  </main>${nav('timeline')}`;
}

function viewSettings() {
  const s = store.getSettings();
  const sy = store.syncState();
  const user = supa.getUser();
  const dot = sy.running ? 'busy' : sy.lastError ? 'err' : sy.lastSyncAt ? 'ok' : '';
  const syncText = sy.running
    ? 'Syncing…'
    : sy.lastError === 'offline'
      ? 'Offline — saved on this device, will sync when you reconnect'
      : sy.lastError
        ? `Sync problem: ${esc(sy.lastError)}`
        : sy.lastSyncAt
          ? `Synced ${fmtDate(sy.lastSyncAt)} at ${fmtTime(sy.lastSyncAt)}`
          : 'Not synced yet';
  const wk = s.weeklyGoalMin;
  return `<main class="screen">
    <div class="page-head"><a class="icon-btn" href="#/" aria-label="Back">${I.back}</a><h1>Settings</h1></div>

    <form class="card" id="goals-form" style="margin-top:14px" novalidate>
      <div class="eyebrow" style="margin-bottom:12px">Goals · change them anytime</div>
      <div class="field"><label for="daily">Daily goal</label>
        <div class="row-inputs"><input class="input" id="daily" type="number" inputmode="numeric" min="0" max="1440" value="${s.dailyGoalMin}"><span class="unit">minutes</span></div></div>
      <div class="field"><label for="weekly-h">Weekly goal</label>
        <div class="row-inputs"><input class="input" id="weekly-h" type="number" inputmode="numeric" min="0" max="168" value="${Math.floor(wk / 60)}" aria-label="Weekly goal hours"><span class="unit">h</span>
        <input class="input" id="weekly-m" type="number" inputmode="numeric" min="0" max="59" value="${wk % 60}" aria-label="Weekly goal minutes"><span class="unit">min</span></div>
        <span class="hint">Total training time in a week, from any trainer.</span></div>
      <div class="field"><label for="summit">Summit</label>
        <div class="row-inputs"><input class="input" id="summit" type="number" inputmode="numeric" min="1" max="100000" value="${s.summitHours}"><span class="unit">hours in total</span></div></div>
      <div class="field"><label for="camps">Camps along the way</label>
        <input class="input" id="camps" type="text" inputmode="decimal" value="${esc(s.camps.join(', '))}">
        <span class="hint">Hours, separated by commas, for example 10, 25, 50, 75.</span></div>
      <div class="field"><span style="font-size:13px;font-weight:600" id="ws-label">Week starts on</span>
        <div class="segmented" role="group" aria-labelledby="ws-label">
          ${[[6, 'Saturday'], [0, 'Sunday'], [1, 'Monday']].map(([v, l]) => `<button type="button" data-ws="${v}" class="${s.weekStart === v ? 'on' : ''}" aria-pressed="${s.weekStart === v}">${l}</button>`).join('')}
        </div></div>
      <div class="form-error" id="goals-error" role="alert"></div>
      <button class="btn btn-primary btn-block" type="submit">Save goals</button>
    </form>

    <section class="card" style="margin-top:12px">
      <div class="eyebrow" style="margin-bottom:10px">Sync</div>
      <div style="display:flex;align-items:center;gap:10px;font-size:14px"><span class="sync-dot ${dot}"></span><span>${syncText}</span></div>
      ${sy.pending ? `<div class="muted" style="font-size:12px;margin-top:6px">${sy.pending} change${sy.pending === 1 ? '' : 's'} waiting to upload</div>` : ''}
      <button class="btn btn-ghost btn-sm" style="margin-top:12px" data-action="sync" ${sy.running ? 'disabled' : ''}>Sync now</button>
    </section>

    <section class="card" style="margin-top:12px">
      <div class="eyebrow" style="margin-bottom:10px">Account</div>
      <div style="font-size:14px">${esc(user ? user.email : '')}</div>
      <button class="btn btn-danger btn-sm" style="margin-top:12px" data-action="logout">Log out of this device</button>
    </section>

    <p style="text-align:center;margin-top:20px;font-size:13px"><a href="#/credits">Credits</a> · <span class="muted">Mindbuilding ${VERSION}</span></p>
  </main>`;
}

function viewCredits() {
  return `<main class="screen">
    <div class="page-head"><a class="icon-btn" href="#/settings" aria-label="Back">${I.back}</a><h1>Credits</h1></div>
    <div class="card prose" style="margin-top:14px">
      <p style="margin-top:0">Mindbuilding is a private, non-commercial app. Its trainers are restyled versions of tasks made by other people, used with credit.</p>
      <p><b>Executive N-back</b> — rules, timing and adaptive protocol from <a href="https://abu-exec-nback.vercel.app/" target="_blank" rel="noopener">Executive N-Back</a>.</p>
      <p><b>CCT</b> — Cognitive Control Training by scottshadow56, as adapted in the <a href="https://github.com/gagafutzi/mindbuild" target="_blank" rel="noopener">mindbuild</a> collection.</p>
      <p><b>aPOSNER</b> — by Gagafutzi, from the <a href="https://github.com/gagafutzi/mindbuild" target="_blank" rel="noopener">mindbuild</a> collection.</p>
      <p><b>Relational N-back</b> — by Gagafutzi, from the <a href="https://github.com/gagafutzi/mindbuild" target="_blank" rel="noopener">mindbuild</a> collection (<a href="https://gagafutzi.github.io/relationalNback---intuitive-progression/" target="_blank" rel="noopener">original</a>).</p>
      <p><b>Semantic LTMR</b> — by Turpenstein (<a href="https://posner.pages.dev/" target="_blank" rel="noopener">posner.pages.dev</a>).</p>
      <p><b>Syllogimous</b> — Loosh Syllogimous from the <a href="https://github.com/gagafutzi/mindbuild" target="_blank" rel="noopener">mindbuild</a> collection, built on the original Syllogimous by 4skinSkywalker; licensed CC BY-NC 4.0 (non-commercial use with credit).</p>
      <p style="margin-bottom:0">Every trainer keeps its original rules and scoring; only the look and the connection to Mindbuilding were added.</p>
    </div>
  </main>`;
}

function viewNotFound() {
  return `<main class="screen"><div class="empty">That page doesn't exist. <a href="#/">Back to your path</a></div></main>`;
}

function viewLogin(mode = 'signin', message = '') {
  if (!supa.isConfigured()) {
    return `<main class="login"><div class="mark">${I.summit}</div>
      <h1 style="font-size:26px">Almost ready</h1>
      <p class="prose">Mindbuilding isn't connected to your Supabase project yet. Open <b>js/config.js</b>, paste your project URL and publishable key, then upload the app again.</p></main>`;
  }
  const up = mode === 'signup';
  return `<main class="login">
    <div class="mark">${I.summit}</div>
    <h1 style="font-size:26px">Mindbuilding</h1>
    <p class="prose" style="margin:8px 0 22px">${up ? 'Create your account. You only do this once.' : 'Sign in to keep your training in sync on every device.'}</p>
    <form id="login-form" novalidate>
      <div class="field"><label for="email">Email</label><input class="input" id="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="password">Password</label><input class="input" id="password" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="6" required>
        ${up ? '<span class="hint">At least 6 characters.</span>' : ''}</div>
      <div class="form-error" id="login-error" role="alert">${esc(message)}</div>
      <button class="btn btn-primary btn-block" type="submit">${up ? 'Create account' : 'Sign in'}</button>
    </form>
    <p style="text-align:center;font-size:14px;margin-top:18px">
      <button type="button" class="btn btn-ghost btn-sm" data-action="${up ? 'to-signin' : 'to-signup'}">${up ? 'I already have an account' : 'First time? Create your account'}</button>
    </p>
  </main>`;
}

// ---------- play (a trainer inside the app) ----------
let playCleanup = null;
let playOpening = false;
let playId = null;

async function viewPlay(id) {
  const t = byId(id);
  if (!t || !t.ready) { app.innerHTML = viewNotFound(); return; }
  app.innerHTML = `<div class="play">
    <div class="play-bar">
      <div class="play-time" aria-live="off"><b id="live-today">${fmtClock(store.todaySeconds(t.id))}</b><span id="live-label">today here</span></div>
      <div class="play-name">${esc(t.name)}</div>
      <button class="icon-btn" data-action="leave" aria-label="Leave ${esc(t.name)}">${I.close}</button>
    </div>
    <div class="empty" id="play-loading">Getting your latest progress…</div>
  </div>`;
  await store.syncBriefly(3000);
  if (currentRoute().name !== 'play') return; // left while loading
  document.getElementById('play-loading')?.remove();
  const frame = document.createElement('iframe');
  frame.title = t.name;
  frame.setAttribute('allow', 'autoplay');
  app.querySelector('.play').appendChild(frame);
  tracker.attach(t.id, frame.contentWindow);
  frame.src = t.url;
  frame.addEventListener('load', () => { try { frame.contentWindow.focus(); } catch { /* ignore */ } });
  const tick = () => {
    const el = document.getElementById('live-today');
    const lb = document.getElementById('live-label');
    if (!el) return;
    el.textContent = fmtClock(store.todaySeconds(t.id));
    lb.innerHTML = tracker.isRunning() ? '<span class="play-live"></span>training' : tracker.isActive() ? 'paused' : 'today here';
  };
  const off = tracker.onTick(tick);
  playId = t.id;
  playCleanup = () => { off(); tracker.detach(); store.scheduleSync(500); };
}

// ---------- router ----------
function currentRoute() {
  const h = location.hash.replace(/^#\/?/, '');
  const [name, arg] = h.split('/');
  return { name: name || 'path', arg };
}

function render() {
  const user = supa.getUser();
  const r = currentRoute();
  if (playCleanup && (r.name !== 'play' || r.arg !== playId)) { playCleanup(); playCleanup = null; playId = null; }
  if (!supa.isConfigured() || !user) { lastHtml = ''; app.innerHTML = viewLogin(loginMode, loginMsg); bindLogin(); return; }
  if (r.name === 'play') {
    lastHtml = '';
    if (!playCleanup && !playOpening) { playOpening = true; viewPlay(r.arg).finally(() => { playOpening = false; }); }
    return;
  }
  const views = {
    path: viewPath, train: viewTrain, t: () => viewTrainer(r.arg), progress: viewProgress,
    timeline: viewTimeline, settings: viewSettings, credits: viewCredits,
  };
  const html = (views[r.name] || viewNotFound)();
  if (html === lastHtml && app.querySelector('.screen, .login')) return; // nothing changed: leave the screen alone
  lastHtml = html;
  app.innerHTML = html;
  layoutTrails(app);
  if (r.name === 'settings') bindSettings();
}

let lastHtml = '';
let loginMode = 'signin';
let loginMsg = '';

function bindLogin() {
  const form = document.getElementById('login-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.email.value.trim();
    const password = form.password.value;
    const err = document.getElementById('login-error');
    if (!email || !password) { err.textContent = 'Enter your email and password.'; return; }
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    err.textContent = '';
    try {
      if (loginMode === 'signup') {
        const res = await supa.signUp(email, password);
        if (res === 'confirm-email') {
          loginMode = 'signin';
          loginMsg = 'Account created. Sign in now. If Supabase emailed you a confirmation link, open it first.';
          render();
          return;
        }
      } else {
        await supa.signIn(email, password);
      }
      loginMsg = '';
      afterSignIn();
    } catch (ex) {
      err.textContent = ex instanceof supa.OfflineError ? 'No connection. Check your internet and try again.' : ex.message;
      btn.disabled = false;
    }
  });
}

function bindSettings() {
  const form = document.getElementById('goals-form');
  let weekStart = store.getSettings().weekStart;
  form.querySelectorAll('[data-ws]').forEach((b) => b.addEventListener('click', () => {
    weekStart = Number(b.dataset.ws);
    form.querySelectorAll('[data-ws]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const err = document.getElementById('goals-error');
    const num = (id) => Number(document.getElementById(id).value);
    const daily = Math.round(num('daily'));
    const weekly = Math.round(num('weekly-h')) * 60 + Math.round(num('weekly-m'));
    const summit = Math.round(num('summit'));
    const camps = document.getElementById('camps').value.split(',').map((x) => Number(x.trim())).filter((x) => x > 0);
    if (!(daily >= 0 && daily <= 1440)) { err.textContent = 'Daily goal must be between 0 and 1440 minutes.'; return; }
    if (!(weekly >= 0 && weekly <= 168 * 60)) { err.textContent = 'Weekly goal must be between 0 and 168 hours.'; return; }
    if (!(summit >= 1)) { err.textContent = 'Summit must be at least 1 hour.'; return; }
    if (camps.some((c) => c >= summit)) { err.textContent = 'Camps must be below the summit.'; return; }
    err.textContent = '';
    store.setSettings({ dailyGoalMin: daily, weeklyGoalMin: weekly, summitHours: summit, camps: [...new Set(camps)].sort((a, b) => a - b), weekStart });
    toast('Goals saved');
  });
}

app.addEventListener('click', async (e) => {
  const a = e.target.closest('[data-action]');
  if (!a) return;
  const act = a.dataset.action;
  if (act === 'breakdown') breakdownSheet();
  if (act === 'leave') location.hash = `#/t/${currentRoute().arg}`;
  if (act === 'sync') { store.syncNow().then(() => toast('Synced')).catch((ex) => toast(ex instanceof supa.OfflineError ? 'Offline — will sync later' : `Sync problem: ${ex.message}`)); }
  if (act === 'logout') {
    await store.syncBriefly(4000);
    await supa.signOut();
    location.hash = '#/';
    render();
  }
  if (act === 'to-signup') { loginMode = 'signup'; loginMsg = ''; render(); }
  if (act === 'to-signin') { loginMode = 'signin'; loginMsg = ''; render(); }
});

function afterSignIn() {
  const user = supa.getUser();
  if (!user) return;
  store.claimForUser(user.id);
  render();
  store.syncNow().catch(() => {});
}

// Re-render on data changes (not while a trainer is open, to keep its frame).
store.onChange(() => {
  const r = currentRoute();
  if (r.name === 'play' || document.querySelector('.sheet-wrap')) return;
  const active = document.activeElement;
  if (r.name === 'settings' && active && active.closest('#goals-form')) return; // don't wipe what you're typing
  if (supa.getUser()) render();
});
supa.onAuthChange((u) => { if (!u) render(); });
window.addEventListener('hashchange', render);
window.addEventListener('online', () => store.scheduleSync(300));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && supa.getUser()) store.scheduleSync(300); });

// ---------- start ----------
tracker.recover();
if (supa.getUser()) {
  store.claimForUser(supa.getUser().id);
  store.syncNow().catch(() => {});
}
render();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
