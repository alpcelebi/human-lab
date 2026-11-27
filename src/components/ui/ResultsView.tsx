import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Award, BarChart3, Check, Download, RotateCcw, Share2, Sparkles } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { CHALLENGE_VISUAL_META, formatPrimaryMetric } from '../../context/LabContext';
import { CHALLENGE_IDS, type ChallengeId, type RecordSessionResult } from '../../types/lab';
import { downloadResultCardPng, type ResultCardDrawOptions } from './ResultCardCanvas';

interface ResultsViewProps {
  challengeId: ChallengeId;
  result: RecordSessionResult;
  onRetry: () => void;
}

export function ResultsView({ challengeId, result, onRetry }: ResultsViewProps) {
  const { locale, t } = useI18n();
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const meta = CHALLENGE_VISUAL_META[challengeId];
  const copy = t.challenges[challengeId];
  const { session, isNewRecord, previousBestMetric, newlyUnlockedAchievements } = result;
  const metrics = session.metrics;
  const primaryFormatted = formatPrimaryMetric(challengeId, session.primaryMetric, copy.unit);

  const secondaryMetrics: Array<{ label: string; value: string }> = [
    { label: t.results.finalScore, value: `${session.score}` },
  ];
  if (typeof metrics.bestMs === 'number' && metrics.bestMs > 0) {
    secondaryMetrics.push({ label: t.results.bestMetric, value: `${metrics.bestMs} ms` });
  }
  if (typeof metrics.averageMs === 'number' && metrics.averageMs > 0 && challengeId !== 'reaction' && challengeId !== 'aim') {
    secondaryMetrics.push({ label: t.results.averageMetric, value: `${metrics.averageMs} ms` });
  }
  if (typeof metrics.accuracy === 'number') {
    secondaryMetrics.push({ label: t.results.accuracyMetric, value: `${metrics.accuracy}%` });
  }
  if (typeof metrics.smallestDelta === 'number') {
    secondaryMetrics.push({ label: t.games.color.deltaLabel, value: `${metrics.smallestDelta}` });
  }

  const nextChallengeId = CHALLENGE_IDS[(CHALLENGE_IDS.indexOf(challengeId) + 1) % CHALLENGE_IDS.length];

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3500);
  };

  const buildCardOptions = (): ResultCardDrawOptions => ({
    challengeId,
    challengeName: copy.name,
    subtitle: t.results.cardSubtitle,
    primaryLabel: copy.metricLabel,
    primaryValue: primaryFormatted,
    metrics,
    secondaryMetrics,
    isNewRecord,
    newRecordLabel: t.results.newRecordBanner,
    footerBrand: t.results.cardFooterBrand,
    dateLabel: t.results.cardDateLabel,
    recordedAt: session.localDate,
    siteUrl: typeof window !== 'undefined' ? window.location.origin : 'https://alperen.codes',
    accentColor: meta.hexFallback,
  });

  const handleDownload = async () => {
    try {
      setDownloading(true);
      await downloadResultCardPng(buildCardOptions(), `human-lab-${challengeId}-${session.localDate}.png`);
      showToast(t.results.downloadedToast);
    } catch {
      showToast(t.results.shareFailedToast);
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    const shareText = `Human Lab — ${copy.name}: ${primaryFormatted} (${t.results.finalScore}: ${session.score})`;
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `Human Lab · ${copy.name}`, text: shareText, url: shareUrl });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        showToast(t.results.copiedToast);
        return;
      } catch {
        // Ignore clipboard failure
      }
    }
    showToast(t.results.shareFailedToast);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      aria-label={t.results.completeBadge}
      className="space-y-6"
    >
      <div className="rounded-2xl border p-6 text-center" style={{ backgroundColor: meta.softVar, borderColor: meta.accentVar }}>
        <p className="font-mono text-xs font-semibold tracking-widest uppercase" style={{ color: meta.textVar }}>
          {t.results.completeBadge}
        </p>

        {isNewRecord ? (
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 font-mono text-xs font-bold tracking-wide"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: meta.accentVar, color: meta.textVar }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.results.newRecordBanner}</span>
          </motion.div>
        ) : null}

        <div className="mt-4">
          <p className="text-sm font-medium text-[var(--text-secondary)]">{copy.metricLabel}</p>
          <p className="mt-1 font-mono text-4xl font-bold tracking-tight tabular-nums sm:text-5xl" style={{ color: meta.textVar }}>
            {primaryFormatted}
          </p>
        </div>

        <p className="mt-3 text-xs text-[var(--text-secondary)]">
          {previousBestMetric === null
            ? t.results.firstBenchmark
            : `${t.results.previousBest}: ${formatPrimaryMetric(challengeId, previousBestMetric, copy.unit)}`}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {secondaryMetrics.slice(0, 3).map((item) => (
          <div key={item.label} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-center">
            <p className="text-xs text-[var(--text-muted)]">{item.label}</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">{item.value}</p>
          </div>
        ))}
      </div>

      {newlyUnlockedAchievements.length > 0 ? (
        <div className="rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] p-4">
          <p className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[var(--accent-primary)]">
            <Award className="h-4 w-4" aria-hidden="true" />
            <span>{t.results.unlockedAchievements}</span>
          </p>
          <ul className="mt-2.5 flex flex-wrap gap-2">
            {newlyUnlockedAchievements.map((id) => (
              <li key={id} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]">
                <Check className="h-3.5 w-3.5 text-[var(--status-success)]" aria-hidden="true" />
                <span>{t.achievements[id]?.title ?? id}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="lab-transition inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold active:scale-[0.98]"
            style={{ backgroundColor: meta.solidVar, color: meta.inkVar }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t.results.retry}</span>
          </button>

          <Link
            to={`/challenge/${nextChallengeId}`}
            className="lab-transition inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] no-underline hover:bg-[var(--bg-interactive)]"
          >
            <span>{t.results.nextChallenge}: {t.challenges[nextChallengeId].shortName}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            to="/stats"
            className="lab-transition inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] no-underline hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>{t.results.viewStats}</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            data-testid="download-png-btn"
            className="lab-transition inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t.results.downloadPng}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            data-testid="share-result-btn"
            className="lab-transition inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>{t.results.shareResult}</span>
          </button>
        </div>
      </div>

      <div aria-live="polite" className="min-h-[1.25rem]">
        {toastMsg ? (
          <p className="rounded-lg border border-[var(--border-accent)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]" lang={locale}>
            {toastMsg}
          </p>
        ) : null}
      </div>
    </motion.section>
  );
}
