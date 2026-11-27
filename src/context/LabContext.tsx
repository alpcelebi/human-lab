import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  CHALLENGE_DEFINITIONS,
  type AchievementStatus,
  type ChallengeId,
  type DailyChallengeInfo,
  type DailyStreakInfo,
  type LabStatsSummary,
  type LabStorageData,
  type RecordSessionResult,
  type SessionMetrics,
} from '../types/lab';
import {
  LAB_STORAGE_KEY,
  loadLabData,
  recordSession,
  resetAllStats,
} from '../storage/labStorage';
import { computeLabStats } from '../storage/statsEngine';
import {
  computeDailyStreak,
  getDailyChallengeForDate,
  getLocalDateString,
} from '../storage/dailyChallenge';
import { getAchievementStatuses } from '../storage/achievements';

export interface ChallengeVisualMeta {
  id: ChallengeId;
  accentVar: string;
  textVar: string;
  softVar: string;
  solidVar: string;
  inkVar: string;
  hexFallback: string;
}

export const CHALLENGE_VISUAL_META: Record<ChallengeId, ChallengeVisualMeta> = {
  reaction: {
    id: 'reaction',
    accentVar: 'var(--accent-reaction)',
    textVar: 'var(--accent-reaction-text)',
    softVar: 'var(--accent-reaction-soft)',
    solidVar: 'var(--accent-reaction-solid)',
    inkVar: 'var(--accent-reaction-ink)',
    hexFallback: '#10b981',
  },
  memory: {
    id: 'memory',
    accentVar: 'var(--accent-memory)',
    textVar: 'var(--accent-memory-text)',
    softVar: 'var(--accent-memory-soft)',
    solidVar: 'var(--accent-memory-solid)',
    inkVar: 'var(--accent-memory-ink)',
    hexFallback: '#3b82f6',
  },
  aim: {
    id: 'aim',
    accentVar: 'var(--accent-aim)',
    textVar: 'var(--accent-aim-text)',
    softVar: 'var(--accent-aim-soft)',
    solidVar: 'var(--accent-aim-solid)',
    inkVar: 'var(--accent-aim-ink)',
    hexFallback: '#f43f5e',
  },
  attention: {
    id: 'attention',
    accentVar: 'var(--accent-attention)',
    textVar: 'var(--accent-attention-text)',
    softVar: 'var(--accent-attention-soft)',
    solidVar: 'var(--accent-attention-solid)',
    inkVar: 'var(--accent-attention-ink)',
    hexFallback: '#f59e0b',
  },
  math: {
    id: 'math',
    accentVar: 'var(--accent-math)',
    textVar: 'var(--accent-math-text)',
    softVar: 'var(--accent-math-soft)',
    solidVar: 'var(--accent-math-solid)',
    inkVar: 'var(--accent-math-ink)',
    hexFallback: '#8b5cf6',
  },
  color: {
    id: 'color',
    accentVar: 'var(--accent-color)',
    textVar: 'var(--accent-color-text)',
    softVar: 'var(--accent-color-soft)',
    solidVar: 'var(--accent-color-solid)',
    inkVar: 'var(--accent-color-ink)',
    hexFallback: '#14b8a6',
  },
};

export function formatPrimaryMetric(
  challengeId: ChallengeId,
  value: number,
  unitOverride?: string,
): string {
  const def = CHALLENGE_DEFINITIONS[challengeId];
  const unit = unitOverride ?? def.metricUnit;
  if (unit === 'lvl' || unit === 'Lv' || unit === 'Sv') {
    return `${unit} ${value}`;
  }
  return `${value} ${unit}`;
}

interface LabContextValue {
  data: LabStorageData;
  stats: LabStatsSummary;
  daily: DailyChallengeInfo;
  streak: DailyStreakInfo;
  achievements: AchievementStatus[];
  recordResult: (input: {
    challengeId: ChallengeId;
    metrics: SessionMetrics;
    isDailyChallenge?: boolean;
  }) => RecordSessionResult;
  resetStats: () => void;
}

const LabContext = createContext<LabContextValue | null>(null);

export function LabProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<LabStorageData>(() => loadLabData());

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LAB_STORAGE_KEY) {
        setData(loadLabData());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const localDate = getLocalDateString();

  const stats = useMemo(() => computeLabStats(data.sessions), [data.sessions]);
  const daily = useMemo(
    () => getDailyChallengeForDate(localDate, data),
    [localDate, data],
  );
  const streak = useMemo(
    () => computeDailyStreak(data, localDate),
    [data, localDate],
  );
  const achievements = useMemo(() => getAchievementStatuses(data), [data]);

  const recordResult = useCallback(
    (input: {
      challengeId: ChallengeId;
      metrics: SessionMetrics;
      isDailyChallenge?: boolean;
    }) => {
      const result = recordSession(input);
      setData(result.data);
      return result;
    },
    [],
  );

  const resetStats = useCallback(() => {
    const empty = resetAllStats();
    setData(empty);
  }, []);

  const value = useMemo(
    () => ({
      data,
      stats,
      daily,
      streak,
      achievements,
      recordResult,
      resetStats,
    }),
    [data, stats, daily, streak, achievements, recordResult, resetStats],
  );

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
}

export function useLab(): LabContextValue {
  const ctx = useContext(LabContext);
  if (!ctx) {
    throw new Error('useLab must be used inside LabProvider');
  }
  return ctx;
}
