# Human Lab

**Agents Lab Series by Alperen.codes** — A precision cognitive and reflex benchmark suite built with React 19, TypeScript, Vite, and Tailwind CSS v4.

## Features

- **Six Interactive Benchmark Disciplines**
  1. **Reaction Time** — 5-trial visual stimulus latency capture using `performance.now()` and instant `onPointerDown` input with premature-click detection.
  2. **Visual Memory** — Expanding `3×3` to `6×6` spatial recall matrices with 3 lives and adaptive preview durations.
  3. **Aim Trainer** — 30-target bounded arena acquisition speed and accuracy benchmark (`ResizeObserver` bounds + `touch-action: none` on active playfield).
  4. **Attention Challenge** — 45-second structural anomaly scan with geometric inline SVGs (shape, rotation, inner dot, stroke break — never relying on color alone).
  5. **Math Speed** — 60-second mental arithmetic sprint (`Easy` / `Medium` / `Hard`) with physical keyboard and touch numeric keypad support, guaranteeing exact integer division.
  6. **Color Challenge** — 60-second, 3-life chromatic delta sensitivity test scaling from `2×2` to `6×6` as perceptual delta narrows from `18` toward `2.5`.
- **Daily Protocol & Local Telemetry**
  - Deterministic daily challenge seeded by local `YYYY-MM-DD` via Mulberry32 PRNG (no backend required).
  - Versioned `human_lab_v1` LocalStorage persistence with safe JSON sanitization, personal bests, SVG progression sparklines, 10 achievements, and native `<dialog>` reset confirmation.
- **Shareable Result Cards**
  - Client-side `1200×630` PNG telemetry card generation (`ResultCardCanvas.ts`), Web Share API integration, and Clipboard fallback.
- **Bilingual Localization & Adaptive Theme**
  - Full **English (`en`)** and **Turkish (`tr`)** localization with automatic `navigator.language` detection.
  - Native `<meta name="color-scheme">` Dark & Light theme system with FOUC prevention and cross-tab sync.

## Entertainment & Benchmarking Notice

Human Lab is designed strictly for **entertainment and personal self-benchmarking**. It is **not** a medical, clinical, IQ, neurological, or color-vision diagnostic tool. Raw reaction timings reflect browser scheduling, display scanout/refresh rates, and input hardware latency.

## Local Development

```bash
npm install
npm run dev
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run typecheck` | Run TypeScript strict type-checking (`tsc --noEmit`) |
| `npm run test:unit` | Run pure engine & storage Vitest unit tests |
| `npm run test:e2e` | Run Playwright end-to-end browser tests |
| `npm run build` | Type-check and build production bundle to `dist/` |
| `npm run preview` | Serve production `dist/` locally |

## GitHub Pages Deployment

The app uses `HashRouter` and configurable `VITE_BASE_PATH` in `vite.config.ts` (`process.env.VITE_BASE_PATH ?? './'`).

For subpath deployment (e.g. `https://<user>.github.io/human-lab/`):

```bash
VITE_BASE_PATH=/human-lab/ npm run build
```

A ready-to-use GitHub Actions workflow template is provided in `docs/github-pages-workflow.yml` (copy to `.github/workflows/deploy.yml` if deploying via GitHub Actions with `workflow` scope), running `npm ci`, `npm run typecheck`, `npm run test:unit`, and `npm run build` before publishing `dist/` via `actions/deploy-pages@v4`. Alternatively, `dist/` can be deployed directly to the `gh-pages` branch.

## Architecture

- `src/types/` & `src/engine/`: 100% pure TypeScript with zero React or DOM dependencies for portability.
- `src/storage/`: Versioned LocalStorage adapter, stats aggregation, deterministic daily challenge, and achievement evaluation.
- `src/games/`, `src/pages/`, `src/components/`, `src/context/`, `src/i18n/`: Accessible React UI layer.

## Third-Party Licenses

- **React & React DOM** — MIT License
- **React Router DOM** — MIT License
- **Framer Motion** — MIT License
- **Lucide React** — ISC License
- **Tailwind CSS** — MIT License
- **Vite, Vitest, Playwright, TypeScript** — MIT / Apache-2.0 Licenses
- **Google Fonts (Space Grotesk, Plus Jakarta Sans, JetBrains Mono)** — SIL Open Font License (OFL)
