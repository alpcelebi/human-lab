import type { SessionMetrics } from '../types/lab';
import { pickOne, randomInt } from './prng';

export const COLOR_DURATION_MS = 60_000;
export const COLOR_MAX_LIVES = 3;
export const COLOR_INITIAL_DELTA = 18;
export const COLOR_MIN_DELTA = 2.5;

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export type ColorChannel = 'l' | 's' | 'h';

export interface ColorRound {
  level: number;
  gridSize: number;
  oddIndex: number;
  delta: number;
  channel: ColorChannel;
  baseColor: HslColor;
  oddColor: HslColor;
  baseCss: string;
  oddCss: string;
}

export type ColorPhase = 'idle' | 'active' | 'finished';

export interface ColorChallengeState {
  phase: ColorPhase;
  durationMs: number;
  level: number;
  completedLevels: number;
  lives: number;
  maxLives: number;
  mistakes: number;
  correct: number;
  accuracy: number;
  smallestDelta: number;
  score: number;
  currentRound: ColorRound | null;
}

export function formatHsl(color: HslColor): string {
  const h = ((color.h % 360) + 360) % 360;
  const s = Math.round(color.s * 10) / 10;
  const l = Math.round(color.l * 10) / 10;
  return `hsl(${h.toFixed(1)}, ${s.toFixed(1)}%, ${l.toFixed(1)}%)`;
}

export function getColorGridSize(level: number): number {
  if (level >= 14) return 6;
  if (level >= 10) return 5;
  if (level >= 6) return 4;
  if (level >= 3) return 3;
  return 2;
}

export function getColorDeltaForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  const raw = COLOR_INITIAL_DELTA - (safeLevel - 1) * 1.1;
  return Math.max(COLOR_MIN_DELTA, Math.round(raw * 100) / 100);
}

export function generateColorRound(
  level: number,
  rng: () => number = Math.random,
): ColorRound {
  const safeLevel = Math.max(1, Math.floor(level));
  const gridSize = getColorGridSize(safeLevel);
  const totalTiles = gridSize * gridSize;
  const oddIndex = randomInt(rng, 0, totalTiles - 1);
  const delta = getColorDeltaForLevel(safeLevel);
  const channel: ColorChannel = pickOne(rng, ['l', 'l', 's', 'h']);

  const baseColor: HslColor = {
    h: randomInt(rng, 0, 359),
    s: randomInt(rng, 45, 80),
    l: randomInt(rng, 38, 62),
  };

  const oddColor: HslColor = { ...baseColor };

  if (channel === 'l') {
    const canAdd = baseColor.l + delta <= 82;
    const canSub = baseColor.l - delta >= 20;
    const sign = canAdd && canSub ? (rng() < 0.5 ? 1 : -1) : canAdd ? 1 : -1;
    oddColor.l = Math.round((baseColor.l + sign * delta) * 100) / 100;
  } else if (channel === 's') {
    const canAdd = baseColor.s + delta <= 96;
    const canSub = baseColor.s - delta >= 22;
    const sign = canAdd && canSub ? (rng() < 0.5 ? 1 : -1) : canAdd ? 1 : -1;
    oddColor.s = Math.round((baseColor.s + sign * delta) * 100) / 100;
  } else {
    const sign = rng() < 0.5 ? 1 : -1;
    const hueDelta = Math.max(delta * 1.4, delta);
    oddColor.h = (((baseColor.h + sign * hueDelta) % 360) + 360) % 360;
  }

  return {
    level: safeLevel,
    gridSize,
    oddIndex,
    delta,
    channel,
    baseColor,
    oddColor,
    baseCss: formatHsl(baseColor),
    oddCss: formatHsl(oddColor),
  };
}

function computeAccuracy(correct: number, mistakes: number): number {
  const total = correct + mistakes;
  if (total === 0) return 100;
  return Math.round((correct / total) * 100);
}

export function createColorChallengeState(): ColorChallengeState {
  return {
    phase: 'idle',
    durationMs: COLOR_DURATION_MS,
    level: 1,
    completedLevels: 0,
    lives: COLOR_MAX_LIVES,
    maxLives: COLOR_MAX_LIVES,
    mistakes: 0,
    correct: 0,
    accuracy: 100,
    smallestDelta: COLOR_INITIAL_DELTA,
    score: 0,
    currentRound: null,
  };
}

export function startColorChallenge(
  _state: ColorChallengeState,
  rng: () => number = Math.random,
): ColorChallengeState {
  const firstRound = generateColorRound(1, rng);
  return {
    ...createColorChallengeState(),
    phase: 'active',
    smallestDelta: firstRound.delta,
    currentRound: firstRound,
  };
}

export function selectColorTile(
  state: ColorChallengeState,
  tileIndex: number,
  rng: () => number = Math.random,
): ColorChallengeState {
  if (state.phase !== 'active' || !state.currentRound) {
    return state;
  }

  const isCorrect = tileIndex === state.currentRound.oddIndex;

  if (isCorrect) {
    const completedLevels = state.completedLevels + 1;
    const correct = state.correct + 1;
    const nextLevel = state.level + 1;
    const smallestDelta = Math.min(
      state.smallestDelta,
      state.currentRound.delta,
    );
    const nextRound = generateColorRound(nextLevel, rng);
    const score = state.score + 100 + Math.round((20 - state.currentRound.delta) * 12);

    return {
      ...state,
      level: nextLevel,
      completedLevels,
      correct,
      accuracy: computeAccuracy(correct, state.mistakes),
      smallestDelta,
      score,
      currentRound: nextRound,
    };
  }

  const lives = Math.max(0, state.lives - 1);
  const mistakes = state.mistakes + 1;
  return {
    ...state,
    phase: lives <= 0 ? 'finished' : 'active',
    lives,
    mistakes,
    accuracy: computeAccuracy(state.correct, mistakes),
    score: Math.max(0, state.score - 40),
  };
}

export function finishColorChallenge(
  state: ColorChallengeState,
): ColorChallengeState {
  if (state.phase === 'finished') {
    return state;
  }
  return {
    ...state,
    phase: 'finished',
  };
}

export function toColorSessionMetrics(
  state: ColorChallengeState,
): SessionMetrics {
  return {
    primaryMetric: state.completedLevels,
    unit: 'lvl',
    score: state.score,
    completedLevels: state.completedLevels,
    highestLevel: state.completedLevels,
    mistakes: state.mistakes,
    accuracy: state.accuracy,
    smallestDelta: state.smallestDelta,
  };
}
