import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Award, CheckCircle2, Flame, Lock, Trash2, Trophy } from 'lucide-react';
import { ChallengeArtwork } from '../components/icons/ChallengeArtwork';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { SparklineChart } from '../components/ui/SparklineChart';
import { useI18n } from '../context/I18nContext';
import { CHALLENGE_VISUAL_META, formatPrimaryMetric, useLab } from '../context/LabContext';
import { CHALLENGE_DEFINITIONS, CHALLENGE_IDS, type ChallengeId } from '../types/lab';

export function StatsPage() {
  const { t, setPageTitle } = useI18n();
  const { stats, streak, achievements, resetStats } = useLab();

  const [selectedChallenge, setSelectedChallenge] = useState<ChallengeId>('reaction');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetToast, setResetToast] = useState(false);
  const filterSelectId = useId();

  useEffect(() => {
    setPageTitle(t.meta.statsTitle);
  }, [setPageTitle, t.meta.statsTitle]);

  const disciplinesTried = CHALLENGE_IDS.filter((cid) => stats.completedByChallenge[cid] > 0).length;
  const progression = stats.progressionByChallenge[selectedChallenge] ?? [];
  const selectedDef = CHALLENGE_DEFINITIONS[selectedChallenge];
  const selectedCopy = t.challenges[selectedChallenge];
  const selectedMeta = CHALLENGE_VISUAL_META[selectedChallenge];

  const handleConfirmReset = () => {
    resetStats();
    setConfirmOpen(false);
    setResetToast(true);
    setTimeout(() => setResetToast(false), 3500);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="main-heading" tabIndex={-1} className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t.stats.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.stats.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={stats.totalSessions === 0 && streak.completedDates.length === 0}
          data-testid="reset-stats-btn"
          className="lab-transition inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>{t.stats.resetButton}</span>
        </button>
      </div>

      <div aria-live="polite">
        {resetToast ? (
          <p className="rounded-xl border border-[var(--status-success)] bg-[var(--status-success-bg)] px-4 py-2.5 text-sm font-medium text-[var(--status-success)]">
            {t.stats.resetSuccessToast}
          </p>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="lab-panel p-4">
          <dt className="text-xs font-medium text-[var(--text-muted)]">{t.stats.totalCompleted}</dt>
          <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">{stats.totalSessions}</dd>
        </div>
        <div className="lab-panel p-4">
          <dt className="text-xs font-medium text-[var(--text-muted)]">{t.stats.disciplinesExplored}</dt>
          <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">{disciplinesTried}/6</dd>
        </div>
        <div className="lab-panel p-4">
          <dt className="text-xs font-medium text-[var(--text-muted)]">{t.stats.mostPlayed}</dt>
          <dd className="mt-1 truncate font-display text-lg font-bold text-[var(--text-primary)]">
            {stats.mostPlayedChallenge ? t.challenges[stats.mostPlayedChallenge].shortName : t.stats.noneYet}
          </dd>
        </div>
        <div className="lab-panel p-4">
          <dt className="flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
            <Flame className="h-3.5 w-3.5 text-[var(--accent-attention-text)]" aria-hidden="true" />
            <span>{t.stats.dailyStreak}</span>
          </dt>
          <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">{streak.currentStreak}</dd>
        </div>
      </dl>

      {stats.totalSessions === 0 ? (
        <section data-testid="stats-empty-state" className="lab-panel p-8 text-center">
          <Activity className="mx-auto h-10 w-10 text-[var(--accent-primary)]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-bold text-[var(--text-primary)]">{t.stats.emptyStateTitle}</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">{t.stats.emptyStateBody}</p>
          <Link
            to="/challenge/reaction"
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-primary-ink)] no-underline hover:bg-[var(--accent-primary-hover)]"
          >
            <span>{t.stats.emptyStateCta}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <>
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">{t.stats.personalBestsHeading}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {CHALLENGE_IDS.map((cid) => {
                const pb = stats.personalBests[cid];
                const meta = CHALLENGE_VISUAL_META[cid];
                const copy = t.challenges[cid];
                return (
                  <div key={cid} className="lab-panel flex items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div style={{ color: meta.textVar }}>
                        <ChallengeArtwork challengeId={cid} className="h-10 w-10 shrink-0" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[var(--text-primary)]">{copy.name}</p>
                        <p className="font-mono text-xs text-[var(--text-muted)]">
                          {stats.completedByChallenge[cid]} {t.home.sessionsDone.toLowerCase()}
                        </p>
                      </div>
                    </div>
                    <p className="flex shrink-0 items-center gap-1 font-mono text-base font-bold tabular-nums" style={{ color: pb ? meta.textVar : 'var(--text-muted)' }}>
                      {pb ? (
                        <>
                          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{formatPrimaryMetric(cid, pb.bestMetric, copy.unit)}</span>
                        </>
                      ) : (
                        <span>{t.stats.noneYet}</span>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lab-panel space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">{t.stats.progressionHeading}</h2>
              <div className="flex items-center gap-2">
                <label htmlFor={filterSelectId} className="text-xs font-medium text-[var(--text-secondary)]">
                  {t.stats.selectChallengeFilter}
                </label>
                <select
                  id={filterSelectId}
                  value={selectedChallenge}
                  onChange={(e) => setSelectedChallenge(e.target.value as ChallengeId)}
                  className="min-h-[40px] rounded-xl border border-[var(--border-strong)] px-3 py-1.5 text-sm font-medium"
                >
                  {CHALLENGE_IDS.map((cid) => (
                    <option key={cid} value={cid}>{t.challenges[cid].name}</option>
                  ))}
                </select>
              </div>
            </div>

            {progression.length >= 2 ? (
              <SparklineChart
                points={progression}
                direction={selectedDef.direction}
                accentColor={selectedMeta.hexFallback}
                caption={`${selectedCopy.name} — ${t.stats.progressionCaption}`}
                unitLabel={selectedCopy.unit}
              />
            ) : (
              <p className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center text-sm text-[var(--text-secondary)]">
                {t.stats.progressionEmpty}
              </p>
            )}
          </section>

          <section className="lab-panel overflow-hidden">
            <div className="border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">{t.stats.recentActivityHeading}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="visually-hidden">{t.stats.recentActivityHeading}</caption>
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold tracking-wider uppercase text-[var(--text-muted)]">
                    <th scope="col" className="px-5 py-3">{t.stats.tableChallenge}</th>
                    <th scope="col" className="px-4 py-3">{t.stats.tablePrimary}</th>
                    <th scope="col" className="px-4 py-3">{t.stats.tableScore}</th>
                    <th scope="col" className="px-4 py-3">{t.stats.tableAccuracy}</th>
                    <th scope="col" className="px-5 py-3 text-right">{t.stats.tableDate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {stats.recentActivity.map((session) => {
                    const copy = t.challenges[session.challengeId];
                    const meta = CHALLENGE_VISUAL_META[session.challengeId];
                    return (
                      <tr key={session.id} className="hover:bg-[var(--bg-elevated)]">
                        <td className="px-5 py-3 font-medium text-[var(--text-primary)]">{copy.name}</td>
                        <td className="px-4 py-3 font-mono font-semibold tabular-nums" style={{ color: meta.textVar }}>
                          {formatPrimaryMetric(session.challengeId, session.primaryMetric, copy.unit)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[var(--text-secondary)]">{session.score}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[var(--text-secondary)]">
                          {typeof session.metrics.accuracy === 'number' ? `${session.metrics.accuracy}%` : '—'}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-[var(--text-muted)]">{session.localDate}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">{t.stats.achievementsHeading}</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((item) => {
            const copy = t.achievements[item.id];
            const pct = Math.min(100, Math.round((item.progress / Math.max(1, item.target)) * 100));
            return (
              <article
                key={item.id}
                className="lab-panel flex flex-col justify-between p-4"
                style={{ borderColor: item.unlocked ? 'var(--border-accent)' : 'var(--border-subtle)', opacity: item.unlocked ? 1 : 0.78 }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">{copy.title}</h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{copy.description}</p>
                  </div>
                  {item.unlocked ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--status-success)]" aria-label={t.stats.unlockedLabel} />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-label={t.stats.lockedLabel} />
                  )}
                </div>
                <div className="mt-3 space-y-1">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)]">
                    <span>{item.unlocked ? t.stats.unlockedLabel : t.stats.lockedLabel}</span>
                    <span className="tabular-nums">{item.progress}/{item.target}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: item.unlocked ? 'var(--status-success)' : 'var(--accent-primary)' }} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title={t.stats.resetDialogTitle}
        description={t.stats.resetDialogBody}
        cancelLabel={t.stats.resetDialogCancel}
        confirmLabel={t.stats.resetDialogConfirm}
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export default StatsPage;
