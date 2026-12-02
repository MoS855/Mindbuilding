// The winding trail from base to summit used on the Path screen and on each
// trainer's own climb. Positions are measured along the path after it is drawn.
import { clamp, esc } from './util.js?v=6.0';

const D = 'M40 235 C 140 225, 260 200, 250 160 S 80 130, 110 90 S 290 60, 300 18';
const NS = 'http://www.w3.org/2000/svg';
const W = 346;
const H = 262; // room under the base for its label

// opts: { you: {f, label}, marks: [{f, label}], base: 'label', summit: 'label', ariaLabel }
export function trailHTML(opts) {
  return `<div class="trail" data-trail='${esc(JSON.stringify(opts))}'>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.ariaLabel || 'Trail')}">
      <path class="trail-base" d="${D}" />
      <path class="trail-done" d="${D}" style="visibility:hidden" />
    </svg>
  </div>`;
}

function el(name, attrs, text) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
}

const overlaps = (a, b, pad = 2) =>
  a.x < b.x + b.width + pad && b.x < a.x + a.width + pad && a.y < b.y + b.height + pad && b.y < a.y + a.height + pad;

export function layoutTrails(root = document) {
  root.querySelectorAll('.trail[data-trail]').forEach((box) => {
    const opts = JSON.parse(box.dataset.trail);
    const svg = box.querySelector('svg');
    const base = svg.querySelector('.trail-base');
    const done = svg.querySelector('.trail-done');
    const len = base.getTotalLength();
    const at = (f) => base.getPointAtLength(clamp(f, 0, 1) * len);
    const youF = clamp(opts.you.f, 0, 1);

    done.style.strokeDasharray = `${len} ${len}`;
    done.style.strokeDashoffset = String(len * (1 - youF));
    done.style.visibility = 'visible';

    // Dots first, labels after, so labels can be checked against what is already placed.
    const b = at(0);
    const s = at(1);
    svg.appendChild(el('circle', { cx: b.x, cy: b.y, r: 7, class: youF > 0 ? 'dot-done' : 'dot-todo' }));
    svg.appendChild(el('circle', { cx: s.x, cy: s.y, r: 9, class: youF >= 1 ? 'dot-done' : 'dot-summit' }));
    const marks = (opts.marks || []).map((m) => ({ ...m, p: at(m.f) }));
    marks.forEach((m) => svg.appendChild(el('circle', { cx: m.p.x, cy: m.p.y, r: 6, class: m.f <= youF ? 'dot-done' : 'dot-todo' })));
    const y = at(youF);
    svg.appendChild(el('circle', { cx: y.x, cy: y.y, r: 11, class: 'dot-you-ring' }));
    svg.appendChild(el('circle', { cx: y.x, cy: y.y, r: 4.5, class: 'dot-you' }));

    // Everything a label must not cover: the dots, and labels placed so far.
    const placed = [
      { x: y.x - 12, y: y.y - 12, width: 24, height: 24 },
      { x: b.x - 8, y: b.y - 8, width: 16, height: 16 },
      { x: s.x - 10, y: s.y - 10, width: 20, height: 20 },
      ...marks.map((m) => ({ x: m.p.x - 7, y: m.p.y - 7, width: 14, height: 14 })),
    ];
    // ...and the trail itself, so no label sits on the line.
    for (let d = 0; d <= len; d += 6) { const q = base.getPointAtLength(d); placed.push({ x: q.x - 2, y: q.y - 2, width: 4, height: 4 }); }

    // Try each position in turn; keep the first that fits inside the picture
    // without touching anything placed. A label that fits nowhere is left out
    // (the dot stays, and the screen names the level elsewhere).
    const place = (text, cls, candidates, force = false) => {
      const t = el('text', { class: cls }, text);
      svg.appendChild(t);
      for (const c of candidates) {
        t.setAttribute('x', c.x);
        t.setAttribute('y', c.y);
        t.setAttribute('text-anchor', c.anchor);
        let bb = t.getBBox();
        if (bb.x < 2) { t.setAttribute('x', c.x + (2 - bb.x)); bb = t.getBBox(); }
        if (bb.x + bb.width > W - 2) { t.setAttribute('x', Number(t.getAttribute('x')) - (bb.x + bb.width - W + 2)); bb = t.getBBox(); }
        if (bb.y < 0 || bb.y + bb.height > H) continue;
        if (placed.some((q) => overlaps(bb, q))) continue;
        placed.push(bb);
        return true;
      }
      if (force) { // "You" is always shown: fall back to its first position
        const c = candidates[0];
        t.setAttribute('x', c.x); t.setAttribute('y', c.y); t.setAttribute('text-anchor', c.anchor);
        placed.push(t.getBBox());
        return true;
      }
      t.remove();
      return false;
    };

    // Positions beside a point, off the path: along the path's normal on
    // either side, then plainly left / right.
    const around = (f, p, prefer) => {
      const a = at(f - 0.006);
      const c = at(f + 0.006);
      let tx = c.x - a.x;
      let ty = c.y - a.y;
      const n = Math.hypot(tx, ty) || 1;
      tx /= n; ty /= n;
      const normals = [{ x: -ty, y: tx }, { x: ty, y: -tx }];
      normals.sort((u, v) => (prefer === 'below' ? v.y - u.y : u.y - v.y));
      const at_ = (nv, d) => ({
        x: p.x + nv.x * d,
        y: p.y + nv.y * d + (nv.y > 0.45 ? 8 : nv.y < -0.45 ? 0 : 4),
        anchor: nv.x > 0.45 ? 'start' : nv.x < -0.45 ? 'end' : 'middle',
      });
      const out = [at_(normals[0], 15), at_(normals[1], 15)];
      // then the eight directions around the dot, nearest first, preferred side first
      const dirs = [[1, 0], [-1, 0], [0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [0, -1], [0, 1]]
        .map(([x, yv]) => ({ x, y: yv }))
        .sort((u, v) => (prefer === 'below' ? v.y - u.y : u.y - v.y));
      for (const d of [15, 24]) for (const nv of dirs) out.push(at_(nv, d));
      return out;
    };

    // The summit's name, then "You" just above its marker; the camps give way to both.
    if (opts.summit) place(opts.summit, 'trail-label', [{ x: s.x - 14, y: s.y + 4, anchor: 'end' }, ...around(1, s, 'above')]);
    if (youF < 0.97) {
      place(opts.you.label, 'trail-label you', [
        { x: clamp(y.x, 50, 296), y: y.y - 20, anchor: 'middle' },
        { x: y.x + 17, y: y.y - 14, anchor: 'start' },
        { x: y.x - 17, y: y.y - 14, anchor: 'end' },
        { x: clamp(y.x, 50, 296), y: y.y + 28, anchor: 'middle' },
      ], true);
    }
    if (opts.base && youF > 0.04) place(opts.base, 'trail-label', [{ x: b.x - 2, y: b.y + 24, anchor: 'start' }, ...around(0, b, 'below')]);
    marks.forEach((m) => {
      if (Math.abs(m.f - youF) <= 0.02) return; // the You label covers it
      place(m.label, 'trail-label', around(m.f, m.p, m.f <= youF ? 'below' : 'above'));
    });
  });
}
