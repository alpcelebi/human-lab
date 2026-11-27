import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Play } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { createSeededRng } from '../engine/prng';
import {
  AIM_DEFAULT_PADDING,
  AIM_DEFAULT_RADIUS,
  createAimTrainerState,
  interruptAimTrainer,
  registerAimHit,
  registerAimMiss,
  startAimTrainer,
  toAimTrainerSessionMetrics,
  type AimBounds,
  type AimTrainerState,
} from '../engine/aimTrainer';
import type { SessionMetrics } from '../types/lab';

interface AimTrainerGameProps {
  seed?: number;
  onComplete: (metrics: SessionMetrics) => void;
}

export function AimTrainerGame({ seed, onComplete }: AimTrainerGameProps) {
  const { t } = useI18n();
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const rngRef = useRef<() => number>(
    seed !== undefined ? createSeededRng(seed) : Math.random,
  );

  const [bounds, setBounds] = useState<AimBounds>({
    width: 600,
    height: 360,
    padding: AIM_DEFAULT_PADDING,
    radius: AIM_DEFAULT_RADIUS,
  });

  const [state, setState] = useState<AimTrainerState>(() =>
    createAimTrainerState(bounds),
  );

  useEffect(() => {
    const el = arenaRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const radius = rect.width < 420 ? 20 : AIM_DEFAULT_RADIUS;
        setBounds({
          width: Math.floor(rect.width),
          height: Math.floor(rect.height),
          padding: AIM_DEFAULT_PADDING,
          radius,
        });
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        setState((prev) => interruptAimTrainer(prev));
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (state.phase === 'finished' && !completedRef.current) {
      completedRef.current = true;
      onComplete(toAimTrainerSessionMetrics(state));
    }
  }, [state, onComplete]);

  const handleStart = useCallback(() => {
    completedRef.current = false;
    setState((prev) =>
      startAimTrainer(prev, performance.now(), bounds, rngRef.current),
    );
  }, [bounds]);

  const handleArenaMiss = (e: React.PointerEvent<HTMLDivElement>) => {
    if (state.phase !== 'active') return;
    if (e.target === e.currentTarget) {
      setState((prev) => registerAimMiss(prev));
    }
  };

  const handleTargetHit = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (state.phase !== 'active') return;
    setState((prev) =>
      registerAimHit(prev, performance.now(), bounds, rngRef.current),
    );
  };

  const handleTargetKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (state.phase === 'active') {
        setState((prev) =>
          registerAimHit(prev, performance.now(), bounds, rngRef.current),
        );
      }
    }
  };

  const remaining = Math.max(0, state.totalTargets - state.hits);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-semibold tabular-nums">
            {t.games.aim.targetsRemaining}: {remaining}/{state.totalTargets}
          </span>
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
            {t.games.aim.accuracy}: {state.accuracy}%
          </span>
          {state.averageMs > 0 ? (
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
              {t.games.aim.avgTargetTime}: {state.averageMs} ms
            </span>
          ) : null}
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          {t.games.aim.misses}: {state.misses}
        </span>
      </div>

      <div
        ref={arenaRef}
        onPointerDown={handleArenaMiss}
        role="region"
        aria-label={t.games.aim.arenaLabel}
        data-testid="aim-arena"
        className="lab-grid-bg relative h-[320px] w-full overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-elevated)] sm:h-[380px]"
        style={{ touchAction: state.phase === 'active' ? 'none' : 'auto' }}
      >
        {state.phase === 'idle' || state.phase === 'interrupted' ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
            <Crosshair
              className="h-10 w-10"
              style={{ color: 'var(--accent-aim-text)' }}
              aria-hidden="true"
            />
            <p className="max-w-sm text-sm text-[var(--text-secondary)]">
              {state.phase === 'interrupted'
                ? t.shell.pausedVisibilityBody
                : t.games.aim.tapTargetHint}
            </p>
            <button
              type="button"
              onClick={handleStart}
              data-testid="aim-start"
              className="lab-transition inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold active:scale-[0.98]"
              style={{ backgroundColor: 'var(--accent-aim-solid)', color: 'var(--accent-aim-ink)' }}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>
                {state.phase === 'interrupted'
                  ? t.shell.restartRound
                  : t.shell.startNow}
              </span>
            </button>
          </div>
        ) : null}

        {state.phase === 'active' && state.currentTarget ? (
          <button
            type="button"
            onPointerDown={handleTargetHit}
            onKeyDown={handleTargetKeyDown}
            data-testid="aim-target"
            aria-label={`${t.games.aim.targetButtonLabel} (${state.hits + 1}/${state.totalTargets})`}
            className="absolute flex cursor-crosshair items-center justify-center rounded-full border-2 border-white shadow-lg focus-visible:outline-[3px]"
            style={{
              width: `${bounds.radius * 2}px`,
              height: `${bounds.radius * 2}px`,
              left: `${state.currentTarget.x - bounds.radius}px`,
              top: `${state.currentTarget.y - bounds.radius}px`,
              backgroundColor: 'var(--accent-aim)',
            }}
          >
            <span className="h-3 w-3 rounded-full bg-white" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
