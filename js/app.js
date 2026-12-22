// app.js — wires inputs to mechanics.js and redraws the SVG figures.
import {
  transformStress, principalStress, normalizePlaneAngle, rosetteToStrain, principalStrain, strainToStress,
  principalStressFromStrain, outOfPlaneStrain, validateMaterial, ROSETTE_ANGLES,
} from './mechanics.js';
import { drawMohr, drawElement, drawRosette } from './drawings.js';
import { fmt } from './svg.js';
import { STRESS_CASES, ROSETTE_CASES, TOLERANCE } from './validation-cases.js';

const $ = (id) => document.getElementById(id);

/* ---------- tabs ---------- */
document.querySelectorAll('[role=tab]').forEach((tab) => tab.addEventListener('click', () => showTab(tab.dataset.tab)));
function showTab(name) {
  document.querySelectorAll('[role=tab]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
  document.querySelectorAll('[role=tabpanel]').forEach((p) => (p.hidden = p.id !== `panel-${name}`));
  history.replaceState(null, '', `#${name}`);
}

/* ---------- number input <-> slider pairing ---------- */
function bind(id, onChange) {
  const num = $(id), rng = $(`${id}-r`);
  num.addEventListener('input', () => { if (rng && num.value !== '' && Number.isFinite(+num.value)) rng.value = num.value; onChange(); });
  rng?.addEventListener('input', () => { num.value = rng.value; onChange(); });
}
function read(ids) {
  const out = {}; let ok = true;
  for (const id of ids) {
    const n = $(id); const v = n.value.trim() === '' ? NaN : Number(n.value);
    const bad = !Number.isFinite(v);
    n.classList.toggle('invalid', bad); n.setAttribute('aria-invalid', String(bad));
    ok &&= !bad; out[id] = v;
  }
  return ok ? out : null;
}
/** Invalid input: blank the results and figures so stale numbers are never shown. */
function clearOutputs(tbodyId, svgIds, msg) {
  $(tbodyId).innerHTML = `<tr><td class="note">${msg} Results will appear when the inputs are valid.</td></tr>`;
  for (const id of svgIds) { const s = $(id); while (s.firstChild) s.removeChild(s.firstChild); }
}
function setVal(id, v) { $(id).value = v; const r = $(`${id}-r`); if (r) r.value = v; }
function rows(tbody, list) {
  tbody.innerHTML = list.map(([k, v, u = '', note = '']) =>
    `<tr><th scope="row">${k}</th><td class="num">${v}</td><td>${u}</td><td class="note">${note}</td></tr>`).join('');
}

/* ---------- Part 1: 2D stress ---------- */
const STRESS_IDS = ['sx', 'sy', 'txy', 'theta'];
function updateStress() {
  const v = read(STRESS_IDS);
  if (!v) {
    $('stress-msg').textContent = 'Enter a number in every field.';
    clearOutputs('stress-results', ['mohr-stress', 'element-stress', 'element-principal'], 'Enter a number in every field.');
    return;
  }
  $('stress-msg').textContent = '';
  const { sx, sy, txy } = v;
  const theta = normalizePlaneAngle(v.theta);   // same plane; keeps arcs and slider in range
  $('theta-r').value = theta;
  const thetaNote = theta !== v.theta ? `entered ${v.theta}° is the same plane as ${fmt(theta, 1)}°` : '';
  const p = principalStress(sx, sy, txy);
  const t = transformStress(sx, sy, txy, theta);
  const dirNote = p.isotropic ? 'R = 0: every direction is principal' : `σ₁ acts at θp, σ₂ at θp + 90° = ${fmt(p.thetaP + 90)}°`;
  rows($('stress-results'), [
    ['Centre C = (σx+σy)/2', fmt(p.C), 'MPa'],
    ['Radius R', fmt(p.R), 'MPa'],
    ['σ₁ (max principal)', fmt(p.s1), 'MPa'],
    ['σ₂ (min principal)', fmt(p.s2), 'MPa'],
    ['θp (to σ₁)', p.isotropic ? 'any' : fmt(p.thetaP), '°', dirNote],
    ['τmax, in-plane = R', fmt(p.tauMax), 'MPa', `normal stress on that plane = C = ${fmt(p.C)} MPa`],
    ['θs (plane of +τmax)', p.isotropic ? 'any' : fmt(p.thetaS), '°', 'θs = θp − 45°'],
    ['τmax, absolute (σ₃ = 0)', fmt(p.tauAbsMax), 'MPa', 'plane stress: max(|σ₁−σ₂|, |σ₁|, |σ₂|)/2'],
    [`σx' on θ = ${fmt(theta, 1)}°`, fmt(t.sxp), 'MPa', thetaNote],
    [`σy' on θ + 90°`, fmt(t.syp), 'MPa'],
    [`τx'y' on θ`, fmt(t.txyp), 'MPa'],
  ]);
  drawMohr($('mohr-stress'), { sx, sy, txy, theta, unit: 'MPa', onDrag: (th) => { setVal('theta', th); updateStress(); } });
  drawElement($('element-stress'), { sn1: t.sxp, sn2: t.syp, ts: t.txyp, theta });
  drawElement($('element-principal'), { sn1: p.s1, sn2: p.s2, ts: 0, theta: p.thetaP, labels: ['σ₁', 'σ₂', 'τ'] });
}
STRESS_IDS.forEach((id) => bind(id, updateStress));
document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
  const c = STRESS_CASES.find((x) => x.id === b.dataset.preset).input;
  STRESS_IDS.forEach((k) => setVal(k, c[k])); updateStress();
}));

/* ---------- Part 2: strain rosette ---------- */
const ROS_IDS = ['ea', 'eb', 'ec', 'E', 'nu'];
let lastRosetteStress = null;
function rosetteType() { return document.querySelector('input[name=rtype]:checked').value; }
function updateRosette() {
  const type = rosetteType();
  const ang = ROSETTE_ANGLES[type];
  ['a', 'b', 'c'].forEach((g, i) => ($(`lbl-${g}`).textContent = `ε${g} at ${ang[i]}°`));
  const v = read(ROS_IDS);
  const matErr = v ? validateMaterial(v.E, v.nu) : 'Enter a number in every field.';
  $('rosette-msg').textContent = matErr || '';
  if (!v || matErr) {
    lastRosetteStress = null;
    $('send-to-stress').disabled = true;
    clearOutputs('rosette-results', ['rosette-diagram', 'mohr-strain'], matErr);
    return;
  }
  $('send-to-stress').disabled = false;
  const s = rosetteToStrain(type, v.ea, v.eb, v.ec);
  const p = principalStrain(s.ex, s.ey, s.gxy);
  const sp = principalStressFromStrain(p.e1, p.e2, v.E, v.nu);
  const st = strainToStress(s.ex, s.ey, s.gxy, v.E, v.nu);
  lastRosetteStress = st;
  rows($('rosette-results'), [
    ['εx', fmt(s.ex), 'µε', type === 'rectangular' ? 'εx = εa' : 'εx = εa'],
    ['εy', fmt(s.ey), 'µε', type === 'rectangular' ? 'εy = εc' : 'εy = (2εb + 2εc − εa)/3'],
    ['γxy (engineering)', fmt(s.gxy), 'µε', type === 'rectangular' ? 'γxy = 2εb − εa − εc' : 'γxy = (2/√3)(εb − εc)'],
    ['ε₁', fmt(p.e1), 'µε'],
    ['ε₂', fmt(p.e2), 'µε'],
    ['θp (to ε₁ and σ₁)', p.isotropic ? 'any' : fmt(p.thetaP), '°', 'CCW from gauge a (x axis)'],
    ['γmax, in-plane = ε₁ − ε₂', fmt(p.gammaMax), 'µε'],
    ['ε₃ (out of plane)', fmt(outOfPlaneStrain(p.e1, p.e2, v.nu)), 'µε', '−ν/(1−ν)·(ε₁+ε₂)'],
    ['σ₁', fmt(sp.s1), 'MPa', 'E/(1−ν²)·(ε₁ + νε₂)'],
    ['σ₂', fmt(sp.s2), 'MPa', 'E/(1−ν²)·(ε₂ + νε₁)'],
    ['τmax, in-plane', fmt((sp.s1 - sp.s2) / 2), 'MPa'],
    ['σx, σy, τxy', `${fmt(st.sx)}, ${fmt(st.sy)}, ${fmt(st.txy)}`, 'MPa', 'τxy = G·γxy, G = E/2(1+ν)'],
  ]);
  drawRosette($('rosette-diagram'), { angles: ang, readings: [v.ea, v.eb, v.ec], thetaP: p.thetaP });
  drawMohr($('mohr-strain'), { sx: s.ex, sy: s.ey, txy: s.gxy / 2, theta: p.thetaP, unit: 'µε', symN: 'ε', symS: 'γ/2', planeMode: 'principal' });
}
ROS_IDS.forEach((id) => bind(id, updateRosette));
document.querySelectorAll('input[name=rtype]').forEach((r) => r.addEventListener('change', updateRosette));
document.querySelectorAll('[data-rpreset]').forEach((b) => b.addEventListener('click', () => {
  const c = ROSETTE_CASES.find((x) => x.id === b.dataset.rpreset).input;
  document.querySelector(`input[name=rtype][value=${c.type}]`).checked = true;
  ROS_IDS.forEach((k) => setVal(k, c[k])); updateRosette();
}));
$('send-to-stress').addEventListener('click', () => {
  if (!lastRosetteStress) return;
  const r = (x) => Math.round(x * 100) / 100;
  setVal('sx', r(lastRosetteStress.sx)); setVal('sy', r(lastRosetteStress.sy)); setVal('txy', r(lastRosetteStress.txy)); setVal('theta', 0);
  updateStress(); showTab('stress');
});

/* ---------- Part 3: validation ---------- */
const NAMES = { s1: 'σ₁ (MPa)', s2: 'σ₂ (MPa)', thetaP: 'θp (°)', tauMax: 'τmax in-plane (MPa)', thetaS: 'θs (°)', sxp: "σx' (MPa)", syp: "σy' (MPa)", txyp: "τx'y' (MPa)", ex: 'εx (µε)', ey: 'εy (µε)', gxy: 'γxy (µε)', e1: 'ε₁ (µε)', e2: 'ε₂ (µε)' };
function check(expected, actual) {
  return Object.entries(expected).map(([k, e]) => {
    const a = actual[k]; const pass = Math.abs(a - e) <= TOLERANCE + 1e-9;
    return { k, e, a, pass };
  });
}
function renderValidation() {
  const out = [];
  let total = 0, passed = 0;
  for (const c of STRESS_CASES) {
    const { sx, sy, txy, theta } = c.input;
    const res = check(c.expected, { ...principalStress(sx, sy, txy), ...transformStress(sx, sy, txy, theta) });
    out.push(table(c, `σx=${sx}, σy=${sy}, τxy=${txy} MPa, θ=${theta}°`, res));
    total += res.length; passed += res.filter((r) => r.pass).length;
  }
  for (const c of ROSETTE_CASES) {
    const { type, ea, eb, ec, E, nu } = c.input;
    const s = rosetteToStrain(type, ea, eb, ec), p = principalStrain(s.ex, s.ey, s.gxy);
    const res = check(c.expected, { ...s, ...p, ...principalStressFromStrain(p.e1, p.e2, E, nu) });
    out.push(table(c, `${type}: εa=${ea}, εb=${eb}, εc=${ec} µε, E=${E} GPa, ν=${nu}`, res));
    total += res.length; passed += res.filter((r) => r.pass).length;
  }
  $('validation-summary').textContent = `${passed} / ${total} quantities match the hand calculations (tolerance ±${TOLERANCE}).`;
  $('validation-summary').className = passed === total ? 'ok' : 'bad';
  $('validation-tables').innerHTML = out.join('');
}
function table(c, inputs, res) {
  return `<section class="vcase"><h3>${c.id} — ${c.name}</h3><p class="mono">${inputs}</p>
  <table><thead><tr><th>Quantity</th><th>Hand calc.</th><th>App</th><th>|Δ|</th><th></th></tr></thead><tbody>${
    res.map((r) => `<tr><td>${NAMES[r.k] ?? r.k}</td><td class="num">${fmt(r.e)}</td><td class="num">${fmt(r.a, 4)}</td><td class="num">${Math.abs(r.a - r.e).toFixed(4)}</td><td>${r.pass ? '✅' : '❌'}</td></tr>`).join('')
  }</tbody></table></section>`;
}

/* ---------- conventions figure ---------- */
drawElement($('element-convention'), { sn1: 1, sn2: 1, ts: 1, theta: 0, labels: ['+σx', '+σy', '+τxy'], showAxes: false });
document.querySelectorAll('#element-convention text').forEach((t) => {
  t.textContent = t.textContent.replace(/ = .*/, '');
  if (t.textContent.startsWith('(green')) t.remove();
});

/* ---------- start ---------- */
updateStress(); updateRosette(); renderValidation();
const start = location.hash.slice(1);
if (['stress', 'rosette', 'validation', 'conventions'].includes(start)) showTab(start);
