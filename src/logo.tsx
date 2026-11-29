import React from 'react';
import {theme} from './theme';

export const Logo: React.FC<{size?: number; glow?: number}> = ({size = 200, glow = 0}) => {
  const {amber, amberDeep, red, redHot, bg} = theme.colors;
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{filter: glow ? `drop-shadow(0 0 ${14 + glow * 16}px rgba(242,165,58,${0.25 + glow * 0.3}))` : undefined}}>
      <path d="M22 54 h52 l12 14 h92 a8 8 0 0 1 8 8 v82 a10 10 0 0 1 -10 10 h-144 a10 10 0 0 1 -10 -10 z" fill={amberDeep} />
      <rect x="14" y="76" width="172" height="90" rx="9" fill={amber} />
      <rect x="14" y="76" width="172" height="12" fill="#ffd089" opacity="0.35" />
      <path d="M100 96 l9 4 l10 -3 l7 8 l10 3 l-2 11 l6 9 l-8 8 l-1 11 l-11 1 l-8 8 l-10 -5 l-10 3 l-8 -9 l-10 -3 l1 -11 l-6 -9 l8 -8 l1 -11 l11 -1 z" fill={red} />
      <circle cx="100" cy="128" r="22" fill={redHot} opacity="0.5" />
      <path d="M92 100 l12 20 l-8 10 l14 22" stroke={bg} strokeWidth="5" fill="none" strokeLinejoin="round" />
    </svg>
  );
};