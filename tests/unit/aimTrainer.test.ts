import { describe, expect, it } from 'vitest';
import {
  AIM_TOTAL_TARGETS,
  createAimTrainerState,
  generateAimTarget,
  interruptAimTrainer,
  registerAimHit,
  registerAimMiss,
  startAimTrainer,
  toAimTrainerSessionMetrics,
} from '../../src/engine/aimTrainer';
import { createSeededRng } from '../../src/engine/prng';

describe('aimTrainer engine', () => {
  it('clamps all generated coordinates strictly within padding + radius bounds', () => {
    const rng = createSeededRng('aim-bounds-check');
    const viewports = [
      { width: 300, height: 240, padding: 12, radius: 20 },
      { width: 640, height: 420, padding: 16, radius: 24 },
      { width: 1024, height: 600, padding: 20, radius: 26 },
    ];

    for (const bounds of viewports) {
      let prev = null;
      for (let i = 0; i < 200; i += 1) {
        const pt = generateAimTarget(bounds, prev, rng);
        expect(pt.x).toBeGreaterThanOrEqual(bounds.padding + bounds.radius);
        expect(pt.x).toBeLessThanOrEqual(
          bounds.width - bounds.padding - bounds.radius,
        );
        expect(pt.y).toBeGreaterThanOrEqual(bounds.padding + bounds.radius);
        expect(pt.y).toBeLessThanOrEqual(
          bounds.height - bounds.padding - bounds.radius,
        );
        prev = pt;
      }
    }
  });

  it('completes after 30 hits and tracks misses, averageMs, totalTimeMs, and accuracy', () => {
    const rng = createSeededRng('aim-session');
    const bounds = { width: 640, height: 420, padding: 16, radius: 24 };
    let state = createAimTrainerState(bounds);
    let now = 1000;
    state = startAimTrainer(state, now, bounds, rng);

    expect(state.phase).toBe('active');
    expect(state.currentTarget).not.toBeNull();

    // Register 6 misses
    for (let m = 0; m < 6; m += 1) {
      state = registerAimMiss(state);
    }

    for (let i = 0; i < AIM_TOTAL_TARGETS; i += 1) {
      now += 350;
      state = registerAimHit(state, now, bounds, rng);
    }

    expect(state.phase).toBe('finished');
    expect(state.hits).toBe(30);
    expect(state.misses).toBe(6);
    expect(state.totalTimeMs).toBe(30 * 350);
    expect(state.averageMs).toBe(350);
    expect(state.accuracy).toBe(Math.round((30 / 36) * 100));
    expect(state.currentTarget).toBeNull();

    const metrics = toAimTrainerSessionMetrics(state);
    expect(metrics.primaryMetric).toBe(350);
    expect(metrics.unit).toBe('ms');
    expect(metrics.hits).toBe(30);
  });

  it('marks session interrupted cleanly when visibility changes', () => {
    const rng = createSeededRng('aim-interrupt');
    let state = createAimTrainerState();
    state = startAimTrainer(state, 500, undefined, rng);
    state = interruptAimTrainer(state);
    expect(state.phase).toBe('interrupted');
  });
});
