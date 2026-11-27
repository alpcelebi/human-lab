import type { SessionMetrics } from '../types/lab';
import { randomFloat } from './prng';

export const AIM_TOTAL_TARGETS = 30;
export const AIM_DEFAULT_RADIUS = 24;
export const AIM_DEFAULT_PADDING = 16;

export type AimPhase = 'idle' | 'active' | 'interrupted' | 'finished';

export interface AimPoint {
  x: number;
  y: number;
}

export interface AimBounds {
  width: number;
  height: number;
  padding: number;
  radius: number;
}

export interface AimTrainerState {
  phase: AimPhase;
  totalTargets: number;
  hits: number;
  misses: number;
  bounds: AimBounds;
  currentTarget: AimPoint | null;
  targetSpawnMs: number | null;
  sessionStartMs: number | null;
  acquisitionTimesMs: number[];
  totalTimeMs: number;
  averageMs: number;
  bestMs: number | null;
  accuracy: number;
  score: number;
}

const DEFAULT_BOUNDS: AimBounds = {
  width: 640,
  height: 420,
  padding: AIM_DEFAULT_PADDING,
  radius: AIM_DEFAULT_RADIUS,
};

export function clampAimBounds(bounds: AimBounds): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  const margin = Math.max(0, bounds.padding + bounds.radius);
  const minX = Math.min(margin, bounds.width / 2);
  const maxX = Math.max(minX, bounds.width - margin);
  const minY = Math.min(margin, bounds.height / 2);
  const maxY = Math.max(minY, bounds.height - margin);
  return { minX, maxX, minY, maxY };
}

export function generateAimTarget(
  bounds: AimBounds,
  prevTarget: AimPoint | null,
  rng: () => number = Math.random,
): AimPoint {
  const { minX, maxX, minY, maxY } = clampAimBounds(bounds);
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const minDistance = Math.min(
    bounds.radius * 3.5,
    Math.hypot(spanX, spanY) * 0.35,
  );

  let bestCandidate: AimPoint = {
    x: randomFloat(rng, minX, maxX),
    y: randomFloat(rng, minY, maxY),
  };
  let bestDistance = -1;

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const candidate: AimPoint = {
      x: Math.round(randomFloat(rng, minX, maxX) * 10) / 10,
      y: Math.round(randomFloat(rng, minY, maxY) * 10) / 10,
    };

    if (!prevTarget) {
      return candidate;
    }

    const distance = Math.hypot(
      candidate.x - prevTarget.x,
      candidate.y - prevTarget.y,
    );
    if (distance >= minDistance) {
      return candidate;
    }
    if (distance > bestDistance) {
      bestDistance = distance;
      bestCandidate = candidate;
    }
  }

  return bestCandidate;
}

function computeAccuracy(hits: number, misses: number): number {
  const total = hits + misses;
  if (total === 0) return 100;
  return Math.round((hits / total) * 100);
}

export function createAimTrainerState(
  bounds?: Partial<AimBounds>,
): AimTrainerState {
  const mergedBounds: AimBounds = { ...DEFAULT_BOUNDS, ...bounds };
  return {
    phase: 'idle',
    totalTargets: AIM_TOTAL_TARGETS,
    hits: 0,
    misses: 0,
    bounds: mergedBounds,
    currentTarget: null,
    targetSpawnMs: null,
    sessionStartMs: null,
    acquisitionTimesMs: [],
    totalTimeMs: 0,
    averageMs: 0,
    bestMs: null,
    accuracy: 100,
    score: 0,
  };
}

export function startAimTrainer(
  state: AimTrainerState,
  nowMs: number,
  bounds?: AimBounds,
  rng: () => number = Math.random,
): AimTrainerState {
  const activeBounds = bounds ?? state.bounds;
  const firstTarget = generateAimTarget(activeBounds, null, rng);
  return {
    ...createAimTrainerState(activeBounds),
    phase: 'active',
    currentTarget: firstTarget,
    targetSpawnMs: nowMs,
    sessionStartMs: nowMs,
  };
}

export function registerAimHit(
  state: AimTrainerState,
  nowMs: number,
  bounds?: AimBounds,
  rng: () => number = Math.random,
): AimTrainerState {
  if (state.phase !== 'active' || state.targetSpawnMs === null) {
    return state;
  }

  const activeBounds = bounds ?? state.bounds;
  const acquisitionMs = Math.max(1, Math.round(nowMs - state.targetSpawnMs));
  const acquisitionTimesMs = [...state.acquisitionTimesMs, acquisitionMs];
  const hits = state.hits + 1;
  const totalTimeMs = acquisitionTimesMs.reduce((sum, t) => sum + t, 0);
  const averageMs = Math.round(totalTimeMs / acquisitionTimesMs.length);
  const bestMs = Math.min(...acquisitionTimesMs);
  const accuracy = computeAccuracy(hits, state.misses);
  const finished = hits >= state.totalTargets;
  const score = Math.max(
    0,
    Math.round(hits * 100 + accuracy * 5 - averageMs * 0.5),
  );

  return {
    ...state,
    phase: finished ? 'finished' : 'active',
    bounds: activeBounds,
    hits,
    currentTarget: finished
      ? null
      : generateAimTarget(activeBounds, state.currentTarget, rng),
    targetSpawnMs: finished ? null : nowMs,
    acquisitionTimesMs,
    totalTimeMs,
    averageMs,
    bestMs,
    accuracy,
    score,
  };
}

export function registerAimMiss(state: AimTrainerState): AimTrainerState {
  if (state.phase !== 'active') {
    return state;
  }
  const misses = state.misses + 1;
  const accuracy = computeAccuracy(state.hits, misses);
  return {
    ...state,
    misses,
    accuracy,
  };
}

export function interruptAimTrainer(state: AimTrainerState): AimTrainerState {
  if (state.phase !== 'active') {
    return state;
  }
  return {
    ...state,
    phase: 'interrupted',
  };
}

export function toAimTrainerSessionMetrics(
  state: AimTrainerState,
): SessionMetrics {
  return {
    primaryMetric: state.averageMs,
    unit: 'ms',
    score: state.score,
    averageMs: state.averageMs,
    bestMs: state.bestMs ?? undefined,
    totalTimeMs: state.totalTimeMs,
    hits: state.hits,
    misses: state.misses,
    accuracy: state.accuracy,
  };
}
