import {
  CHALLENGE_IDS,
  type AchievementId,
  type ChallengeId,
  type DailyCompletionEntry,
  type LabStorageData,
  type MathDifficulty,
  type RecordSessionResult,
  type SessionMetrics,
  type SessionRecord,
  type StorageAdapter,
} from '../types/lab';
import { ACHIEVEMENT_IDS, evaluateAchievements } from './achievements';
import { getLocalDateString } from './dailyChallenge';
import { computePersonalBests, isBetterMetric } from './statsEngine';

export const LAB_STORAGE_KEY = 'human_lab_v1';
const MAX_STORED_SESSIONS = 500;

const NUMERIC_METRIC_KEYS = [
  'accuracy',
  'bestMs',
  'averageMs',
  'totalTimeMs',
  'highestLevel',
  'completedLevels',
  'mistakes',
  'correct',
  'incorrect',
  'hits',
  'misses',
  'streak',
  'smallestDelta',
] as const;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isFiniteNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);

const isChallengeId = (v: unknown): v is ChallengeId =>
  typeof v === 'string' && (CHALLENGE_IDS as readonly string[]).includes(v);

const isAchievementId = (v: unknown): v is AchievementId =>
  typeof v === 'string' && (ACHIEVEMENT_IDS as readonly string[]).includes(v);

const isMathDifficulty = (v: unknown): v is MathDifficulty =>
  v === 'easy' || v === 'medium' || v === 'hard';

export function createMemoryStorageAdapter(): StorageAdapter {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

export function createBrowserStorageAdapter(): StorageAdapter {
  const fallback = createMemoryStorageAdapter();
  const getLocal = (): Storage | null => {
    try {
      return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
        ? globalThis.localStorage
        : null;
    } catch {
      return null;
    }
  };
  return {
    getItem(key: string): string | null {
      try {
        const ls = getLocal();
        if (ls) return ls.getItem(key);
      } catch { /* ignore */ }
      return fallback.getItem(key);
    },
    setItem(key: string, value: string): void {
      try {
        const ls = getLocal();
        if (ls) { ls.setItem(key, value); return; }
      } catch { /* ignore */ }
      fallback.setItem(key, value);
    },
    removeItem(key: string): void {
      try {
        const ls = getLocal();
        if (ls) { ls.removeItem(key); return; }
      } catch { /* ignore */ }
      fallback.removeItem(key);
    },
  };
}

const defaultAdapter = createBrowserStorageAdapter();

export function createEmptyLabData(): LabStorageData {
  return {
    version: 1,
    sessions: [],
    dailyCompletions: {},
    unlockedAchievements: {},
  };
}

function sanitizeMetrics(raw: unknown): SessionMetrics | null {
  if (!isRecord(raw) || !isFiniteNumber(raw.primaryMetric) || !isFiniteNumber(raw.score)) return null;
  const unit = raw.unit === 'ms' || raw.unit === 'lvl' || raw.unit === 'pts' || raw.unit === '%' ? raw.unit : 'pts';
  const metrics: SessionMetrics = { primaryMetric: raw.primaryMetric, unit, score: raw.score };
  for (const key of NUMERIC_METRIC_KEYS) {
    if (isFiniteNumber(raw[key])) metrics[key] = raw[key];
  }
  if (isMathDifficulty(raw.difficulty)) metrics.difficulty = raw.difficulty;
  if (Array.isArray(raw.attempts)) metrics.attempts = raw.attempts.filter(isFiniteNumber);
  return metrics;
}

function sanitizeSession(raw: unknown): SessionRecord | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id || !isChallengeId(raw.challengeId) ||
    typeof raw.playedAt !== 'string' || typeof raw.localDate !== 'string' ||
    !isFiniteNumber(raw.primaryMetric) || !isFiniteNumber(raw.score)) {
    return null;
  }
  const metrics = sanitizeMetrics(raw.metrics);
  if (!metrics) return null;
  return {
    id: raw.id,
    challengeId: raw.challengeId,
    playedAt: raw.playedAt,
    localDate: raw.localDate,
    primaryMetric: raw.primaryMetric,
    score: raw.score,
    isDailyChallenge: typeof raw.isDailyChallenge === 'boolean' ? raw.isDailyChallenge : undefined,
    metrics,
  };
}

export function sanitizeLabData(raw: unknown): LabStorageData {
  if (!isRecord(raw) || raw.version !== 1) return createEmptyLabData();

  const sessions = Array.isArray(raw.sessions)
    ? raw.sessions.map(sanitizeSession).filter((s): s is SessionRecord => s !== null).slice(-MAX_STORED_SESSIONS)
    : [];

  const dailyCompletions: Record<string, DailyCompletionEntry> = {};
  if (isRecord(raw.dailyCompletions)) {
    for (const [dateKey, entry] of Object.entries(raw.dailyCompletions)) {
      if (
        /^\d{4}-\d{2}-\d{2}$/.test(dateKey) &&
        isRecord(entry) &&
        isChallengeId(entry.challengeId) &&
        typeof entry.completedAt === 'string' &&
        isFiniteNumber(entry.metric) &&
        typeof entry.sessionId === 'string'
      ) {
        dailyCompletions[dateKey] = {
          challengeId: entry.challengeId,
          completedAt: entry.completedAt,
          metric: entry.metric,
          sessionId: entry.sessionId,
        };
      }
    }
  }

  const unlockedAchievements: Partial<Record<AchievementId, string>> = {};
  if (isRecord(raw.unlockedAchievements)) {
    for (const [key, value] of Object.entries(raw.unlockedAchievements)) {
      if (isAchievementId(key) && typeof value === 'string' && value.length > 0) {
        unlockedAchievements[key] = value;
      }
    }
  }

  return { version: 1, sessions, dailyCompletions, unlockedAchievements };
}

export function loadLabData(
  adapter: StorageAdapter = defaultAdapter,
): LabStorageData {
  try {
    const raw = adapter.getItem(LAB_STORAGE_KEY);
    return raw ? sanitizeLabData(JSON.parse(raw)) : createEmptyLabData();
  } catch {
    return createEmptyLabData();
  }
}

export function saveLabData(
  data: LabStorageData,
  adapter: StorageAdapter = defaultAdapter,
): boolean {
  try {
    adapter.setItem(LAB_STORAGE_KEY, JSON.stringify(sanitizeLabData(data)));
    return true;
  } catch {
    return false;
  }
}

export function resetAllStats(
  adapter: StorageAdapter = defaultAdapter,
): LabStorageData {
  try {
    adapter.removeItem(LAB_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
  return createEmptyLabData();
}

export function recordSession(
  input: {
    challengeId: ChallengeId;
    metrics: SessionMetrics;
    isDailyChallenge?: boolean;
    now?: Date;
  },
  adapter: StorageAdapter = defaultAdapter,
): RecordSessionResult {
  const now = input.now ?? new Date();
  const playedAt = now.toISOString();
  const localDate = getLocalDateString(now);
  const current = loadLabData(adapter);

  const previousBest = computePersonalBests(current.sessions)[input.challengeId];
  const previousBestMetric = previousBest ? previousBest.bestMetric : null;
  const isNewRecord =
    previousBestMetric === null ||
    isBetterMetric(input.challengeId, input.metrics.primaryMetric, previousBestMetric);

  const session: SessionRecord = {
    id: `hl_${now.getTime()}_${Math.random().toString(36).slice(2, 8)}`,
    challengeId: input.challengeId,
    playedAt,
    localDate,
    primaryMetric: input.metrics.primaryMetric,
    score: input.metrics.score,
    isDailyChallenge: input.isDailyChallenge,
    metrics: input.metrics,
  };

  const dailyCompletions = { ...current.dailyCompletions };
  if (input.isDailyChallenge && !dailyCompletions[localDate]) {
    dailyCompletions[localDate] = {
      challengeId: input.challengeId,
      completedAt: playedAt,
      metric: input.metrics.primaryMetric,
      sessionId: session.id,
    };
  }

  const nextData: LabStorageData = {
    version: 1,
    sessions: [...current.sessions, session].slice(-MAX_STORED_SESSIONS),
    dailyCompletions,
    unlockedAchievements: current.unlockedAchievements,
  };

  const { unlockedAchievements, newlyUnlocked } = evaluateAchievements(nextData, playedAt);
  nextData.unlockedAchievements = unlockedAchievements;
  saveLabData(nextData, adapter);

  return {
    data: nextData,
    session,
    isNewRecord,
    previousBestMetric,
    newlyUnlockedAchievements: newlyUnlocked,
  };
}
