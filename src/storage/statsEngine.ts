import {
  CHALLENGE_DEFINITIONS,
  CHALLENGE_IDS,
  type ChallengeId,
  type LabStatsSummary,
  type PersonalBest,
  type ProgressionPoint,
  type SessionRecord,
} from '../types/lab';

export function isBetterMetric(
  challengeId: ChallengeId,
  candidate: number,
  currentBest: number,
): boolean {
  const { direction } = CHALLENGE_DEFINITIONS[challengeId];
  return direction === 'lower-is-better'
    ? candidate < currentBest
    : candidate > currentBest;
}

export function computePersonalBests(
  sessions: readonly SessionRecord[],
): Partial<Record<ChallengeId, PersonalBest>> {
  const bests: Partial<Record<ChallengeId, PersonalBest>> = {};

  for (const session of sessions) {
    const def = CHALLENGE_DEFINITIONS[session.challengeId];
    const existing = bests[session.challengeId];

    if (
      !existing ||
      isBetterMetric(session.challengeId, session.primaryMetric, existing.bestMetric) ||
      (session.primaryMetric === existing.bestMetric &&
        session.score > existing.bestScore)
    ) {
      bests[session.challengeId] = {
        challengeId: session.challengeId,
        bestMetric: session.primaryMetric,
        bestScore: session.score,
        unit: def.metricUnit,
        direction: def.direction,
        achievedAt: session.playedAt,
        sessionId: session.id,
      };
    }
  }

  return bests;
}

export function getChallengeProgression(
  sessions: readonly SessionRecord[],
  challengeId: ChallengeId,
  limit = 20,
): ProgressionPoint[] {
  const filtered = sessions
    .filter((session) => session.challengeId === challengeId)
    .sort((a, b) => a.playedAt.localeCompare(b.playedAt));

  const sliced = limit > 0 ? filtered.slice(-limit) : filtered;
  return sliced.map((session) => ({
    sessionId: session.id,
    playedAt: session.playedAt,
    localDate: session.localDate,
    value: session.primaryMetric,
    score: session.score,
  }));
}

export function computeLabStats(
  sessions: readonly SessionRecord[],
  recentLimit = 10,
): LabStatsSummary {
  const completedByChallenge: Record<ChallengeId, number> = {
    reaction: 0,
    memory: 0,
    aim: 0,
    attention: 0,
    math: 0,
    color: 0,
  };

  for (const session of sessions) {
    completedByChallenge[session.challengeId] += 1;
  }

  let mostPlayedChallenge: ChallengeId | null = null;
  let maxCount = 0;
  for (const id of CHALLENGE_IDS) {
    const count = completedByChallenge[id];
    if (count > maxCount) {
      maxCount = count;
      mostPlayedChallenge = id;
    }
  }

  const sortedNewestFirst = [...sessions].sort((a, b) =>
    b.playedAt.localeCompare(a.playedAt),
  );

  const progressionByChallenge: Record<ChallengeId, ProgressionPoint[]> = {
    reaction: getChallengeProgression(sessions, 'reaction'),
    memory: getChallengeProgression(sessions, 'memory'),
    aim: getChallengeProgression(sessions, 'aim'),
    attention: getChallengeProgression(sessions, 'attention'),
    math: getChallengeProgression(sessions, 'math'),
    color: getChallengeProgression(sessions, 'color'),
  };

  return {
    totalSessions: sessions.length,
    completedByChallenge,
    personalBests: computePersonalBests(sessions),
    mostPlayedChallenge,
    recentActivity: sortedNewestFirst.slice(0, Math.max(0, recentLimit)),
    progressionByChallenge,
  };
}
