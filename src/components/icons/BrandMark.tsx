import React from 'react';

export interface BrandMarkProps {
  className?: string;
  showWordmark?: boolean;
  subtitle?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = '',
  showWordmark = false,
  subtitle = 'AGENTS LAB',
}) => {
  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 ${className}`.trim()} aria-hidden="true">
      <svg
        viewBox="0 0 40 40"
        className="h-8 w-8 shrink-0 sm:h-9 sm:w-9"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="1.5"
          y="1.5"
          width="37"
          height="37"
          rx="9"
          fill="#070B14"
          stroke="currentColor"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        <path
          d="M8 11V8H11M29 8H32V11M32 29V32H29M11 32H8V29"
          stroke="#38BDF8"
          strokeWidth="1.5"
          strokeLinecap="square"
          opacity="0.75"
        />
        <circle
          cx="20"
          cy="20"
          r="11.5"
          stroke="#38BDF8"
          strokeWidth="1.25"
          strokeDasharray="3 2.5"
          opacity="0.5"
        />
        <path
          d="M9.5 20H14L16.75 13L20.5 27L23.25 17.5L25 20H30.5"
          stroke="#10B981"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="20" r="2" fill="#38BDF8" />
      </svg>

      {showWordmark ? (
        <span className="flex shrink-0 flex-col leading-none whitespace-nowrap">
          <span
            className="font-display text-sm font-bold tracking-tight sm:text-base"
            translate="no"
          >
            Human Lab
          </span>
          {subtitle ? (
            <span
              className="mt-0.5 hidden font-mono text-[10px] font-medium tracking-widest opacity-70 sm:block"
              translate="no"
            >
              {subtitle}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
};

export default BrandMark;
