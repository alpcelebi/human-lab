import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarCheck2, RotateCcw, Trophy } from 'lucide-react';
import { ChallengeArtwork } from '../icons/ChallengeArtwork';
import { useI18n } from '../../context/I18nContext';
import {
  CHALLENGE_VISUAL_META,
  formatPrimaryMetric,
  useLab,
} from '../../context/LabContext';
import type { ChallengeId } from '../../types/lab';

interface ChallengeShellProps {
  challengeId: ChallengeId;
  isDailyChallenge?: boolean;
  onRestart?: () => void;
  showRestart?: boolean;
  hud?: ReactNode;
  children: ReactNode;
}

export function ChallengeShell({
  challengeId,
  isDailyChallenge = false,
  onRestart,
  showRestart = true,
  hud,
  children,
}: ChallengeShellProps) {
  const { t } = useI18n();
  const { stats } = useLab();

  const meta = CHALLENGE_VISUAL_META[challengeId];
  const copy = t.challenges[challengeId];
  const personalBest = stats.personalBests[challengeId];

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="lab-transition inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] no-underline hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.shell.backHome}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {isDailyChallenge ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold"
              style={{
                backgroundColor: meta.softVar,
                borderColor: meta.accentVar,
                color: meta.textVar,
              }}
            >
              <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.shell.dailyChallengeTag}</span>
            </span>
          ) : null}

          {personalBest ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs">
              <Trophy
                className="h-3.5 w-3.5"
                style={{ color: meta.textVar }}
                aria-hidden="true"
              />
              <span className="text-[var(--text-muted)]">{t.shell.personalBest}:</span>
              <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                {formatPrimaryMetric(
                  challengeId,
                  personalBest.bestMetric,
                  copy.unit,
                )}
              </span>
            </div>
          ) : null}

          {showRestart && onRestart ? (
            <button
              type="button"
              onClick={onRestart}
              className="lab-transition inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t.shell.restart}</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="lab-panel overflow-hidden">
        <div
          className="border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6"
          style={{
            backgroundImage: `linear-gradient(120deg, ${meta.softVar}, transparent 65%)`,
          }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div style={{ color: meta.textVar }}>
                <ChallengeArtwork
                  challengeId={challengeId}
                  className="h-11 w-11 shrink-0"
                />
              </div>
              <div>
                <h1
                  id="main-heading"
                  tabIndex={-1}
                  className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl"
                >
                  {copy.name}
                </h1>
                <p className="text-sm text-[var(--text-secondary)]">
                  {copy.tagline}
                </p>
              </div>
            </div>

            {hud ? <div className="flex flex-wrap items-center gap-2">{hud}</div> : null}
          </div>
        </div>

        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
