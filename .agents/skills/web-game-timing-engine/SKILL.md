---
name: web-game-timing-engine
description: Standards for building deterministic, high-resolution, React-Native-portable TypeScript game engines and LocalStorage persistence for Human Lab.
---

# Web Game Timing & Algorithm Engine

## 1. Platform Independence (Future React Native Readiness)
- Modules under `src/engine/*` and `src/types/*` MUST NOT import `react`, `react-dom`, `window`, `document`, or CSS.
- Accept timestamps (`nowMs: number`) and arena dimensions (`width: number`, `height: number`) as explicit parameters so engines run identically in Node/Vitest, browser React, and future React Native runtimes.

## 2. High-Resolution Timing & Visibility Rules
- In browser UI wrappers (`src/games/*`), ALWAYS sample timestamps using `performance.now()` on `onPointerDown` or `keydown` — NEVER `onClick` (which includes release latency) and NEVER `setInterval` tick counters for reaction/acquisition timing.
- Handle `document.visibilitychange` (`document.hidden === true`):
  - Reaction Time: cancel pending wait timeout and mark attempt interrupted so switching tabs cannot create fake fast or stale timings.
  - Timed games (Aim Trainer, Attention, Math Speed, Color Challenge): pause active countdown or abort cleanly with zero timer leaks.
- Always clean up `setTimeout`, `setInterval`, `requestAnimationFrame`, and window listeners on React effect cleanup / unmount.

## 3. Deterministic Seeding & Fairness
- Daily Challenges use FNV-1a string hash of local `YYYY-MM-DD` feeding a Mulberry32 PRNG (`src/engine/prng.ts`) with zero backend.
- Math Speed division questions MUST generate `divisor * quotient = dividend` so every division result is an exact integer (`divisor >= 2`, `quotient >= 2`).
- Aim Trainer target placement MUST clamp coordinates inside `[padding + radius, dimension - padding - radius]` and enforce minimum separation from the previous target.

## 4. Storage Integrity
- Version LocalStorage under `human_lab_v1` behind a clean `StorageAdapter` interface.
- Wrap all `localStorage` reads/writes in `try/catch`, validate parsed JSON shapes, discard corrupted fields safely, and NEVER fabricate historical records or fake leaderboards.

## 5. Testing Standards
- Every game engine and storage module must have deterministic Vitest unit tests under `tests/unit/`, including 500+ randomized math question assertions, boundary checks, 3-life termination checks, and corrupted JSON recovery tests.
