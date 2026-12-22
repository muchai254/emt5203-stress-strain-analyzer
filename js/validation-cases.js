// validation-cases.js — hand-calculated cases (worked in README.md) used by the Validation tab.
export const STRESS_CASES = [
  { id: 'S1', name: 'General biaxial + shear', input: { sx: 80, sy: -40, txy: 25, theta: 30 },
    expected: { s1: 85, s2: -45, thetaP: 11.31, tauMax: 65, thetaS: -33.69, sxp: 71.65, syp: -31.65, txyp: -39.46 } },
  { id: 'S2', name: 'Compression + tension, θ = 45°', input: { sx: -20, sy: 90, txy: 60, theta: 45 },
    expected: { s1: 116.39, s2: -46.39, thetaP: 66.26, tauMax: 81.39, thetaS: 21.26, sxp: 95, syp: -25, txyp: 55 } },
  { id: 'S3', name: 'Pure shear', input: { sx: 0, sy: 0, txy: 50, theta: 0 },
    expected: { s1: 50, s2: -50, thetaP: 45, tauMax: 50, thetaS: 0, sxp: 0, syp: 0, txyp: 50 } },
];

export const ROSETTE_CASES = [
  { id: 'R1', name: 'Rectangular 0/45/90 (steel)', input: { type: 'rectangular', ea: 600, eb: 200, ec: -300, E: 200, nu: 0.3 },
    expected: { ex: 600, ey: -300, gxy: 100, e1: 602.77, e2: -302.77, thetaP: 3.17, s1: 112.51, s2: -26.80 } },
  { id: 'D1', name: 'Delta 0/60/120 (aluminium)', input: { type: 'delta', ea: 400, eb: -100, ec: 250, E: 70, nu: 0.33 },
    expected: { ex: 400, ey: -33.33, gxy: -404.15, e1: 479.61, e2: -112.94, thetaP: -21.50, s1: 34.75, s2: 3.56 } },
];

export const TOLERANCE = 0.01; // results reported to 2 d.p.
