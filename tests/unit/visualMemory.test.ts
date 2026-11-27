import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../src/engine/prng';
import {
  VISUAL_MEMORY_INITIAL_PREVIEW_MS,
  VISUAL_MEMORY_MAX_LIVES,
  VISUAL_MEMORY_MIN_PREVIEW_MS,
  createVisualMemoryState,
  finishVisualMemoryPreview,
  getMemoryLevelConfig,
  selectMemoryTile,
  startVisualMemoryLevel,
  toVisualMemorySessionMetrics,
} from '../../src/engine/visualMemory';

describe('visualMemory engine', () => {
  it('scales grid size 3x3 -> 4x4 -> 5x5 -> 6x6 and preview duration 1400ms -> 900ms', () => {
    const lv1 = getMemoryLevelConfig(1);
    expect(lv1.gridSize).toBe(3);
    expect(lv1.targetCount).toBe(3);
    expect(lv1.previewMs).toBe(VISUAL_MEMORY_INITIAL_PREVIEW_MS);

    expect(getMemoryLevelConfig(3).gridSize).toBe(4);
    expect(getMemoryLevelConfig(6).gridSize).toBe(5);
    const lv12 = getMemoryLevelConfig(12);
    expect(lv12.gridSize).toBe(6);
    expect(lv12.previewMs).toBe(VISUAL_MEMORY_MIN_PREVIEW_MS);
  });

  it('ignores duplicate clicks on already-found tiles and advances levels cleanly', () => {
    const rng = createSeededRng('memory-duplicate');
    let state = createVisualMemoryState();
    state = startVisualMemoryLevel(state, 1, rng);
    expect(state.phase).toBe('preview');
    state = finishVisualMemoryPreview(state);
    expect(state.phase).toBe('recall');

    const firstTarget = state.targets[0];
    state = selectMemoryTile(state, firstTarget);
    const afterFirstCorrect = state.correctSelections;
    const afterFirstScore = state.score;

    // Duplicate click on same found tile
    state = selectMemoryTile(state, firstTarget);
    expect(state.correctSelections).toBe(afterFirstCorrect);
    expect(state.score).toBe(afterFirstScore);

    // Complete remaining targets
    for (const target of state.targets.slice(1)) {
      state = selectMemoryTile(state, target);
    }
    expect(state.phase).toBe('levelComplete');
    expect(state.highestLevel).toBe(1);
    expect(state.accuracy).toBe(100);
  });

  it('terminates after 3 lives are lost', () => {
    const rng = createSeededRng('memory-3-lives');
    let state = createVisualMemoryState();
    state = startVisualMemoryLevel(state, 1, rng);
    state = finishVisualMemoryPreview(state);

    const nonTargets = Array.from({ length: 9 }, (_, i) => i).filter(
      (idx) => !state.targets.includes(idx),
    );

    expect(nonTargets.length).toBeGreaterThanOrEqual(VISUAL_MEMORY_MAX_LIVES);

    state = selectMemoryTile(state, nonTargets[0]);
    expect(state.lives).toBe(2);
    expect(state.phase).toBe('recall');

    // Duplicate wrong tile click should be ignored
    state = selectMemoryTile(state, nonTargets[0]);
    expect(state.lives).toBe(2);

    state = selectMemoryTile(state, nonTargets[1]);
    expect(state.lives).toBe(1);
    expect(state.phase).toBe('recall');

    state = selectMemoryTile(state, nonTargets[2]);
    expect(state.lives).toBe(0);
    expect(state.mistakes).toBe(3);
    expect(state.phase).toBe('finished');

    const metrics = toVisualMemorySessionMetrics(state);
    expect(metrics.mistakes).toBe(3);
    expect(metrics.highestLevel).toBe(0);
  });
});
