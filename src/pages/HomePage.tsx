import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, BarChart3, CalendarCheck2, CheckCircle2, Flame, History, ShieldAlert, Trophy } from 'lucide-react';
import heroLabArtworkUrl from '../assets/hero-lab-artwork.jpg';
import heroTelemetryUrl from '../assets/hero-telemetry.svg';
import labEmblemUrl from '../assets/lab-emblem.svg';
import { ChallengeArtwork } from '../components/icons/ChallengeArtwork';
import { useI18n } from '../context/I18nContext';
import { CHALLENGE_VISUAL_META, formatPrimaryMetric, useLab } from '../context/LabContext';
import { CHALLENGE_IDS } from '../types/lab';

export function HomePage() {
  const { t, setPageTitle } = useI18n();
  const { stats, daily, streak, achievements } = useLab();

  useEffect(() => {
    setPageTitle(t.meta.homeTitle);
  }, [setPageTitle, t.meta.homeTitle]);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const bestCount = Object.keys(stats.personalBests).length;
  const latestRun = stats.recentActivity[0] ?? null;

  const dailyMeta = CHALLENGE_VISUAL_META[daily.challengeId];
  const dailyCopy = t.challenges[daily.challengeId];
  const dailyHref = daily.difficulty
    ? `/challenge/${daily.challengeId}?daily=1&difficulty=${daily.difficulty}`
    : `/challenge/${daily.challengeId}?daily=1`;

  return (
    <div className="lab-grid-bg">
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero */}
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border-accent)] bg-[var(--bg-surface)] px-3.5 py-1.5 shadow-sm">
              <img src={labEmblemUrl} alt="" width={20} height={20} className="h-5 w-5 shrink-0" />
              <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--accent-primary)]">
                {t.home.badge}
              </span>
            </div>

            <h1 id="main-heading" tabIndex={-1} className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl sm:leading-[1.08]">
              {t.home.heroTitle}
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              {t.home.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/challenge/reaction"
                className="lab-transition inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-[var(--accent-primary-ink)] no-underline hover:bg-[var(--accent-primary-hover)]"
              >
                <span>{t.home.heroPrimaryCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/stats"
                className="lab-transition inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] no-underline hover:bg-[var(--bg-elevated)]"
              >
                <BarChart3 className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{t.home.heroSecondaryCta}</span>
              </Link>
            </div>

            <dl aria-label={t.home.heroStatsLabel} className="grid max-w-lg grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[var(--text-muted)]">{t.home.sessionsDone}</dt>
                <dd className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">{stats.totalSessions}</dd>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[var(--text-muted)]">{t.home.bestRecorded}</dt>
                <dd className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">{bestCount}/6</dd>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[var(--text-muted)]">{t.home.dailyStreak}</dt>
                <dd className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">{streak.currentStreak}</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-5">
            <div className="lab-panel space-y-2.5 overflow-hidden bg-[#070b14] p-3">
              <img
                src={heroLabArtworkUrl}
                alt={t.home.heroArtworkAlt}
                width={1024}
                height={576}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="h-auto w-full rounded-xl object-cover"
              />
              <img
                src={heroTelemetryUrl}
                alt=""
                width={720}
                height={480}
                className="h-auto w-full rounded-xl border border-slate-800/80"
              />
            </div>
          </div>
        </section>

        {/* Daily Protocol + Telemetry Overview */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lab-panel flex flex-col justify-between p-6 lg:col-span-7" style={{ backgroundImage: `linear-gradient(125deg, ${dailyMeta.softVar}, transparent 60%)` }}>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-bold tracking-wider" style={{ backgroundColor: 'var(--bg-surface)', borderColor: dailyMeta.accentVar, color: dailyMeta.textVar }}>
                  <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.home.dailyBadge} · {daily.localDate}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums">
                  <Flame className="h-3.5 w-3.5 text-[var(--accent-attention-text)]" aria-hidden="true" />
                  <span>{streak.currentStreak} {t.home.dailyStreak}</span>
                </span>
              </div>

              <div className="flex items-start gap-4">
                <div style={{ color: dailyMeta.textVar }}>
                  <ChallengeArtwork challengeId={daily.challengeId} className="h-12 w-12 shrink-0" />
                </div>
                <div>
                  <p className="text-xs font-semibold tracking-wide uppercase text-[var(--text-muted)]">{t.home.dailyTitle}</p>
                  <h2 className="mt-0.5 font-display text-2xl font-bold text-[var(--text-primary)]">
                    {dailyCopy.name}{daily.difficulty ? ` · ${t.games.math[daily.difficulty]}` : ''}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">{dailyCopy.description}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                {daily.completed ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" aria-hidden="true" />
                    <span className="text-[var(--status-success)]">{t.home.dailyCompleted}</span>
                  </>
                ) : (
                  <span className="text-[var(--text-secondary)]">{t.home.dailyPending}</span>
                )}
              </span>
              <Link
                to={dailyHref}
                data-testid="daily-challenge-cta"
                className="lab-transition inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold no-underline active:scale-[0.98]"
                style={{ backgroundColor: dailyMeta.solidVar, color: dailyMeta.inkVar }}
              >
                <span>{daily.completed ? t.home.dailyReplay : t.home.dailyStart}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lab-panel flex flex-col justify-between p-6 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
                  <History className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{t.home.overviewTitle}</span>
                </h2>
                <Link to="/stats" className="text-xs font-semibold text-[var(--accent-primary)] no-underline hover:underline">
                  {t.home.viewAllStats}
                </Link>
              </div>

              {stats.totalSessions === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 text-sm text-[var(--text-secondary)]">
                  {t.home.noSessionsYet}
                </p>
              ) : (
                <div className="space-y-3">
                  {latestRun ? (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                      <p className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
                        {t.home.recentLabel} · {latestRun.localDate}
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="font-display text-base font-semibold text-[var(--text-primary)]">
                          {t.challenges[latestRun.challengeId].name}
                        </span>
                        <span className="font-mono text-base font-bold tabular-nums" style={{ color: CHALLENGE_VISUAL_META[latestRun.challengeId].textVar }}>
                          {formatPrimaryMetric(latestRun.challengeId, latestRun.primaryMetric, t.challenges[latestRun.challengeId].unit)}
                        </span>
                      </div>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 gap-2">
                    {CHALLENGE_IDS.slice(0, 4).map((cid) => {
                      const pb = stats.personalBests[cid];
                      const cCopy = t.challenges[cid];
                      return (
                        <div key={cid} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                          <p className="truncate text-[11px] text-[var(--text-muted)]">{cCopy.shortName}</p>
                          <p className="font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                            {pb ? formatPrimaryMetric(cid, pb.bestMetric, cCopy.unit) : t.home.notTestedYet}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <Award className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>
                  <strong className="font-mono text-[var(--text-primary)]">{unlockedCount}/{achievements.length}</strong>{' '}
                  {t.home.achievementsUnlockedOf}
                </span>
              </div>
              <Link to="/stats" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] no-underline hover:underline">
                <span>{t.home.achievementsHeading}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 6 Challenge Cards */}
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">{t.home.challengesHeading}</h2>
            <p className="text-sm text-[var(--text-secondary)]">{t.home.challengesSubheading}</p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CHALLENGE_IDS.map((cid) => {
              const meta = CHALLENGE_VISUAL_META[cid];
              const copy = t.challenges[cid];
              const pb = stats.personalBests[cid];
              return (
                <article key={cid} className="lab-panel lab-transition flex flex-col justify-between p-5 hover:border-[var(--border-strong)]">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div style={{ color: meta.textVar }}>
                        <ChallengeArtwork challengeId={cid} className="h-11 w-11" />
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums" style={{ backgroundColor: meta.softVar, borderColor: meta.accentVar, color: meta.textVar }}>
                        <Trophy className="h-3 w-3" aria-hidden="true" />
                        <span>{pb ? `${t.home.bestPrefix}: ${formatPrimaryMetric(cid, pb.bestMetric, copy.unit)}` : t.home.notTestedYet}</span>
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-xl font-bold text-[var(--text-primary)]">{copy.name}</h3>
                    <p className="mt-1 text-xs font-medium text-[var(--text-muted)]">{copy.tagline}</p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">{copy.description}</p>
                  </div>
                  <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                    <Link
                      to={`/challenge/${cid}`}
                      data-testid={`challenge-card-${cid}`}
                      className="lab-transition inline-flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] no-underline hover:border-[var(--border-strong)] hover:bg-[var(--bg-interactive)]"
                    >
                      <span>{t.home.startChallenge}</span>
                      <ArrowRight className="h-4 w-4" style={{ color: meta.textVar }} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Entertainment Disclaimer */}
        <section aria-label={t.home.disclaimerTitle} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-warning)]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">{t.home.disclaimerTitle}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">{t.home.disclaimerBody}</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
