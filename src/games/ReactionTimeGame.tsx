import { useCallback, useEffect, useRef, useState } from 'react';
import { Info, Play } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { useLab } from '../context/LabContext';
import { createSeededRng } from '../engine/prng';
import {
  createReactionState,
  interruptReactionRound,
  registerReactionInput,
  startReactionRound,
  toReactionSessionMetrics,
  triggerReactionGo,
  type ReactionState,
} from '../engine/reactionTime';
import type { SessionMetrics } from '../types/lab';

interface ReactionTimeGameProps {
  seed?: number;
  onComplete: (metrics: SessionMetrics) => void;
}

export function ReactionTimeGame({ seed, onComplete }: ReactionTimeGameProps) {
  const { t } = useI18n();
  const { stats } = useLab();
  const personalBestMs = stats.personalBests.reaction?.bestMetric ?? null;

  const [state, setState] = useState<ReactionState>(() =>
    createReactionState(personalBestMs),
  );
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const rngRef = useRef<() => number>(
    seed !== undefined ? createSeededRng(seed) : Math.random,
  );

  const clearWaitTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        clearWaitTimer();
        setState((prev) => interruptReactionRound(prev));
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearWaitTimer();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [clearWaitTimer]);

  useEffect(() => {
    if (state.phase === 'finished' && !completedRef.current) {
      completedRef.current = true;
      onComplete(toReactionSessionMetrics(state));
    }
  }, [state, onComplete]);

  const armRound = useCallback(() => {
    clearWaitTimer();
    setState((prev) => {
      const next = startReactionRound(prev, rngRef.current);
      timerRef.current = window.setTimeout(() => {
        setState((curr) => triggerReactionGo(curr, performance.now()));
      }, next.currentWaitMs);
      return next;
    });
  }, [clearWaitTimer]);

  const handleArenaPress = useCallback(() => {
    if (
      state.phase === 'idle' ||
      state.phase === 'result' ||
      state.phase === 'tooEarly' ||
      state.phase === 'interrupted'
    ) {
      armRound();
      return;
    }

    if (state.phase === 'waiting') {
      clearWaitTimer();
      setState((prev) => registerReactionInput(prev, performance.now()));
      return;
    }

    if (state.phase === 'ready') {
      setState((prev) => registerReactionInput(prev, performance.now()));
    }
  }, [state.phase, armRound, clearWaitTimer]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      handleArenaPress();
    }
  };

  const attemptNumber = Math.min(state.attempts.length + 1, state.maxAttempts);

  const arenaColors = (() => {
    switch (state.phase) {
      case 'waiting':
        return {
          bg: 'var(--accent-aim-soft)',
          border: 'var(--accent-aim)',
          text: 'var(--accent-aim-text)',
        };
      case 'ready':
        return {
          bg: '#10b981',
          border: '#34d399',
          text: '#052e16',
        };
      case 'tooEarly':
      case 'interrupted':
        return {
          bg: 'var(--accent-attention-soft)',
          border: 'var(--accent-attention)',
          text: 'var(--accent-attention-text)',
        };
      default:
        return {
          bg: 'var(--bg-elevated)',
          border: 'var(--border-strong)',
          text: 'var(--text-primary)',
        };
    }
  })();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 font-mono">
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-semibold tabular-nums">
            {t.games.reaction.attemptOf} {attemptNumber}/{state.maxAttempts}
          </span>
          {state.averageMs !== null ? (
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
              {t.games.reaction.averageSoFar}:{' '}
              <strong style={{ color: 'var(--accent-reaction-text)' }}>
                {state.averageMs} ms
              </strong>
            </span>
          ) : null}
          {state.bestMs !== null ? (
            <span className="hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums sm:inline-flex">
              {t.games.reaction.bestSoFar}:{' '}
              <strong className="ml-1">{state.bestMs} ms</strong>
            </span>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        onPointerDown={handleArenaPress}
        onKeyDown={handleKeyDown}
        data-testid="reaction-arena"
        data-phase={state.phase}
        className="lab-transition flex min-h-[280px] w-full cursor-pointer select-none flex-col items-center justify-center rounded-2xl border-2 px-6 py-10 text-center sm:min-h-[320px]"
        style={{
          backgroundColor: arenaColors.bg,
          borderColor: arenaColors.border,
          color: arenaColors.text,
        }}
      >
        {state.phase === 'idle' ? (
          <div className="space-y-3">
            <Play className="mx-auto h-10 w-10" aria-hidden="true" />
            <p className="font-display text-2xl font-bold sm:text-3xl">
              {t.games.reaction.tapToStart}
            </p>
            <p className="font-mono text-xs opacity-75">
              {t.games.reaction.clickAnywhere}
            </p>
          </div>
        ) : null}

        {state.phase === 'waiting' ? (
          <div className="space-y-2">
            <p className="font-display text-2xl font-bold sm:text-3xl">
              {t.games.reaction.waitForGreen}
            </p>
          </div>
        ) : null}

        {state.phase === 'ready' ? (
          <div className="space-y-2">
            <p className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t.games.reaction.clickNow}
            </p>
          </div>
        ) : null}

        {state.phase === 'tooEarly' ? (
          <div className="space-y-2">
            <p className="font-display text-2xl font-bold sm:text-3xl">
              {t.games.reaction.tooEarlyTitle}
            </p>
            <p className="text-sm font-medium opacity-90">
              {t.games.reaction.tooEarlySub}
            </p>
          </div>
        ) : null}

        {state.phase === 'interrupted' ? (
          <div className="space-y-2">
            <p className="font-display text-xl font-bold sm:text-2xl">
              {t.shell.pausedVisibilityTitle}
            </p>
            <p className="text-sm opacity-90">{t.games.reaction.tooEarlySub}</p>
          </div>
        ) : null}

        {state.phase === 'result' && state.lastAttemptMs !== null ? (
          <div className="space-y-2">
            <p className="font-mono text-4xl font-bold tabular-nums sm:text-5xl">
              {state.lastAttemptMs} ms
            </p>
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              {t.games.reaction.resultMs} · {t.games.reaction.nextAttempt}
            </p>
          </div>
        ) : null}
      </button>

      {state.attempts.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2" aria-label={t.games.reaction.attemptOf}>
          {state.attempts.map((ms, idx) => (
            <span
              key={`${idx}-${ms}`}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-xs tabular-nums text-[var(--text-secondary)]"
            >
              #{idx + 1}: <strong className="text-[var(--text-primary)]">{ms} ms</strong>
            </span>
          ))}
        </div>
      ) : null}

      <p className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-reaction-text)]" aria-hidden="true" />
        <span>{t.challenges.reaction.hardwareNote}</span>
      </p>
    </div>
  );
}
