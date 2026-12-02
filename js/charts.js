// The charts on Progress, Timeline and the trainer pages. Plain HTML and SVG
// strings in the Ascent style: one amber hue, thin marks, quiet gridlines.
// Text is HTML (never stretched SVG text), so it stays sharp at any width.
import { esc, fmtMinutes, parseDay } from './util.js?v=6.0';

const shortDate = (day) => parseDay(day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const longDate = (day) => parseDay(day).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

// ---------- year calendar ----------

export function yearCalendarHTML(cal, selected) {
  const names = cal.dayNames.map((d) => `<span class="dn">${esc(d)}</span>`).join('');
  const month = (mo) => `<div class="ym">
    <div class="ym-name">${esc(mo.name)}</div>
    <div class="ym-grid"><div class="ym-dn" aria-hidden="true">${names}</div>${mo.weeks.flat().map((c) => {
      if (!c) return '<span class="hc pad"></span>';
      const label = `${longDate(c.day)}: ${c.min > 0 ? fmtMinutes(c.min) : 'no training'}${c.level === 4 ? ' · daily goal reached' : ''}`;
      return `<button class="hc l${c.level}${c.future ? ' future' : ''}${c.today ? ' today' : ''}${c.day === selected ? ' sel' : ''}" data-day="${c.day}" data-tip="${esc(label)}" aria-label="${esc(label)}"${c.future ? ' tabindex="-1"' : ''}></button>`;
    }).join('')}</div>
  </div>`;
  return `<div class="year-cal" role="group" aria-label="Every day of ${cal.year}">
    ${cal.months.map(month).join('')}
  </div>
  <div class="heat-legend" aria-hidden="true">
    <span>None</span><i class="hc l0"></i><i class="hc l1"></i><i class="hc l2"></i><i class="hc l3"></i><span>part of daily goal</span><i class="hc l4"></i><span>goal reached</span>
  </div>`;
}

export function dayDetailHTML(d) {
  const head = `<div class="dd-head"><b>${esc(longDate(d.day))}</b><span>${d.min > 0 ? fmtMinutes(d.min) : 'No training'}${d.goal > 0 && d.min > 0 ? (d.min >= d.goal ? ' · goal reached' : ` of ${fmtMinutes(d.goal)}`) : ''}</span></div>`;
  if (!d.rows.length) return `<div class="day-detail">${head}</div>`;
  return `<div class="day-detail">${head}
    ${d.rows.map((r) => `<div class="dd-row"><span>${esc(r.trainer ? r.trainer.name : r.id)}</span><span>${fmtMinutes(r.min)}</span></div>`).join('')}
  </div>`;
}

// ---------- weekly columns ----------

function niceStep(maxMin) {
  for (const step of [15, 30, 60, 120, 180, 300, 600, 1200]) if (maxMin / step <= 4) return step;
  return 2400;
}
const tickLabel = (m) => (m === 0 ? '0' : m < 60 ? `${m}m` : `${m / 60}h`);

export function weeklyBarsHTML(ws) {
  const top = Math.max(60, ...ws.map((w) => w.min), ...ws.map((w) => w.goal));
  const step = niceStep(top);
  const max = Math.ceil((top * 1.08) / step) * step;
  const y = (m) => (m / max) * 100;
  const ticks = [];
  for (let m = 0; m <= max; m += step) ticks.push(m);
  const labelIdx = new Set([0, Math.round((ws.length - 1) / 3), Math.round((2 * (ws.length - 1)) / 3)]);
  const cur = ws[ws.length - 1];
  return `<div class="wchart">
    <div class="wnow"><span>This week</span><b>${fmtMinutes(cur.min)}</b>${cur.goal > 0 ? `<span>of ${fmtMinutes(cur.goal)}${cur.met ? ' · goal reached' : ` · ${fmtMinutes(cur.goal - cur.min)} to go`}</span>` : ''}</div>
    <div class="wplot">
      ${ticks.map((m) => `<div class="wgrid" style="bottom:${y(m)}%"><span>${tickLabel(m)}</span></div>`).join('')}
      <div class="wcols">${ws.map((w) => {
        const tip = `Week of ${shortDate(w.start)}: ${fmtMinutes(w.min)}${w.goal > 0 ? ` of ${fmtMinutes(w.goal)}${w.met ? ' · goal reached' : ''}` : ''}`;
        return `<div class="wcol">
          ${w.goal > 0 ? `<i class="wgoal" style="bottom:${y(w.goal)}%"></i>` : ''}
          ${w.min > 0 ? `<span class="wbar${w.met ? ' met' : ''}" style="height:${Math.max(y(w.min), 1.5)}%"></span>` : ''}
          <button class="whit" data-tip="${esc(tip)}" aria-label="${esc(tip)}"></button>
        </div>`;
      }).join('')}</div>
    </div>
    <div class="wlabels">${ws.map((w, i) => `<span>${w.current ? 'This week' : labelIdx.has(i) ? esc(shortDate(w.start)) : ''}</span>`).join('')}</div>
    <div class="chart-legend" aria-hidden="true"><span><i class="sw met"></i>Goal reached</span><span><i class="sw"></i>Below goal</span><span><i class="ln"></i>Weekly goal</span></div>
  </div>`;
}

// ---------- level over time ----------

export function levelChartHTML(series, t) {
  if (!series.length) return '';
  const levels = series.map((p) => p.level);
  let lo = Math.min(...levels);
  let hi = Math.max(...levels);
  if (hi === lo) { lo = Math.max(t.climb.from, lo - 1); hi = lo + 2; }
  const pad = (hi - lo) * 0.12;
  lo -= pad; hi += pad;
  const t0 = parseDay(series[0].day).getTime();
  const t1 = parseDay(series[series.length - 1].day).getTime();
  const x = (p) => (t1 > t0 ? ((parseDay(p.day).getTime() - t0) / (t1 - t0)) * 100 : 50);
  const yv = (v) => 100 - ((v - lo) / (hi - lo)) * 100;
  const pts = series.map((p) => [x(p), yv(p.level)]);
  // A step line: a level holds until the next day you trained.
  let d = `M ${pts[0][0] * 10} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) d += ` H ${pts[i][0] * 10} V ${pts[i][1]}`;
  const area = `${d} V 100 H ${pts[0][0] * 10} Z`;
  const last = series[series.length - 1];
  const lastPt = pts[pts.length - 1];
  const first = series[0];
  // Hit areas: each point owns the span halfway to its neighbours.
  const hits = series.map((p, i) => {
    const a = i === 0 ? 0 : (pts[i - 1][0] + pts[i][0]) / 2;
    const b = i === series.length - 1 ? 100 : (pts[i][0] + pts[i + 1][0]) / 2;
    const tip = `${shortDate(p.day)}: ${t.levelLabel(p.level)}`;
    return `<button class="lhit" style="left:${a}%;width:${Math.max(b - a, 2)}%" data-tip="${esc(tip)}" aria-label="${esc(tip)}"></button>`;
  }).join('');
  return `<div class="lchart">
    <div class="lplot">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" x2="1000" y1="${yv(Math.max(...levels))}" y2="${yv(Math.max(...levels))}" class="lgrid" vector-effect="non-scaling-stroke"/>
        ${series.length > 1 ? `<path d="${area}" class="larea"/><path d="${d}" class="lline" vector-effect="non-scaling-stroke"/>` : ''}
      </svg>
      <span class="ldot" style="left:${lastPt[0]}%;top:${lastPt[1]}%"></span>
      ${hits}
    </div>
    <div class="lx"><span>${esc(shortDate(first.day))} · ${esc(t.levelLabel(first.level))}</span><span>${esc(shortDate(last.day))} · <b>${esc(t.levelLabel(last.level))}</b></span></div>
  </div>`;
}

// ---------- tooltip (hover on a computer, focus with the keyboard) ----------

let tipEl = null;
function showTip(target) {
  const text = target.getAttribute('data-tip');
  if (!text) return;
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; tipEl.setAttribute('role', 'tooltip'); document.body.appendChild(tipEl); }
  tipEl.textContent = text;
  tipEl.style.display = 'block';
  const r = target.getBoundingClientRect();
  const w = tipEl.offsetWidth;
  const left = Math.min(window.innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
  const top = r.top - tipEl.offsetHeight - 8;
  tipEl.style.left = `${left}px`;
  tipEl.style.top = `${top < 8 ? r.bottom + 8 : top}px`;
}
export function hideTip() { if (tipEl) tipEl.style.display = 'none'; }

let tipsBound = false;
export function bindTips() {
  if (tipsBound) return;
  tipsBound = true;
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) showTip(t); else hideTip();
  });
  document.addEventListener('focusin', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t && t.matches(':focus-visible')) showTip(t); });
  document.addEventListener('focusout', hideTip);
  // A tap shows the value for a moment (chart marks that don't select anything).
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('.whit, .lhit');
    if (!t) return;
    showTip(t);
    clearTimeout(showTip.timer);
    showTip.timer = setTimeout(hideTip, 2500);
  });
  window.addEventListener('scroll', hideTip, { passive: true });
  window.addEventListener('hashchange', hideTip);
}
