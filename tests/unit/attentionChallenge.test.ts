import { describe, expect, it } from 'vitest';
import {
  ATTENTION_DURATION_MS,
  createAttentionState,
  finishAttentionChallenge,
  generateAttentionRound,
  getAttentionGridSize,
  startAttentionChallenge,
  submitAttentionChoice,
  toAttentionSessionMetrics,
} from '../../src/engine/attentionChallenge';
import { createSeededRng } from '../../src/engine/prng';

describe('attentionChallenge engine', () => {
  it('uses a 45-second timer and progresses grid from 3x3 to 6x6', () => {
    expect(ATTENTION_DURATION_MS).toBe(45_000);
    expect(getAttentionGridSize(1)).toBe(3);
    expect(getAttentionGridSize(3)).toBe(4);
    expect(getAttentionGridSize(6)).toBe(5);
    expect(getAttentionGridSize(9)).toBe(6);
  });

  it('generates exactly 1 structurally different odd cell without relying on color', () => {
    const rng = createSeededRng('attention-geometry');
    for (let level = 1; level <= 200; level += 1) {
      const round = generateAttentionRound(level, rng);
      const oddCells = round.cells.filter((cell) => cell.isOdd);
      const baseCells = round.cells.filter((cell) => !cell.isOdd);

      expect(oddCells).toHaveLength(1);
      expect(baseCells.length).toBe(round.gridSize * round.gridSize - 1);

      const odd = oddCells[0];
      const base = baseCells[0];
      const hasStructuralDifference =
        odd.shape !== base.shape ||
        odd.rotationDeg !== base.rotationDeg ||
        odd.hasInnerDot !== base.hasInnerDot ||
        odd.hasStrokeBreak !== base.hasStrokeBreak;

      expect(hasStructuralDifference).toBe(true);
    }
  });

  it('tracks correct, incorrect, accuracy, avgReactionMs, and score', () => {
    const rng = createSeededRng('attention-flow');
    let state = createAttentionState();
    let now = 2000;
    state = startAttentionChallenge(state, now, rng);

    expect(state.phase).toBe('active');
    expect(state.currentRound).not.toBeNull();

    // 2 correct answers
    for (let i = 0; i < 2; i += 1) {
      now += 600;
      const oddIdx = state.currentRound!.oddIndex;
      state = submitAttentionChoice(state, oddIdx, now, rng);
    }

    // 1 incorrect answer
    const wrongIdx = (state.currentRound!.oddIndex + 1) % state.currentRound!.cells.length;
    now += 400;
    state = submitAttentionChoice(state, wrongIdx, now, rng);

    state = finishAttentionChallenge(state);
    expect(state.phase).toBe('finished');
    expect(state.correct).toBe(2);
    expect(state.incorrect).toBe(1);
    expect(state.accuracy).toBe(67);
    expect(state.avgReactionMs).toBe(600);
    expect(state.score).toBeGreaterThan(0);

    const metrics = toAttentionSessionMetrics(state);
    expect(metrics.unit).toBe('pts');
    expect(metrics.correct).toBe(2);
  });
});
