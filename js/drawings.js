// drawings.js — Mohr's circle, stress element and rosette diagrams (SVG).
import { el, reset, arrow, text, arcPath, fmt } from './svg.js';

const DEG = Math.PI / 180;

/**
 * Draw a Mohr's circle.
 *  opts: { sx, sy, txy, theta, unit, symN ('σ'|'ε'), symS ('τ'|'γ/2'), onDrag(thetaDeg) }
 *  Convention: horizontal = normal component (+ right), vertical = shear component plotted
 *  POSITIVE DOWNWARD. In SVG, y already grows downward, so screen y = +shear.
 *  Point X = (sx, txy) represents the x face; Y = (sy, -txy) the y face.
 *  The plane at angle theta (CCW on the element) sits 2*theta CCW from X on the circle.
 */
export function drawMohr(svg, opts) {
  const { sx, sy, txy, theta, unit, symN = 'σ', symS = 'τ', onDrag, planeMode = 'plane' } = opts;
  const principalMode = planeMode === 'principal';
  reset(svg);
  const W = 520, H = 460, pad = 48;
  const C = (sx + sy) / 2, A = (sx - sy) / 2, R = Math.hypot(A, txy);
  const lo = Math.min(C - R, 0), hi = Math.max(C + R, 0);
  const half = Math.max((hi - lo) / 2, R, 1e-9) * 1.18 || 1;
  const mid = (lo + hi) / 2;
  const k = Math.min((W - 2 * pad) / 2, (H - 2 * pad) / 2) / half;
  const X = (s) => W / 2 + (s - mid) * k;     // normal -> screen x
  const Y = (t) => H / 2 + t * k;             // shear  -> screen y (positive DOWN)

  // grid ticks
  const step = niceStep(half / 3);
  for (let v = Math.ceil((mid - half * 1.2) / step) * step; v <= mid + half * 1.2; v += step) {
    const x = X(v);
    if (x < 10 || x > W - 10) continue;
    svg.appendChild(el('line', { x1: x, y1: 10, x2: x, y2: H - 10, stroke: '#eef0f3' }));
    text(svg, x, H / 2 + 16, fmt(v, step < 1 ? 2 : 0), { 'font-size': 10, fill: '#6b7280', 'text-anchor': 'middle' });
  }
  for (let v = Math.ceil(-half / step) * step; v <= half; v += step) {
    const y = Y(v);
    if (y < 10 || y > H - 10 || Math.abs(v) < 1e-12) continue;
    svg.appendChild(el('line', { x1: 10, y1: y, x2: W - 10, y2: y, stroke: '#eef0f3' }));
    text(svg, X(0) + 4, y + 3, fmt(v, step < 1 ? 2 : 0), { 'font-size': 10, fill: '#6b7280' });
  }
  // axes
  arrow(svg, 10, H / 2, W - 8, H / 2, 'grey', 1.2);
  const ox = Math.max(14, Math.min(W - 14, X(0)));
  arrow(svg, ox, 12, ox, H - 8, 'grey', 1.2);
  text(svg, W - 12, H / 2 + 32, `${symN} (${unit}) →`, { 'text-anchor': 'end', 'font-weight': 600 });
  text(svg, ox + 8, H - 12, `+${symS} (${unit}) ↓`, { 'font-weight': 600 });
  text(svg, ox + 8, 24, `−${symS}`, { fill: '#6b7280' });

  // circle, diameter XY
  svg.appendChild(el('circle', { cx: X(C), cy: Y(0), r: Math.max(R * k, 0.5), fill: 'rgba(29,78,216,0.06)', stroke: '#1d4ed8', 'stroke-width': 2 }));
  svg.appendChild(el('line', { x1: X(sx), y1: Y(txy), x2: X(sy), y2: Y(-txy), stroke: '#6b7280', 'stroke-dasharray': '5 4' }));
  dot(svg, X(C), Y(0), '#111827', 3);
  text(svg, X(C) + 4, Y(0) + 28, `C = ${fmt(C)}`, { 'font-size': 11, fill: '#374151' });

  // principal and max-shear points
  dot(svg, X(C + R), Y(0), '#047857'); text(svg, X(C + R) + 6, Y(0) - 6, `${symN}₁ = ${fmt(C + R)}`, { fill: '#047857', 'font-weight': 600 });
  dot(svg, X(C - R), Y(0), '#047857'); text(svg, X(C - R) - 6, Y(0) - 6, `${symN}₂ = ${fmt(C - R)}`, { fill: '#047857', 'font-weight': 600, 'text-anchor': 'end' });
  if (R > 0) {
    dot(svg, X(C), Y(-R), '#b45309'); text(svg, X(C) + 6, Y(-R) - 6, `${symS}max = ${fmt(R)}`, { fill: '#b45309', 'font-size': 12 });
    dot(svg, X(C), Y(R), '#b45309');
  }

  // reference points X and Y
  dot(svg, X(sx), Y(txy), '#111827'); text(svg, X(sx) + 6, Y(txy) + 14, `X (${fmt(sx)}, ${fmt(txy)})`, { 'font-size': 11 });
  dot(svg, X(sy), Y(-txy), '#111827'); text(svg, X(sy) + 6, Y(-txy) + 14, `Y (${fmt(sy)}, ${fmt(-txy)})`, { 'font-size': 11 });

  // current plane x' (P) and y' (Q); 2θ arc
  const t2 = 2 * theta * DEG;
  const sP = C + A * Math.cos(t2) + txy * Math.sin(t2), tP = -A * Math.sin(t2) + txy * Math.cos(t2);
  const sQ = 2 * C - sP, tQ = -tP;
  if (!principalMode) svg.appendChild(el('line', { x1: X(sP), y1: Y(tP), x2: X(sQ), y2: Y(tQ), stroke: '#c0392b', 'stroke-width': 2 }));
  if (R > 0 && Math.abs(theta) > 0.05) {
    const a0 = Math.atan2(txy, A);              // screen angle of X
    const a1 = a0 - t2;                         // CCW on screen = decreasing angle
    svg.appendChild(el('path', { d: arcPath(X(C), Y(0), Math.min(R * k * 0.35, 46), Math.min(a0, a1), Math.max(a0, a1)), fill: 'none', stroke: '#c0392b', 'stroke-width': 1.5 }));
    const am = (a0 + a1) / 2, rr = Math.min(R * k * 0.35, 46) + 14;
    text(svg, X(C) + rr * Math.cos(am), Y(0) + rr * Math.sin(am), `${principalMode ? '2θp' : '2θ'} = ${fmt(2 * theta, 1)}°`, { fill: '#c0392b', 'font-size': 11, 'text-anchor': 'middle' });
  }
  if (principalMode) return;   // strain circle: only show the 2θp arc from X to the ε₁ point
  dot(svg, X(sQ), Y(tQ), '#c0392b'); text(svg, X(sQ) + 6, Y(tQ) - 6, "y'", { fill: '#c0392b', 'font-weight': 700 });
  const handle = el('circle', { cx: X(sP), cy: Y(tP), r: 9, fill: '#c0392b', stroke: '#fff', 'stroke-width': 2, class: onDrag && R > 0 ? 'handle' : '' });
  svg.appendChild(handle);
  text(svg, X(sP) + 10, Y(tP) - 10, `x' (${fmt(sP)}, ${fmt(tP)})`, { fill: '#c0392b', 'font-weight': 700 });

  // drag the x' point around the circle to set theta
  if (onDrag && R > 0) {
    const toTheta = (ev) => {
      const pt = svgPoint(svg, ev);
      const ap = Math.atan2(pt.y - Y(0), pt.x - X(C));
      let th = (Math.atan2(txy, A) - ap) / 2 / DEG;   // circle angle -> element angle
      th = ((th + 90) % 180 + 180) % 180 - 90;         // same plane every 180°
      return Math.round(th * 10) / 10;
    };
    handle.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      svg.setPointerCapture?.(ev.pointerId);
      const move = (e) => onDrag(toTheta(e));
      const up = () => { svg.removeEventListener('pointermove', move); svg.removeEventListener('pointerup', up); svg.removeEventListener('pointercancel', up); };
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);
    });
  }
}

/**
 * Draw a square stress element rotated CCW by theta (deg) with normal and shear arrows.
 *  sn1 acts on the x' faces, sn2 on the y' faces, ts is shear (+ on +x' face in +y' direction).
 */
export function drawElement(svg, { sn1, sn2, ts, theta, unit = 'MPa', labels = ["σx'", "σy'", "τx'y'"], showAxes = true }) {
  reset(svg);
  const W = 400, H = 400, cx = W / 2, cy = H / 2, h = 68;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const c = Math.cos(theta * DEG), s = Math.sin(theta * DEG);
  // local (p, q) with q up -> screen
  const P = (p, q) => [cx + p * c - q * s, cy - (p * s + q * c)];

  // fixed x, y axes
  arrow(svg, cx, cy, cx + 150, cy, 'grey', 1); text(svg, cx + 152, cy + 4, 'x', { fill: '#6b7280' });
  arrow(svg, cx, cy, cx, cy - 150, 'grey', 1); text(svg, cx + 4, cy - 152, 'y', { fill: '#6b7280' });

  const corners = [P(-h, -h), P(h, -h), P(h, h), P(-h, h)];
  svg.appendChild(el('polygon', { points: corners.map((p) => p.join(',')).join(' '), fill: '#dbeafe', stroke: '#1d4ed8', 'stroke-width': 2 }));

  if (showAxes) {
    const [ax, ay] = P(h + 95, 0); arrow(svg, ...P(0, 0), ax, ay, 'blue', 1); text(svg, ax + 2, ay, "x'", { fill: '#1d4ed8', 'font-weight': 700 });
    const [bx, by] = P(0, h + 95); arrow(svg, ...P(0, 0), bx, by, 'blue', 1); text(svg, bx + 2, by, "y'", { fill: '#1d4ed8', 'font-weight': 700 });
    if (Math.abs(theta) > 0.05) {
      const r = 34;
      const a0 = 0, a1 = -theta * DEG;       // screen angles (CCW = negative)
      svg.appendChild(el('path', { d: arcPath(cx, cy, r, Math.min(a0, a1), Math.max(a0, a1)), fill: 'none', stroke: '#1d4ed8' }));
      text(svg, cx + (r + 8) * Math.cos(a1 / 2), cy + (r + 8) * Math.sin(a1 / 2) + 4, `θ = ${fmt(theta, 1)}°`, { fill: '#1d4ed8', 'font-size': 11 });
    }
  }

  const tiny = (v) => Math.abs(v) < 1e-9;
  const L = 34, g = 6;
  // normal stresses: tension points outward, compression inward
  const normal = (val, dirP, dirQ, label, anchorOff) => {
    if (tiny(val)) return;
    for (const sgn of [1, -1]) {
      const base = [sgn * dirP * (h + g), sgn * dirQ * (h + g)];
      const tip = [sgn * dirP * (h + g + L), sgn * dirQ * (h + g + L)];
      const [a, b] = val > 0 ? [base, tip] : [tip, base];
      arrow(svg, ...P(...a), ...P(...b), 'red', 2.2);
    }
    const [lx, ly] = P(dirP * (h + g + L + anchorOff), dirQ * (h + g + L + anchorOff));
    text(svg, lx, ly + (dirP ? -10 : 4), `${label} = ${fmt(val)}`, { fill: '#c0392b', 'font-size': 12, 'text-anchor': 'middle', 'font-weight': 600 });
  };
  normal(sn1, 1, 0, labels[0], 34);
  normal(sn2, 0, 1, labels[1], 18);

  // shear: +x' face pushes +y', +y' face pushes +x', opposite faces reversed
  if (!tiny(ts)) {
    const d = ts > 0 ? 1 : -1, m = h * 0.7, o = h + 12;
    arrow(svg, ...P(o, -d * m), ...P(o, d * m), 'green', 2);
    arrow(svg, ...P(-o, d * m), ...P(-o, -d * m), 'green', 2);
    arrow(svg, ...P(-d * m, o), ...P(d * m, o), 'green', 2);
    arrow(svg, ...P(d * m, -o), ...P(-d * m, -o), 'green', 2);
    text(svg, 8, 18, `${labels[2]} = ${fmt(ts)}`, { fill: '#047857', 'font-size': 12, 'font-weight': 600 });
    text(svg, 8, 33, '(green arrows, shown on all four faces)', { fill: '#047857', 'font-size': 10 });
  }
  text(svg, 8, H - 8, `Units: ${unit}. θ CCW from +x.`, { 'font-size': 10, fill: '#6b7280' });
}

/** Rosette gauge layout with the principal direction overlaid. */
export function drawRosette(svg, { angles, readings, thetaP }) {
  reset(svg);
  const W = 380, H = 290, cx = 190, cy = 220, Lg = 130;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  arrow(svg, cx - 20, cy, cx + 165, cy, 'grey', 1); text(svg, cx + 167, cy + 4, 'x', { fill: '#6b7280' });
  arrow(svg, cx, cy + 20, cx, cy - 180, 'grey', 1); text(svg, cx + 4, cy - 182, 'y', { fill: '#6b7280' });
  const names = ['a', 'b', 'c'];
  angles.forEach((a, i) => {
    const x = cx + Lg * Math.cos(a * DEG), y = cy - Lg * Math.sin(a * DEG);
    svg.appendChild(el('line', { x1: cx, y1: cy, x2: x, y2: y, stroke: '#1d4ed8', 'stroke-width': 3 }));
    const bx = cx + 0.7 * Lg * Math.cos(a * DEG), by = cy - 0.7 * Lg * Math.sin(a * DEG);
    // gauge grid symbol
    const n = el('rect', { x: bx - 9, y: by - 5, width: 18, height: 10, fill: '#fff', stroke: '#1d4ed8', transform: `rotate(${-a} ${bx} ${by})` });
    svg.appendChild(n);
    const lx = cx + (Lg + 18) * Math.cos(a * DEG), ly = cy - (Lg + 18) * Math.sin(a * DEG);
    const anchor = a < 80 ? 'start' : a > 100 ? 'end' : 'middle';
    const dy = a < 10 ? 20 : a > 100 || (a >= 80 && a <= 100) ? -4 : 4;
    text(svg, a < 10 ? cx + Lg - 60 : lx, ly + dy, `${names[i]} (${a}°): ${fmt(readings[i], 1)} µε`, { 'font-size': 11, 'text-anchor': anchor, 'font-weight': 600 });
  });
  const px = cx + 150 * Math.cos(thetaP * DEG), py = cy - 150 * Math.sin(thetaP * DEG);
  svg.appendChild(el('line', { x1: cx - 150 * Math.cos(thetaP * DEG) * 0.15, y1: cy + 150 * Math.sin(thetaP * DEG) * 0.15, x2: px, y2: py, stroke: '#047857', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
  text(svg, px + 4, py + (thetaP < 0 ? 16 : -6), `ε₁, σ₁ at ${fmt(thetaP, 2)}°`, { fill: '#047857', 'font-size': 11, 'font-weight': 600, 'text-anchor': 'end' });
}

function dot(svg, x, y, fill, r = 5) { svg.appendChild(el('circle', { cx: x, cy: y, r, fill })); }

function niceStep(x) {
  const p = 10 ** Math.floor(Math.log10(x || 1));
  const m = x / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

function svgPoint(svg, ev) {
  const pt = svg.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
