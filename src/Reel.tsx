import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Fonts} from './fonts';
import {BgMesh, Grade, GrainVignette} from './layers';
import {Shots} from './shots';
import {Overlays} from './overlays';
import {Logo} from './logo';
import {theme} from './theme';
import timeline from './timeline.json';
import {useV} from './vtime';

const {colors: C, fonts: F, ease: E} = theme;
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export type ReelProps = {start: number; end: number; hook: string; sub: string};

/** Reel windows (seconds in the long episode). Each one is a full story beat. */
export const REELS: ({id: string} & ReelProps)[] = [
  {id: 'Reel1-Vanished', start: 0.0, end: 24.6, hook: 'A PRIME MINISTER VANISHED', sub: 'December 17, 1967'},
  {id: 'Reel2-CloseCall', start: 83.5, end: 129.0, hook: 'HE ALMOST DROWNED THERE BEFORE', sub: 'Seven months earlier'},
  {id: 'Reel3-TheDay', start: 145.3, end: 204.6, hook: 'HE WENT INTO ROUGH SEA. GONE.', sub: 'Cheviot Beach, 12:15'},
  {id: 'Reel4-Theories', start: 259.4, end: 327.8, hook: '4 THEORIES. 1 HAS EVIDENCE.', sub: 'Supported or unproven?'},
  {id: 'Reel5-NoBody', start: 336.2, end: 376.5, hook: 'NO BODY. NO INQUEST.', sub: 'The law that fed a legend'},
  {id: 'Reel6-Eighty5', start: 409.9, end: 442.5, hook: 'HE WAS ONE OF 85', sub: 'The twist nobody tells'},
];

export const TAIL = 2.2; // seconds of end card after the voice cut

type W = {w: string; t0: number; t1: number};
type Page = {t0: number; t1: number; words: W[]};
const pages = timeline.captions as Page[];

const ReelCaptions: React.FC<{start: number; end: number}> = ({start, end}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps + start;
  if (t > end) return null;
  const page = pages.find((c) => t >= c.t0 - 0.05 && t < c.t1);
  if (!page) return null;
  const inP = interpolate(t, [page.t0 - 0.05, page.t0 + 0.12], [0, 1], {...cl, easing: E.outCubic});
  return (
    <div style={{position: 'absolute', left: 72, right: 72, top: 1230, display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
      <div style={{maxWidth: 900, padding: '16px 24px 18px', borderRadius: 20, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 10px', background: 'rgba(8,6,4,0.78)', border: '2px solid rgba(242,165,58,0.38)', boxShadow: '0 12px 34px rgba(0,0,0,0.4)', opacity: inP, transform: `translateY(${(1 - inP) * 20}px) scale(${0.96 + inP * 0.04})`}}>
        {page.words.map((w, i) => {
          const active = t >= w.t0 - 0.02 && t < w.t1 + 0.03;
          const said = t >= w.t0;
          return (
            <span
              key={i}
              style={{
                fontFamily: F.body, fontWeight: 800, fontSize: 62, lineHeight: '74px', textTransform: 'uppercase',
                padding: '0 10px', borderRadius: 12,
                color: active ? '#120f0c' : said ? C.paper : 'rgba(243,237,226,0.55)',
                background: active ? C.amber : 'transparent',
                transform: `translateY(${active ? -2 : 0}px) scale(${active ? 1.06 : 1})`,
                textShadow: active ? 'none' : '0 4px 18px rgba(0,0,0,0.95), 0 0 3px #000',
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

const Hook: React.FC<{hook: string; sub: string}> = ({hook, sub}) => {
  const f = useV();
  const p = interpolate(f, [0, 12], [0, 1], {...cl, easing: E.outExpo});
  const out = interpolate(f, [80, 92], [1, 0], cl);
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 170, textAlign: 'center', opacity: out}}>
      <div style={{display: 'inline-block', background: C.red, color: C.paper, fontFamily: F.display, fontSize: 108, lineHeight: '112px', padding: '14px 30px', transform: `scale(${1.25 - 0.25 * p}) rotate(-1.5deg)`, opacity: p, boxShadow: '0 20px 60px rgba(0,0,0,0.6)'}}>
        {hook}
      </div>
      <div style={{marginTop: 26, fontFamily: F.type, fontSize: 44, color: C.amber, letterSpacing: 4, opacity: interpolate(f, [10, 22], [0, 1], cl)}}>{sub}</div>
    </div>
  );
};

const EndCard: React.FC = () => {
  const f = useV();
  const p = interpolate(f, [0, 14], [0, 1], {...cl, easing: E.outExpo});
  return (
    <AbsoluteFill style={{background: `rgba(10,8,6,${0.82 * p})`, alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 30}}>
      <div style={{transform: `scale(${0.6 + 0.4 * p})`, opacity: p}}><Logo size={260} glow={p} /></div>
      <div style={{fontFamily: F.display, fontSize: 110, color: C.paper, letterSpacing: 6, opacity: p}}>UNSEALED ARCHIVE</div>
      <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 48, color: '#120f0c', background: C.amber, padding: '18px 40px', borderRadius: 60, opacity: interpolate(f, [12, 24], [0, 1], cl)}}>FULL CASE ON THE CHANNEL</div>
    </AbsoluteFill>
  );
};

export const Reel: React.FC<ReelProps> = ({start, end, hook, sub}) => {
  const {fps} = useVideoConfig();
  const sF = Math.round(start * fps);
  const voiceLen = Math.round((end - start) * fps);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Fonts />
      <BgMesh />
      <Audio
        src={staticFile('audio/master.wav')}
        startFrom={sF}
        endAt={sF + voiceLen}
        volume={(fr) => interpolate(fr, [0, 6, voiceLen - 9, voiceLen], [0, 1, 1, 0], cl)}
      />
      {/* the long episode, shifted so `start` is frame 0 */}
      <Sequence from={-sF} name="episode">
        <Shots />
      </Sequence>
      <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(8,6,4,0.55) 0%, rgba(8,6,4,0) 22%, rgba(8,6,4,0) 52%, rgba(8,6,4,0.85) 100%)'}} />
      {/* overlays were drawn for 16:9: scale them into the middle band */}
      <div style={{position: 'absolute', left: 0, top: 560, width: 1920, height: 1080, transform: 'scale(0.5625)', transformOrigin: 'top left', overflow: 'hidden'}}>
        <Sequence from={-sF} durationInFrames={sF + voiceLen} name="overlays">
          <Overlays />
        </Sequence>
      </div>
      <ReelCaptions start={start} end={end} />
      <Sequence durationInFrames={Math.round(95 * fps / 30)} name="hook">
        <Hook hook={hook} sub={sub} />
      </Sequence>
      <div style={{position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, opacity: 0.8}}>
        <Logo size={56} />
        <span style={{fontFamily: F.display, fontSize: 38, letterSpacing: 5, color: C.paper}}>UNSEALED ARCHIVE</span>
      </div>
      <Sequence from={voiceLen - 6} name="endcard">
        <EndCard />
      </Sequence>
      <Grade />
      <GrainVignette />
    </AbsoluteFill>
  );
};
