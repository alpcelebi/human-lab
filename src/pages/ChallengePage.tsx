import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ChallengeShell } from '../components/ui/ChallengeShell';
import { ResultsView } from '../components/ui/ResultsView';
import { useI18n } from '../context/I18nContext';
import { useLab } from '../context/LabContext';
import { ReactionTimeGame } from '../games/ReactionTimeGame';
import { VisualMemoryGame } from '../games/VisualMemoryGame';
import { AimTrainerGame } from '../games/AimTrainerGame';
import { AttentionChallengeGame } from '../games/AttentionChallengeGame';
import { MathSpeedGame } from '../games/MathSpeedGame';
import { ColorChallengeGame } from '../games/ColorChallengeGame';
import {
  CHALLENGE_IDS,
  type ChallengeId,
  type MathDifficulty,
  type RecordSessionResult,
  type SessionMetrics,
} from '../types/lab';

function isValidChallengeId(value: string | undefined): value is ChallengeId {
  return (
    typeof value === 'string' &&
    (CHALLENGE_IDS as readonly string[]).includes(value)
  );
}

function parseMathDifficulty(value: string | null): MathDifficulty | undefined {
  if (value === 'easy' || value === 'medium' || value === 'hard') {
    return value;
  }
  return undefined;
}

export function ChallengePage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { t, setPageTitle } = useI18n();
  const { daily, recordResult } = useLab();

  const validId = isValidChallengeId(id) ? id : null;
  const isDailyRequested = searchParams.get('daily') === '1';
  const isDailyMatch =
    validId !== null && isDailyRequested && daily.challengeId === validId;
  const difficultyParam = parseMathDifficulty(searchParams.get('difficulty'));

  const [runKey, setRunKey] = useState(0);
  const [result, setResult] = useState<RecordSessionResult | null>(null);

  useEffect(() => {
    setResult(null);
    setRunKey((k) => k + 1);
  }, [validId]);

  useEffect(() => {
    if (validId) {
      setPageTitle(`${t.challenges[validId].name} | ${t.meta.challengeTitleSuffix}`);
    } else {
      setPageTitle(`${t.shell.unknownChallengeTitle} | ${t.meta.challengeTitleSuffix}`);
    }
  }, [validId, t, setPageTitle]);

  const handleRestart = useCallback(() => {
    setResult(null);
    setRunKey((k) => k + 1);
  }, []);

  const handleComplete = useCallback(
    (metrics: SessionMetrics) => {
      if (!validId) return;
      const recorded = recordResult({
        challengeId: validId,
        metrics,
        isDailyChallenge: isDailyMatch,
      });
      setResult(recorded);
    },
    [validId, isDailyMatch, recordResult],
  );

  if (!validId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="lab-panel p-8">
          <h1 id="main-heading" tabIndex={-1} className="font-display text-2xl font-bold">
            {t.shell.unknownChallengeTitle}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {t.shell.unknownChallengeBody}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-primary-ink)] no-underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.shell.backHome}</span>
          </Link>
        </div>
      </div>
    );
  }

  const seed = isDailyMatch ? daily.seed : undefined;

  return (
    <ChallengeShell
      challengeId={validId}
      isDailyChallenge={isDailyMatch}
      onRestart={handleRestart}
      showRestart={result === null}
    >
      {result ? (
        <ResultsView
          challengeId={validId}
          result={result}
          onRetry={handleRestart}
        />
      ) : (
        <div key={`${validId}-${runKey}`}>
          {validId === 'reaction' ? (
            <ReactionTimeGame seed={seed} onComplete={handleComplete} />
          ) : null}
          {validId === 'memory' ? (
            <VisualMemoryGame seed={seed} onComplete={handleComplete} />
          ) : null}
          {validId === 'aim' ? (
            <AimTrainerGame seed={seed} onComplete={handleComplete} />
          ) : null}
          {validId === 'attention' ? (
            <AttentionChallengeGame seed={seed} onComplete={handleComplete} />
          ) : null}
          {validId === 'math' ? (
            <MathSpeedGame
              seed={seed}
              initialDifficulty={
                isDailyMatch
                  ? daily.difficulty ?? 'medium'
                  : difficultyParam ?? 'medium'
              }
              onComplete={handleComplete}
            />
          ) : null}
          {validId === 'color' ? (
            <ColorChallengeGame seed={seed} onComplete={handleComplete} />
          ) : null}
        </div>
      )}
    </ChallengeShell>
  );
}

export default ChallengePage;
