/**
 * mechanics.js — pure calculation module (no DOM). Every equation used by the app lives here.
 *
 * SIGN CONVENTION (used everywhere in this project)
 *  - Normal stress/strain: tension positive.
 *  - Shear stress txy: positive when it acts in +y on the +x face (and +x on the +y face).
 *  - Engineering shear strain gxy: positive when the angle between +x and +y DECREASES.
 *  - Angles theta: degrees, measured COUNTER-CLOCKWISE from the +x axis to the x' axis.
 *  - Mohr's circle (drawn in app.js): sigma to the right, tau plotted positive DOWNWARD, so a
 *    CCW rotation theta of the element is a CCW rotation 2*theta on the circle.
 *
 * UNITS: stress in MPa, strain in microstrain (ue = 1e-6), Young's modulus E in GPa.
 */

const DEG = Math.PI / 180;
const EPS = 1e-12;

/** Stress on a plane whose outward normal x' is at thetaDeg (CCW) from +x. */
export function transformStress(sx, sy, txy, thetaDeg) {
  const c = (sx + sy) / 2;            // average normal stress (circle centre)
  const a = (sx - sy) / 2;            // half the difference
  const t2 = 2 * thetaDeg * DEG;
  const sxp = c + a * Math.cos(t2) + txy * Math.sin(t2);
  const txyp = -a * Math.sin(t2) + txy * Math.cos(t2);
  const syp = sx + sy - sxp;          // invariant: sx + sy = sx' + sy'
  return { sxp, syp, txyp };
}

/**
 * Principal stresses, directions and maximum shear.
 *  s1 >= s2 (in-plane). thetaP = angle (CCW from +x) to the s1 direction, range (-90, 90].
 *  thetaS = thetaP - 45 deg: the plane carrying +tauMax.
 *  tauAbsMax: absolute maximum shear for plane stress, including s3 = 0 (out of plane).
 */
export function principalStress(sx, sy, txy) {
  const C = (sx + sy) / 2;
  const a = (sx - sy) / 2;
  const R = Math.hypot(a, txy);
  const isotropic = R < EPS * Math.max(1, Math.abs(C));
  const thetaP = isotropic ? 0 : 0.5 * Math.atan2(2 * txy, sx - sy) / DEG;
  const s1 = C + R;
  const s2 = C - R;
  const tauAbsMax = Math.max(s1 - s2, Math.abs(s1), Math.abs(s2)) / 2;
  return { C, R, s1, s2, thetaP, thetaS: thetaP - 45, tauMax: R, tauAbsMax, isotropic };
}

/** A plane repeats every 180°: map any angle to the equivalent one in (-90°, 90°]. */
export function normalizePlaneAngle(thetaDeg) {
  const t = ((thetaDeg % 180) + 180) % 180;   // [0, 180)
  return t > 90 ? t - 180 : t;
}

/** Rosette gauge angles (deg, CCW from +x = gauge a). */
export const ROSETTE_ANGLES = { rectangular: [0, 45, 90], delta: [0, 60, 120] };

/** Normal strain in direction thetaDeg (same transformation law, with gxy/2 as tensor shear). */
export function strainAtAngle(ex, ey, gxy, thetaDeg) {
  const t2 = 2 * thetaDeg * DEG;
  return (ex + ey) / 2 + (ex - ey) / 2 * Math.cos(t2) + (gxy / 2) * Math.sin(t2);
}

/**
 * Reduce three gauge readings (a, b, c) to ex, ey, gxy (all in microstrain).
 *  Rectangular 0/45/90: ex = ea, ey = ec, gxy = 2eb - ea - ec
 *  Delta 0/60/120:       ex = ea, ey = (2eb + 2ec - ea)/3, gxy = (2/sqrt3)(eb - ec)
 */
export function rosetteToStrain(type, ea, eb, ec) {
  if (type === 'rectangular') return { ex: ea, ey: ec, gxy: 2 * eb - ea - ec };
  if (type === 'delta') return { ex: ea, ey: (2 * eb + 2 * ec - ea) / 3, gxy: (2 / Math.sqrt(3)) * (eb - ec) };
  throw new Error(`Unknown rosette type: ${type}`);
}

/** Principal strains: e1 >= e2, thetaP to e1 (deg CCW), gammaMax = e1 - e2 (in-plane). */
export function principalStrain(ex, ey, gxy) {
  const C = (ex + ey) / 2;
  const R = Math.hypot((ex - ey) / 2, gxy / 2);
  const isotropic = R < EPS * Math.max(1, Math.abs(C));
  const thetaP = isotropic ? 0 : 0.5 * Math.atan2(gxy, ex - ey) / DEG;
  return { C, R, e1: C + R, e2: C - R, thetaP, gammaMax: 2 * R, isotropic };
}

/** Hooke's law, isotropic, plane stress. Strains in ue, E in GPa -> stresses in MPa. */
export function strainToStress(ex, ey, gxy, E_GPa, nu) {
  const k = (E_GPa * 1e3) / (1 - nu * nu) * 1e-6;  // MPa per microstrain
  const G = (E_GPa * 1e3) / (2 * (1 + nu)) * 1e-6;
  return { sx: k * (ex + nu * ey), sy: k * (ey + nu * ex), txy: G * gxy };
}

/** Principal stresses from principal strains (plane stress). */
export function principalStressFromStrain(e1, e2, E_GPa, nu) {
  const k = (E_GPa * 1e3) / (1 - nu * nu) * 1e-6;
  return { s1: k * (e1 + nu * e2), s2: k * (e2 + nu * e1) };
}

/** Out-of-plane strain for plane stress: e3 = -nu/(1-nu) (e1 + e2). */
export function outOfPlaneStrain(e1, e2, nu) {
  return (-nu / (1 - nu)) * (e1 + e2);
}

/** Returns an error message, or null when E and nu are physically admissible. */
export function validateMaterial(E_GPa, nu) {
  if (!Number.isFinite(E_GPa) || E_GPa <= 0) return "Young's modulus E must be a positive number (GPa).";
  if (!Number.isFinite(nu) || nu <= -1 || nu >= 0.5) return "Poisson's ratio must satisfy -1 < nu < 0.5.";
  return null;
}
