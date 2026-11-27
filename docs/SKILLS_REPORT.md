# Human Lab — Skills Discovery, Installation & Usage Report

- **Project**: Human Lab (`Agents Lab` series by Alperen.codes)
- **Audit Date**: `2026-11-28`

---

## 1. Skill Discovery Summary

Before implementation, Antigravity's pre-installed skills and Marketplace catalog were inspected (`search_marketplace` returned 0 matching web-dev entries in the local catalog). Three audited open-source skills from Anthropic and Vercel Labs (`github.com/anthropics/skills` and `github.com/vercel-labs/agent-skills`) were reviewed for license and safety (pure Markdown + `LICENSE.txt` / `command.md`, zero executable install scripts) and installed at project scope under `.agents/skills/`. Two custom project-level Markdown skills were authored to cover high-resolution Web game timing and Playwright/GitHub Pages QA.

---

## 2. Skill Inventory & Verified Usage

| Skill Name | Source URL | Installation Location | Purpose | Assigned Agent(s) | Compatibility | Actual Verified Usage During Development |
|---|---|---|---|---|---|---|
| `frontend-design` | https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md (Apache-2.0) | `human-lab/.agents/skills/frontend-design/SKILL.md` | Intentional non-generic visual identity, deliberate typography, avoiding AI clichés | `designer` | Compatible (Markdown skill) | Read by `designer`; shaped precision telemetry aesthetic, hairline structural cards, Space Grotesk + Plus Jakarta Sans + JetBrains Mono scale, and removal of decorative noise (`DESIGN_REPORT.md`). |
| `vercel-react-best-practices` | https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/SKILL.md (MIT) | `human-lab/.agents/skills/vercel-react-best-practices/SKILL.md` | React bundle size, lazy loading, and re-render optimization | `frontend` | Compatible (Markdown skill) | Read by `frontend`; applied `React.lazy` route splitting (`ChallengePage`, `StatsPage`), direct icon imports, and removal of `framer-motion` from `HomePage.tsx` (reducing main chunk from `458.57 kB` to `334.56 kB`). |
| `web-design-guidelines` | https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md (MIT) | `human-lab/.agents/skills/web-design-guidelines/SKILL.md` | UI accessibility, semantic HTML, focus, and interface review checklist | `designer`, `qa-devops` | Compatible (Markdown skill + `references/command.md`) | Read by `designer` & `qa-devops`; surfaced WCAG AA contrast gaps on solid buttons (`#19`) and duplicate `<h1>` in `ConfirmDialog` (`#17`). |
| `web-game-timing-engine` *(Custom)* | Project-authored | `human-lab/.agents/skills/web-game-timing-engine/SKILL.md` | Pure DOM-free TS engines, `performance.now()` + `onPointerDown`, `visibilitychange`, integer division, storage sanitization | `gamelogic` | Compatible (Markdown skill) | Read by `gamelogic`; enforced zero React/DOM imports in `src/engine/*` & `src/types/*`, `dividend = divisor * quotient`, `human_lab_v1` sanitization, and 22 Vitest unit tests. |
| `playwright-github-pages-qa` *(Custom)* | Project-authored | `human-lab/.agents/skills/playwright-github-pages-qa/SKILL.md` | 8-viewport responsive overflow tests, GitHub Pages `VITE_BASE_PATH` + `HashRouter` checks, Lighthouse measurement | `qa-devops` | Compatible (Markdown skill) | Read by `qa-devops`; guided `deploy.yml`, `human-lab.spec.ts` across all 8 viewports (`320`–`1920px`), `VITE_BASE_PATH=/human-lab/` verification, and Lighthouse `npx lighthouse` audit. |
| `modern-web-guidance` *(Built-in)* | Pre-installed Antigravity plugin (`modern-web-guidance-plugin`) | `~/.gemini/config/plugins/modern-web-guidance-plugin/skills/modern-web-guidance/SKILL.md` | Native `<meta name="color-scheme">` dark mode, `<dialog>` modal, `@media (prefers-reduced-motion)`, accessibility | `coordinator`, `designer`, `frontend`, `qa-devops` | Compatible (CLI `npx modern-web-guidance@latest` retrieved 4 guides) | Retrieved `dark-mode-toggle`, `dialog`, `motion`, `accessibility` in Phase 0; implemented `<meta name="color-scheme">` + FOUC inline script, native `<dialog>` with `showModal()` + `overscroll-behavior: contain`, `:focus-visible`, and opt-in reduced motion. |
| `native_swarm`, `swarm_pane`, `swarm_monitor` *(Built-in)* | Pre-installed Antigravity builtin | `~/.gemini/antigravity/builtin/skills/` | Swarm orchestration, Swarm UI Overview (`plan.json`), stall monitoring | `coordinator`, `monitor` | Compatible | Orchestrated board `#1`–`#31` and Swarm UI plan (`plan.json`). |
