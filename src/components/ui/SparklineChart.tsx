import { useId } from 'react';
import type { ProgressionPoint, ScoreDirection } from '../../types/lab';

interface SparklineChartProps {
  points: ProgressionPoint[];
  direction: ScoreDirection;
  accentColor: string;
  caption: string;
  unitLabel: string;
}

export function SparklineChart({
  points,
  direction,
  accentColor,
  caption,
  unitLabel,
}: SparklineChartProps) {
  const gradId = useId();

  if (points.length < 2) {
    return null;
  }

  const width = 640;
  const height = 200;
  const padX = 28;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const values = points.map((p) => p.value);
  let minVal = Math.min(...values);
  let maxVal = Math.max(...values);
  if (minVal === maxVal) {
    minVal = minVal - 1;
    maxVal = maxVal + 1;
  }

  const coords = points.map((point, index) => {
    const x = padX + (index / (points.length - 1)) * innerW;
    const normalized = (point.value - minVal) / (maxVal - minVal);
    // Plot higher values toward top (even for lower-is-better, keep natural scale, annotate best)
    const y = padY + (1 - normalized) * innerH;
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), point };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;

  const bestValue =
    direction === 'lower-is-better' ? Math.min(...values) : Math.max(...values);

  return (
    <figure className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={caption}
      >
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal reference gridlines */}
        {[0, 0.5, 1].map((ratio) => {
          const y = Number((padY + ratio * innerH).toFixed(1));
          return (
            <line
              key={ratio}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.1"
              strokeDasharray="4 4"
            />
          );
        })}

        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={accentColor}
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((c) => {
          const isBest = c.point.value === bestValue;
          return (
            <circle
              key={c.point.sessionId}
              cx={c.x}
              cy={c.y}
              r={isBest ? 5 : 3.5}
              fill={isBest ? accentColor : 'var(--bg-surface, #0d1322)'}
              stroke={accentColor}
              strokeWidth="2.25"
            >
              <title>{`${c.point.localDate}: ${c.point.value} ${unitLabel}`}</title>
            </circle>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs opacity-75">
        <span>{caption}</span>
        <span className="font-mono tabular-nums">
          {`${Math.min(...values)} – ${Math.max(...values)} ${unitLabel}`}
        </span>
      </figcaption>
    </figure>
  );
}
