import { createSeededRng, fnv1aHash, pickOne } from '../engine/prng';
import {
  CHALLENGE_IDS,
  type DailyChallengeInfo,
  type DailyStreakInfo,
  type LabStorageData,
  type MathDifficulty,
} from '../types/lab';

const DAILY_SEED_PREFIX = 'human-lab-daily:';
const MATH_DIFFICULTIES: readonly MathDifficulty[] = ['easy', 'medium', 'hard'];

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysToLocalDate(localDate: string, deltaDays: number): string {
  const [y, m, d] = localDate.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() + deltaDays);
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDailyChallengeForDate(
  localDate: string = getLocalDateString(),
  data?: LabStorageData,
): DailyChallengeInfo {
  const seed = fnv1aHash(`${DAILY_SEED_PREFIX}${localDate}`);
  const rng = createSeededRng(seed);
  const challengeId = pickOne(rng, CHALLENGE_IDS);
  const difficulty =
    challengeId === 'math' ? pickOne(rng, MATH_DIFFICULTIES) : undefined;
  const completion = data?.dailyCompletions[localDate];

  return {
    localDate,
    challengeId,
    seed,
    difficulty,
    completed: Boolean(completion),
    completion,
  };
}

export function computeDailyStreak(
  data: LabStorageData,
  todayDate: string = getLocalDateString(),
): DailyStreakInfo {
  const dateSet = new Set(
    Object.keys(data.dailyCompletions).filter((key) =>
      /^\d{4}-\d{2}-\d{2}$/.test(key),
    ),
  );
  const completedDates = Array.from(dateSet).sort();
  const todayCompleted = dateSet.has(todayDate);

  let currentStreak = 0;
  let cursor = todayCompleted
    ? todayDate
    : addDaysToLocalDate(todayDate, -1);

  while (dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToLocalDate(cursor, -1);
  }

  let longestStreak = 0;
  let running = 0;
  let prevDate: string | null = null;

  for (const dateStr of completedDates) {
    if (prevDate !== null && addDaysToLocalDate(prevDate, 1) === dateStr) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) {
      longestStreak = running;
    }
    prevDate = dateStr;
  }

  return {
    currentStreak,
    longestStreak,
    completedDates,
    todayCompleted,
  };
}
