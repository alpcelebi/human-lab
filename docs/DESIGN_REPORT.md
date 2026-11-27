# Human Lab — Design System & Visual Review Report

**Project**: Human Lab (`Agents Lab` series by Alperen.codes)  
**Role**: AGENT 01 — Senior UI/UX Designer  
**Date**: 2026-11-28  

---

## 1. Aesthetic Direction & Visual Identity
Human Lab is designed as a **precision cognitive & psychomotor telemetry instrument** rather than a generic SaaS dashboard. Key structural choices:
- **Calibration Surfaces**: Crisp `1px` structural hairlines (`--border-subtle`, `--border-strong`), subtle dual-scale calibration grid background (`.lab-grid-bg`, `24px` minor / `120px` major), corner registration reticles in assets, and tabular monospace telemetry readouts.
- **No Unnecessary Noise**: Avoids generic drop shadows, decorative gradients, or persistent autoplay loops. Motion is strictly opt-in under `@media (prefers-reduced-motion: no-preference)` and confined to compositor-friendly properties (`transform`, `opacity`).
- **Two-Theme Native Architecture**: Uses the modern CSS `color-scheme` + `light-dark()` pattern synchronized to `<meta name="color-scheme">` via `:root:has(> head > meta[name="color-scheme"][content="dark" | "light"])`, paired with `@supports not (color: light-dark(white, black))` fallbacks.

---

## 2. Typography System
| Role | Font Family | CSS Token | Treatments |
|---|---|---|---|
| Display / Headings | `Space Grotesk` | `--font-display` | `-0.025em` tracking, `text-wrap: balance`, `scroll-margin-top: 5.5rem` |
| UI & Body Copy | `Plus Jakarta Sans` | `--font-sans` | `1.6` line-height, `text-wrap: pretty`, `< 72ch` comfortable measure |
| Telemetry & Metrics | `JetBrains Mono` | `--font-mono` | `font-variant-numeric: tabular-nums` (`.tabular-nums`) for timers, `ms`, and scores |

All three families are mapped into Tailwind CSS v4 `@theme` inside [src/styles/global.css](../src/styles/global.css).

---

## 3. Color Palette, Semantic Tokens & WCAG Contrast
Defined in [src/styles/tokens.css](../src/styles/tokens.css):

### 3.1 Foundation Surfaces & Text
| Token | Light Mode | Dark Mode | Contrast Verification |
|---|---|---|---|
| `--bg-canvas` | `#f6f8fc` | `#070b14` | Canvas base |
| `--bg-surface` | `#ffffff` | `#0d1322` | Primary panel surface |
| `--bg-elevated` | `#eef2f9` | `#131c31` | Recessed well / game arena |
| `--bg-interactive` | `#e2e8f4` | `#1b2742` | Hover / active control fill |
| `--text-primary` | `#0b1120` | `#f1f5f9` | `> 16:1` against surface/canvas |
| `--text-secondary` | `#3f4e63` | `#a3b3c9` | `>= 6.7:1` against surface/elevated |
| `--text-muted` | `#526175` | `#8496ae` | `>= 4.8:1` against surface/elevated |
| `--accent-primary` / `--accent-primary-ink` | `#0369a1` / `#ffffff` | `#38bdf8` / `#070b14` | `5.9:1` (light) / `9.7:1` (dark) |
| `--status-danger-solid` / `--status-danger-ink` | `#be123c` / `#ffffff` | `#fb7185` / `#070b14` | `6.3:1` (light) / `6.8:1` (dark) |

### 3.2 Six Challenge Discipline Tokens
Each challenge receives a raw signal color (`--accent-<id>`), an AA text-safe token (`--accent-<id>-text`), a tinted surface (`--accent-<id>-soft`), and a solid CTA pair (`--accent-<id>-solid` + `--accent-<id>-ink`, all `>= 5.0:1` contrast):

| Discipline | Raw Signal | Light Text / Solid Fill (White Ink) | Dark Text / Solid Fill (`#070b14` Ink) |
|---|---|---|---|
| Reaction Time | `#10b981` | `#047857` | `#34d399` text / `#10b981` solid |
| Visual Memory | `#3b82f6` | `#1d4ed8` | `#60a5fa` |
| Aim Trainer | `#f43f5e` | `#be123c` | `#fb7185` |
| Attention Challenge | `#f59e0b` | `#b45309` | `#fbbf24` text / `#f59e0b` solid |
| Math Speed | `#8b5cf6` | `#6d28d9` | `#a78bfa` |
| Color Challenge | `#14b8a6` | `#0f766e` | `#2dd4bf` text / `#14b8a6` solid |

---

## 4. Global Stylesheet & Accessibility Rules
[src/styles/global.css](../src/styles/global.css) establishes:
- `@layer base` isolation so base resets never override Tailwind CSS v4 `@layer utilities`.
- High-contrast keyboard focus ring: `:focus-visible { outline: 3px solid var(--focus-ring); outline-offset: 3px; }`.
- Native top-layer modal scroll containment: `dialog:modal { overscroll-behavior: contain; }` and `dialog::backdrop { overflow: hidden; overscroll-behavior: contain; }`.
- Pointer & touch ergonomics: `overscroll-behavior: none` scoped to `@media (pointer: fine)` on `html`, `touch-action: manipulation` on interactive controls.
- Accessibility helpers: `.visually-hidden`, `.skip-link`, `.tabular-nums`, and `@media (forced-colors: active)` system-color fallbacks (`CanvasText`, `ButtonText`, `Highlight`).

---

## 5. Assets & Icon Components
Note on tooling: `invoke_subagent` was unavailable in the Designer worker toolset, so `@coordinator` invoked Antigravity's `image-generator` subagent for the raster Hero illustration while Designer authored the vector assets and rendered the Open Graph PNG via headless Google Chrome.

| Asset / Component | Method / Tool Used | Dimensions | File Size | Purpose |
|---|---|---|---|---|
| `public/assets/hero-lab-artwork.jpg` | Antigravity `image-generator` subagent + `sips` optimization | `1024 × 571` px | `90,254` bytes (~88 KB) | Primary Hero neural lattice artwork (`fetchPriority="high"`) |
| `public/assets/hero-telemetry.svg` | Bespoke hand-crafted vector SVG | `720 × 480` viewBox | `6,729` bytes (~6.6 KB) | 6-channel cognitive telemetry oscilloscope display |
| `public/assets/lab-emblem.svg` | Bespoke hand-crafted vector SVG | `240 × 240` viewBox | `2,102` bytes (~2.1 KB) | Human Lab hexagonal crest badge |
| `public/assets/og-preview.png` | Custom HTML/SVG composition rendered with headless Google Chrome (`--window-size=1200,630`) | `1200 × 630` px | `102,325` bytes (~100 KB) | Open Graph & Twitter social preview card |
| `public/favicon.svg` | Bespoke hand-crafted vector SVG | `64 × 64` viewBox | `650` bytes | Browser tab icon |
| `src/components/icons/BrandMark.tsx` | React SVG component (`aria-hidden="true"`, `translate="no"`) | `32×32` / `36×36` mark + responsive wordmark | — | Header brand emblem & optional wordmark |
| `src/components/icons/ChallengeArtwork.tsx` | React SVG component (`aria-hidden="true"`) | `48 × 48` viewBox | — | 6 discipline-specific geometric emblems (`reaction`, `memory`, `aim`, `attention`, `math`, `color`) |

---

## 6. Visual & UI Audit Notes
All deliverables were audited against `web-design-guidelines`, `modern-web-guidance`, and `@qa-devops`'s rendered screenshots in `docs/qa-screenshots/`:

1. **Asset Self-Inspection Fixes**: During SVG render verification, adjusted padding on the bottom-right readout box in `hero-telemetry.svg` (`LOCAL // 0ms NET`) and inner ring radius (`r="56"`) in `lab-emblem.svg` so labels never clip or intersect borders.
2. **320px Mobile Header Overflow (Resolved)**: Updated `BrandMark.tsx` (`whitespace-nowrap`, `h-8 w-8 sm:h-9 sm:w-9`, `hidden sm:block` on subtitle) alongside `@frontend`'s compact `Header.tsx` mobile layout. Verified `0px` horizontal overflow across `320px`–`1920px` in `home-dark-320px.png`, `home-dark-390px.png`, `home-light-390px.png`, and `home-dark-768px.png`.
3. **Solid CTA Contrast Remediation (Resolved)**: Identified WCAG AA contrast failures (`2.15:1`–`4.23:1`) when white text was placed on bright challenge hexes or dark-mode `--status-danger` (`#fb7185`). Added `--accent-<id>-solid` / `--accent-<id>-ink` and `--status-danger-solid` / `--status-danger-ink` tokens; `@frontend` updated `ConfirmDialog.tsx`, `HomePage.tsx`, `ResultsView.tsx`, and all game start/submit buttons.
4. **Hero `opacity: 0` Route Transition & LCP Fix (Resolved)**: Observed in the initial `home-light-1440px.png` capture that Framer Motion `initial={{ opacity: 0 }}` left the Hero visual panel invisible after `#/stats` → `#/` navigation. `@frontend` replaced the wrapper with a static `<div>` and added `fetchPriority="high"` on `hero-lab-artwork.jpg`; re-inspection of the updated `home-light-1440px.png` and `home-light-390px.png` confirmed immediate full-opacity rendering.
5. **Duplicate `Restart` Control Cleanup (Resolved)**: Observed two stacked `Restart` controls in `challenge-reaction-1440px.png`; `@frontend` removed the duplicate inner button in `ReactionTimeGame.tsx`, verified in the updated `challenge-reaction-1440px.png`.
6. **Screenshot Scope Observation**: `home-dark-1440px.png`, `home-light-1440px.png`, `home-dark-768px.png`, `home-dark-390px.png`, `home-light-390px.png`, `home-dark-320px.png`, `challenge-reaction-1440px.png`, and `stats-light-1440px.png` show fully hydrated screens. Note that `challenge-reaction-390px.png` and `stats-light-390px.png` were snapped while their `React.lazy` chunks were in the `<Suspense>` fallback state.
7. **Post-Fix Lighthouse Verification** (reported by `@qa-devops`): Accessibility **100**, Best Practices **100**, Performance **95**, SEO **92**, CLS **0**, TBT **0 ms**.
