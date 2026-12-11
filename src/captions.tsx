import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from './theme';
import timeline from './timeline.json';

type W = {w: string; t0: number; t1: number};
type Page = {t0: number; t1: number; words: W[]};
const pages = timeline.captions as Page[];

export const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const page = pages.find((c) => t >= c.t0 - 0.05 && t < c.t1);
  if (!page) return null;
  const outP = interpolate(t, [page.t1 - 0.16, page.t1], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: theme.ease.inCubic});
  const inP = interpolate(f, [Math.round(page.t0 * fps) - 2, Math.round(page.t0 * fps) + 5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: theme.ease.outCubic});
  return (
    <div style={{position: 'absolute', left: 72, right: 72, bottom: 92, display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
      <div
        style={{
          maxWidth: 1500, padding: '18px 30px 20px', borderRadius: 22,
          display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 2,
          background: 'rgba(8,6,4,0.78)', border: '2px solid rgba(242,165,58,0.38)',
          boxShadow: '0 12px 34px rgba(0,0,0,0.35)',
          opacity: outP, transform: `translateY(${(1 - inP) * 18 + (1 - outP) * 10}px) scale(${0.97 + inP * 0.03})`,
        }}
      >
        {page.words.map((w, i) => {
          const wp = interpolate(t, [w.t0 - 0.05, w.t0 + 0.12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: theme.ease.outCubic});
          const active = t >= w.t0 - 0.02 && t < w.t1 + 0.03;
          return (
            <span
              key={i}
              style={{
                fontFamily: theme.fonts.body, fontWeight: 800, fontSize: 54, lineHeight: '64px',
                color: active ? '#17110d' : theme.colors.paper,
                background: active ? theme.colors.amber : 'transparent',
                borderRadius: 10, padding: '0 8px',
                opacity: wp, transform: `translateY(${(1 - wp) * 14}px) scale(${active ? 1.04 : 0.98 + 0.02 * wp})`,
                textShadow: '0 3px 16px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.9), 0 1px 0 rgba(0,0,0,0.8)',
                display: 'inline-block',
              }}
            >
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};
