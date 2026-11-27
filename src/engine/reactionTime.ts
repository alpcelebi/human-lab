import type { SessionMetrics } from '../types/lab';
import { randomInt } from './prng';

export const REACTION_MAX_ATTEMPTS = 5;
export const REACTION_MIN_WAIT_MS = 1500;
export const REACTION_MAX_WAIT_MS = 4500;

export type ReactionPhase =
  | 'idle'
  | 'waiting'
  | 'ready'
  | 'tooEarly'
  | 'interrupted'
  | 'result'
  | 'finished';

export interface ReactionState {
  phase: ReactionPhase;
  attempts: number[];
  maxAttempts: number;
  currentWaitMs: number;
  goStartMs: number | null;
  lastAttemptMs: number | null;
  averageMs: number | null;
  bestMs: number | null;
  score: number;
  prematureCount: number;
  personalBestMs: number | null;
  isNewPersonalBest: boolean;
}

function computeSummary(attempts: readonly number[]): {
  averageMs: number | null;
  bestMs: number | null;
  score: number;
} {
  if (attempts.length === 0) {
    return { averageMs: null, bestMs: null, score: 0 };
  }
  const sum = attempts.reduce((acc, value) => acc + value, 0);
  const averageMs = Math.round(sum / attempts.length);
  const bestMs = Math.min(...attempts);
  const score = Math.max(0, Math.round(1000 - averageMs));
  return { averageMs, bestMs, score };
}

export function createReactionState(
  personalBestMs: number | null = null,
): ReactionState {
  return {
    phase: 'idle',
    attempts: [],
    maxAttempts: REACTION_MAX_ATTEMPTS,
    currentWaitMs: 0,
    goStartMs: null,
    lastAttemptMs: null,
    averageMs: null,
    bestMs: null,
    score: 0,
    prematureCount: 0,
    personalBestMs,
    isNewPersonalBest: false,
  };
}

export function startReactionRound(
  state: ReactionState,
  rng: () => number = Math.random,
): ReactionState {
  if (state.phase === 'finished') {
    return state;
  }
  const waitMs = randomInt(rng, REACTION_MIN_WAIT_MS, REACTION_MAX_WAIT_MS);
  return {
    ...state,
    phase: 'waiting',
    currentWaitMs: waitMs,
    goStartMs: null,
    lastAttemptMs: null,
  };
}

export function triggerReactionGo(
  state: ReactionState,
  goStartMs: number,
): ReactionState {
  if (state.phase !== 'waiting') {
    return state;
  }
  return {
    ...state,
    phase: 'ready',
    goStartMs,
  };
}

export function registerReactionInput(
  state: ReactionState,
  hitMs: number,
): ReactionState {
  if (state.phase === 'waiting') {
    return {
      ...state,
      phase: 'tooEarly',
      goStartMs: null,
      lastAttemptMs: null,
      prematureCount: state.prematureCount + 1,
    };
  }

  if (state.phase !== 'ready' || state.goStartMs === null) {
    return state;
  }

  const deltaMs = Math.max(1, Math.round(hitMs - state.goStartMs));
  const attempts = [...state.attempts, deltaMs];
  const { averageMs, bestMs, score } = computeSummary(attempts);
  const completed = attempts.length >= state.maxAttempts;
  const isNewPersonalBest =
    completed &&
    averageMs !== null &&
    (state.personalBestMs === null || averageMs < state.personalBestMs);

  return {
    ...state,
    phase: completed ? 'finished' : 'result',
    attempts,
    goStartMs: null,
    lastAttemptMs: deltaMs,
    averageMs,
    bestMs,
    score,
    isNewPersonalBest,
  };
}

export function interruptReactionRound(state: ReactionState): ReactionState {
  if (state.phase !== 'waiting' && state.phase !== 'ready') {
    return state;
  }
  return {
    ...state,
    phase: 'interrupted',
    goStartMs: null,
    lastAttemptMs: null,
  };
}

export function toReactionSessionMetrics(state: ReactionState): SessionMetrics {
  const averageMs = state.averageMs ?? 0;
  const bestMs = state.bestMs ?? 0;
  return {
    primaryMetric: averageMs,
    unit: 'ms',
    score: state.score,
    averageMs,
    bestMs,
    attempts: [...state.attempts],
    mistakes: state.prematureCount,
  };
}
