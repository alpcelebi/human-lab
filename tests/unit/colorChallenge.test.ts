import { describe, expect, it } from 'vitest';
import {
  COLOR_DURATION_MS,
  COLOR_INITIAL_DELTA,
  COLOR_MAX_LIVES,
  COLOR_MIN_DELTA,
  createColorChallengeState,
  finishColorChallenge,
  getColorDeltaForLevel,
  getColorGridSize,
  selectColorTile,
  startColorChallenge,
  toColorSessionMetrics,
} from '../../src/engine/colorChallenge';
import { createSeededRng } from '../../src/engine/prng';

describe('colorChallenge engine', () => {
  it('progresses grid 2x2 -> 6x6 and shrinks HSL delta from 18 down to 2.5', () => {
    expect(COLOR_DURATION_MS).toBe(60_000);
    expect(getColorGridSize(1)).toBe(2);
    expect(getColorGridSize(3)).toBe(3);
    expect(getColorGridSize(6)).toBe(4);
    expect(getColorGridSize(10)).toBe(5);
    expect(getColorGridSize(14)).toBe(6);

    expect(getColorDeltaForLevel(1)).toBe(COLOR_INITIAL_DELTA);
    expect(getColorDeltaForLevel(10)).toBeLessThan(COLOR_INITIAL_DELTA);
    expect(getColorDeltaForLevel(25)).toBe(COLOR_MIN_DELTA);
  });

  it('advances on correct picks and terminates on 3 mistakes', () => {
    const rng = createSeededRng('color-flow');
    let state = createColorChallengeState();
    state = startColorChallenge(state, rng);

    expect(state.phase).toBe('active');
    expect(state.lives).toBe(COLOR_MAX_LIVES);

    // Clear 3 levels
    for (let i = 0; i < 3; i += 1) {
      state = selectColorTile(state, state.currentRound!.oddIndex, rng);
    }
    expect(state.completedLevels).toBe(3);
    expect(state.smallestDelta).toBeLessThan(COLOR_INITIAL_DELTA);

    // Lose 3 lives
    for (let m = 0; m < 3; m += 1) {
      const round = state.currentRound!;
      const wrongIdx = (round.oddIndex + 1) % (round.gridSize * round.gridSize);
      state = selectColorTile(state, wrongIdx, rng);
    }

    expect(state.lives).toBe(0);
    expect(state.mistakes).toBe(3);
    expect(state.phase).toBe('finished');
    expect(state.accuracy).toBe(50);

    const metrics = toColorSessionMetrics(state);
    expect(metrics.completedLevels).toBe(3);
    expect(metrics.unit).toBe('lvl');
  });

  it('supports timer expiration cleanly', () => {
    const rng = createSeededRng('color-timeout');
    let state = createColorChallengeState();
    state = startColorChallenge(state, rng);
    state = finishColorChallenge(state);
    expect(state.phase).toBe('finished');
  });
});
