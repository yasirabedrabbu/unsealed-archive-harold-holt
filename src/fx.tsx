import React from 'react';
import {AbsoluteFill, Img, interpolate, random, spring, staticFile} from 'remotion';
import {theme} from './theme';
import {useV} from './vtime';

const {colors: C, fonts: F, ease: E, spring: SP} = theme;
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ip = (f: number, a: number, b: number, e: any = E.outExpo) => interpolate(f, [a, b], [0, 1], {...cl, easing: e});
const sp = (f: number, d = 0, cfg: any = SP.pop) => Math.max(0, spring({frame: f - d, fps: 30, config: cfg}));
type K = {children: React.ReactNode};
const center: React.CSSProperties = {alignItems: 'center', justifyContent: 'center'};

/* 4 Snap Zoom */
export const SnapZoom: React.FC<K & {at?: number; amt?: number}> = ({children, at = 0, amt = 0.16}) => {
  const f = useV() - at;
  const p = f < 0 ? 0 : interpolate(f, [0, 3, 14], [0, 1, 0], {...cl, easing: E.outCubic});
  return (
    <AbsoluteFill style={{transform: `scale(${1 + amt * p})`}}>
      {children}
      <AbsoluteFill style={{background: '#fff', opacity: 0.28 * p, mixBlendMode: 'overlay'}} />
    </AbsoluteFill>
  );
};

/* 12 Dolly Zoom: subject stays, background pushes in */
export const DollyZoom: React.FC<K & {bg: React.ReactNode; dur?: number}> = ({bg, children, dur = 60}) => {
  const p = ip(useV(), 0, dur, E.inOutSine);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${1 + p * 0.6})`, filter: `blur(${p * 3}px)`}}>{bg}</AbsoluteFill>
      <AbsoluteFill>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/* 7 Zoom Portal */
export const ZoomPortal: React.FC<{from: React.ReactNode; to: React.ReactNode; dur?: number}> = ({from, to, dur = 24}) => {
  const p = ip(useV(), 0, dur, E.inOutSine);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${1 + p * 0.5})`}}>{from}</AbsoluteFill>
      <AbsoluteFill style={{clipPath: `circle(${p * 150}% at 50% 50%)`, transform: `scale(${0.7 + 0.3 * p})`}}>{to}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/* 15 Zoom Through Cut */
export const ZoomThroughCut: React.FC<{from: React.ReactNode; to: React.ReactNode; dur?: number}> = ({from, to, dur = 18}) => {
  const f = useV();
  const p = ip(f, 0, dur, E.inCubic);
  const q = ip(f, dur * 0.35, dur, E.outCubic);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${1 + p * 2.2})`, filter: `blur(${p * 14}px)`, opacity: 1 - ip(f, dur * 0.5, dur, E.linear)}}>{from}</AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${0.55 + 0.45 * q})`, filter: `blur(${(1 - q) * 10}px)`, opacity: q}}>{to}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/* 6 Headline Stack (newspaper) */
export const Paper: React.FC<K & {w?: number; rot?: number}> = ({w = 760, rot = 0, children}) => (
  <div style={{width: w, background: '#E9E0CC', color: '#1a1612', padding: '22px 28px', transform: `rotate(${rot}deg)`, border: '1px solid #bfb49b', boxShadow: '0 18px 50px rgba(0,0,0,0.55)', backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.035) 0 2px, transparent 2px 5px)'}}>{children}</div>
);

export const HeadlineStack: React.FC<{items: {paper: string; head: string; date?: string}[]; at?: number}> = ({items, at = 0}) => {
  const f = useV() - at;
  return (
    <AbsoluteFill style={center}>
      {items.map((it, i) => {
        const s = sp(f, i * 7, SP.slam);
        const y = (i - (items.length - 1) / 2) * 190 + (1 - s) * -800;
        return (
          <div key={i} style={{position: 'absolute', opacity: Math.min(1, s * 2), transform: `translate(${(random('hx' + i) - 0.5) * 160}px, ${y}px) scale(${0.7 + 0.3 * s})`}}>
            <Paper rot={(random('hr' + i) - 0.5) * 8}>
              <div style={{fontFamily: F.type, fontSize: 20, letterSpacing: 3, borderBottom: '2px solid #1a1612', paddingBottom: 6}}>{it.paper.toUpperCase()}{it.date ? '  |  ' + it.date : ''}</div>
              <div style={{fontFamily: F.display, fontSize: 64, lineHeight: '66px', marginTop: 10}}>{it.head}</div>
            </Paper>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* 13 Magazine Cover */
export const MagazineCover: React.FC<{title: string; issue: string; lines: string[]; img: string; at?: number}> = ({title, issue, lines, img, at = 0}) => {
  const f = useV() - at;
  const s = sp(f, 0, SP.soft);
  return (
    <AbsoluteFill style={center}>
      <div style={{position: 'relative', width: 620, height: 820, overflow: 'hidden', background: '#111', boxShadow: '0 40px 100px rgba(0,0,0,0.7)', transform: `perspective(1800px) rotateY(${(1 - s) * 70}deg) rotate(-2deg) scale(${0.8 + 0.2 * s})`}}>
        <Img src={staticFile(img)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.04 + f * 0.0008})`}} />
        <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(0,0,0,0.55), rgba(0,0,0,0) 35%, rgba(0,0,0,0.85))'}} />
        <div style={{position: 'absolute', top: 24, left: 0, right: 0, textAlign: 'center', fontFamily: F.display, fontSize: 150, letterSpacing: 10, color: C.paper, lineHeight: '150px'}}>{title}</div>
        <div style={{position: 'absolute', top: 178, left: 0, right: 0, textAlign: 'center', fontFamily: F.type, fontSize: 22, letterSpacing: 6, color: C.amber}}>{issue}</div>
        <div style={{position: 'absolute', left: 36, right: 36, bottom: 40}}>
          {lines.map((l, i) => (
            <div key={i} style={{fontFamily: F.body, fontWeight: 800, fontSize: 30, color: i === 0 ? C.amber : C.paper, marginTop: 10, opacity: ip(f, 14 + i * 6, 28 + i * 6)}}>{l}</div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* 11 Paper Cutout: wrap any transparent PNG or SVG */
export const PaperCutout: React.FC<K & {edge?: number}> = ({children, edge = 8}) => {
  const b = Math.floor(useV() / 3); // 10fps "boil"
  const w = edge;
  return (
    <div style={{transform: `translate(${(random('cx' + b) - 0.5) * 3}px, ${(random('cy' + b) - 0.5) * 3}px) rotate(${(random('cr' + b) - 0.5) * 0.8}deg)`, filter: `drop-shadow(${w}px 0 0 #F3EDE2) drop-shadow(-${w}px 0 0 #F3EDE2) drop-shadow(0 ${w}px 0 #F3EDE2) drop-shadow(0 -${w}px 0 #F3EDE2) drop-shadow(0 18px 24px rgba(0,0,0,0.55))`}}>{children}</div>
  );
};

/* 5 Checklist Pop (use for the 4 theories) */
export const ChecklistPop: React.FC<{items: {t: string; ok?: boolean}[]; at?: number; gap?: number}> = ({items, at = 0, gap = 14}) => {
  const f = useV() - at;
  return (
    <AbsoluteFill style={center}>
      <div>
        {items.map((it, i) => {
          const s = sp(f, i * 12, SP.pop);
          const ck = ip(f, i * 12 + 8, i * 12 + 22, E.outCubic);
          const ok = it.ok !== false;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 24, marginBottom: gap, padding: '16px 30px', borderRadius: 20, background: C.inkHeavy, border: `2px solid ${ok ? C.amber : C.redHot}`, opacity: Math.min(1, s * 2), transform: `translateX(${(1 - s) * -120}px) scale(${0.85 + 0.15 * s})`}}>
              <svg width={54} height={54} viewBox="0 0 54 54">
                <rect x={3} y={3} width={48} height={48} rx={12} fill="none" stroke={ok ? C.amber : C.redHot} strokeWidth={4} />
                <path d={ok ? 'M14 28 L24 38 L41 16' : 'M16 16 L38 38 M38 16 L16 38'} fill="none" stroke={ok ? C.amber : C.redHot} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ck} />
              </svg>
              <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 46, color: C.paper}}>{it.t}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* 8 Growth Curve */
export const GrowthCurve: React.FC<{pts: number[]; label?: string; w?: number; h?: number; dur?: number}> = ({pts, label, w = 900, h = 420, dur = 70}) => {
  const p = ip(useV(), 0, dur, E.inOutSine);
  const max = Math.max(...pts);
  const X = (i: number) => 40 + (i / (pts.length - 1)) * (w - 80);
  const Y = (v: number) => h - 40 - (v / max) * (h - 100);
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join(' ');
  const pos = p * (pts.length - 1);
  const i0 = Math.min(pts.length - 2, Math.floor(pos));
  const fr = pos - i0;
  const cx = X(i0) + (X(i0 + 1) - X(i0)) * fr;
  const cy = Y(pts[i0] + (pts[i0 + 1] - pts[i0]) * fr);
  return (
    <AbsoluteFill style={center}>
      <svg width={w} height={h} style={{overflow: 'visible'}}>
        <defs><linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.amber} stopOpacity={0.4} /><stop offset="1" stopColor={C.amber} stopOpacity={0} /></linearGradient></defs>
        <path d={`${d} L${X(pts.length - 1)} ${h - 40} L${X(0)} ${h - 40} Z`} fill="url(#gc)" opacity={p} />
        <path d={d} fill="none" stroke={C.amber} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <circle cx={cx} cy={cy} r={14} fill={C.paper} stroke={C.amber} strokeWidth={6} />
        <text x={w - 40} y={60} textAnchor="end" fontFamily={F.display} fontSize={120} fill={C.paper}>{Math.round(pts[pts.length - 1] * p)}</text>
        {label ? <text x={w - 40} y={100} textAnchor="end" fontFamily={F.type} fontSize={28} letterSpacing={5} fill={C.amber}>{label}</text> : null}
      </svg>
    </AbsoluteFill>
  );
};

/* 14 Liquid Glass */
export const LiquidGlass: React.FC<K & {w?: number; at?: number; style?: React.CSSProperties}> = ({children, w = 700, at = 0, style}) => {
  const f = useV() - at;
  const s = sp(f, 0, SP.soft);
  return (
    <div style={{position: 'relative', width: w, padding: '26px 34px', borderRadius: 38, color: C.paper, background: 'linear-gradient(135deg, rgba(255,255,255,0.20), rgba(255,255,255,0.05))', backdropFilter: 'blur(22px) saturate(1.6)', border: '1.5px solid rgba(255,255,255,0.35)', boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45), inset 0 -10px 30px rgba(255,255,255,0.06), 0 24px 60px rgba(0,0,0,0.45)', opacity: s, transform: `translateY(${(1 - s) * 40}px) scale(${0.9 + 0.1 * s})`, ...style}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 38, overflow: 'hidden', pointerEvents: 'none'}}>
        <div style={{position: 'absolute', top: 0, bottom: 0, width: '35%', left: `${-40 + ip(f, 0, 70, E.inOutSine) * 160}%`, background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.28), transparent)'}} />
      </div>
      <div style={{position: 'relative'}}>{children}</div>
    </div>
  );
};

/* 19 Phone Mockup */
export const PhoneMockup: React.FC<K & {at?: number}> = ({children, at = 0}) => {
  const f = useV() - at;
  const s = sp(f, 0, SP.soft);
  return (
    <div style={{width: 420, height: 860, borderRadius: 64, background: '#0b0b0c', padding: 14, boxShadow: '0 0 0 3px #3a3a3e, 0 40px 90px rgba(0,0,0,0.6)', transform: `translateY(${(1 - s) * 500 + Math.sin(f / 28) * 10}px) rotate(${(1 - s) * 8 - 2}deg)`}}>
      <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 50, overflow: 'hidden', background: C.bg}}>
        {children}
        <div style={{position: 'absolute', top: 14, left: '50%', width: 120, height: 32, borderRadius: 20, background: '#000', transform: 'translateX(-50%)'}} />
      </div>
    </div>
  );
};

/* 3 + 17 Frame Escape / Frame Break: subject pops out of the photo frame */
export const FrameBreak: React.FC<{src: string; cut: React.ReactNode; brk?: number}> = ({src, cut, brk = 40}) => {
  const f = useV();
  const p = ip(f, brk, brk + 14, E.outBack);
  const shake = f > brk && f < brk + 10 ? Math.sin(f * 3) * 3 : 0;
  return (
    <AbsoluteFill style={center}>
      <div style={{position: 'relative', width: 760, height: 520, transform: `rotate(${shake}deg)`}}>
        <div style={{position: 'absolute', inset: 0, border: `14px solid ${C.paper}`, boxShadow: '0 30px 80px rgba(0,0,0,0.6)', overflow: 'hidden'}}>
          <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </div>
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', clipPath: `inset(${-p * 420}px ${-p * 200}px 0px ${-p * 200}px)`, transform: `scale(${1 + p * 0.3})`, transformOrigin: '50% 100%', filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.6))'}}>{cut}</div>
      </div>
    </AbsoluteFill>
  );
};

/* 10 B-roll Overlay (picture in picture) */
export const BrollOverlay: React.FC<{src: string; dur?: number; side?: 'l' | 'r'; label?: string}> = ({src, dur = 90, side = 'r', label}) => {
  const f = useV();
  const s = sp(f, 0, SP.soft);
  const out = interpolate(f, [dur - 10, dur], [1, 0], {...cl, easing: E.inCubic});
  const sgn = side === 'r' ? 1 : -1;
  return (
    <div style={{position: 'absolute', top: 140, [side === 'r' ? 'right' : 'left']: 90, width: 640, height: 360, opacity: out * Math.min(1, s * 2), transform: `translateX(${(1 - s) * 300 * sgn}px) rotate(${2 * sgn}deg)`, border: `6px solid ${C.paper}`, boxShadow: '0 24px 60px rgba(0,0,0,0.6)', overflow: 'hidden'}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.05 + f * 0.0012})`}} />
      {label ? <div style={{position: 'absolute', left: 0, bottom: 0, background: C.red, color: C.paper, fontFamily: F.type, fontSize: 24, letterSpacing: 4, padding: '6px 16px'}}>{label}</div> : null}
    </div>
  );
};

/* 1 Orbit Effect (evidence items orbit a centre piece) */
export const Orbit: React.FC<K & {items: React.ReactNode[]; rx?: number; ry?: number; speed?: number}> = ({items, children, rx = 520, ry = 140, speed = 0.02}) => {
  const f = useV();
  return (
    <AbsoluteFill style={center}>
      <div style={{position: 'relative', zIndex: 5}}>{children}</div>
      {items.map((it, i) => {
        const a = f * speed + (i / items.length) * Math.PI * 2;
        const depth = (Math.sin(a) + 1) / 2;
        return (
          <div key={i} style={{position: 'absolute', zIndex: Math.round(depth * 10), opacity: 0.55 + 0.45 * depth, filter: `blur(${(1 - depth) * 2}px)`, transform: `translate(${Math.cos(a) * rx}px, ${Math.sin(a) * ry}px) scale(${0.6 + 0.5 * depth})`}}>{it}</div>
        );
      })}
    </AbsoluteFill>
  );
};

/* VFX */
export const Shake: React.FC<K & {at?: number; dur?: number; amp?: number}> = ({children, at = 0, dur = 14, amp = 14}) => {
  const f = useV() - at;
  const k = f < 0 || f > dur ? 0 : 1 - f / dur;
  const n = Math.floor(f);
  return <AbsoluteFill style={{transform: `translate(${(random('sx' + n) - 0.5) * amp * k}px, ${(random('sy' + n) - 0.5) * amp * k}px) rotate(${(random('sr' + n) - 0.5) * 0.8 * k}deg)`}}>{children}</AbsoluteFill>;
};

export const DustMotes: React.FC<{n?: number}> = ({n = 36}) => {
  const f = useV();
  const wrap = (v: number, m: number) => ((v % m) + m) % m;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {new Array(n).fill(0).map((_, i) => {
        const x = wrap(random('dx' + i) * 1920 + f * (0.3 + random('ds' + i) * 0.8), 1960) - 20;
        const y = wrap(random('dy' + i) * 1080 - f * (0.2 + random('dv' + i) * 0.5), 1080);
        const r = 2 + random('dr' + i) * 4;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: r, background: C.paper, opacity: (0.15 + random('do' + i) * 0.35) * (0.6 + 0.4 * Math.sin(f / 20 + i))}} />;
      })}
    </AbsoluteFill>
  );
};

export const LightLeak: React.FC<{at?: number; dur?: number}> = ({at = 0, dur = 40}) => {
  const p = ip(useV() - at, 0, dur, E.inOutSine);
  const a = Math.sin(p * Math.PI);
  return <AbsoluteFill style={{mixBlendMode: 'screen', background: `radial-gradient(60% 80% at ${-10 + p * 120}% 40%, rgba(255,170,60,${0.55 * a}), rgba(255,80,40,${0.25 * a}) 45%, transparent 70%)`}} />;
};