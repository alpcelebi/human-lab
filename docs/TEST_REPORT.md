# Human Lab — QA & DevOps Test Report

- **Project**: Human Lab (`Agents Lab — Alperen.codes`)
- **Generated**: `2026-11-28T01:29+03:00`
- **Author**: `qa-devops` (AGENT 04 — Senior QA and DevOps Engineer)
- **Target**: Production Vite build served via `npx vite preview --host 127.0.0.1 --port 4173 --strictPort`

---

## 1. Test Environment & Engines Verified

- **Host OS & Runtime**: macOS (`arm64`), Node `v26.13.1`, npm `11.20.0`
- **Playwright Engine**: Chromium (`Chrome Headless Shell 159.0.8154.6`, `chromium_headless_shell-1255`) via `@playwright/test` (`1.50.1` package / `1.65.1` CLI)
- **Uninstalled Engines**: Firefox and WebKit binaries were **not** installed in `~/Library/Caches/ms-playwright`, so cross-engine execution covered **Chromium only**.
- **Lighthouse Engine**: `lighthouse@13.6.0` against `http://127.0.0.1:4173` using local Google Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, `--headless=new --no-sandbox`).
- **Built-in Browser Subagent Note**: `invoke_subagent` is not present in the `qa-devops` worker toolset, so interactive UI and visual verification were performed via Playwright Chromium (`Desktop Chrome` + `hasTouch: true` mobile context), visual inspection of captured PNG screenshots, and headless Google Chrome Lighthouse.
- **Emulation vs. Physical Hardware Disclaimer**: Responsive viewport checks (`320px`–`1920px`) and touch checks (`hasTouch: true`) were performed using **Chromium browser device/viewport emulation**, not physical iOS/Android phones or tablets. Reaction Time and Aim Trainer latency figures in browser tests reflect headless virtual clock / software scheduling rather than physical monitor scanout or hardware mouse polling.

---

## 2. Automated Verification Summary (Post-Final-Edit)

All checks below ran **after** the final source code edit (`#27`):

| Check | Command | Result | Details |
|---|---|---|---|
| TypeScript | `npm run typecheck` | **PASS** | `tsc --noEmit` exited `0` (strict mode, `noUnusedLocals`, `noUnusedParameters`) |
| Unit Tests | `npm run test:unit` | **PASS** | `vitest run` — **7/7** files, **22/22** tests passed in `236ms` |
| E2E Suite | `npm run test:e2e` | **PASS** | `playwright test` — **12/12** tests passed in `5.2s` (Chromium) |
| Console / Page Errors | Playwright listeners | **PASS** | `0` `console.error` events and `0` `pageerror` exceptions across all 12 tests |
| Prod Dependency Audit | `npm audit --omit=dev` | **PASS** | `found 0 vulnerabilities` |
| Full Dev+Prod Audit | `npm audit` | **INFO (Dev Only)** | `3 vulnerabilities` (1 moderate, 2 critical) solely in dev tooling (`vitest` -> `@vitest/mocker`, `tinypool`); `0` in production bundle |

---

## 3. Functional E2E Coverage (`tests/e2e/human-lab.spec.ts`)

1. **Homepage, Daily Challenge & Empty Stats State**: Verified single `<h1>`, Daily Challenge card (`Today's Lab Protocol`), all 6 challenge cards, entertainment disclaimer, `/#/stats` empty logbook state, and disabled Reset button when zero sessions exist.
2. **Reaction Time (`/#/challenge/reaction`)**: Verified premature click (`tooEarly` phase + `"Too early!"` feedback) and full 5-attempt completion under virtual clock (`page.clock.install()`), leading to `ResultsView` (`CALIBRATION COMPLETE`, `NEW PERSONAL RECORD`, `First Calibration` achievement).
3. **Visual Memory (`/#/challenge/memory`)**: Verified `preview` -> `recall` transition, passing Level 1 by clicking all `[data-target="true"]` cells, and 3-life termination on Level 2 by selecting 3 wrong (`[data-target="false"]`) tiles.
4. **Aim Trainer (`/#/challenge/aim`)**: Verified deliberate arena miss tracking (`Misses: 1`) and 30-target completion via `onPointerDown` (`CALIBRATION COMPLETE`).
5. **Attention Challenge (`/#/challenge/attention`)**: Verified wrong geometric item penalty (`Accuracy: 0%`), odd geometric item scoring (`Accuracy: 67%`), and 45s timer completion.
6. **Math Speed (`/#/challenge/math`)**: Verified difficulty selector (`Easy`), wrong answer submission via touch keypad (`math-key-*` + `math-submit`), physical keyboard input (`Backspace`, digit keys, `Enter`) solving parsed arithmetic prompts, and 60s timer completion.
7. **Color Challenge (`/#/challenge/color`)**: Verified advancing from Level 1 to Level 2 by selecting `[data-odd="true"]` and 3-life termination on wrong tiles (`[data-odd="false"]`).
8. **Mid-Game Restart & Navigation Cleanup**: Verified restarting Reaction Time mid-wait resets to `idle` (`Trial 1/5`) and navigating away from active Attention Challenge via `Back to Lab` produces zero timer/listener errors.
9. **LocalStorage Persistence, Achievements & Native `<dialog>` Reset**: Verified stats (`1/6`, `Recent Sessions`, `First Calibration`) survive `page.reload()`, native `<dialog open>` renders with `autoFocus` on `Cancel` (preserving data when cancelled) and strictly `1` `<h1>` on the page, and confirming `Reset Data` clears LocalStorage and survives reload.
10. **Localization (EN ↔ TR) & Theme (`<meta name="color-scheme">`)**: Verified EN ↔ TR switching updates `<html lang="tr">`, translates headings/cards/stats cleanly with zero missing keys, and theme toggle updates `<meta name="color-scheme">` and persists across reload.
11. **Result Card Share & PNG Download**: Verified clipboard fallback (`navigator.clipboard.writeText`) toast (`"Result summary copied to clipboard."`) and `Download PNG Card` trigger (`human-lab-reaction-*.png` download event + toast).
12. **Keyboard & Emulated Touch (`hasTouch: true`)**: Verified `Space` key arming on Reaction Time and `.tap()` interaction on Aim Trainer at `390x844`.

---

## 4. Multi-Viewport Responsive Verification (Emulated Chromium)

Verified `document.documentElement.scrollWidth <= window.innerWidth` on `/#/`, `/#/challenge/math`, and `/#/stats` (plus Turkish `/#/` at `320px`):

| Viewport Width | Category (Emulated) | Horizontal Overflow | Status |
|---|---|---|---|
| `320px` (EN & TR) | Small Mobile | `0px` (`scrollWidth <= 320`) | **PASS** |
| `360px` | Compact Mobile | `0px` (`scrollWidth <= 360`) | **PASS** |
| `390px` | Standard Mobile | `0px` (`scrollWidth <= 390`) | **PASS** |
| `430px` | Large Mobile | `0px` (`scrollWidth <= 430`) | **PASS** |
| `768px` | Tablet Portrait | `0px` (`scrollWidth <= 768`) | **PASS** |
| `1024px` | Tablet Landscape / Small Laptop | `0px` (`scrollWidth <= 1024`) | **PASS** |
| `1440px` | Desktop | `0px` (`scrollWidth <= 1440`) | **PASS** |
| `1920px` | Full HD Desktop | `0px` (`scrollWidth <= 1920`) | **PASS** |

---

## 5. Defects Identified & Verified Fixed

1. **Mobile Header Horizontal Overflow (`320px`, `360px`, `390px`)**
   - *Initial Finding*: `Header.tsx` + `BrandMark.tsx` produced `scrollWidth === 426` on `320px`–`390px` viewports, pushing the language and theme buttons past the right viewport edge. After the first pass (`324px` at `320px`), a second spacing adjustment in `Header.tsx` (`px-2.5 sm:px-6`, `hidden min-[360px]:inline-block` on `<Globe>`) resolved the final `4px`.
   - *Verification*: Re-tested across all 8 viewports (`320`–`1920`) and Turkish `320px`; `0px` overflow.
2. **Duplicate `<h1>` in `ConfirmDialog.tsx`**
   - *Initial Finding*: `ConfirmDialog.tsx:90` rendered `<h1>` while `StatsPage.tsx:41` already rendered `<h1>`.
   - *Fix & Verification*: Changed dialog title to `<h2>`; Playwright asserts `page.locator('h1').toHaveCount(1)` while `<dialog open>` is visible.
3. **Hero Artwork Panel Stuck at `opacity: 0` on Hash Navigation + LCP Delay (`HomePage.tsx:83-88`)**
   - *Initial Finding*: Wrapping the Hero visual container in Framer Motion `initial={{ opacity: 0, y: 10 }}` caused the panel to remain at `opacity: 0` when returning to `/#/` via hash navigation and held initial Lighthouse Performance at `87` (LCP `3.7 s`).
   - *Fix & Verification*: Replaced with static `<div>` + `fetchPriority="high"` on `hero-lab-artwork.jpg`. Main JS bundle dropped from `458.57 kB` to `334.56 kB`, Hero artwork renders immediately on all transitions, and Lighthouse Performance improved to `95` (LCP `2.8 s`).
4. **Duplicate `Restart` Button in `ReactionTimeGame.tsx`**
   - *Initial Finding*: Visual inspection of `challenge-reaction-1440px.png` showed two `Restart` controls (one in `ChallengeShell`, one inside `ReactionTimeGame`).
   - *Fix & Verification*: Inner button removed; verified cleanly in `challenge-reaction-1440px.png`.

---

## 6. Lighthouse Audit (`docs/lighthouse.json`)

Measured against `http://127.0.0.1:4173` (Headless Google Chrome, post-LCP optimization):

| Category | Measured Score | Key Metrics / Notes |
|---|---|---|
| **Performance** | **95** | FCP `1.5 s`, LCP `2.8 s`, TBT `0 ms`, CLS `0`, Speed Index `1.5 s` |
| **Accessibility** | **100** | Zero accessibility violations |
| **Best Practices** | **100** | Clean console, valid meta/doctype, secure patterns |
| **SEO** | **92** | `robots.txt` absent on local preview root (not an error for static app) |

---

## 7. GitHub Pages CI/CD & Subpath Verification

- **Workflow**: `.github/workflows/deploy.yml` runs on push to `main` and `workflow_dispatch`: `npm ci` -> `npm run typecheck` -> `npm run test:unit` -> `npm run build` (`VITE_BASE_PATH="/${{ github.event.repository.name }}/"`) -> `actions/upload-pages-artifact@v3` -> `actions/deploy-pages@v4`.
- **Subpath Build Test**: Ran `VITE_BASE_PATH=/human-lab/ npm run build` and inspected `dist/index.html`:
  - Emits `/human-lab/assets/index-BYz6gc2_.js` and `/human-lab/assets/index-CDvu5QKU.css`
  - Preserves `./favicon.svg` and `./assets/og-preview.png`
  - Routing uses `HashRouter`, preventing 404 errors on deep-link reloads under GitHub Pages subpath hosting.
- Default `./` production build restored (`npm run build`) after subpath verification.

---

## 8. Captured QA Screenshots (`docs/qa-screenshots/`)

- `home-dark-320px.png`
- `home-dark-390px.png`
- `home-dark-768px.png`
- `home-dark-1440px.png`
- `home-light-390px.png`
- `home-light-1440px.png`
- `challenge-reaction-390px.png`
- `challenge-reaction-1440px.png`
- `stats-light-390px.png`
- `stats-light-1440px.png`
