import React from 'react';
import {AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Scene2D} from './scenes2d';
import {theme} from './theme';
import timeline from './timeline.json';
import {TimeCtx} from './vtime';


const {ease} = theme;
type Shot = {img: number; start: number; end: number; preset: string; trans: string; fx: number; fy: number};
const shots = timeline.shots as Shot[];
const OVL: Record<string, number> = {cut: 0, fade: 14, whip: 9, flash: 0, dip: 0};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
 
const ShotView: React.FC<{s: Shot; dur: number; next?: Shot; t0: number}> = ({s, dur, next, t0}) => {
  const rf = useCurrentFrame();
  const {width: w, fps} = useVideoConfig();
  const f = rf / (fps / 30);
  const p0 = Math.min(1, Math.max(0, f / Math.max(1, dur)));
  
  let z = 1.1, px = 0;
  let p = ease.kb(p0);
  switch (s.preset) {
    case 'in': z = 1.04 + 0.13 * p; break;
    case 'out': z = 1.17 - 0.13 * p; break;
    case 'panR': z = 1.14; px = -60 + 120 * p; break;
    case 'panL': z = 1.14; px = 60 - 120 * p; break;
    case 'punch': p = ease.outCubic(p0); z = 1.1 + 0.13 * p; break;
  }
  const bx = Math.sin(f / 41) * 3, by = Math.cos(f / 53) * 2;

  let opacity = 1, tx = 0, inScale = 1, bright = 1;
  if (s.trans === 'fade') {
    opacity = interpolate(f, [0, 14], [0, 1], {...clamp, easing: ease.outCubic});
    inScale = interpolate(f, [0, 14], [1.05, 1], {...clamp, easing: ease.outCubic});
  } else if (s.trans === 'whip') {
    tx = interpolate(f, [0, 9], [w * 0.92, 0], {...clamp, easing: ease.outExpo});
    inScale = interpolate(f, [0, 9], [1.08, 1], {...clamp, easing: ease.outExpo});
  } else if (s.trans === 'dip') {
    opacity = interpolate(f, [2, 20], [0, 1], {...clamp, easing: ease.outCubic});
    inScale = interpolate(f, [0, 20], [1.04, 1], {...clamp, easing: ease.outCubic});
  } else if (s.trans === 'flash') {
    inScale = interpolate(f, [0, 8], [1.09, 1], {...clamp, easing: ease.outExpo});
    bright = interpolate(f, [0, 8], [1.9, 1], {...clamp, easing: ease.outCubic});
  } else if (s.preset === 'punch') {
    inScale = interpolate(f, [0, 6], [1.05, 1], {...clamp, easing: ease.outExpo});
  }
  if (next?.trans === 'dip') opacity *= interpolate(f, [dur - 8, dur], [1, 0], {...clamp, easing: ease.inCubic});
  if (next?.trans === 'whip') {
    tx += interpolate(f, [dur, dur + 9], [0, -200], {...clamp, easing: ease.outExpo});
    bright *= interpolate(f, [dur, dur + 9], [1, 0.45], clamp);
  }

  return (
    <AbsoluteFill style={{opacity, transform: `translateX(${tx}px) scale(${inScale})`, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          transformOrigin: `${s.fx}% ${s.fy}%`,
          transform: `translate3d(${px + bx}px, ${by}px, 0) scale(${z})`,
          filter: bright !== 1 ? `brightness(${bright})` : undefined,
        }}
      >
        <TimeCtx.Provider value={t0}><Scene2D id={s.img} f={f} /></TimeCtx.Provider>
      </AbsoluteFill>
      {s.trans === 'flash' ? (
        <AbsoluteFill style={{background: theme.colors.amber, opacity: interpolate(f, [0, 7], [0.55, 0], {...clamp, easing: ease.outCubic}), mixBlendMode: 'screen'}} />
      ) : null}
    </AbsoluteFill>
  );
};

export const Shots: React.FC = () => {
  const {fps} = useVideoConfig();
  const k = fps / 30;
  return (
    <>
      {shots.map((s, i) => {
        const from = Math.round(s.start * fps);
        const end = Math.round(s.end * fps);
        const next = shots[i + 1];
        const ovl = next ? Math.round((OVL[next.trans] ?? 0) * k) : 0;
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, end - from + ovl)}>
            <ShotView s={s} dur={(end - from) / k} next={next} t0={from / fps} />
          </Sequence>
        );
      })}
    </>
  );
};
