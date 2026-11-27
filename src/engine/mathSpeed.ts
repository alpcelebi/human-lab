import type {
  MathDifficulty,
  MathOperator,
  SessionMetrics,
} from '../types/lab';
import { pickOne, randomInt } from './prng';

export const MATH_DURATION_MS = 60_000;

export interface MathQuestion {
  left: number;
  right: number;
  operator: MathOperator;
  answer: number;
  prompt: string;
}

export type MathPhase = 'idle' | 'active' | 'finished';

export interface MathSpeedState {
  phase: MathPhase;
  difficulty: MathDifficulty;
  durationMs: number;
  currentQuestion: MathQuestion | null;
  correct: number;
  incorrect: number;
  streak: number;
  bestStreak: number;
  accuracy: number;
  score: number;
}

const OPERATORS: readonly MathOperator[] = ['+', '-', '×', '÷'];

const DIFFICULTY_RANGES: Record<
  MathDifficulty,
  {
    addSubMin: number;
    addSubMax: number;
    mulMin: number;
    mulMax: number;
    divMin: number;
    divMax: number;
    quotientMin: number;
    quotientMax: number;
    allowNegativeSub: boolean;
    pointsPerCorrect: number;
  }
> = {
  easy: {
    addSubMin: 2,
    addSubMax: 20,
    mulMin: 2,
    mulMax: 9,
    divMin: 2,
    divMax: 9,
    quotientMin: 2,
    quotientMax: 9,
    allowNegativeSub: false,
    pointsPerCorrect: 100,
  },
  medium: {
    addSubMin: 10,
    addSubMax: 75,
    mulMin: 3,
    mulMax: 14,
    divMin: 2,
    divMax: 12,
    quotientMin: 2,
    quotientMax: 15,
    allowNegativeSub: false,
    pointsPerCorrect: 140,
  },
  hard: {
    addSubMin: 15,
    addSubMax: 199,
    mulMin: 6,
    mulMax: 24,
    divMin: 3,
    divMax: 16,
    quotientMin: 3,
    quotientMax: 20,
    allowNegativeSub: true,
    pointsPerCorrect: 180,
  },
};

export function generateMathQuestion(
  difficulty: MathDifficulty,
  rng: () => number = Math.random,
): MathQuestion {
  const config = DIFFICULTY_RANGES[difficulty];
  const operator = pickOne(rng, OPERATORS);

  if (operator === '+') {
    const left = randomInt(rng, config.addSubMin, config.addSubMax);
    const right = randomInt(rng, config.addSubMin, config.addSubMax);
    return {
      left,
      right,
      operator,
      answer: left + right,
      prompt: `${left} + ${right}`,
    };
  }

  if (operator === '-') {
    const a = randomInt(rng, config.addSubMin, config.addSubMax);
    const b = randomInt(rng, config.addSubMin, config.addSubMax);
    const left = config.allowNegativeSub ? a : Math.max(a, b);
    const right = config.allowNegativeSub ? b : Math.min(a, b);
    return {
      left,
      right,
      operator,
      answer: left - right,
      prompt: `${left} - ${right}`,
    };
  }

  if (operator === '×') {
    const left = randomInt(rng, config.mulMin, config.mulMax);
    const right = randomInt(rng, config.mulMin, config.mulMax);
    return {
      left,
      right,
      operator,
      answer: left * right,
      prompt: `${left} × ${right}`,
    };
  }

  // Exact integer division: dividend = divisor * quotient
  const divisor = Math.max(2, randomInt(rng, config.divMin, config.divMax));
  const quotient = Math.max(
    2,
    randomInt(rng, config.quotientMin, config.quotientMax),
  );
  const dividend = divisor * quotient;
  return {
    left: dividend,
    right: divisor,
    operator: '÷',
    answer: quotient,
    prompt: `${dividend} ÷ ${divisor}`,
  };
}

function computeAccuracy(correct: number, incorrect: number): number {
  const total = correct + incorrect;
  if (total === 0) return 100;
  return Math.round((correct / total) * 100);
}

export function createMathSpeedState(
  difficulty: MathDifficulty = 'medium',
): MathSpeedState {
  return {
    phase: 'idle',
    difficulty,
    durationMs: MATH_DURATION_MS,
    currentQuestion: null,
    correct: 0,
    incorrect: 0,
    streak: 0,
    bestStreak: 0,
    accuracy: 100,
    score: 0,
  };
}

export function startMathSpeed(
  state: MathSpeedState,
  difficulty: MathDifficulty = state.difficulty,
  rng: () => number = Math.random,
): MathSpeedState {
  return {
    ...createMathSpeedState(difficulty),
    phase: 'active',
    currentQuestion: generateMathQuestion(difficulty, rng),
  };
}

export function submitMathAnswer(
  state: MathSpeedState,
  rawAnswer: number | string,
  rng: () => number = Math.random,
): MathSpeedState {
  if (state.phase !== 'active' || !state.currentQuestion) {
    return state;
  }

  const parsed =
    typeof rawAnswer === 'number'
      ? rawAnswer
      : Number(rawAnswer.trim());

  if (!Number.isFinite(parsed) || (typeof rawAnswer === 'string' && rawAnswer.trim() === '')) {
    return state;
  }

  const isCorrect = parsed === state.currentQuestion.answer;
  const basePoints = DIFFICULTY_RANGES[state.difficulty].pointsPerCorrect;

  if (isCorrect) {
    const correct = state.correct + 1;
    const streak = state.streak + 1;
    const bestStreak = Math.max(state.bestStreak, streak);
    const score = state.score + basePoints + Math.min(streak * 15, 150);

    return {
      ...state,
      correct,
      streak,
      bestStreak,
      accuracy: computeAccuracy(correct, state.incorrect),
      score,
      currentQuestion: generateMathQuestion(state.difficulty, rng),
    };
  }

  const incorrect = state.incorrect + 1;
  return {
    ...state,
    incorrect,
    streak: 0,
    accuracy: computeAccuracy(state.correct, incorrect),
    score: Math.max(0, state.score - 40),
    currentQuestion: generateMathQuestion(state.difficulty, rng),
  };
}

export function finishMathSpeed(state: MathSpeedState): MathSpeedState {
  if (state.phase === 'finished') {
    return state;
  }
  return {
    ...state,
    phase: 'finished',
  };
}

export function toMathSessionMetrics(state: MathSpeedState): SessionMetrics {
  return {
    primaryMetric: state.score,
    unit: 'pts',
    score: state.score,
    correct: state.correct,
    incorrect: state.incorrect,
    accuracy: state.accuracy,
    streak: state.bestStreak,
    difficulty: state.difficulty,
  };
}
