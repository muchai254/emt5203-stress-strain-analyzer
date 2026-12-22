# EMT 5203 Analyzer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Static web app for 2D stress (Mohr's circle) and strain-rosette analysis, plus README and validation.
**Architecture:** Pure math module (`js/mechanics.js`) tested by Node; UI module (`js/app.js`) renders inputs, tables and SVG; static hosting on GitHub Pages.
**Tech Stack:** HTML, CSS, vanilla JS ES modules, SVG, `node --test`.
**Spec:** docs/superpowers/specs/2026-12-22-stress-strain-analyzer-design.md

## Global Constraints
- No dependencies, no build step. Units MPa / µε / GPa. Sign convention 1a exactly as in spec.
- No commits by Claude — student reviews and commits.

## Review Focus
1. θ dragged past ±90° on Mohr's circle → element and table stay consistent (test: θ=120° equals θ=−60°).
2. Hydrostatic input (σx=σy, τ=0) → no NaN, "any direction" text (test: R=0 case).
3. Negative/zero E or ν ≥ 0.5 → error, no Infinity (test: validateMaterial).
4. Delta rosette angle order a=0, b=60, c=120 CCW (test: delta case reproduces input gauges via ε(θ)).
5. Empty input field → no crash (UI check, manual).

---

### Task 1: Math core + tests
**Files:** Create `js/mechanics.js`, `tests/mechanics.test.mjs`, `package.json` (`"type":"module"`, `"test":"node --test tests/"`)
**Produces:**
- `transformStress(sx, sy, txy, thetaDeg) → {sxp, syp, txyp}`
- `principalStress(sx, sy, txy) → {C, R, s1, s2, thetaP, thetaS, tauMax, tauAbsMax, isotropic}`
- `rosetteToStrain(type:'rectangular'|'delta', ea, eb, ec) → {ex, ey, gxy}`
- `principalStrain(ex, ey, gxy) → {C, R, e1, e2, thetaP, gammaMax, isotropic}`
- `strainToStress(ex, ey, gxy, E_GPa, nu) → {sx, sy, txy}`, `principalStressFromStrain(e1, e2, E_GPa, nu) → {s1, s2}`
- `validateMaterial(E, nu) → string|null`
- [ ] Write tests with these expected values (tolerance 0.01):
  - S1: (80, −40, 25, θ=30) → s1 85, s2 −45, θp 11.31, τmax 65, θs −33.69, σx' 71.65, τx'y' −39.46, σy' −31.65
  - S2: (−20, 90, 60, θ=45) → s1 116.39, s2 −46.39, θp 66.26, τmax 81.39, σx' 95, τx'y' 55, σy' −25
  - S3 pure shear (0,0,50) → s1 50, s2 −50, θp 45; S4 hydrostatic (50,50,0) → R 0, isotropic true
  - R1 rectangular (600, 200, −300 µε, 200 GPa, 0.3) → εx 600, εy −300, γ 100, ε1 602.77, ε2 −302.77, θp 3.17, σ1 112.51, σ2 −26.80
  - D1 delta (400, −100, 250 µε, 70 GPa, 0.33) → εx 400, εy −33.33, γ −404.15, ε1 479.61, ε2 −112.94, θp −21.50, σ1 34.75, σ2 3.56
  - θ=120 vs θ=−60 identical; validateMaterial(0,0.3) and (200,0.5) non-null
- [ ] Run `npm test` → fails (module missing); implement; run → all pass.

### Task 2: UI shell + stress tab
**Files:** Create `index.html`, `css/style.css`, `js/app.js`, `js/svg.js` (tiny SVG helpers), `.nojekyll`
- Tabs: "2D Stress", "Strain Rosette", "Validation", "Conventions".
- Stress tab: number + slider inputs (σx, σy, τxy ∈ [−500,500] MPa, θ ∈ [−180,180]°); results table; SVG Mohr's circle (axes σ, τ↓ labelled, C, R, X/Y points, σ1/σ2, ±τmax, current-plane point draggable → sets θ, 2θ arc); rotated element at θ with σx', σy', τx'y' arrows and θ arc; principal element at θp.
- [ ] Verify: open via `npx serve`/python http.server; S1 inputs show S1 values; dragging plane point updates θ & element.

### Task 3: Rosette tab
- Rosette type toggle, εa/εb/εc (µε), E (GPa), ν; gauge diagram (lines at 0/45/90 or 0/60/120); results table; strain Mohr's circle (γ/2 down) with principal points; "Send stresses to 2D Stress tab" button.
- [ ] Verify R1 and D1 values appear.

### Task 4: Validation tab + README
- Validation tab runs the same cases live against `mechanics.js` and shows expected / computed / ✓.
- README: purpose, live link placeholder, how to run, equations, assumptions (linear elastic, isotropic, plane stress, small strain, gauges ideal), sign conventions with diagram, validation tables with hand working, deploy steps, AI-use note.
- [ ] Verify: `npm test` passes; Playwright screenshot of each tab; student reviews and commits, then Claude creates the public repo & enables Pages only after the student has pushed.
