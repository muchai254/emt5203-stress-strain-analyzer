// svg.js — tiny helpers for building SVG drawings by hand (no libraries).
const NS = 'http://www.w3.org/2000/svg';

/** Create an SVG element with attributes; optional text content. */
export function el(tag, attrs = {}, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  return n;
}

/** Remove all children and (re)install arrowhead markers. */
export function reset(svg) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const defs = el('defs');
  for (const [id, color] of [['ah', '#1f2937'], ['ah-red', '#c0392b'], ['ah-blue', '#1d4ed8'], ['ah-green', '#047857'], ['ah-grey', '#6b7280']]) {
    const m = el('marker', { id: `${svg.id}-${id}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
    m.appendChild(el('path', { d: 'M0,0 L10,5 L0,10 z', fill: color }));
    defs.appendChild(m);
  }
  svg.appendChild(defs);
  return svg;
}

/** Arrow from (x1,y1) to (x2,y2). color: '', 'red', 'blue', 'green', 'grey'. */
export function arrow(svg, x1, y1, x2, y2, color = '', width = 2) {
  const stroke = { '': '#1f2937', red: '#c0392b', blue: '#1d4ed8', green: '#047857', grey: '#6b7280' }[color];
  const id = color ? `${svg.id}-ah-${color}` : `${svg.id}-ah`;
  const line = el('line', { x1, y1, x2, y2, stroke, 'stroke-width': width, 'marker-end': `url(#${id})` });
  svg.appendChild(line);
  return line;
}

export function text(svg, x, y, s, attrs = {}) {
  const t = el('text', { x, y, 'font-size': 13, fill: '#111827', ...attrs }, s);
  svg.appendChild(t);
  return t;
}

/** SVG arc path around (cx,cy) radius r from angle a0 to a1 (radians, SVG screen angles). */
export function arcPath(cx, cy, r, a0, a1) {
  const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
  const sweep = a1 > a0 ? 1 : 0;
  return `M${x0},${y0} A${r},${r} 0 ${large} ${sweep} ${x1},${y1}`;
}

export const fmt = (v, d = 2) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
