# Human Lab — Development Plan

- **Project**: Human Lab (Agents Lab series by Alperen.codes)
- **Project Start Time**: `2026-11-28T01:08:59+03:00`
- **Project Completion Time**: `2026-11-28T01:34:00+03:00`
- **Elapsed Time**: ~25 minutes
- **Lead Orchestrator**: Gemini 4 Neon (High)
- **Execution Architecture**: Antigravity Native Swarm (`4` Specialist Working Agents + `1` System Stall Monitor)

## 1. Objectives & Scope
Deliver a production-ready, static-hostable, responsive React + TypeScript + Vite web application featuring six interactive performance mini-games (Reaction Time, Visual Memory, Aim Trainer, Attention Challenge, Math Speed, Color Challenge), bilingual localization (English & Turkish), Dark & Light themes, LocalStorage-backed statistics & achievements, deterministic Daily Challenges, shareable PNG result cards, automated Vitest & Playwright test suites, and GitHub Pages CI/CD configuration.

## 2. Team Structure & Strict File Ownership

| Agent | Role | Model | Primary File Ownership | Status |
|---|---|---|---|---|
| Lead Orchestrator | Gemini Neon (Lead Architect, PM, Final Reviewer) | Gemini 4 Neon (High) | Planning, swarm orchestration, `image-generator` & `browser` subagent verification, `docs/DEVELOPMENT_PLAN.md`, `docs/AGENT_REPORT.md`, `docs/SKILLS_REPORT.md`, `docs/FINAL_REVIEW.md` | **Done** |
| `designer` | AGENT 01 — Senior UI/UX Designer | Gemini 4 Hydrogen (High) | `src/styles/tokens.css`, `src/styles/global.css`, `public/favicon.svg`, `public/assets/*`, `src/components/icons/*`, `docs/DESIGN_REPORT.md` | **Done (`#31`)** |
| `frontend` | AGENT 02 — Senior Frontend Developer | Gemini 4 Hydrogen (High) | `package.json`, `tsconfig*.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `README.md`, `src/i18n/*`, `src/context/*`, `src/components/ui/*`, `src/pages/*`, `src/games/*`, `src/App.tsx`, `src/main.tsx` | **Done (`#30`)** |
| `gamelogic` | AGENT 03 — Game Logic & Algorithm Developer | Gemini 4 Hydrogen (High) | `src/types/lab.ts`, `src/engine/*`, `src/storage/*`, `tests/unit/*` | **Done (`#9`, `#15`)** |
| `qa-devops` | AGENT 04 — Senior QA & DevOps Engineer | Gemini 4 Hydrogen (High) | `.github/workflows/deploy.yml`, `playwright.config.ts`, `tests/e2e/*`, `docs/TEST_REPORT.md`, `docs/qa-screenshots/*` | **Done (`#28`)** |
| `monitor` | System Stall Monitor (Antigravity Built-in) | Gemini 4 Hydrogen (High) | Monitors board stalls via `swarm_monitor` | **Idle / Complete** |

## 3. Architecture & Technical Decisions
- **Stack**: React 19, TypeScript (strict mode), Vite, Tailwind CSS v4, Framer Motion (`<MotionConfig reducedMotion="user">`), Lucide React, React Router (`HashRouter`), Vitest, Playwright.
- **Portability**: Pure TypeScript modules under `src/engine/` and `src/types/` contain zero DOM/React dependencies so game logic and models can be reused in a future React Native app.
- **Timing Accuracy**: `performance.now()` + `onPointerDown` for latency-sensitive interactions; `document.visibilitychange` handling to prevent invalid timings or runaway timers.
- **Theming & A11y**: Native `<meta name="color-scheme" content="light dark">` with inline FOUC-prevention script, native `<dialog>` confirmation modal (`showModal()`), keyboard accessibility, and explicit entertainment/non-medical disclaimers.
- **Static Hosting**: `HashRouter` + configurable `VITE_BASE_PATH` in `vite.config.ts` + GitHub Actions deployment workflow.

## 4. Milestones (All Completed)
1. **Phase 0**: Environment inspection, project-level skill installation & auditing, repo bootstrap, swarm initialization — **Done**.
2. **Phase 1**: Parallel execution of Design System & Asset Generation (`designer` + `image-generator`), Pure Game Engines & Storage (`gamelogic`), and App Shell & Localization (`frontend`) — **Done**.
3. **Phase 2**: Integration of 6 Game Screens, Statistics Dashboard, Daily Challenge, Achievements, and PNG Result Card sharing (`frontend` + `gamelogic` + `designer`) — **Done**.
4. **Phase 3**: Automated unit testing (Vitest 22/22), live browser E2E testing (Playwright Chromium 12/12 + Browser Agent), 8-viewport responsive checks, Lighthouse audit (95/100/100/92), defect resolution (`qa-devops` + `frontend` + `designer`) — **Done**.
5. **Phase 4**: Independent Gemini Neon final verification across all 20 audit dimensions, documentation completion, git commit, and final delivery report — **Done**.
