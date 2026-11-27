import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Heart, PauseCircle, Play } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { createSeededRng } from '../engine/prng';
import {
  COLOR_DURATION_MS,
  createColorChallengeState,
  finishColorChallenge,
  selectColorTile,
  startColorChallenge,
  toColorSessionMetrics,
  type ColorChallengeState,
} from '../engine/colorChallenge';
import type { SessionMetrics } from '../types/lab';

interface ColorChallengeGameProps {
  seed?: number;
  onComplete: (metrics: SessionMetrics) => void;
}

export function ColorChallengeGame({
  seed,
  onComplete,
}: ColorChallengeGameProps) {
  const { t } = useI18n();
  const [state, setState] = useState<ColorChallengeState>(() =>
    createColorChallengeState(),
  );
  const [remainingMs, setRemainingMs] = useState<number>(COLOR_DURATION_MS);
  const [paused, setPaused] = useState(false);

  const remainingRef = useRef<number>(COLOR_DURATION_MS);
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
        setState((prev) => finishColorChallenge(prev));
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
      onComplete(toColorSessionMetrics(state));
    }
  }, [state, onComplete]);

  const handleStart = useCallback(() => {
    completedRef.current = false;
    remainingRef.current = COLOR_DURATION_MS;
    setRemainingMs(COLOR_DURATION_MS);
    setPaused(false);
    setState((prev) => startColorChallenge(prev, rngRef.current));
  }, []);

  const handleTileSelect = (index: number) => {
    if (state.phase !== 'active' || paused) return;
    setState((prev) => selectColorTile(prev, index, rngRef.current));
  };

  if (state.phase === 'idle') {
    return (
      <div className="space-y-5 py-3">
        <p className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
          <Eye
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-color-text)]"
            aria-hidden="true"
          />
          <span>{t.challenges.color.accessibilityNote}</span>
        </p>

        <ol className="mx-auto max-w-lg space-y-2 text-sm text-[var(--text-secondary)]">
          {t.challenges.color.instructions.map((line, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="font-mono font-semibold text-[var(--accent-color-text)]">
                0{i + 1}
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ol>

        <div className="text-center">
          <button
            type="button"
            onClick={handleStart}
            data-testid="color-start"
            className="lab-transition inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-base font-semibold active:scale-[0.98]"
            style={{ backgroundColor: 'var(--accent-color-solid)', color: 'var(--accent-color-ink)' }}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{t.shell.startNow}</span>
          </button>
        </div>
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
            {t.games.color.timeLeft}: {secondsLeft}s
          </span>
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
            {t.games.color.level} {state.level}
          </span>
          {round ? (
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
              {t.games.color.deltaLabel}: {round.delta}
            </span>
          ) : null}
        </div>

        <div
          className="flex items-center gap-1.5"
          aria-label={`${t.games.color.lives}: ${state.lives}/${state.maxLives}`}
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

      {paused ? (
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 text-center">
          <PauseCircle
            className="mx-auto h-8 w-8 text-[var(--status-warning)]"
            aria-hidden="true"
          />
          <h2 className="mt-2 font-display text-lg font-semibold">
            {t.shell.pausedVisibilityTitle}
          </h2>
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
            {t.games.color.findOddTile}
          </p>
          <div
            data-testid="color-grid"
            className="mx-auto grid w-full max-w-[380px] gap-2"
            style={{
              gridTemplateColumns: `repeat(${round.gridSize}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: round.gridSize * round.gridSize }, (_, idx) => {
              const isOdd = idx === round.oddIndex;
              return (
                <button
                  key={`${round.level}-${idx}`}
                  type="button"
                  onClick={() => handleTileSelect(idx)}
                  data-testid={`color-tile-${idx}`}
                  data-odd={isOdd ? 'true' : 'false'}
                  aria-label={`${t.games.color.tileLabel} ${idx + 1}`}
                  className="lab-transition aspect-square w-full cursor-pointer rounded-xl border border-black/15 active:scale-[0.96]"
                  style={{
                    backgroundColor: isOdd ? round.oddCss : round.baseCss,
                  }}
                />
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
