import {
  CHALLENGE_IDS,
  type AchievementId,
  type AchievementStatus,
  type LabStorageData,
  type SessionRecord,
} from '../types/lab';

export const ACHIEVEMENT_IDS: readonly AchievementId[] = [
  'first_calibration',
  'all_disciplines',
  'sub_220_reflex',
  'memory_lv_8',
  'aim_90_accuracy',
  'math_25_correct',
  'color_lv_12',
  'daily_challenger',
  'sessions_10',
  'sessions_25',
] as const;

interface AchievementCheck {
  unlocked: boolean;
  progress: number;
  target: number;
}

function checkAchievementProgress(
  id: AchievementId,
  data: LabStorageData,
): AchievementCheck {
  const sessions: readonly SessionRecord[] = data.sessions;

  switch (id) {
    case 'first_calibration': {
      const count = sessions.length;
      return { unlocked: count >= 1, progress: Math.min(count, 1), target: 1 };
    }
    case 'all_disciplines': {
      const played = new Set(sessions.map((s) => s.challengeId));
      const count = CHALLENGE_IDS.filter((cid) => played.has(cid)).length;
      return { unlocked: count >= 6, progress: count, target: 6 };
    }
    case 'sub_220_reflex': {
      const reactionSessions = sessions.filter(
        (s) => s.challengeId === 'reaction',
      );
      const qualified = reactionSessions.some((s) => {
        const best = s.metrics.bestMs ?? s.primaryMetric;
        return best > 0 && best <= 220;
      });
      return {
        unlocked: qualified,
        progress: qualified ? 1 : 0,
        target: 1,
      };
    }
    case 'memory_lv_8': {
      const bestLevel = sessions
        .filter((s) => s.challengeId === 'memory')
        .reduce(
          (max, s) =>
            Math.max(max, s.metrics.highestLevel ?? s.primaryMetric),
          0,
        );
      return {
        unlocked: bestLevel >= 8,
        progress: Math.min(bestLevel, 8),
        target: 8,
      };
    }
    case 'aim_90_accuracy': {
      const aimSessions = sessions.filter((s) => s.challengeId === 'aim');
      const bestAcc = aimSessions.reduce(
        (max, s) => Math.max(max, s.metrics.accuracy ?? 0),
        0,
      );
      const qualified = aimSessions.some(
        (s) => (s.metrics.accuracy ?? 0) >= 90 && (s.metrics.hits ?? 30) >= 30,
      );
      return {
        unlocked: qualified,
        progress: Math.min(bestAcc, 90),
        target: 90,
      };
    }
    case 'math_25_correct': {
      const bestCorrect = sessions
        .filter((s) => s.challengeId === 'math')
        .reduce((max, s) => Math.max(max, s.metrics.correct ?? 0), 0);
      return {
        unlocked: bestCorrect >= 25,
        progress: Math.min(bestCorrect, 25),
        target: 25,
      };
    }
    case 'color_lv_12': {
      const bestLevel = sessions
        .filter((s) => s.challengeId === 'color')
        .reduce(
          (max, s) =>
            Math.max(max, s.metrics.completedLevels ?? s.primaryMetric),
          0,
        );
      return {
        unlocked: bestLevel >= 12,
        progress: Math.min(bestLevel, 12),
        target: 12,
      };
    }
    case 'daily_challenger': {
      const dailyCount = Math.max(
        Object.keys(data.dailyCompletions).length,
        sessions.filter((s) => s.isDailyChallenge).length,
      );
      return {
        unlocked: dailyCount >= 1,
        progress: Math.min(dailyCount, 1),
        target: 1,
      };
    }
    case 'sessions_10': {
      const count = sessions.length;
      return {
        unlocked: count >= 10,
        progress: Math.min(count, 10),
        target: 10,
      };
    }
    case 'sessions_25': {
      const count = sessions.length;
      return {
        unlocked: count >= 25,
        progress: Math.min(count, 25),
        target: 25,
      };
    }
  }
}

export function evaluateAchievements(
  data: LabStorageData,
  nowIso: string = new Date().toISOString(),
): {
  unlockedAchievements: Partial<Record<AchievementId, string>>;
  newlyUnlocked: AchievementId[];
} {
  const nextUnlocked: Partial<Record<AchievementId, string>> = {
    ...data.unlockedAchievements,
  };
  const newlyUnlocked: AchievementId[] = [];

  for (const id of ACHIEVEMENT_IDS) {
    const check = checkAchievementProgress(id, data);
    if (check.unlocked && !nextUnlocked[id]) {
      nextUnlocked[id] = nowIso;
      newlyUnlocked.push(id);
    }
  }

  return {
    unlockedAchievements: nextUnlocked,
    newlyUnlocked,
  };
}

export function getAchievementStatuses(
  data: LabStorageData,
): AchievementStatus[] {
  return ACHIEVEMENT_IDS.map((id) => {
    const check = checkAchievementProgress(id, data);
    const unlockedAt = data.unlockedAchievements[id];
    const unlocked = Boolean(unlockedAt) || check.unlocked;
    return {
      id,
      unlocked,
      unlockedAt,
      progress: unlocked ? check.target : check.progress,
      target: check.target,
    };
  });
}
