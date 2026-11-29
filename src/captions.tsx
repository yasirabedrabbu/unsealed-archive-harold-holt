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
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 104, display: 'flex', justifyContent: 'center'}}>
      <div
        style={{
          maxWidth: 1520, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, rowGap: 4,
          opacity: outP, transform: `translateY(${(1 - inP) * 10 + (1 - outP) * 8}px)`,
        }}
      >
        {page.words.map((w, i) => {
          const wp = interpolate(t, [w.t0 - 0.05, w.t0 + 0.12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: theme.ease.outCubic});
          const active = t >= w.t0 - 0.02 && t < w.t1 + 0.03;
          return (
            <span
              key={i}
              style={{
                fontFamily: theme.fonts.body, fontWeight: 800, fontSize: 58, lineHeight: '68px',
                color: active ? theme.colors.amber : theme.colors.paper,
                opacity: wp, transform: `translateY(${(1 - wp) * 14}px) scale(${0.93 + 0.07 * wp})`,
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