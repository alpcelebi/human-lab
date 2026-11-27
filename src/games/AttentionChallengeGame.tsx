import { useCallback, useEffect, useRef, useState } from 'react';
import { PauseCircle, Play } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { createSeededRng } from '../engine/prng';
import {
  ATTENTION_DURATION_MS,
  createAttentionState,
  finishAttentionChallenge,
  startAttentionChallenge,
  submitAttentionChoice,
  toAttentionSessionMetrics,
  type AttentionCell,
  type AttentionState,
} from '../engine/attentionChallenge';
import type { SessionMetrics } from '../types/lab';

interface AttentionChallengeGameProps {
  seed?: number;
  onComplete: (metrics: SessionMetrics) => void;
}

function AttentionSymbolSvg({ cell }: { cell: AttentionCell }) {
  const dash = cell.hasStrokeBreak ? '18 6' : undefined;
  const strokeProps = {
    stroke: 'currentColor',
    strokeWidth: 2.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    strokeDasharray: dash,
    fill: 'none',
  };

  return (
    <svg
      viewBox="0 0 40 40"
      className="h-8 w-8 sm:h-9 sm:w-9"
      style={{ transform: `rotate(${cell.rotationDeg}deg)` }}
      aria-hidden="true"
    >
      {cell.shape === 'circle' ? (
        <circle cx="20" cy="20" r="11" {...strokeProps} />
      ) : null}
      {cell.shape === 'triangle' ? (
        <polygon points="20,8 32,30 8,30" {...strokeProps} />
      ) : null}
      {cell.shape === 'square' ? (
        <rect x="9" y="9" width="22" height="22" rx="2" {...strokeProps} />
      ) : null}
      {cell.shape === 'diamond' ? (
        <polygon points="20,7 33,20 20,33 7,20" {...strokeProps} />
      ) : null}
      {cell.shape === 'hexagon' ? (
        <polygon
          points="20,7 31,13.5 31,26.5 20,33 9,26.5 9,13.5"
          {...strokeProps}
        />
      ) : null}
      {cell.shape === 'cross' ? (
        <g {...strokeProps}>
          <line x1="20" y1="8" x2="20" y2="32" />
          <line x1="8" y1="20" x2="32" y2="20" />
        </g>
      ) : null}
      {cell.hasInnerDot ? (
        <circle cx="20" cy="20" r="2.75" fill="currentColor" />
      ) : null}
    </svg>
  );
}

export function AttentionChallengeGame({
  seed,
  onComplete,
}: AttentionChallengeGameProps) {
  const { t } = useI18n();
  const [state, setState] = useState<AttentionState>(() =>
    createAttentionState(),
  );
  const [remainingMs, setRemainingMs] = useState<number>(ATTENTION_DURATION_MS);
  const [paused, setPaused] = useState(false);

  const remainingRef = useRef<number>(ATTENTION_DURATION_MS);
  const endTimeRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const rngRef = useRef<() => number>(
    seed !== undefined ? createSeededRng(seed) : Math.random,
  );

  useEffect(() => {
    if (state.phase !== 'active' || paused) return;

    endTimeRef.current = performance.now() + remainingRef.current;
    const interval = window.setInterval(() => {
      if (endTimeRef.current === null) return;
      const left = Math.max(0, endTimeRef.current - performance.now());
      remainingRef.current = left;
      setRemainingMs(left);
      if (left <= 0) {
        window.clearInterval(interval);
        setState((prev) => finishAttentionChallenge(prev));
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [state.phase, paused]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && state.phase === 'active' && !paused) {
        if (endTimeRef.current !== null) {
          remainingRef.current = Math.max(
            0,
            endTimeRef.current - performance.now(),
          );
          setRemainingMs(remainingRef.current);
        }
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [state.phase, paused]);

  useEffect(() => {
    if (state.phase === 'finished' && !completedRef.current) {
      completedRef.current = true;
      onComplete(toAttentionSessionMetrics(state));
    }
  }, [state, onComplete]);

  const handleStart = useCallback(() => {
    completedRef.current = false;
    remainingRef.current = ATTENTION_DURATION_MS;
    setRemainingMs(ATTENTION_DURATION_MS);
    setPaused(false);
    setState((prev) =>
      startAttentionChallenge(prev, performance.now(), rngRef.current),
    );
  }, []);

  const handleSelectCell = (index: number) => {
    if (state.phase !== 'active' || paused) return;
    setState((prev) =>
      submitAttentionChoice(prev, index, performance.now(), rngRef.current),
    );
  };

  if (state.phase === 'idle') {
    return (
      <div className="space-y-6 py-4 text-center">
        <ol className="mx-auto max-w-lg space-y-2 text-left text-sm text-[var(--text-secondary)]">
          {t.challenges.attention.instructions.map((line, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="font-mono font-semibold text-[var(--accent-attention-text)]">
                0{i + 1}
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={handleStart}
          data-testid="attention-start"
          className="lab-transition inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-base font-semibold active:scale-[0.98]"
          style={{ backgroundColor: 'var(--accent-attention-solid)', color: 'var(--accent-attention-ink)' }}
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>{t.shell.startNow}</span>
        </button>
      </div>
    );
  }

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const round = state.currentRound;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-semibold tabular-nums">
            {t.games.attention.timeLeft}: {secondsLeft}s
          </span>
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
            {t.games.attention.score}:{' '}
            <strong style={{ color: 'var(--accent-attention-text)' }}>
              {state.score}
            </strong>
          </span>
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
            {t.games.attention.streak}: {state.streak}
          </span>
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          {t.games.attention.accuracy}: {state.accuracy}%
        </span>
      </div>

      {paused ? (
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 text-center">
          <PauseCircle
            className="mx-auto h-8 w-8 text-[var(--status-warning)]"
            aria-hidden="true"
          />
          <h2 className="mt-2 font-display text-lg font-semibold">
            {t.shell.pausedVisibilityTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t.shell.pausedVisibilityBody}
          </p>
          <button
            type="button"
            onClick={() => setPaused(false)}
            className="mt-4 min-h-[44px] cursor-pointer rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-sm font-semibold text-[var(--accent-primary-ink)]"
          >
            {t.shell.resumeRound}
          </button>
        </div>
      ) : round ? (
        <div className="space-y-3">
          <p className="text-center text-xs font-medium text-[var(--text-secondary)]">
            {t.games.attention.findOddOne}
          </p>
          <div
            role="group"
            aria-label={t.games.attention.gridLabel}
            data-testid="attention-grid"
            className="mx-auto grid w-full max-w-[400px] gap-2"
            style={{
              gridTemplateColumns: `repeat(${round.gridSize}, minmax(0, 1fr))`,
            }}
          >
            {round.cells.map((cell) => (
              <button
                key={cell.index}
                type="button"
                onClick={() => handleSelectCell(cell.index)}
                data-testid={`attention-cell-${cell.index}`}
                data-odd={cell.isOdd ? 'true' : 'false'}
                aria-label={`${t.games.attention.itemLabel} ${cell.index + 1}`}
                className="lab-transition flex aspect-square cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-attention)] hover:bg-[var(--accent-attention-soft)] active:scale-[0.96]"
              >
                <AttentionSymbolSvg cell={cell} />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
