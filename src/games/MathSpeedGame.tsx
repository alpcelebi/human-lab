import { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, PauseCircle, Play } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { createSeededRng } from '../engine/prng';
import {
  createMathSpeedState,
  finishMathSpeed,
  MATH_DURATION_MS,
  startMathSpeed,
  submitMathAnswer,
  toMathSessionMetrics,
  type MathSpeedState,
} from '../engine/mathSpeed';
import type { MathDifficulty, SessionMetrics } from '../types/lab';

interface MathSpeedGameProps {
  seed?: number;
  initialDifficulty?: MathDifficulty;
  onComplete: (metrics: SessionMetrics) => void;
}

export function MathSpeedGame({ seed, initialDifficulty = 'medium', onComplete }: MathSpeedGameProps) {
  const { t } = useI18n();
  const [difficulty, setDifficulty] = useState<MathDifficulty>(initialDifficulty);
  const [state, setState] = useState<MathSpeedState>(() => createMathSpeedState(initialDifficulty));
  const [inputValue, setInputValue] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [remainingMs, setRemainingMs] = useState<number>(MATH_DURATION_MS);
  const [paused, setPaused] = useState(false);

  const remainingRef = useRef<number>(MATH_DURATION_MS);
  const endTimeRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const rngRef = useRef<() => number>(seed !== undefined ? createSeededRng(seed) : Math.random);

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
        setState((prev) => finishMathSpeed(prev));
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [state.phase, paused]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && state.phase === 'active' && !paused) {
        if (endTimeRef.current !== null) {
          remainingRef.current = Math.max(0, endTimeRef.current - performance.now());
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
      onComplete(toMathSessionMetrics(state));
    }
  }, [state, onComplete]);

  const handleSubmit = useCallback(() => {
    if (state.phase !== 'active' || paused) return;
    const trimmed = inputValue.trim();
    if (!trimmed || trimmed === '-') return;
    const prevCorrect = state.correct;
    const next = submitMathAnswer(state, trimmed, rngRef.current);
    setState(next);
    setInputValue('');
    setFeedback(next.correct > prevCorrect ? 'correct' : 'wrong');
  }, [state, paused, inputValue]);

  const appendChar = useCallback((char: string) => {
    setInputValue((prev) => {
      if (char === '-') return prev.startsWith('-') ? prev.slice(1) : `-${prev}`;
      if (prev.length >= 6) return prev;
      return `${prev}${char}`;
    });
  }, []);

  useEffect(() => {
    if (state.phase !== 'active' || paused) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        appendChar(e.key);
      } else if (e.key === '-') {
        e.preventDefault();
        appendChar('-');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setInputValue((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setInputValue('');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.phase, paused, appendChar, handleSubmit]);

  const handleStart = () => {
    completedRef.current = false;
    remainingRef.current = MATH_DURATION_MS;
    setRemainingMs(MATH_DURATION_MS);
    setInputValue('');
    setFeedback(null);
    setPaused(false);
    setState((prev) => startMathSpeed(prev, difficulty, rngRef.current));
  };

  if (state.phase === 'idle') {
    const tiers: Array<{ id: MathDifficulty; label: string; desc: string }> = [
      { id: 'easy', label: t.games.math.easy, desc: t.games.math.easyDesc },
      { id: 'medium', label: t.games.math.medium, desc: t.games.math.mediumDesc },
      { id: 'hard', label: t.games.math.hard, desc: t.games.math.hardDesc },
    ];
    return (
      <div className="space-y-6 py-2">
        <div>
          <p className="mb-3 text-sm font-semibold text-[var(--text-primary)]">{t.games.math.selectDifficulty}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {tiers.map((tier) => {
              const selected = difficulty === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setDifficulty(tier.id)}
                  data-testid={`math-diff-${tier.id}`}
                  aria-pressed={selected}
                  className="lab-transition cursor-pointer rounded-xl border-2 p-4 text-left"
                  style={{
                    backgroundColor: selected ? 'var(--accent-math-soft)' : 'var(--bg-elevated)',
                    borderColor: selected ? 'var(--accent-math)' : 'var(--border-subtle)',
                  }}
                >
                  <p className="font-display text-base font-bold text-[var(--text-primary)]">{tier.label}</p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{tier.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
        <div className="text-center">
          <button
            type="button"
            onClick={handleStart}
            data-testid="math-start"
            className="lab-transition inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-base font-semibold active:scale-[0.98]"
            style={{ backgroundColor: 'var(--accent-math-solid)', color: 'var(--accent-math-ink)' }}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{t.shell.startNow}</span>
          </button>
        </div>
      </div>
    );
  }

  const secondsLeft = Math.ceil(remainingMs / 1000);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-semibold tabular-nums">
            {t.games.math.timeLeft}: {secondsLeft}s
          </span>
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
            {t.games.math.score}: <strong style={{ color: 'var(--accent-math-text)' }}>{state.score}</strong>
          </span>
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 tabular-nums">
            {t.games.math.streak}: {state.streak}
          </span>
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          {state.correct}/{state.correct + state.incorrect} ({state.accuracy}%)
        </span>
      </div>

      {paused ? (
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 text-center">
          <PauseCircle className="mx-auto h-8 w-8 text-[var(--status-warning)]" aria-hidden="true" />
          <h2 className="mt-2 font-display text-lg font-semibold">{t.shell.pausedVisibilityTitle}</h2>
          <button
            type="button"
            onClick={() => setPaused(false)}
            className="mt-4 min-h-[44px] cursor-pointer rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-sm font-semibold text-[var(--accent-primary-ink)]"
          >
            {t.shell.resumeRound}
          </button>
        </div>
      ) : state.currentQuestion ? (
        <div className="mx-auto max-w-sm space-y-4">
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-6 text-center">
            <p data-testid="math-prompt" className="font-mono text-3xl font-bold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-4xl">
              {state.currentQuestion.prompt}
            </p>
            <div
              role="textbox"
              aria-readonly="true"
              aria-label={t.games.math.answerLabel}
              data-testid="math-input-display"
              className="mx-auto mt-4 flex h-14 max-w-[220px] items-center justify-center rounded-xl border-2 bg-[var(--bg-surface)] px-4 font-mono text-2xl font-bold tabular-nums"
              style={{
                borderColor:
                  feedback === 'correct'
                    ? 'var(--status-success)'
                    : feedback === 'wrong'
                      ? 'var(--status-danger)'
                      : 'var(--border-strong)',
              }}
            >
              {inputValue || <span className="opacity-30">?</span>}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => appendChar(digit)}
                data-testid={`math-key-${digit}`}
                className="lab-transition min-h-[50px] cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-mono text-xl font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-interactive)] active:scale-[0.97]"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => appendChar('-')}
              aria-label={t.games.math.negate}
              className="lab-transition min-h-[50px] cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-mono text-lg font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-interactive)]"
            >
              {t.games.math.negate}
            </button>
            <button
              type="button"
              onClick={() => appendChar('0')}
              data-testid="math-key-0"
              className="lab-transition min-h-[50px] cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-mono text-xl font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-interactive)]"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setInputValue((prev) => prev.slice(0, -1))}
              aria-label={t.games.math.backspace}
              className="lab-transition flex min-h-[50px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-interactive)]"
            >
              <Delete className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setInputValue('')}
              className="lab-transition min-h-[48px] cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              {t.games.math.clear}
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              data-testid="math-submit"
              className="lab-transition col-span-2 min-h-[48px] cursor-pointer rounded-xl font-display text-sm font-bold active:scale-[0.98]"
              style={{ backgroundColor: 'var(--accent-math-solid)', color: 'var(--accent-math-ink)' }}
            >
              {t.games.math.submit}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
