import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';

const VIEWPORTS = [320, 360, 390, 430, 768, 1024, 1440, 1920] as const;
const SCREENSHOT_DIR = path.resolve('docs/qa-screenshots');

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  return errors;
}

async function assertNoHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${label}: scrollWidth (${metrics.scrollWidth}) must be <= innerWidth (${metrics.innerWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
}

function solveMathPrompt(prompt: string): number {
  const cleaned = prompt.replace(/\s+/g, ' ').trim();
  const match = cleaned.match(/^(-?\d+)\s*([+\-−×÷])\s*(-?\d+)$/);
  if (!match) {
    throw new Error(`Unable to parse math prompt: "${prompt}"`);
  }
  const left = Number(match[1]);
  const op = match[2];
  const right = Number(match[3]);
  switch (op) {
    case '+':
      return left + right;
    case '-':
    case '−':
      return left - right;
    case '×':
      return left * right;
    case '÷':
      return left / right;
    default:
      throw new Error(`Unsupported operator: "${op}"`);
  }
}

async function completeReactionChallenge(page: Page, prematureFirst = false) {
  await page.goto('/#/challenge/reaction');
  const arena = page.getByTestId('reaction-arena');
  await expect(arena).toHaveAttribute('data-phase', 'idle');

  if (prematureFirst) {
    await arena.dispatchEvent('pointerdown');
    await expect(arena).toHaveAttribute('data-phase', 'waiting');
    await page.clock.runFor(400);
    await arena.dispatchEvent('pointerdown');
    await expect(arena).toHaveAttribute('data-phase', 'tooEarly');
    await expect(page.getByText('Too early!')).toBeVisible();
  }

  for (let i = 0; i < 5; i++) {
    await arena.dispatchEvent('pointerdown');
    await expect(arena).toHaveAttribute('data-phase', 'waiting');
    await page.clock.runFor(5000);
    await expect(arena).toHaveAttribute('data-phase', 'ready');
    await page.clock.runFor(180);
    await arena.dispatchEvent('pointerdown');
    if (i < 4) {
      await expect(arena).toHaveAttribute('data-phase', 'result');
    }
  }

  await expect(page.getByText('CALIBRATION COMPLETE')).toBeVisible();
}

test.describe('Human Lab — Comprehensive E2E Suite', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'language', {
        get: () => 'en-US',
      });
    });
  });

  test('loads homepage, daily challenge card, and stats empty state with zero errors', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.goto('/#/');

    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByText("Today's Lab Protocol")).toBeVisible();
    await expect(page.getByTestId('daily-challenge-cta')).toBeVisible();

    for (const id of [
      'reaction',
      'memory',
      'aim',
      'attention',
      'math',
      'color',
    ]) {
      await expect(page.getByTestId(`challenge-card-${id}`)).toBeVisible();
    }

    await page.getByRole('link', { name: 'Telemetry', exact: true }).click();
    await expect(page).toHaveURL(/#\/stats/);
    await expect(page.getByTestId('stats-empty-state')).toBeVisible();
    await expect(page.getByTestId('reset-stats-btn')).toBeDisabled();

    expect(errors).toEqual([]);
  });

  test('Reaction Time handles premature click and completes 5 attempts + Results Share & PNG download', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.clock.install();

    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', {
        value: undefined,
        configurable: true,
      });
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text: string) => {
            (window as unknown as { __copiedText?: string }).__copiedText = text;
          },
        },
        configurable: true,
      });
    });

    await completeReactionChallenge(page, true);

    await expect(page.getByText('NEW PERSONAL RECORD')).toBeVisible();
    await expect(page.getByText('First Calibration')).toBeVisible();

    // Share fallback to clipboard
    await page.getByRole('button', { name: 'Share Result' }).click();
    await expect(
      page.getByText('Result summary copied to clipboard.'),
    ).toBeVisible();
    const copied = await page.evaluate(
      () => (window as unknown as { __copiedText?: string }).__copiedText,
    );
    expect(copied).toContain('Human Lab — Reaction Time');

    // PNG Download trigger
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PNG Card' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^human-lab-reaction-.*\.png$/);
    await expect(page.getByText('Telemetry card PNG downloaded.')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Visual Memory handles level pass and 3-life wrong tile termination', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.clock.install();
    await page.goto('/#/challenge/memory');

    await page.getByTestId('memory-start').click();
    const grid = page.getByTestId('memory-grid');
    await expect(grid).toHaveAttribute('data-phase', 'preview');

    await page.clock.runFor(1600);
    await expect(grid).toHaveAttribute('data-phase', 'recall');

    // Pass Level 1 by clicking all target tiles
    const targetIndices = await grid.evaluate((el) => {
      return Array.from(el.querySelectorAll('[data-target="true"]')).map(
        (btn) => btn.getAttribute('data-testid'),
      );
    });
    expect(targetIndices.length).toBeGreaterThanOrEqual(3);

    for (const testId of targetIndices) {
      await page.getByTestId(testId!).click();
    }
    await expect(grid).toHaveAttribute('data-phase', 'levelComplete');

    // Advance to Level 2 preview -> recall
    await page.clock.runFor(700);
    await expect(grid).toHaveAttribute('data-phase', 'preview');
    await page.clock.runFor(1600);
    await expect(grid).toHaveAttribute('data-phase', 'recall');

    // Click 3 wrong tiles to lose 3 lives
    const wrongIndices = await grid.evaluate((el) => {
      return Array.from(el.querySelectorAll('[data-target="false"]'))
        .slice(0, 3)
        .map((btn) => btn.getAttribute('data-testid'));
    });
    for (const testId of wrongIndices) {
      await page.getByTestId(testId!).click();
    }

    await expect(page.getByText('CALIBRATION COMPLETE')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Aim Trainer tracks misses and completes 30 targets', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.goto('/#/challenge/aim');

    await page.getByTestId('aim-start').click();
    const arena = page.getByTestId('aim-arena');

    // Trigger a deliberate miss on the arena background (away from target)
    const target = page.getByTestId('aim-target');
    const arenaBox = await arena.boundingBox();
    const targetBox = await target.boundingBox();
    expect(arenaBox).not.toBeNull();
    expect(targetBox).not.toBeNull();

    const missX =
      targetBox!.x - arenaBox!.x > 40 ? 12 : arenaBox!.width - 12;
    const missY =
      targetBox!.y - arenaBox!.y > 40 ? 12 : arenaBox!.height - 12;
    await arena.dispatchEvent('pointerdown', {
      clientX: arenaBox!.x + missX,
      clientY: arenaBox!.y + missY,
    });
    await expect(page.getByText('Misses: 1')).toBeVisible();

    for (let i = 0; i < 30; i++) {
      await target.dispatchEvent('pointerdown');
    }

    await expect(page.getByText('CALIBRATION COMPLETE')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Attention Challenge handles wrong & odd choices and finishes at 45s', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.clock.install();
    await page.goto('/#/challenge/attention');

    await page.getByTestId('attention-start').click();
    const grid = page.getByTestId('attention-grid');

    // Click one wrong symbol first
    const wrongCell = grid.locator('[data-odd="false"]').first();
    await wrongCell.click();
    await expect(page.getByText('Accuracy: 0%')).toBeVisible();

    // Click two odd symbols
    await grid.locator('[data-odd="true"]').click();
    await grid.locator('[data-odd="true"]').click();
    await expect(page.getByText('Accuracy: 67%')).toBeVisible();

    await page.clock.runFor(45_500);
    await expect(page.getByText('CALIBRATION COMPLETE')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Math Speed supports keyboard + keypad input, wrong answers, and finishes at 60s', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.clock.install();
    await page.goto('/#/challenge/math');

    await page.getByTestId('math-diff-easy').click();
    await page.getByTestId('math-start').click();

    // Submit a deliberately wrong answer via keypad
    const prompt1 = await page.getByTestId('math-prompt').textContent();
    const ans1 = solveMathPrompt(prompt1 ?? '');
    const wrongAns = String(ans1 + 17);
    for (const ch of wrongAns) {
      await page.getByTestId(`math-key-${ch}`).click();
    }
    await page.getByTestId('math-submit').click();
    await expect(page.getByText('0/1 (0%)')).toBeVisible();

    // Solve next question using physical keyboard (including Backspace check)
    const prompt2 = await page.getByTestId('math-prompt').textContent();
    const ans2 = solveMathPrompt(prompt2 ?? '');
    await page.keyboard.type('9');
    await page.keyboard.press('Backspace');
    await page.keyboard.type(String(ans2));
    await page.keyboard.press('Enter');
    await expect(page.getByText('1/2 (50%)')).toBeVisible();

    await page.clock.runFor(60_500);
    await expect(page.getByText('CALIBRATION COMPLETE')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Color Challenge handles level advance and 3-life wrong tile termination', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.goto('/#/challenge/color');

    await page.getByTestId('color-start').click();
    const grid = page.getByTestId('color-grid');

    // Advance Level 1 -> Level 2
    await grid.locator('[data-odd="true"]').click();
    await expect(page.getByText('Level 2')).toBeVisible();

    // Lose 3 lives by clicking wrong tiles
    for (let i = 0; i < 3; i++) {
      await grid.locator('[data-odd="false"]').first().click();
    }

    await expect(page.getByText('CALIBRATION COMPLETE')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('handles mid-game restart and mid-game navigation cleanly without errors', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.goto('/#/challenge/reaction');

    const arena = page.getByTestId('reaction-arena');
    await arena.dispatchEvent('pointerdown');
    await expect(arena).toHaveAttribute('data-phase', 'waiting');

    // Restart mid-game
    await page.getByRole('button', { name: 'Restart' }).first().click();
    await expect(arena).toHaveAttribute('data-phase', 'idle');

    // Start timed attention game and navigate away mid-game
    await page.goto('/#/challenge/attention');
    await page.getByTestId('attention-start').click();
    await expect(page.getByTestId('attention-grid')).toBeVisible();
    await page.getByRole('link', { name: 'Back to Lab' }).click();
    await expect(page).toHaveURL(/#\/$/);

    expect(errors).toEqual([]);
  });

  test('persists LocalStorage stats across reload, unlocks achievement, and resets via native <dialog>', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.clock.install();

    await completeReactionChallenge(page, false);
    await page.getByRole('link', { name: 'View Telemetry' }).click();
    await expect(page).toHaveURL(/#\/stats/);

    // Verify persistence after reload
    await page.reload();
    await expect(
      page.getByRole('definition').filter({ hasText: '1/6' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Recent Sessions' }),
    ).toBeVisible();
    await expect(page.getByText('First Calibration')).toBeVisible();

    const resetBtn = page.getByTestId('reset-stats-btn');
    await expect(resetBtn).toBeEnabled();

    // Open native dialog and verify cancel keeps data
    await resetBtn.click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
    const cancelBtn = dialog.getByRole('button', { name: 'Cancel' });
    await expect(cancelBtn).toBeFocused();
    await cancelBtn.click();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('heading', { name: 'Recent Sessions' }),
    ).toBeVisible();

    // Open again and confirm reset
    await resetBtn.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Reset Data' }).click();
    await expect(page.getByTestId('stats-empty-state')).toBeVisible();
    await expect(
      page.getByText('All local telemetry data has been cleared.'),
    ).toBeVisible();

    await page.reload();
    await expect(page.getByTestId('stats-empty-state')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('switches EN <-> TR localization and Dark <-> Light theme cleanly', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.goto('/#/');

    // Language toggle EN -> TR
    await page.getByRole('button', { name: /Language:/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
    await expect(
      page.getByRole('heading', {
        name: 'Refleks, hafıza ve odağını kalibre et.',
      }),
    ).toBeVisible();
    await expect(page.getByText('Tepki Süresi')).toBeVisible();
    await expect(page.getByText('Görsel Hafıza')).toBeVisible();

    // Check Stats page in TR
    await page.getByRole('link', { name: 'Telemetri', exact: true }).click();
    await expect(
      page.getByRole('heading', {
        name: 'Laboratuvar Telemetrisi ve Geçmiş',
      }),
    ).toBeVisible();

    // Theme toggle
    const metaScheme = page.locator('meta[name="color-scheme"]');
    await page.getByRole('button', { name: /temaya geç/i }).click();
    const firstScheme = await metaScheme.getAttribute('content');
    expect(['light', 'dark']).toContain(firstScheme);

    await page.getByRole('button', { name: /temaya geç/i }).click();
    const secondScheme = await metaScheme.getAttribute('content');
    expect(secondScheme).not.toBe(firstScheme);
    expect(['light', 'dark', 'light dark']).toContain(secondScheme);

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
    await expect(metaScheme).toHaveAttribute('content', secondScheme!);

    expect(errors).toEqual([]);
  });

  test('supports keyboard navigation on Reaction Time and touch interactions (hasTouch: true)', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors = trackErrors(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'language', { get: () => 'en-US' });
    });

    await page.goto('/#/challenge/aim');
    await page.getByTestId('aim-start').tap();
    const target = page.getByTestId('aim-target');
    await expect(target).toBeVisible();
    await target.tap();
    await expect(page.getByText('Remaining: 29/30')).toBeVisible();

    await page.goto('/#/challenge/reaction');
    const arena = page.getByTestId('reaction-arena');
    await arena.focus();
    await page.keyboard.press('Space');
    await expect(arena).toHaveAttribute('data-phase', 'waiting');

    expect(errors).toEqual([]);
    await context.close();
  });

  test('zero horizontal overflow across all 8 viewports and captures QA screenshots', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

    const captureWidths = new Set([320, 390, 768, 1440]);
    const metaScheme = page.locator('meta[name="color-scheme"]');

    // Set dark theme via localStorage + reload (without addInitScript overriding later changes)
    await page.goto('/#/');
    await page.evaluate(() => {
      localStorage.setItem('human_lab_color_scheme', 'dark');
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(metaScheme).toHaveAttribute('content', 'dark');

    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/#/');
      await page.waitForLoadState('networkidle');
      await assertNoHorizontalOverflow(page, `Home ${width}px`);

      if (captureWidths.has(width)) {
        await expect(page.locator('.lab-panel').first()).toHaveCSS('opacity', '1');
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `home-dark-${width}px.png`),
          fullPage: true,
        });
      }

      await page.goto('/#/challenge/math');
      await page.waitForLoadState('networkidle');
      await assertNoHorizontalOverflow(page, `Math ${width}px`);

      await page.goto('/#/stats');
      await page.waitForLoadState('networkidle');
      await assertNoHorizontalOverflow(page, `Stats ${width}px`);
    }

    // Verify 320px overflow in Turkish as well
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto('/#/');
    await page.getByRole('button', { name: /Language:/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
    await assertNoHorizontalOverflow(page, 'Home TR 320px');
    await page.getByRole('button', { name: /Dil:/i }).click();

    // Light theme screenshots at 390px and 1440px + Challenge & Stats views
    await page.evaluate(() => {
      localStorage.setItem('human_lab_color_scheme', 'light');
    });
    await page.reload();
    await expect(metaScheme).toHaveAttribute('content', 'light');

    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/#/');
      await page.waitForLoadState('networkidle');
      await expect(metaScheme).toHaveAttribute('content', 'light');
      await expect(page.locator('.lab-panel').first()).toHaveCSS('opacity', '1');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `home-light-${width}px.png`),
        fullPage: true,
      });

      await page.goto('/#/challenge/reaction');
      await page.waitForLoadState('networkidle');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `challenge-reaction-${width}px.png`),
        fullPage: false,
      });

      await page.goto('/#/stats');
      await page.waitForLoadState('networkidle');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `stats-light-${width}px.png`),
        fullPage: true,
      });
    }

    expect(errors).toEqual([]);
  });
});
