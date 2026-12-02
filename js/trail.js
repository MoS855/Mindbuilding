// The winding trail from base to summit used on the Path screen and on each
// trainer's own climb. Positions are measured along the path after it is drawn.
import { clamp, esc } from './util.js?v=3.0';

const D = 'M40 235 C 140 225, 260 200, 250 160 S 80 130, 110 90 S 290 60, 300 18';
const NS = 'http://www.w3.org/2000/svg';

// opts: { you: {f, label}, marks: [{f, label}], base: 'label', summit: 'label', ariaLabel }
export function trailHTML(opts) {
  return `<div class="trail" data-trail='${esc(JSON.stringify(opts))}'>
    <svg viewBox="0 0 346 250" role="img" aria-label="${esc(opts.ariaLabel || 'Trail')}">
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

function label(svg, p, text, cls, flip) {
  const right = flip ? p.x > 173 : p.x <= 173;
  svg.appendChild(el('text', { x: right ? p.x + 14 : p.x - 14, y: p.y + 4, 'text-anchor': right ? 'start' : 'end', class: cls }, text));
  return right;
}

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

    const b = at(0);
    svg.appendChild(el('circle', { cx: b.x, cy: b.y, r: 7, class: youF > 0 ? 'dot-done' : 'dot-todo' }));
    if (opts.base && youF > 0.08) label(svg, b, opts.base, 'trail-label');

    const s = at(1);
    svg.appendChild(el('circle', { cx: s.x, cy: s.y, r: 9, class: youF >= 1 ? 'dot-done' : 'dot-summit' }));
    if (opts.summit) svg.appendChild(el('text', { x: s.x - 14, y: s.y + 4, 'text-anchor': 'end', class: 'trail-label' }, opts.summit));

    (opts.marks || []).forEach((m) => {
      const p = at(m.f);
      svg.appendChild(el('circle', { cx: p.x, cy: p.y, r: 6, class: m.f <= youF ? 'dot-done' : 'dot-todo' }));
      if (Math.abs(m.f - youF) > 0.03) label(svg, p, m.label, 'trail-label');
    });

    // "You" always sits just above its marker, so it never collides with side labels.
    const y = at(youF);
    svg.appendChild(el('circle', { cx: y.x, cy: y.y, r: 11, class: 'dot-you-ring' }));
    svg.appendChild(el('circle', { cx: y.x, cy: y.y, r: 4.5, class: 'dot-you' }));
    if (youF < 0.97) {
      svg.appendChild(el('text', { x: clamp(y.x, 50, 296), y: y.y - 19, 'text-anchor': 'middle', class: 'trail-label you' }, opts.you.label));
    }
  });
}
