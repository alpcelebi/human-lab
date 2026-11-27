import { describe, expect, it } from 'vitest';
import {
  MATH_DURATION_MS,
  createMathSpeedState,
  finishMathSpeed,
  generateMathQuestion,
  startMathSpeed,
  submitMathAnswer,
  toMathSessionMetrics,
} from '../../src/engine/mathSpeed';
import { createSeededRng } from '../../src/engine/prng';
import type { MathDifficulty } from '../../src/types/lab';

describe('mathSpeed engine', () => {
  it('guarantees exact integer division across 600+ generated questions per difficulty', () => {
    const difficulties: MathDifficulty[] = ['easy', 'medium', 'hard'];
    const rng = createSeededRng('math-division-audit');

    for (const difficulty of difficulties) {
      let divisionCount = 0;
      for (let i = 0; i < 600; i += 1) {
        const q = generateMathQuestion(difficulty, rng);
        if (q.operator === '÷') {
          divisionCount += 1;
          expect(q.right).toBeGreaterThanOrEqual(2);
          expect(q.answer).toBeGreaterThanOrEqual(2);
          expect(Number.isInteger(q.answer)).toBe(true);
          expect(q.left % q.right).toBe(0);
          expect(q.left / q.right).toBe(q.answer);
        } else if (q.operator === '+') {
          expect(q.left + q.right).toBe(q.answer);
        } else if (q.operator === '-') {
          expect(q.left - q.right).toBe(q.answer);
          if (difficulty !== 'hard') {
            expect(q.answer).toBeGreaterThanOrEqual(0);
          }
        } else {
          expect(q.left * q.right).toBe(q.answer);
        }
      }
      expect(divisionCount).toBeGreaterThan(80);
    }
  });

  it('tracks streak, accuracy, score, and 60-second duration', () => {
    expect(MATH_DURATION_MS).toBe(60_000);
    const rng = createSeededRng('math-gameplay');
    let state = createMathSpeedState('medium');
    state = startMathSpeed(state, 'medium', rng);

    expect(state.phase).toBe('active');
    expect(state.currentQuestion).not.toBeNull();

    // 3 correct answers
    for (let i = 0; i < 3; i += 1) {
      state = submitMathAnswer(state, state.currentQuestion!.answer, rng);
    }
    expect(state.correct).toBe(3);
    expect(state.streak).toBe(3);
    expect(state.bestStreak).toBe(3);

    // 1 wrong answer resets streak
    state = submitMathAnswer(state, state.currentQuestion!.answer + 999, rng);
    expect(state.incorrect).toBe(1);
    expect(state.streak).toBe(0);
    expect(state.bestStreak).toBe(3);
    expect(state.accuracy).toBe(75);

    state = finishMathSpeed(state);
    expect(state.phase).toBe('finished');

    const metrics = toMathSessionMetrics(state);
    expect(metrics.unit).toBe('pts');
    expect(metrics.correct).toBe(3);
    expect(metrics.difficulty).toBe('medium');
  });
});
