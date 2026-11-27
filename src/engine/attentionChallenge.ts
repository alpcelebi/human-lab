import type { SessionMetrics } from '../types/lab';
import { pickOne, randomInt } from './prng';

export const ATTENTION_DURATION_MS = 45_000;

export type AttentionShape =
  | 'circle'
  | 'triangle'
  | 'square'
  | 'diamond'
  | 'hexagon'
  | 'cross';

export type AttentionDifferenceType =
  | 'shapeVariant'
  | 'rotation'
  | 'innerDot'
  | 'strokeBreak';

export interface AttentionCell {
  index: number;
  shape: AttentionShape;
  rotationDeg: number;
  hasInnerDot: boolean;
  hasStrokeBreak: boolean;
  isOdd: boolean;
}

export interface AttentionRound {
  level: number;
  gridSize: number;
  oddIndex: number;
  differenceType: AttentionDifferenceType;
  cells: AttentionCell[];
}

export type AttentionPhase = 'idle' | 'active' | 'finished';

export interface AttentionState {
  phase: AttentionPhase;
  durationMs: number;
  level: number;
  correct: number;
  incorrect: number;
  streak: number;
  bestStreak: number;
  accuracy: number;
  avgReactionMs: number;
  reactionTimesMs: number[];
  score: number;
  roundStartMs: number | null;
  currentRound: AttentionRound | null;
}

const ALL_SHAPES: readonly AttentionShape[] = [
  'circle',
  'triangle',
  'square',
  'diamond',
  'hexagon',
  'cross',
];

const ROTATABLE_SHAPES: readonly AttentionShape[] = ['triangle', 'cross'];

const DIFFERENCE_TYPES: readonly AttentionDifferenceType[] = [
  'shapeVariant',
  'rotation',
  'innerDot',
  'strokeBreak',
];

export function getAttentionGridSize(level: number): number {
  if (level >= 9) return 6;
  if (level >= 6) return 5;
  if (level >= 3) return 4;
  return 3;
}

export function generateAttentionRound(
  level: number,
  rng: () => number = Math.random,
): AttentionRound {
  const safeLevel = Math.max(1, Math.floor(level));
  const gridSize = getAttentionGridSize(safeLevel);
  const totalCells = gridSize * gridSize;
  const oddIndex = randomInt(rng, 0, totalCells - 1);
  const differenceType = pickOne(rng, DIFFERENCE_TYPES);

  const baseShape: AttentionShape =
    differenceType === 'rotation'
      ? pickOne(rng, ROTATABLE_SHAPES)
      : pickOne(rng, ALL_SHAPES);

  const baseRotation = differenceType === 'rotation' ? 0 : pickOne(rng, [0, 90, 180, 270]);
  const baseInnerDot = differenceType === 'innerDot' ? rng() < 0.5 : false;
  const baseStrokeBreak = differenceType === 'strokeBreak' ? false : false;

  const altShapePool = ALL_SHAPES.filter((shape) => shape !== baseShape);
  const oddShape =
    differenceType === 'shapeVariant' ? pickOne(rng, altShapePool) : baseShape;

  const oddRotation =
    differenceType === 'rotation'
      ? baseShape === 'cross'
        ? 45
        : 180
      : baseRotation;

  const oddInnerDot =
    differenceType === 'innerDot' ? !baseInnerDot : baseInnerDot;

  const oddStrokeBreak =
    differenceType === 'strokeBreak' ? true : baseStrokeBreak;

  const cells: AttentionCell[] = Array.from(
    { length: totalCells },
    (_, index) => {
      const isOdd = index === oddIndex;
      return {
        index,
        shape: isOdd ? oddShape : baseShape,
        rotationDeg: isOdd ? oddRotation : baseRotation,
        hasInnerDot: isOdd ? oddInnerDot : baseInnerDot,
        hasStrokeBreak: isOdd ? oddStrokeBreak : baseStrokeBreak,
        isOdd,
      };
    },
  );

  return {
    level: safeLevel,
    gridSize,
    oddIndex,
    differenceType,
    cells,
  };
}

function computeAccuracy(correct: number, incorrect: number): number {
  const total = correct + incorrect;
  if (total === 0) return 100;
  return Math.round((correct / total) * 100);
}

export function createAttentionState(): AttentionState {
  return {
    phase: 'idle',
    durationMs: ATTENTION_DURATION_MS,
    level: 1,
    correct: 0,
    incorrect: 0,
    streak: 0,
    bestStreak: 0,
    accuracy: 100,
    avgReactionMs: 0,
    reactionTimesMs: [],
    score: 0,
    roundStartMs: null,
    currentRound: null,
  };
}

export function startAttentionChallenge(
  _state: AttentionState,
  nowMs: number,
  rng: () => number = Math.random,
): AttentionState {
  return {
    ...createAttentionState(),
    phase: 'active',
    roundStartMs: nowMs,
    currentRound: generateAttentionRound(1, rng),
  };
}

export function submitAttentionChoice(
  state: AttentionState,
  cellIndex: number,
  nowMs: number,
  rng: () => number = Math.random,
): AttentionState {
  if (state.phase !== 'active' || !state.currentRound) {
    return state;
  }

  const isCorrect = cellIndex === state.currentRound.oddIndex;
  const reactionMs =
    state.roundStartMs !== null
      ? Math.max(1, Math.round(nowMs - state.roundStartMs))
      : 0;

  if (isCorrect) {
    const correct = state.correct + 1;
    const streak = state.streak + 1;
    const bestStreak = Math.max(state.bestStreak, streak);
    const level = state.level + 1;
    const reactionTimesMs =
      reactionMs > 0 ? [...state.reactionTimesMs, reactionMs] : state.reactionTimesMs;
    const avgReactionMs =
      reactionTimesMs.length > 0
        ? Math.round(
            reactionTimesMs.reduce((sum, ms) => sum + ms, 0) /
              reactionTimesMs.length,
          )
        : 0;
    const speedBonus = reactionMs > 0 && reactionMs < 2000 ? Math.round((2000 - reactionMs) / 40) : 0;
    const score = state.score + 100 + streak * 15 + speedBonus;

    return {
      ...state,
      level,
      correct,
      streak,
      bestStreak,
      accuracy: computeAccuracy(correct, state.incorrect),
      reactionTimesMs,
      avgReactionMs,
      score,
      roundStartMs: nowMs,
      currentRound: generateAttentionRound(level, rng),
    };
  }

  const incorrect = state.incorrect + 1;
  return {
    ...state,
    incorrect,
    streak: 0,
    accuracy: computeAccuracy(state.correct, incorrect),
    score: Math.max(0, state.score - 35),
  };
}

export function finishAttentionChallenge(
  state: AttentionState,
): AttentionState {
  if (state.phase === 'finished') {
    return state;
  }
  return {
    ...state,
    phase: 'finished',
  };
}

export function toAttentionSessionMetrics(
  state: AttentionState,
): SessionMetrics {
  return {
    primaryMetric: state.score,
    unit: 'pts',
    score: state.score,
    correct: state.correct,
    incorrect: state.incorrect,
    accuracy: state.accuracy,
    averageMs: state.avgReactionMs,
    streak: state.bestStreak,
    highestLevel: state.level,
  };
}
