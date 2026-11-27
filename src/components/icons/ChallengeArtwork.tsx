import React from 'react';

export type ChallengeArtworkId =
  | 'reaction'
  | 'memory'
  | 'aim'
  | 'attention'
  | 'math'
  | 'color';

export interface ChallengeArtworkProps {
  challengeId: ChallengeArtworkId;
  className?: string;
}

export const ChallengeArtwork: React.FC<ChallengeArtworkProps> = ({
  challengeId,
  className = 'h-10 w-10',
}) => {
  switch (challengeId) {
    case 'reaction':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="10" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
          <circle cx="24" cy="24" r="14" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M10 24H17L20.5 14L25 34L28.5 21L31 24H38" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="2.5" fill="currentColor" />
        </svg>
      );

    case 'memory':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="10" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
          <rect x="10" y="10" width="8" height="8" rx="2" fill="currentColor" />
          <rect x="20" y="10" width="8" height="8" rx="2" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
          <rect x="30" y="10" width="8" height="8" rx="2" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
          <rect x="10" y="20" width="8" height="8" rx="2" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
          <rect x="20" y="20" width="8" height="8" rx="2" fill="currentColor" />
          <rect x="30" y="20" width="8" height="8" rx="2" fill="currentColor" fillOpacity="0.55" />
          <rect x="10" y="30" width="8" height="8" rx="2" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
          <rect x="20" y="30" width="8" height="8" rx="2" fill="currentColor" />
          <rect x="30" y="30" width="8" height="8" rx="2" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
        </svg>
      );

    case 'aim':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="10" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
          <circle cx="24" cy="24" r="13" stroke="currentColor" strokeWidth="1.75" />
          <circle cx="24" cy="24" r="7" stroke="currentColor" strokeWidth="1.75" strokeOpacity="0.7" />
          <circle cx="24" cy="24" r="2.75" fill="currentColor" />
          <path d="M24 7V13M24 35V41M7 24H13M35 24H41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'attention':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="10" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
          <circle cx="15.5" cy="15.5" r="4.5" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.75" />
          <circle cx="32.5" cy="15.5" r="4.5" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.75" />
          <circle cx="15.5" cy="32.5" r="4.5" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.75" />
          <polygon points="32.5,27 37.5,36 27.5,36" fill="currentColor" />
          <path d="M26 26L28.5 28.5M39 26L36.5 28.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'math':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="10" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
          <path d="M12 16H20M16 12V20" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
          <path d="M28 16H36" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
          <path d="M12.5 29.5L19.5 36.5M19.5 29.5L12.5 36.5" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
          <path d="M28 33H36" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
          <circle cx="32" cy="28.5" r="1.5" fill="currentColor" />
          <circle cx="32" cy="37.5" r="1.5" fill="currentColor" />
        </svg>
      );

    case 'color':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="10" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
          <circle cx="24" cy="18" r="7.5" fill="#14B8A6" fillOpacity="0.85" />
          <circle cx="18" cy="29" r="7.5" fill="#38BDF8" fillOpacity="0.78" />
          <circle cx="30" cy="29" r="7.5" fill="#10B981" fillOpacity="0.82" />
          <circle cx="24" cy="25.5" r="2.25" fill="#FFFFFF" fillOpacity="0.9" />
        </svg>
      );
  }
};

export default ChallengeArtwork;
