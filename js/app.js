// Mindbuilding shell: screens, navigation, login and settings.
import * as supa from './supa.js?v=6.0';
import * as store from './store.js?v=6.0';
import * as tracker from './tracker.js?v=6.0';
import { TRAINERS, byId } from './registry.js?v=6.0';
import { trailHTML, layoutTrails } from './trail.js?v=6.0';
import * as insights from './insights.js?v=6.0';
import { yearCalendarHTML, dayDetailHTML, weeklyBarsHTML, levelChartHTML, bindTips, hideTip } from './charts.js?v=6.0';
import { fmtMinutes, fmtClock, fmtTime, fmtDate, esc, clamp, dayKey, parseDay, addDays, deviceLabel } from './util.js?v=6.0';

const VERSION = '6.0';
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
 msStart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  msHours: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M2 20l7-12 4 6 3-4 6 10z"/></svg>',
  msWeek: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/></svg>',
  msStreak: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-2-1-4 0-7z"/></svg>',
  msLevel: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  prev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  next: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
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
        ${navigator.onLine ? '' : '<span class="pill offline" title="Your training is saved on this device and uploads when you are back online">Offline</span>'}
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
      ${(() => { const ser = insights.levelSeries(t.id); return ser.length > 1 ? `<div class="eyebrow" style="margin-top:16px">Level over time</div>${levelChartHTML(ser, t)}` : ''; })()}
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

// ---------- progress ----------
let progressYear = new Date().getFullYear();
let selectedDay = null;   // the day picked on the year calendar
let shareRange = 'all';   // time by trainer: 'all' or '30'

const MS_ICON = { start: 'msStart', first: 'msStart', hours: 'msHours', week: 'msWeek', streak: 'msStreak', level: 'msLevel' };
const msRow = (m, withDate = false) =>
  `<div class="ms">${I[MS_ICON[m.kind]] || I.msLevel}<span class="grow">${esc(m.text)}</span>${withDate ? `<span class="ms-date">${esc(parseDay(m.day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))}</span>` : ''}</div>`;
const longDay = (day) => parseDay(day).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

function paceCard() {
  const p = insights.projection();
  const s = store.getSettings();
  if (p.done) {
    return `<section class="card"><div class="eyebrow">Your pace</div><div class="big-title">Summit reached</div>
      <p class="note">${fmtMinutes(p.total)} trained, past your ${s.summitHours}-hour summit. Raise the summit in Settings to keep climbing.</p></section>`;
  }
  const goalLine = p.goalSummitDate
    ? `<p class="note">Training your daily goal (${fmtMinutes(p.goalPace)}) every day from today would put the summit around <b>${esc(longDay(p.goalSummitDate))}</b>.</p>` : '';
  if (!(p.pace > 0)) {
    return `<section class="card"><div class="eyebrow">Your pace</div><div class="big-title">No recent training</div>
      <p class="note">Train on a few days and your pace here will show when you reach your next camp and the summit.</p>${goalLine}</section>`;
  }
  if (p.activeInWindow < 3) {
    return `<section class="card"><div class="eyebrow">Your pace</div><div class="big-title">Building your pace</div>
      <p class="note">After 3 days of training in the last 4 weeks, this shows when your pace reaches the next camp and the summit. ${p.activeInWindow} so far.</p>${goalLine}</section>`;
  }
  // Far-off dates say more about a quiet month than about you.
  const when = (day) => (day && parseDay(day) - new Date() < 3 * 365 * 86400000 ? `around ${esc(longDay(day))}` : 'over 3 years at this pace');
  const span = p.paceSpanDays >= 28 ? 'last 4 weeks' : p.paceSpanDays >= 7 ? `last ${p.paceSpanDays} days` : 'first week';
  return `<section class="card">
    <div class="eyebrow">Your pace · ${span}</div>
    <div class="big-title">${p.pace < 1 ? 'Under 1 min' : fmtMinutes(p.pace)} <span class="unit">a day</span></div>
    <div class="pace-rows">
      ${p.nextCamp ? `<div class="pace-row"><span>Next camp · ${p.nextCamp.hours} h<small>${fmtMinutes(p.nextCamp.remaining)} to go</small></span><b>${when(p.nextCamp.date)}</b></div>` : ''}
      <div class="pace-row"><span>Summit · ${s.summitHours} h<small>${fmtMinutes(p.summit - p.total)} to go</small></span><b>${when(p.summitDate)}</b></div>
    </div>
    ${goalLine}
  </section>`;
}

function viewProgress() {
  const st = store.streaks();
  const c = insights.consistency();
  const years = insights.years();
  if (!years.includes(progressYear)) progressYear = years[years.length - 1];
  const cal = insights.yearCalendar(progressYear);
  const today = dayKey();
  const sel = selectedDay && selectedDay.startsWith(String(progressYear)) ? selectedDay : (progressYear === new Date().getFullYear() ? today : null);
  const yi = years.indexOf(progressYear);

  const levelCards = TRAINERS.filter((t) => t.ready).map((t) => {
    const ser = insights.levelSeries(t.id);
    if (!ser.length) return '';
    const firstL = ser[0].level;
    const lastL = ser[ser.length - 1].level;
    const diff = lastL - firstL;
    return `<section class="card level-card">
      <div class="lc-head"><a href="#/t/${t.id}">${esc(t.name)}</a><span>${diff > 0 ? `up ${diff} since ${esc(parseDay(ser[0].day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))}` : `${ser.length} day${ser.length === 1 ? '' : 's'} recorded`}</span></div>
      ${levelChartHTML(ser, t)}
    </section>`;
  }).join('');

  const share = insights.trainerShare(shareRange === '30' ? { fromDay: addDays(today, -29) } : {});
  const maxShare = Math.max(1, ...share.rows.map((r) => r.min));
  const ms = insights.milestones().slice(-3).reverse();

  return `<main class="screen">
    <div class="topline"><h1 style="font-size:24px">Progress</h1><a class="icon-btn" href="#/settings" aria-label="Settings">${I.gear}</a></div>
    <div class="grid2" style="margin-top:16px">
      <section class="card stat-card"><div class="eyebrow">Total</div><div class="value">${fmtMinutes(min(store.totalSeconds()))}</div></section>
      <section class="card stat-card"><div class="eyebrow">Days trained</div><div class="value">${c.activeDays}</div></section>
      <section class="card stat-card"><div class="eyebrow">Streak</div><div class="value">${st.current} <small>day${st.current === 1 ? '' : 's'}</small></div></section>
      <section class="card stat-card"><div class="eyebrow">Best streak</div><div class="value">${st.best} <small>day${st.best === 1 ? '' : 's'}</small></div></section>
    </div>

    <div class="section-title"><h2>Towards your summit</h2></div>
    ${paceCard()}

    <div class="section-title"><h2>Every day</h2><span>${fmtMinutes(cal.total)} · ${cal.days} day${cal.days === 1 ? '' : 's'}${cal.goalDays ? ` · ${cal.goalDays} at goal` : ''}</span></div>
    <section class="card">
      <div class="year-head">
        <button class="icon-btn sm" data-year="${years[yi - 1] ?? ''}" ${yi > 0 ? '' : 'disabled'} aria-label="Previous year">${I.prev}</button>
        <b>${progressYear}</b>
        <button class="icon-btn sm" data-year="${years[yi + 1] ?? ''}" ${yi < years.length - 1 ? '' : 'disabled'} aria-label="Next year">${I.next}</button>
      </div>
      ${yearCalendarHTML(cal, sel)}
      ${sel ? dayDetailHTML(insights.dayDetail(sel)) : '<div class="day-detail note">Tap a day to see what you trained.</div>'}
    </section>

    <div class="section-title"><h2>Weeks</h2><span>Last 12</span></div>
    <section class="card">
      ${weeklyBarsHTML(insights.weeks(12))}
      <div class="stat-row3">
        <div class="mini"><div class="k">Days trained, last 30</div><div class="v">${c.active30}<small> / 30</small></div></div>
        <div class="mini"><div class="k">Weekly goal reached</div><div class="v">${c.weeksMet}<small> of ${c.weeksCounted} wk${c.weeksCounted === 1 ? '' : 's'}</small></div></div>
        <div class="mini"><div class="k">Average training day</div><div class="v">${fmtMinutes(c.avgPerActiveDay)}</div></div>
      </div>
    </section>

    <div class="section-title"><h2>Levels over time</h2><span>Level you ended each day on</span></div>
    ${levelCards || '<div class="card"><p class="note" style="margin:0">Each trainer\'s level will be charted here after your first sessions.</p></div>'}

    <div class="section-title"><h2>Time by trainer</h2>
      <div class="seg" role="group" aria-label="Range"><button data-share="30" class="${shareRange === '30' ? 'on' : ''}" aria-pressed="${shareRange === '30'}">30 days</button><button data-share="all" class="${shareRange === 'all' ? 'on' : ''}" aria-pressed="${shareRange === 'all'}">All time</button></div>
    </div>
    <section class="card">
      ${share.rows.map((r) => `<div class="hbar"><div class="lbl">${esc(r.t.short)}</div><div class="track"><i style="width:${(r.min / maxShare) * 100}%"></i></div><div class="val">${fmtMinutes(r.min)}${share.total > 0 ? ` <small>${Math.round((r.min / share.total) * 100)}%</small>` : ''}</div></div>`).join('')}
    </section>

    <div class="section-title"><h2>Latest milestones</h2><a href="#/timeline/milestones" class="link">All ›</a></div>
    ${ms.length ? ms.map((m) => msRow(m, true)).join('') : '<div class="card"><p class="note" style="margin:0">Milestones (camps, streaks, weekly goals, new levels) appear as you train.</p></div>'}
  </main>${nav('progress')}`;
}

// ---------- timeline ----------
let tlDays = 30; // how many training days are shown

function viewTimeline(filter) {
  const all = store.allSessions();
  const usedTrainers = TRAINERS.filter((t) => all.some((s) => s.trainer === t.id));
  const mode = filter === 'milestones' ? 'milestones' : byId(filter) ? filter : 'all';
  const sessions = mode === 'all' ? all : mode === 'milestones' ? [] : all.filter((s) => s.trainer === mode);
  let ms = insights.milestones();
  if (mode !== 'all' && mode !== 'milestones') ms = ms.filter((m) => m.trainer === mode);
  const msByDay = {};
  for (const m of [...ms].reverse()) (msByDay[m.day] = msByDay[m.day] || []).push(m); // newest first, like the sessions

  const chips = `<div class="chips" role="navigation" aria-label="Filter">
    <a class="chip ${mode === 'all' ? 'on' : ''}" href="#/timeline">All</a>
    <a class="chip ${mode === 'milestones' ? 'on' : ''}" href="#/timeline/milestones">Milestones</a>
    ${usedTrainers.map((t) => `<a class="chip ${mode === t.id ? 'on' : ''}" href="#/timeline/${t.id}">${esc(t.short)}</a>`).join('')}
  </div>`;

  // Days to show, newest first
  const days = [...new Set([...sessions.map((s) => s.day), ...Object.keys(msByDay)])].sort().reverse();
  const shown = days.slice(0, tlDays);
  const byDay = {};
  for (const s of sessions) (byDay[s.day] = byDay[s.day] || []).push(s);
  const monthTotals = {};
  for (const s of sessions) monthTotals[s.day.slice(0, 7)] = (monthTotals[s.day.slice(0, 7)] || 0) + s.duration_sec / 60;

  let html = '';
  let curMonth = null;
  for (const day of shown) {
    const mk = day.slice(0, 7);
    if (mk !== curMonth) {
      curMonth = mk;
      const name = parseDay(`${mk}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      html += `<div class="month-head">${esc(name)}${mode !== 'milestones' ? `<span>${fmtMinutes(monthTotals[mk] || 0)}</span>` : ''}</div>`;
    }
    const list = byDay[day] || [];
    const dayMin = list.reduce((a, x) => a + x.duration_sec, 0) / 60;
    html += `<div class="day-head">${esc(parseDay(day).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }))}${list.length ? ` · ${fmtMinutes(dayMin)}` : ''}</div>`;
    html += (msByDay[day] || []).map((m) => msRow(m)).join('');
    if (list.length) html += `<div class="card" style="padding:4px 16px"><div class="list">${list.map((s) => sessionItem(s, true)).join('')}</div></div>`;
  }
  const more = days.length > shown.length
    ? `<button class="btn btn-ghost btn-block" style="margin-top:18px" data-more>Show earlier (${days.length - shown.length} more day${days.length - shown.length === 1 ? '' : 's'})</button>` : '';
  const empty = mode === 'milestones'
    ? '<div class="empty">Milestones (camps, streaks, weekly goals, new levels) appear here as you train.</div>'
    : '<div class="empty">No sessions yet. Every session you finish, on any device, lands here.</div>';
  return `<main class="screen">
    <div class="topline"><h1 style="font-size:24px">Timeline</h1><a class="icon-btn" href="#/settings" aria-label="Settings">${I.gear}</a></div>
    ${all.length ? chips : ''}
    ${shown.length ? html + more : empty}
  </main>${nav('timeline')}`;
}

// How to put the app on this device's home screen (hidden once it is installed).
function installCard() {
  const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (installed) return '';
  const dev = deviceLabel();
  const how = dev === 'iPhone' || dev === 'iPad'
    ? 'In Safari, tap the <b>Share</b> button, then <b>Add to Home Screen</b>. Mindbuilding then opens full screen like an app, and works offline.'
    : dev === 'Windows PC' || dev === 'Mac'
      ? 'In Edge or Chrome, click the <b>install</b> icon at the right end of the address bar (or the ⋯ menu › <b>Apps</b> › <b>Install Mindbuilding</b>). It gets its own window and a Start-menu icon, and works offline.'
      : 'Use your browser\'s menu › <b>Add to Home screen</b> or <b>Install app</b>.';
  return `<section class="card" style="margin-top:12px">
      <div class="eyebrow" style="margin-bottom:10px">Keep it one tap away</div>
      <p class="note" style="margin:0">${how}</p>
    </section>`;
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

    ${installCard()}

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
    timeline: () => viewTimeline(r.arg), settings: viewSettings, credits: viewCredits,
  };
  const html = (views[r.name] || viewNotFound)();
  if (html === lastHtml && app.querySelector('.screen, .login')) return; // nothing changed: leave the screen alone
  lastHtml = html;
  hideTip();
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

app.addEventListener('click', (e) => {
  const day = e.target.closest('[data-day]');
  if (day) { selectedDay = day.dataset.day; render(); return; }
  const yr = e.target.closest('[data-year]');
  if (yr && yr.dataset.year) { progressYear = Number(yr.dataset.year); selectedDay = null; render(); return; }
  const sh = e.target.closest('[data-share]');
  if (sh) { shareRange = sh.dataset.share; render(); return; }
  if (e.target.closest('[data-more]')) { tlDays += 30; render(); }
});
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/timeline')) tlDays = 30; });
bindTips();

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
window.addEventListener('online', () => { store.scheduleSync(300); if (supa.getUser() && currentRoute().name !== 'play') render(); });
window.addEventListener('offline', () => { if (supa.getUser() && currentRoute().name !== 'play') render(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && supa.getUser()) store.scheduleSync(300); });

// ---------- start ----------
tracker.recover();
if (supa.getUser()) {
  store.claimForUser(supa.getUser().id);
  store.syncNow().catch(() => {});
}
render();

if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
