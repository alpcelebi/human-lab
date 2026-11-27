import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../src/engine/prng';
import {
  REACTION_MAX_ATTEMPTS,
  REACTION_MAX_WAIT_MS,
  REACTION_MIN_WAIT_MS,
  createReactionState,
  interruptReactionRound,
  registerReactionInput,
  startReactionRound,
  toReactionSessionMetrics,
  triggerReactionGo,
} from '../../src/engine/reactionTime';

describe('reactionTime engine', () => {
  it('generates wait intervals strictly within 1500-4500ms', () => {
    const rng = createSeededRng('reaction-wait-test');
    let state = createReactionState();
    for (let i = 0; i < 200; i += 1) {
      state = startReactionRound(state, rng);
      expect(state.phase).toBe('waiting');
      expect(state.currentWaitMs).toBeGreaterThanOrEqual(REACTION_MIN_WAIT_MS);
      expect(state.currentWaitMs).toBeLessThanOrEqual(REACTION_MAX_WAIT_MS);
    }
  });

  it('detects premature clicks without counting them as valid attempts', () => {
    const rng = createSeededRng('premature-test');
    let state = createReactionState();
    state = startReactionRound(state, rng);
    state = registerReactionInput(state, 500);

    expect(state.phase).toBe('tooEarly');
    expect(state.attempts).toHaveLength(0);
    expect(state.prematureCount).toBe(1);
    expect(state.averageMs).toBeNull();
  });

  it('completes 5 valid attempts, calculates averageMs and bestMs, and checks lower-is-better PB', () => {
    const rng = createSeededRng('reaction-5-attempts');
    const deltas = [240, 210, 250, 195, 230]; // avg = 225, best = 195
    let state = createReactionState(230);

    deltas.forEach((delta, idx) => {
      state = startReactionRound(state, rng);
      const goMs = 1000 + idx * 5000;
      state = triggerReactionGo(state, goMs);
      expect(state.phase).toBe('ready');

      state = registerReactionInput(state, goMs + delta);
      if (idx < REACTION_MAX_ATTEMPTS - 1) {
        expect(state.phase).toBe('result');
      } else {
        expect(state.phase).toBe('finished');
      }
    });

    expect(state.attempts).toEqual(deltas);
    expect(state.averageMs).toBe(225);
    expect(state.bestMs).toBe(195);
    expect(state.isNewPersonalBest).toBe(true);

    const metrics = toReactionSessionMetrics(state);
    expect(metrics.primaryMetric).toBe(225);
    expect(metrics.unit).toBe('ms');
    expect(metrics.bestMs).toBe(195);
  });

  it('does not flag new personal best when average is slower or equal', () => {
    const rng = createSeededRng('reaction-no-pb');
    let state = createReactionState(200);
    for (let i = 0; i < REACTION_MAX_ATTEMPTS; i += 1) {
      state = startReactionRound(state, rng);
      state = triggerReactionGo(state, 1000);
      state = registerReactionInput(state, 1250);
    }
    expect(state.phase).toBe('finished');
    expect(state.averageMs).toBe(250);
    expect(state.isNewPersonalBest).toBe(false);
  });

  it('handles visibility interruption cleanly', () => {
    const rng = createSeededRng('reaction-interrupt');
    let state = createReactionState();
    state = startReactionRound(state, rng);
    state = interruptReactionRound(state);
    expect(state.phase).toBe('interrupted');
    expect(state.goStartMs).toBeNull();
    expect(state.attempts).toHaveLength(0);
  });
});
