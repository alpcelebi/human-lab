/**
 * Core domain types for Human Lab.
 * Pure TypeScript with zero DOM, window, or React dependencies for React Native portability.
 */

export type ChallengeId =
  | 'reaction'
  | 'memory'
  | 'aim'
  | 'attention'
  | 'math'
  | 'color';

export type Locale = 'en' | 'tr';

export type ColorSchemePreference = 'light dark' | 'dark' | 'light';

export type MathDifficulty = 'easy' | 'medium' | 'hard';

export type MathOperator = '+' | '-' | '×' | '÷';

export type ScoreDirection = 'lower-is-better' | 'higher-is-better';

export type MetricUnit = 'ms' | 'lvl' | 'pts' | '%';

export interface ChallengeDefinition {
  id: ChallengeId;
  direction: ScoreDirection;
  metricUnit: MetricUnit;
  timedSeconds: number | null;
  lives: number | null;
}

export interface SessionMetrics {
  /** Primary comparison metric (ms for reaction/aim, level for memory/color, pts for attention/math). */
  primaryMetric: number;
  unit: MetricUnit;
  score: number;
  accuracy?: number;
  bestMs?: number;
  averageMs?: number;
  totalTimeMs?: number;
  highestLevel?: number;
  completedLevels?: number;
  mistakes?: number;
  correct?: number;
  incorrect?: number;
  hits?: number;
  misses?: number;
  streak?: number;
  smallestDelta?: number;
  difficulty?: MathDifficulty;
  attempts?: number[];
}

export interface SessionRecord {
  id: string;
  challengeId: ChallengeId;
  playedAt: string;
  localDate: string;
  primaryMetric: number;
  score: number;
  isDailyChallenge?: boolean;
  metrics: SessionMetrics;
}

export interface PersonalBest {
  challengeId: ChallengeId;
  bestMetric: number;
  bestScore: number;
  unit: MetricUnit;
  direction: ScoreDirection;
  achievedAt: string;
  sessionId: string;
}

export interface ProgressionPoint {
  sessionId: string;
  playedAt: string;
  localDate: string;
  value: number;
  score: number;
}

export interface LabStatsSummary {
  totalSessions: number;
  completedByChallenge: Record<ChallengeId, number>;
  personalBests: Partial<Record<ChallengeId, PersonalBest>>;
  mostPlayedChallenge: ChallengeId | null;
  recentActivity: SessionRecord[];
  progressionByChallenge: Record<ChallengeId, ProgressionPoint[]>;
}

export interface DailyCompletionEntry {
  challengeId: ChallengeId;
  completedAt: string;
  metric: number;
  sessionId: string;
}

export interface DailyChallengeInfo {
  localDate: string;
  challengeId: ChallengeId;
  seed: number;
  difficulty?: MathDifficulty;
  completed: boolean;
  completion?: DailyCompletionEntry;
}

export interface DailyStreakInfo {
  currentStreak: number;
  longestStreak: number;
  completedDates: string[];
  todayCompleted: boolean;
}

export type AchievementId =
  | 'first_calibration'
  | 'all_disciplines'
  | 'sub_220_reflex'
  | 'memory_lv_8'
  | 'aim_90_accuracy'
  | 'math_25_correct'
  | 'color_lv_12'
  | 'daily_challenger'
  | 'sessions_10'
  | 'sessions_25';

export interface AchievementStatus {
  id: AchievementId;
  unlocked: boolean;
  unlockedAt?: string;
  progress: number;
  target: number;
}

export interface LabStorageData {
  version: 1;
  sessions: SessionRecord[];
  dailyCompletions: Record<string, DailyCompletionEntry>;
  unlockedAchievements: Partial<Record<AchievementId, string>>;
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface RecordSessionResult {
  data: LabStorageData;
  session: SessionRecord;
  isNewRecord: boolean;
  previousBestMetric: number | null;
  newlyUnlockedAchievements: AchievementId[];
}

export const CHALLENGE_IDS: readonly ChallengeId[] = [
  'reaction',
  'memory',
  'aim',
  'attention',
  'math',
  'color',
] as const;

export const CHALLENGE_DEFINITIONS: Record<ChallengeId, ChallengeDefinition> = {
  reaction: {
    id: 'reaction',
    direction: 'lower-is-better',
    metricUnit: 'ms',
    timedSeconds: null,
    lives: null,
  },
  memory: {
    id: 'memory',
    direction: 'higher-is-better',
    metricUnit: 'lvl',
    timedSeconds: null,
    lives: 3,
  },
  aim: {
    id: 'aim',
    direction: 'lower-is-better',
    metricUnit: 'ms',
    timedSeconds: null,
    lives: null,
  },
  attention: {
    id: 'attention',
    direction: 'higher-is-better',
    metricUnit: 'pts',
    timedSeconds: 45,
    lives: null,
  },
  math: {
    id: 'math',
    direction: 'higher-is-better',
    metricUnit: 'pts',
    timedSeconds: 60,
    lives: null,
  },
  color: {
    id: 'color',
    direction: 'higher-is-better',
    metricUnit: 'lvl',
    timedSeconds: 60,
    lives: 3,
  },
};
