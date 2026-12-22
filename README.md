# 2D Stress & Strain Rosette Analyzer

Interactive web app for **EMT 5203 Experimental Stress Analysis** (Practical CAT): plane-stress transformation with an interactive Mohr's circle, and strain-rosette reduction for rectangular and delta rosettes.

- **Live app:** https://muchai254.github.io/emt5203-stress-strain-analyzer/
- **Runs entirely in the browser.** No server, no dependencies, no build step.

| Tab | What it does |
|---|---|
| 1 · 2D Stress | Takes σx, σy, τxy and a plane angle θ and returns the principal stresses and directions, the in-plane and absolute maximum shear, and the stresses on the chosen plane. Shows an interactive Mohr's circle (drag the red **x'** point), the rotated element and the principal element. |
| 2 · Strain Rosette | Rectangular (0°/45°/90°) or delta (0°/60°/120°) rosette. Takes three gauge strains, E and ν and returns εx, εy, γxy, the principal strains and direction, and the principal stresses (plane stress). Shows the gauge layout and the strain Mohr's circle. One button sends σx, σy, τxy to tab 1. |
| 3 · Validation | Re-runs the hand-calculated cases below live and compares every quantity. |
| Sign conventions | Conventions, assumptions and a diagram of a positively stressed element. |

## Run locally

```bash
# any static file server works, e.g.
python3 -m http.server 8000      # then open http://localhost:8000
npm test                          # runs the validation cases with Node's built-in test runner (Node ≥ 18)
```

## Project structure

| File | Responsibility |
|---|---|
| `js/mechanics.js` | **All equations.** Pure functions with no DOM access, so they can be tested in Node. |
| `js/drawings.js` | Mohr's circle, stress element and rosette drawings (hand-built SVG). |
| `js/app.js` | Reads inputs, calls `mechanics.js`, fills the tables, redraws the figures. |
| `js/validation-cases.js` | Hand-calculated expected values shown in the Validation tab. |
| `tests/mechanics.test.mjs` | Automated tests: the same cases plus property checks. |
| `index.html`, `css/style.css` | Page layout and styling. |

## Sign conventions

- **Normal stress and strain:** tension is positive.
- **Shear stress τxy:** positive when it acts in the +y direction on the +x face (and therefore in +x on the +y face).
- **Engineering shear strain γxy:** positive when the right angle between +x and +y *decreases*. Tensor shear strain is εxy = γxy/2.
- **Angles:** θ is in degrees, measured **counter-clockwise (CCW) from +x** to the x' axis (the outward normal of the plane).
- **Mohr's circle:** σ is plotted to the right and **τ positive downward**. Point X = (σx, τxy) represents the x face and Y = (σy, −τxy) the y face. With this choice, rotating the element CCW by θ moves the plane's point CCW by 2θ on the circle, so both rotations have the same sense. The strain circle uses (ε, γ/2) the same way.
- **Principal angle:** θp = ½·atan2(2τxy, σx − σy). It always points to **σ₁** (range −90° to +90°), and σ₂ acts at θp + 90°. `atan2` is used instead of `atan` so the quadrant is resolved and the angle always belongs to σ₁, never to σ₂.
- **Units:** stress in MPa, strain in microstrain (µε = 10⁻⁶), E in GPa.

## Assumptions

1. Plane stress: σz = τxz = τyz = 0 (thin, free surface, which is where gauges are bonded).
2. Small strains, linear-elastic, homogeneous, isotropic material obeying Hooke's law.
3. Ideal gauges: no transverse sensitivity, perfect alignment, temperature compensated, and the strain is uniform under the rosette.
4. Gauge a lies along the x axis. Gauges b and c are at +45°/+90° (rectangular) or +60°/+120° (delta), CCW from a.

## Equations

### 1. Two-dimensional stress transformation

For a plane whose normal x' is at angle θ (CCW) from x:

```
σx'   = (σx+σy)/2 + (σx−σy)/2 · cos2θ + τxy · sin2θ
τx'y' = −(σx−σy)/2 · sin2θ + τxy · cos2θ
σy'   = σx + σy − σx'                    (σ on the plane at θ + 90°; invariant σx+σy)
```

Principal stresses and maximum shear (centre C and radius R of Mohr's circle):

```
C  = (σx+σy)/2
R  = √[ ((σx−σy)/2)² + τxy² ]
σ₁ = C + R,   σ₂ = C − R
θp = ½ · atan2(2τxy, σx−σy)              → direction of σ₁ (τ = 0 on this plane)
τmax,in-plane = R,   acting on θs = θp − 45° (with normal stress C on that plane)
τmax,absolute = max(|σ₁−σ₂|, |σ₁|, |σ₂|)/2   (plane stress has σ₃ = 0)
```

### 2. Strain rosettes

Strain in a gauge at angle θ from x:

```
ε(θ) = (εx+εy)/2 + (εx−εy)/2 · cos2θ + (γxy/2) · sin2θ
```

Writing this out for the three gauges and solving for εx, εy, γxy gives:

| Rosette | εx | εy | γxy |
|---|---|---|---|
| Rectangular (0°, 45°, 90°) | εa | εc | 2εb − εa − εc |
| Delta (0°, 60°, 120°) | εa | (2εb + 2εc − εa)/3 | (2/√3)(εb − εc) |

*Delta derivation:* at 60°, cos120° = −½ and sin120° = √3/2. At 120°, cos240° = −½ and sin240° = −√3/2. Subtracting gives εb − εc = (√3/2)γxy. Adding gives εb + εc = εx/2 + 3εy/2.

Principal strains:

```
ε₁,₂ = (εx+εy)/2 ± √[ ((εx−εy)/2)² + (γxy/2)² ]
θp   = ½ · atan2(γxy, εx−εy)             → direction of ε₁
γmax,in-plane = ε₁ − ε₂
ε₃   = −ν/(1−ν) · (ε₁+ε₂)                (out-of-plane strain, plane stress)
```

Principal stresses (isotropic Hooke's law, plane stress). For an isotropic material the principal stress and principal strain directions coincide:

```
σ₁ = E/(1−ν²) · (ε₁ + ν ε₂)
σ₂ = E/(1−ν²) · (ε₂ + ν ε₁)
σx = E/(1−ν²) · (εx + ν εy),  σy = E/(1−ν²) · (εy + ν εx),  τxy = G γxy,  G = E / 2(1+ν)
```

Units: σ [MPa] = E [GPa] × 10³ × ε [µε] × 10⁻⁶.

## Validation

Every case was first worked by hand (below). The Validation tab and `npm test` then compare each quantity with the app's output to a tolerance of ±0.01. **Result: 40 of 40 quantities agree, and all 13 automated tests pass.**

### S1: general biaxial stress with shear
**Inputs:** σx = 80 MPa, σy = −40 MPa, τxy = 25 MPa, θ = 30°

- C = (80 − 40)/2 = **20**. (σx−σy)/2 = 60. R = √(60² + 25²) = √4225 = **65**
- σ₁ = 20 + 65 = **85 MPa**, σ₂ = 20 − 65 = **−45 MPa**, τmax = **65 MPa**
- 2θp = atan2(50, 120) = 22.62°, so θp = **11.31°**. θs = 11.31 − 45 = **−33.69°**
- θ = 30° (cos60° = 0.5, sin60° = 0.8660):
  - σx' = 20 + 60(0.5) + 25(0.8660) = **71.65 MPa**
  - τx'y' = −60(0.8660) + 25(0.5) = **−39.46 MPa**
  - σy' = 40 − 71.65 = **−31.65 MPa**

| Quantity | Hand | App |
|---|---|---|
| σ₁ / σ₂ (MPa) | 85.00 / −45.00 | 85.00 / −45.00 |
| θp / θs (°) | 11.31 / −33.69 | 11.31 / −33.69 |
| τmax (MPa) | 65.00 | 65.00 |
| σx', σy', τx'y' (MPa) | 71.65, −31.65, −39.46 | 71.65, −31.65, −39.46 |

### S2: compression and tension, plane at 45° (tests the atan2 quadrant)
**Inputs:** σx = −20 MPa, σy = 90 MPa, τxy = 60 MPa, θ = 45°

- C = **35**. (σx−σy)/2 = −55. R = √(55² + 60²) = √6625 = **81.39**
- σ₁ = **116.39 MPa**, σ₂ = **−46.39 MPa**
- 2θp = atan2(120, −110) lies in the 2nd quadrant: 180° − 47.49° = 132.51°, so θp = **66.26°**. (A plain `atan` would give −23.74°, which is the σ₂ direction.) θs = **21.26°**
- θ = 45° (cos90° = 0, sin90° = 1): σx' = 35 + 60 = **95**, τx'y' = 55 + 0 = **55**, σy' = 70 − 95 = **−25 MPa**

| Quantity | Hand | App |
|---|---|---|
| σ₁ / σ₂ (MPa) | 116.39 / −46.39 | 116.39 / −46.39 |
| θp / θs (°) | 66.26 / 21.26 | 66.26 / 21.26 |
| σx', σy', τx'y' (MPa) | 95.00, −25.00, 55.00 | 95.00, −25.00, 55.00 |

### S3: pure shear (extra)
σx = σy = 0, τxy = 50 → R = 50, σ₁ = **50**, σ₂ = **−50**, 2θp = atan2(100, 0) = 90°, so θp = **45°**. The app agrees.

*Also tested:* equal biaxial stress σx = σy = 50, τxy = 0 gives R = 0 (a point circle). The app reports "every direction is principal" and produces no NaN values.

### R1: rectangular rosette (steel)
**Inputs:** εa = 600 µε, εb = 200 µε, εc = −300 µε, E = 200 GPa, ν = 0.3

- εx = **600**, εy = **−300**, γxy = 2(200) − 600 − (−300) = **100 µε**
- C = 150, (εx−εy)/2 = 450, γ/2 = 50, R = √(450² + 50²) = 452.77
- ε₁ = **602.77 µε**, ε₂ = **−302.77 µε**. 2θp = atan2(100, 900) = 6.34°, so θp = **3.17°**
- E/(1−ν²) = 200 000/0.91 = 219 780 MPa
  - σ₁ = 219 780 × (602.77 + 0.3 × −302.77) × 10⁻⁶ = 219 780 × 511.94 × 10⁻⁶ = **112.51 MPa**
  - σ₂ = 219 780 × (−302.77 + 0.3 × 602.77) × 10⁻⁶ = 219 780 × (−121.94) × 10⁻⁶ = **−26.80 MPa**

| Quantity | Hand | App |
|---|---|---|
| εx, εy, γxy (µε) | 600, −300, 100 | 600.00, −300.00, 100.00 |
| ε₁ / ε₂ (µε) | 602.77 / −302.77 | 602.77 / −302.77 |
| θp (°) | 3.17 | 3.17 |
| σ₁ / σ₂ (MPa) | 112.51 / −26.80 | 112.51 / −26.80 |

### D1: delta rosette (aluminium)
**Inputs:** εa = 400 µε, εb = −100 µε, εc = 250 µε, E = 70 GPa, ν = 0.33

- εx = **400**, εy = (2(−100) + 2(250) − 400)/3 = **−33.33**, γxy = (2/√3)(−100 − 250) = 1.1547 × (−350) = **−404.15 µε**
- C = 183.33, (εx−εy)/2 = 216.67, γ/2 = −202.07, R = √(216.67² + 202.07²) = 296.27
- ε₁ = **479.61 µε**, ε₂ = **−112.94 µε**. 2θp = atan2(−404.15, 433.33) = −43.00°, so θp = **−21.50°** (clockwise from gauge a)
- E/(1−ν²) = 70 000/0.8911 = 78 555 MPa
  - σ₁ = 78 555 × (479.61 − 0.33 × 112.94) × 10⁻⁶ = **34.75 MPa**
  - σ₂ = 78 555 × (−112.94 + 0.33 × 479.61) × 10⁻⁶ = **3.56 MPa**

| Quantity | Hand | App |
|---|---|---|
| εx, εy, γxy (µε) | 400, −33.33, −404.15 | 400.00, −33.33, −404.15 |
| ε₁ / ε₂ (µε) | 479.61 / −112.94 | 479.61 / −112.94 |
| θp (°) | −21.50 | −21.50 |
| σ₁ / σ₂ (MPa) | 34.75 / 3.56 | 34.75 / 3.56 |

### Extra automated checks (`tests/mechanics.test.mjs`)
- The principal plane carries zero shear, and the θs plane carries +τmax.
- θ = 120° gives the same plane as θ = −60° (a period of 180°).
- Putting the reduced εx, εy, γxy back into ε(θ) reproduces all three gauge readings, for both rosette types.
- Going strain → σx, σy, τxy → principal stresses gives the same σ₁, σ₂ as the principal-strain route.
- Invalid material (E ≤ 0, ν ≥ 0.5 or ν ≤ −1) is rejected with a message.

## Deployment (GitHub Pages)

The site is plain static files served from the repository root (`.nojekyll` disables Jekyll processing).
Settings → Pages → *Deploy from a branch* → `main` / `(root)`.
Alternatives that need no changes: Netlify, Vercel or Cloudflare Pages (static site, no build command, publish directory `/`).

## AI-assisted development

This project was built with AI assistance, which the brief permits. All equations, conventions and validation values are documented above. Each validation case is worked step by step in this README, so it can be checked independently of the code.
