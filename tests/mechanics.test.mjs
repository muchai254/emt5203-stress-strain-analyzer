import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  transformStress, principalStress, rosetteToStrain, principalStrain,
  strainToStress, principalStressFromStrain, validateMaterial, strainAtAngle, normalizePlaneAngle,
} from '../js/mechanics.js';

const near = (actual, expected, tol = 0.01, label = '') =>
  assert.ok(Math.abs(actual - expected) <= tol, `${label} expected ${expected}, got ${actual}`);

test('S1: sx=80, sy=-40, txy=25 MPa, theta=30 deg', () => {
  const p = principalStress(80, -40, 25);
  near(p.s1, 85, 0.01, 's1'); near(p.s2, -45, 0.01, 's2');
  near(p.thetaP, 11.31, 0.01, 'thetaP'); near(p.tauMax, 65, 0.01, 'tauMax');
  near(p.thetaS, -33.69, 0.01, 'thetaS');
  const t = transformStress(80, -40, 25, 30);
  near(t.sxp, 71.65, 0.01, 'sxp'); near(t.txyp, -39.46, 0.01, 'txyp'); near(t.syp, -31.65, 0.01, 'syp');
});

test('S2: sx=-20, sy=90, txy=60 MPa, theta=45 deg', () => {
  const p = principalStress(-20, 90, 60);
  near(p.s1, 116.39, 0.01, 's1'); near(p.s2, -46.39, 0.01, 's2');
  near(p.thetaP, 66.26, 0.01, 'thetaP'); near(p.tauMax, 81.39, 0.01, 'tauMax');
  const t = transformStress(-20, 90, 60, 45);
  near(t.sxp, 95); near(t.txyp, 55); near(t.syp, -25);
});

test('S3: pure shear 50 MPa -> principal at 45 deg', () => {
  const p = principalStress(0, 0, 50);
  near(p.s1, 50); near(p.s2, -50); near(p.thetaP, 45);
  near(p.tauAbsMax, 50);
});

test('S4: hydrostatic (equal biaxial) -> R = 0, isotropic, no NaN', () => {
  const p = principalStress(50, 50, 0);
  near(p.R, 0); assert.equal(p.isotropic, true);
  for (const v of Object.values(p)) if (typeof v === 'number') assert.ok(Number.isFinite(v));
  near(p.tauAbsMax, 25); // (s1 - 0)/2 with s3 = 0
});

test('principal planes carry zero shear; thetaS plane carries +tauMax', () => {
  const p = principalStress(80, -40, 25);
  near(transformStress(80, -40, 25, p.thetaP).txyp, 0, 1e-9);
  near(transformStress(80, -40, 25, p.thetaP).sxp, p.s1, 1e-9);
  near(transformStress(80, -40, 25, p.thetaS).txyp, p.tauMax, 1e-9);
});

test('theta = 120 deg is the same plane as theta = -60 deg', () => {
  const a = transformStress(80, -40, 25, 120), b = transformStress(80, -40, 25, -60);
  near(a.sxp, b.sxp, 1e-9); near(a.txyp, b.txyp, 1e-9); near(a.syp, b.syp, 1e-9);
});

test('R1: rectangular rosette 600/200/-300 ue, E=200 GPa, nu=0.3', () => {
  const s = rosetteToStrain('rectangular', 600, 200, -300);
  near(s.ex, 600); near(s.ey, -300); near(s.gxy, 100);
  const p = principalStrain(s.ex, s.ey, s.gxy);
  near(p.e1, 602.77); near(p.e2, -302.77); near(p.thetaP, 3.17); near(p.gammaMax, 905.54);
  const sp = principalStressFromStrain(p.e1, p.e2, 200, 0.3);
  near(sp.s1, 112.51); near(sp.s2, -26.80);
});

test('D1: delta rosette 400/-100/250 ue, E=70 GPa, nu=0.33', () => {
  const s = rosetteToStrain('delta', 400, -100, 250);
  near(s.ex, 400); near(s.ey, -33.33); near(s.gxy, -404.15);
  const p = principalStrain(s.ex, s.ey, s.gxy);
  near(p.e1, 479.61); near(p.e2, -112.94); near(p.thetaP, -21.50);
  const sp = principalStressFromStrain(p.e1, p.e2, 70, 0.33);
  near(sp.s1, 34.75); near(sp.s2, 3.56);
});

test('rosette reduction reproduces the measured gauge strains', () => {
  for (const [type, angles] of [['rectangular', [0, 45, 90]], ['delta', [0, 60, 120]]]) {
    const g = [400, -100, 250];
    const s = rosetteToStrain(type, ...g);
    angles.forEach((a, i) => near(strainAtAngle(s.ex, s.ey, s.gxy, a), g[i], 1e-9, `${type} ${a}`));
  }
});

test('strainToStress agrees with principal route (stress invariants)', () => {
  const s = rosetteToStrain('rectangular', 600, 200, -300);
  const st = strainToStress(s.ex, s.ey, s.gxy, 200, 0.3);
  const p = principalStress(st.sx, st.sy, st.txy);
  near(p.s1, 112.51); near(p.s2, -26.80);
});

test('validateMaterial rejects bad E and nu', () => {
  assert.notEqual(validateMaterial(0, 0.3), null);
  assert.notEqual(validateMaterial(-5, 0.3), null);
  assert.notEqual(validateMaterial(200, 0.5), null);
  assert.notEqual(validateMaterial(200, -1), null);
  assert.equal(validateMaterial(200, 0.3), null);
});

test('normalizePlaneAngle maps any angle to the same plane in (-90, 90]', () => {
  near(normalizePlaneAngle(120), -60, 1e-9);
  near(normalizePlaneAngle(200), 20, 1e-9);
  near(normalizePlaneAngle(-90), 90, 1e-9);
  near(normalizePlaneAngle(90), 90, 1e-9);
  near(normalizePlaneAngle(30), 30, 1e-9);
  near(normalizePlaneAngle(-400), -40, 1e-9);
  const a = transformStress(80, -40, 25, 200), b = transformStress(80, -40, 25, normalizePlaneAngle(200));
  near(a.sxp, b.sxp, 1e-9); near(a.txyp, b.txyp, 1e-9);
});

test('rosetteToStrain rejects unknown type', () => {
  assert.throws(() => rosetteToStrain('star', 1, 2, 3));
});
