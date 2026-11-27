import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENT_IDS,
  getAchievementStatuses,
} from '../../src/storage/achievements';
import {
  computeDailyStreak,
  getDailyChallengeForDate,
} from '../../src/storage/dailyChallenge';
import {
  LAB_STORAGE_KEY,
  createMemoryStorageAdapter,
  loadLabData,
  recordSession,
  resetAllStats,
  sanitizeLabData,
} from '../../src/storage/labStorage';
import { computeLabStats } from '../../src/storage/statsEngine';
import type { ChallengeId, SessionMetrics } from '../../src/types/lab';

describe('labStorage, statsEngine, dailyChallenge, and achievements', () => {
  it('recovers safely from corrupted JSON and malformed payloads', () => {
    const adapter = createMemoryStorageAdapter();
    adapter.setItem(LAB_STORAGE_KEY, '{corrupted json!!!');
    const recovered = loadLabData(adapter);
    expect(recovered.version).toBe(1);
    expect(recovered.sessions).toEqual([]);
    expect(recovered.dailyCompletions).toEqual({});

    const badVersion = sanitizeLabData({ version: 99, sessions: [{ bogus: true }] });
    expect(badVersion.sessions).toEqual([]);

    const partialCorrupt = sanitizeLabData({
      version: 1,
      sessions: [
        { bad: true },
        {
          id: 'valid-1',
          challengeId: 'reaction',
          playedAt: '2026-11-28T10:00:00.000Z',
          localDate: '2026-11-28',
          primaryMetric: 210,
          score: 790,
          metrics: { primaryMetric: 210, unit: 'ms', score: 790, bestMs: 195 },
        },
      ],
      dailyCompletions: {
        bad_date: { challengeId: 'reaction' },
      },
      unlockedAchievements: {
        not_a_real_id: '2026-11-28',
        first_calibration: '2026-11-28T10:00:00.000Z',
      },
    });
    expect(partialCorrupt.sessions).toHaveLength(1);
    expect(partialCorrupt.dailyCompletions).toEqual({});
    expect(partialCorrupt.unlockedAchievements).toEqual({
      first_calibration: '2026-11-28T10:00:00.000Z',
    });
  });

  it('computes deterministic daily challenges and accurate local streaks', () => {
    const day1a = getDailyChallengeForDate('2026-11-28');
    const day1b = getDailyChallengeForDate('2026-11-28');
    expect(day1a).toEqual(day1b);

    const adapter = createMemoryStorageAdapter();
    recordSession(
      {
        challengeId: day1a.challengeId,
        metrics: { primaryMetric: 230, unit: 'ms', score: 770 },
        isDailyChallenge: true,
        now: new Date('2026-11-26T12:00:00'),
      },
      adapter,
    );
    recordSession(
      {
        challengeId: day1a.challengeId,
        metrics: { primaryMetric: 225, unit: 'ms', score: 775 },
        isDailyChallenge: true,
        now: new Date('2026-11-27T12:00:00'),
      },
      adapter,
    );
    const dataBeforeToday = loadLabData(adapter);
    const pendingTodayStreak = computeDailyStreak(dataBeforeToday, '2026-11-28');
    expect(pendingTodayStreak.currentStreak).toBe(2);
    expect(pendingTodayStreak.todayCompleted).toBe(false);

    recordSession(
      {
        challengeId: day1a.challengeId,
        metrics: { primaryMetric: 215, unit: 'ms', score: 785 },
        isDailyChallenge: true,
        now: new Date('2026-11-28T12:00:00'),
      },
      adapter,
    );
    const dataAfterToday = loadLabData(adapter);
    const streakAfter = computeDailyStreak(dataAfterToday, '2026-11-28');
    expect(streakAfter.currentStreak).toBe(3);
    expect(streakAfter.longestStreak).toBe(3);
    expect(streakAfter.todayCompleted).toBe(true);
  });

  it('computes real stats without fabricated data and unlocks all 10 achievements', () => {
    const adapter = createMemoryStorageAdapter();
    const emptyStats = computeLabStats(loadLabData(adapter).sessions);
    expect(emptyStats.totalSessions).toBe(0);
    expect(emptyStats.mostPlayedChallenge).toBeNull();
    expect(emptyStats.recentActivity).toEqual([]);

    const entries: Array<{
      id: ChallengeId;
      metrics: SessionMetrics;
      daily?: boolean;
    }> = [
      {
        id: 'reaction',
        metrics: {
          primaryMetric: 215,
          unit: 'ms',
          score: 785,
          averageMs: 215,
          bestMs: 198,
        },
        daily: true,
      },
      {
        id: 'memory',
        metrics: {
          primaryMetric: 8,
          unit: 'lvl',
          score: 3600,
          highestLevel: 8,
        },
      },
      {
        id: 'aim',
        metrics: {
          primaryMetric: 320,
          unit: 'ms',
          score: 3000,
          averageMs: 320,
          hits: 30,
          accuracy: 94,
        },
      },
      {
        id: 'attention',
        metrics: {
          primaryMetric: 1800,
          unit: 'pts',
          score: 1800,
          correct: 14,
          accuracy: 93,
        },
      },
      {
        id: 'math',
        metrics: {
          primaryMetric: 3800,
          unit: 'pts',
          score: 3800,
          correct: 27,
          accuracy: 96,
        },
      },
      {
        id: 'color',
        metrics: {
          primaryMetric: 12,
          unit: 'lvl',
          score: 2400,
          completedLevels: 12,
          smallestDelta: 5.9,
        },
      },
    ];

    entries.forEach((entry, idx) => {
      recordSession(
        {
          challengeId: entry.id,
          metrics: entry.metrics,
          isDailyChallenge: entry.daily,
          now: new Date(2026, 10, 28, 10, idx, 0),
        },
        adapter,
      );
    });

    // Add 19 more reaction sessions to reach 25 total sessions
    for (let i = 0; i < 19; i += 1) {
      recordSession(
        {
          challengeId: 'reaction',
          metrics: {
            primaryMetric: 240 + i,
            unit: 'ms',
            score: 760 - i,
            averageMs: 240 + i,
            bestMs: 230,
          },
          now: new Date(2026, 10, 28, 11, i, 0),
        },
        adapter,
      );
    }

    const data = loadLabData(adapter);
    const stats = computeLabStats(data.sessions);
    expect(stats.totalSessions).toBe(25);
    expect(stats.mostPlayedChallenge).toBe('reaction');
    expect(stats.personalBests.reaction?.bestMetric).toBe(215); // lower-is-better preserved!
    expect(stats.personalBests.math?.bestMetric).toBe(3800);

    const statuses = getAchievementStatuses(data);
    expect(statuses).toHaveLength(ACHIEVEMENT_IDS.length);
    expect(statuses.every((s) => s.unlocked)).toBe(true);

    // Reset clears everything cleanly
    const reset = resetAllStats(adapter);
    expect(reset.sessions).toEqual([]);
    expect(loadLabData(adapter).sessions).toEqual([]);
  });
});
