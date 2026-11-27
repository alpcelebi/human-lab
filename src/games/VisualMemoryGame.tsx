import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Play } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { createSeededRng } from '../engine/prng';
import {
  createVisualMemoryState,
  finishVisualMemoryPreview,
  selectMemoryTile,
  startVisualMemoryLevel,
  toVisualMemorySessionMetrics,
  type VisualMemoryState,
} from '../engine/visualMemory';
import type { SessionMetrics } from '../types/lab';

interface VisualMemoryGameProps {
  seed?: number;
  onComplete: (metrics: SessionMetrics) => void;
}

export function VisualMemoryGame({ seed, onComplete }: VisualMemoryGameProps) {
  const { t } = useI18n();
  const [state, setState] = useState<VisualMemoryState>(() =>
    createVisualMemoryState(),
  );
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const rngRef = useRef<() => number>(
    seed !== undefined ? createSeededRng(seed) : Math.random,
  );

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && state.phase === 'preview') {
        clearTimers();
        setState((prev) => finishVisualMemoryPreview(prev));
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [state.phase, clearTimers]);

  useEffect(() => {
    if (state.phase === 'finished' && !completedRef.current) {
      completedRef.current = true;
      onComplete(toVisualMemorySessionMetrics(state));
    }
  }, [state, onComplete]);

  const startLevel = useCallback(
    (levelOverride?: number) => {
      clearTimers();
      setState((prev) => {
        const next = startVisualMemoryLevel(prev, levelOverride, rngRef.current);
        timerRef.current = window.setTimeout(() => {
          setState((curr) => finishVisualMemoryPreview(curr));
        }, next.previewMs);
        return next;
      });
    },
    [clearTimers],
  );

  useEffect(() => {
    if (state.phase === 'levelComplete') {
      clearTimers();
      timerRef.current = window.setTimeout(() => {
        startLevel();
      }, 650);
    }
  }, [state.phase, startLevel, clearTimers]);

  const handleTileClick = (index: number) => {
    if (state.phase !== 'recall') return;
    setState((prev) => selectMemoryTile(prev, index));
  };

  if (state.phase === 'idle') {
    return (
      <div className="space-y-6 text-center py-4">
        <ol className="mx-auto max-w-lg space-y-2 text-left text-sm text-[var(--text-secondary)]">
          {t.challenges.memory.instructions.map((line, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="font-mono font-semibold text-[var(--accent-memory-text)]">
                0{i + 1}
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => startLevel(1)}
          data-testid="memory-start"
          className="lab-transition inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-base font-semibold active:scale-[0.98]"
          style={{ backgroundColor: 'var(--accent-memory-solid)', color: 'var(--accent-memory-ink)' }}
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>{t.shell.startNow}</span>
        </button>
      </div>
    );
  }

  const totalTiles = state.gridSize * state.gridSize;
  const phaseStatus =
    state.phase === 'preview'
      ? t.games.memory.memorizePhase
      : state.phase === 'levelComplete'
        ? t.games.memory.levelCleared
        : t.games.memory.recallPhase;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs sm:text-sm">
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-semibold tabular-nums">
            {t.games.memory.level} {state.level}
          </span>
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
            {t.games.memory.gridSize}: {state.gridSize}×{state.gridSize}
          </span>
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
            {t.games.memory.tilesToFind}: {state.foundTiles.length}/{state.targets.length}
          </span>
        </div>

        <div
          className="flex items-center gap-1.5"
          aria-label={`${t.games.memory.lives}: ${state.lives}/${state.maxLives}`}
        >
          {Array.from({ length: state.maxLives }, (_, i) => {
            const active = i < state.lives;
            return (
              <Heart
                key={i}
                className="h-5 w-5"
                style={{
                  color: active ? 'var(--accent-aim)' : 'var(--border-strong)',
                  fill: active ? 'var(--accent-aim)' : 'transparent',
                }}
                aria-hidden="true"
              />
            );
          })}
        </div>
      </div>

      <p
        aria-live="polite"
        className="text-center font-mono text-xs font-semibold tracking-wide uppercase"
        style={{
          color:
            state.phase === 'preview'
              ? 'var(--accent-memory-text)'
              : state.phase === 'levelComplete'
                ? 'var(--status-success)'
                : 'var(--text-secondary)',
        }}
      >
        {phaseStatus}
      </p>

      <div
        className="mx-auto grid w-full max-w-[360px] gap-2 sm:max-w-[400px] sm:gap-2.5"
        style={{
          gridTemplateColumns: `repeat(${state.gridSize}, minmax(0, 1fr))`,
        }}
        data-testid="memory-grid"
        data-phase={state.phase}
      >
        {Array.from({ length: totalTiles }, (_, index) => {
          const isTarget = state.targets.includes(index);
          const isFound = state.foundTiles.includes(index);
          const isWrong = state.wrongTiles.includes(index);
          const isIlluminated =
            (state.phase === 'preview' && isTarget) ||
            isFound ||
            (state.phase === 'levelComplete' && isTarget);

          return (
            <button
              key={index}
              type="button"
              onClick={() => handleTileClick(index)}
              disabled={state.phase !== 'recall' || isFound || isWrong}
              data-testid={`memory-tile-${index}`}
              data-target={isTarget ? 'true' : 'false'}
              aria-label={`${t.games.memory.tileLabel} ${index + 1}`}
              className="lab-transition aspect-square w-full cursor-pointer rounded-xl border-2 active:scale-[0.96] disabled:cursor-default"
              style={{
                backgroundColor: isIlluminated
                  ? 'var(--accent-memory)'
                  : isWrong
                    ? 'var(--accent-aim-soft)'
                    : 'var(--bg-elevated)',
                borderColor: isIlluminated
                  ? '#60a5fa'
                  : isWrong
                    ? 'var(--accent-aim)'
                    : 'var(--border-subtle)',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
