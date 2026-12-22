# EMT 5203 Stress & Strain Rosette Analyzer — Design

Date: 2026-12-22 · Source brief: EMT 5203 Practical CAT (30 marks)

## Intent
A public, browser-only web app for 2D stress transformation (Mohr's circle) and strain-rosette reduction, deployed on GitHub Pages, with a README the student can defend in front of the examiner.

## Goals
- Part 1 (10 marks): inputs σx, σy, τxy, θ → σ1, σ2, θp, τmax(in-plane), θs, σx'/τx'y' on θ, σy' on θ+90°; absolute max shear (σ3 = 0) as an extra.
- Part 2 (6): rectangular 0/45/90 and delta 0/60/120 rosettes; inputs εa, εb, εc (µε), E (GPa), ν → εx, εy, γxy, ε1, ε2, θp, γmax, σ1, σ2 (plane stress), plus σx, σy, τxy.
- Graphics (6): interactive SVG Mohr's circle (draggable plane point sets θ), rotated stress element, principal element; strain Mohr's circle + rosette gauge diagram.
- Validation (5): ≥2 stress cases + 1 per rosette, hand-worked in README, asserted by automated tests and shown in an in-app "Validation" tab.
- Docs/deploy (3): README with equations, assumptions, sign conventions, validation; live GitHub Pages link.

## Non-goals / anti-goals
- No 3D stress, no failure criteria, no backend, no frameworks/build step.
- Anti-goal: any code the student can't explain line by line; personal data in the repo.

## Sign convention (decided: option 1a)
- Tension positive. τxy positive on +x face in +y direction.
- θ measured counter-clockwise from +x to the x' axis.
- Mohr's circle: σ to the right, τ plotted positive DOWNWARD, so a CCW rotation θ on the element = CCW rotation 2θ on the circle. Point X = (σx, τxy), Y = (σy, −τxy).
- θp = ½·atan2(2τxy, σx−σy) is the angle to σ1 (range −90°…90°). θs = θp − 45° gives +τmax.
- Strain: γxy engineering shear; same convention with γ/2 on the τ axis.

## Equations
- σx' = (σx+σy)/2 + (σx−σy)/2·cos2θ + τxy·sin2θ; τx'y' = −(σx−σy)/2·sin2θ + τxy·cos2θ; σy' = σx+σy−σx'
- C = (σx+σy)/2, R = √(((σx−σy)/2)² + τxy²), σ1,2 = C ± R, τmax = R
- Rectangular: εx = εa, εy = εc, γxy = 2εb − εa − εc
- Delta: εx = εa, εy = (2εb + 2εc − εa)/3, γxy = (2/√3)(εb − εc)
- ε1,2 = (εx+εy)/2 ± √(((εx−εy)/2)² + (γxy/2)²), θp = ½·atan2(γxy, εx−εy)
- Plane stress: σ1 = E/(1−ν²)(ε1 + νε2), σ2 = E/(1−ν²)(ε2 + νε1); σx, σy similarly, τxy = G·γxy, G = E/(2(1+ν))
- Units: MPa, µε, GPa (σ[MPa] = E[GPa]·10³·ε[µε]·10⁻⁶)

## Approaches considered
1. **Vanilla HTML + ES modules + hand-built SVG (chosen)** — zero build, every line explainable, deploys to Pages as-is.
2. React/Vite + chart lib — nicer DX but a build step and code the student must defend that isn't theirs.
3. Python (Streamlit/Dash) — can't run on GitHub Pages; needs a server host.

## Constraints
- Pure static files; Pages served from repo root of main branch (.nojekyll).
- Math in `js/mechanics.js` with no DOM access, tested with `node --test` (Node ≥ 18).
- Student makes all git commits personally; Claude does not commit or push.

## Edge cases
- R = 0 (hydrostatic): θp undefined → report "any direction", draw a point-circle.
- Non-numeric/empty input → field flagged, last valid result kept.
- ν outside (−1, 0.5), E ≤ 0 → validation message.
