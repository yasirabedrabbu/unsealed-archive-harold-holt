import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from './theme';

const {colors} = theme;

export const BgMesh: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const x1 = 30 + Math.sin(t * 0.21) * 14, y1 = 35 + Math.cos(t * 0.17) * 12;
  const x2 = 72 + Math.cos(t * 0.15) * 12, y2 = 70 + Math.sin(t * 0.19) * 10;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(60% 55% at ${x1}% ${y1}%, rgba(185,120,42,0.34), transparent 70%),
                     radial-gradient(55% 55% at ${x2}% ${y2}%, rgba(120,24,24,0.30), transparent 70%),
                     linear-gradient(180deg, ${colors.charcoal}, ${colors.bg})`,
      }}
    />
  );
};

export const Legibility: React.FC = () => (
  <AbsoluteFill
    style={{
      background: 'linear-gradient(to top, rgba(8,6,4,0.80) 0%, rgba(8,6,4,0.46) 17%, rgba(8,6,4,0) 40%), linear-gradient(to bottom, rgba(8,6,4,0.35) 0%, rgba(8,6,4,0) 16%)',
      translate: '-1px 0px'
    }}
  />
);

export const Grade: React.FC = () => (
  <AbsoluteFill style={{background: 'linear-gradient(135deg, rgba(242,165,58,0.07), rgba(40,10,10,0.10))', mixBlendMode: 'soft-light'}} />
);

export const GrainVignette: React.FC = () => {
  const f = useCurrentFrame();
  const k = Math.floor(f / 2) % 3;
  return (
    <>
      <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.2}}>
        {[0, 1, 2].map((i) => (
          <Img key={i} src={staticFile(`grain/grain${i}.png`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: i === k ? 1 : 0}} />
        ))}
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(0,0,0,0.62) 100%)'}} />
    </>
  );
};