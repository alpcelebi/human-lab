import type { SessionMetrics } from '../types/lab';
import { shuffle } from './prng';

export const VISUAL_MEMORY_MAX_LIVES = 3;
export const VISUAL_MEMORY_INITIAL_PREVIEW_MS = 1400;
export const VISUAL_MEMORY_MIN_PREVIEW_MS = 900;

export type VisualMemoryPhase =
  | 'idle'
  | 'preview'
  | 'recall'
  | 'levelComplete'
  | 'finished';

export interface VisualMemoryLevelConfig {
  level: number;
  gridSize: number;
  totalTiles: number;
  targetCount: number;
  previewMs: number;
}

export interface VisualMemoryState {
  phase: VisualMemoryPhase;
  level: number;
  highestLevel: number;
  lives: number;
  maxLives: number;
  gridSize: number;
  previewMs: number;
  targets: number[];
  foundTiles: number[];
  wrongTiles: number[];
  mistakes: number;
  correctSelections: number;
  totalSelections: number;
  accuracy: number;
  score: number;
}

export function getMemoryLevelConfig(level: number): VisualMemoryLevelConfig {
  const safeLevel = Math.max(1, Math.floor(level));
  let gridSize = 3;
  if (safeLevel >= 9) {
    gridSize = 6;
  } else if (safeLevel >= 6) {
    gridSize = 5;
  } else if (safeLevel >= 3) {
    gridSize = 4;
  }

  const totalTiles = gridSize * gridSize;
  const maxAllowedTargets = Math.floor(totalTiles * 0.5);
  const targetCount = Math.min(maxAllowedTargets, safeLevel + 2);
  const previewMs = Math.max(
    VISUAL_MEMORY_MIN_PREVIEW_MS,
    VISUAL_MEMORY_INITIAL_PREVIEW_MS - (safeLevel - 1) * 50,
  );

  return {
    level: safeLevel,
    gridSize,
    totalTiles,
    targetCount,
    previewMs,
  };
}

function generateTargets(
  totalTiles: number,
  targetCount: number,
  rng: () => number,
): number[] {
  const indices = Array.from({ length: totalTiles }, (_, idx) => idx);
  return shuffle(rng, indices)
    .slice(0, targetCount)
    .sort((a, b) => a - b);
}

function computeAccuracy(correct: number, total: number): number {
  if (total <= 0) return 100;
  return Math.round((correct / total) * 100);
}

export function createVisualMemoryState(): VisualMemoryState {
  const config = getMemoryLevelConfig(1);
  return {
    phase: 'idle',
    level: 1,
    highestLevel: 0,
    lives: VISUAL_MEMORY_MAX_LIVES,
    maxLives: VISUAL_MEMORY_MAX_LIVES,
    gridSize: config.gridSize,
    previewMs: config.previewMs,
    targets: [],
    foundTiles: [],
    wrongTiles: [],
    mistakes: 0,
    correctSelections: 0,
    totalSelections: 0,
    accuracy: 100,
    score: 0,
  };
}

export function startVisualMemoryLevel(
  state: VisualMemoryState,
  levelOverride?: number,
  rng: () => number = Math.random,
): VisualMemoryState {
  if (state.phase === 'finished') {
    return state;
  }
  const nextLevel = levelOverride ?? (state.phase === 'levelComplete' ? state.level + 1 : state.level);
  const config = getMemoryLevelConfig(nextLevel);
  const targets = generateTargets(config.totalTiles, config.targetCount, rng);

  return {
    ...state,
    phase: 'preview',
    level: config.level,
    gridSize: config.gridSize,
    previewMs: config.previewMs,
    targets,
    foundTiles: [],
    wrongTiles: [],
  };
}

export function finishVisualMemoryPreview(
  state: VisualMemoryState,
): VisualMemoryState {
  if (state.phase !== 'preview') {
    return state;
  }
  return {
    ...state,
    phase: 'recall',
  };
}

export function selectMemoryTile(
  state: VisualMemoryState,
  tileIndex: number,
): VisualMemoryState {
  if (state.phase !== 'recall') {
    return state;
  }
  const totalTiles = state.gridSize * state.gridSize;
  if (tileIndex < 0 || tileIndex >= totalTiles) {
    return state;
  }
  if (
    state.foundTiles.includes(tileIndex) ||
    state.wrongTiles.includes(tileIndex)
  ) {
    return state;
  }

  const totalSelections = state.totalSelections + 1;
  const isTarget = state.targets.includes(tileIndex);

  if (isTarget) {
    const foundTiles = [...state.foundTiles, tileIndex];
    const correctSelections = state.correctSelections + 1;
    const levelCleared = foundTiles.length >= state.targets.length;
    const highestLevel = levelCleared
      ? Math.max(state.highestLevel, state.level)
      : state.highestLevel;
    const score =
      state.score + 25 + (levelCleared ? state.level * 100 : 0);

    return {
      ...state,
      phase: levelCleared ? 'levelComplete' : 'recall',
      foundTiles,
      correctSelections,
      totalSelections,
      highestLevel,
      accuracy: computeAccuracy(correctSelections, totalSelections),
      score,
    };
  }

  const lives = Math.max(0, state.lives - 1);
  const mistakes = state.mistakes + 1;
  const wrongTiles = [...state.wrongTiles, tileIndex];
  const score = Math.max(0, state.score - 15);

  return {
    ...state,
    phase: lives <= 0 ? 'finished' : 'recall',
    lives,
    mistakes,
    wrongTiles,
    totalSelections,
    accuracy: computeAccuracy(state.correctSelections, totalSelections),
    score,
  };
}

export function toVisualMemorySessionMetrics(
  state: VisualMemoryState,
): SessionMetrics {
  return {
    primaryMetric: state.highestLevel,
    unit: 'lvl',
    score: state.score,
    highestLevel: state.highestLevel,
    completedLevels: state.highestLevel,
    mistakes: state.mistakes,
    accuracy: state.accuracy,
  };
}
