import type { ChallengeId, SessionMetrics } from '../../types/lab';

export interface ResultCardDrawOptions {
  challengeId: ChallengeId;
  challengeName: string;
  subtitle: string;
  primaryLabel: string;
  primaryValue: string;
  metrics: SessionMetrics;
  secondaryMetrics: Array<{ label: string; value: string }>;
  isNewRecord: boolean;
  newRecordLabel: string;
  footerBrand: string;
  dateLabel: string;
  recordedAt: string;
  siteUrl: string;
  accentColor: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderResultCardToCanvas(options: ResultCardDrawOptions): HTMLCanvasElement {
  const width = 1200;
  const height = 630;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Deep obsidian/navy lab background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#070b14');
  bgGrad.addColorStop(0.55, '#0d1322');
  bgGrad.addColorStop(1, '#10192e');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Precision laboratory grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < width; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 40; gy < height; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  // Subtle accent glow on top-right
  const radial = ctx.createRadialGradient(980, 120, 20, 980, 120, 420);
  radial.addColorStop(0, `${options.accentColor}33`);
  radial.addColorStop(1, 'rgba(7, 11, 20, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  drawRoundedRect(ctx, 44, 44, width - 88, height - 88, 28);
  ctx.fillStyle = 'rgba(13, 19, 34, 0.85)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.stroke();

  // Top accent bar
  drawRoundedRect(ctx, 44, 44, width - 88, 8, 4);
  ctx.fillStyle = options.accentColor;
  ctx.fill();

  // Brand Header
  ctx.fillStyle = options.accentColor;
  ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('HUMAN LAB // TELEMETRY RECORD', 92, 112);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(options.subtitle, width - 92, 112);
  ctx.textAlign = 'left';

  // Challenge Name
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 54px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(options.challengeName, 92, 196);

  // Optional New Record Badge
  if (options.isNewRecord) {
    const badgeText = `★ ${options.newRecordLabel}`;
    ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
    const textW = ctx.measureText(badgeText).width;
    const badgeW = textW + 36;
    drawRoundedRect(ctx, 92, 224, badgeW, 38, 10);
    ctx.fillStyle = `${options.accentColor}2b`;
    ctx.fill();
    ctx.strokeStyle = options.accentColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(badgeText, 110, 249);
  }

  // Primary Metric Panel
  drawRoundedRect(ctx, 92, 288, 480, 182, 20);
  ctx.fillStyle = 'rgba(19, 28, 49, 0.9)';
  ctx.fill();
  ctx.strokeStyle = `${options.accentColor}66`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(options.primaryLabel.toUpperCase(), 124, 336);

  ctx.fillStyle = options.accentColor;
  ctx.font = '700 84px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(options.primaryValue, 124, 430);

  // Secondary Metrics Grid (up to 3)
  const items = options.secondaryMetrics.slice(0, 3);
  items.forEach((item, index) => {
    const boxX = 604;
    const boxY = 288 + index * 63;
    drawRoundedRect(ctx, boxX, boxY, 504, 52, 14);
    ctx.fillStyle = 'rgba(19, 28, 49, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(item.label, boxX + 22, boxY + 32);

    ctx.fillStyle = '#f1f5f9';
    ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(item.value, boxX + 482, boxY + 33);
    ctx.textAlign = 'left';
  });

  // Footer divider
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(92, 514);
  ctx.lineTo(width - 92, 514);
  ctx.stroke();

  // Footer Attribution & Date
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 20px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(options.footerBrand, 92, 554);

  ctx.fillStyle = '#64748b';
  ctx.font = '400 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(options.siteUrl, 92, 578);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 17px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`${options.dateLabel}: ${options.recordedAt}`, width - 92, 560);
  ctx.textAlign = 'left';

  return canvas;
}

export async function downloadResultCardPng(
  options: ResultCardDrawOptions,
  filename: string,
): Promise<void> {
  const canvas = renderResultCardToCanvas(options);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((result) => resolve(result), 'image/png'),
  );
  if (!blob) {
    throw new Error('Failed to encode PNG blob');
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
