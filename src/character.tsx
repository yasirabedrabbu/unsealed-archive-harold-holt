import React, {useContext} from 'react';
import {random, staticFile} from 'remotion';
import timeline from './timeline.json';
import {TimeCtx} from './vtime';

export type Outfit = 'archivist' | 'holt' | 'swim' | 'diver' | 'police' | 'friend' | 'judge';
export type Act = 'idle' | 'read' | 'write' | 'point' | 'search' | 'walk' | 'wave' | 'shock' | 'swim' | 'think';
export type Country = 'AU' | 'UK' | 'US' | 'BD' | 'IN' | 'JP' | 'SA' | 'NG';
type Style = 'suit' | 'panjabi' | 'thobe' | 'kimono' | 'casual';
type Look = {top: string; shirt: string; leg: string; hair: string; skin: string; style: Style; tie?: string; glasses?: boolean; cap?: string; mask?: boolean; head?: 'ghutra' | 'topi'};

const LOOK: Record<Outfit, Look> = {
  archivist: {top: '#6b4a2b', shirt: '#F3EDE2', leg: '#2b2622', hair: '#2a1d14', skin: '#E3AE8A', style: 'suit', glasses: true},
  holt: {top: '#1f2a44', shirt: '#F3EDE2', leg: '#1a2238', hair: '#b9b4ab', skin: '#E8B796', style: 'suit', tie: '#7a1f1f'},
  swim: {top: '#E8B796', shirt: '#E8B796', leg: '#123a5c', hair: '#b9b4ab', skin: '#E8B796', style: 'casual'},
  diver: {top: '#16181c', shirt: '#16181c', leg: '#16181c', hair: '#16181c', skin: '#D9A07E', style: 'casual', mask: true},
  police: {top: '#22324f', shirt: '#cfd6e0', leg: '#1b263d', hair: '#3a2c20', skin: '#D9A07E', style: 'suit', cap: '#18233a'},
  friend: {top: '#9c7b55', shirt: '#efe4cf', leg: '#4a3f33', hair: '#5a3e25', skin: '#E3AE8A', style: 'casual'},
  judge: {top: '#121212', shirt: '#F3EDE2', leg: '#121212', hair: '#dedad2', skin: '#E3AE8A', style: 'suit', tie: '#7a1f1f', glasses: true},
};

const COUNTRY: Record<Country, Partial<Look>> = {
  AU: {skin: '#E8B796', hair: '#8a6b45', style: 'suit', top: '#1f2a44', leg: '#1a2238', tie: '#7a1f1f'},
  UK: {skin: '#EDC3A5', hair: '#4a3526', style: 'suit', top: '#2e2e34', leg: '#25252b', tie: '#2a4a2a'},
  US: {skin: '#D9A07E', hair: '#2b1d14', style: 'casual', top: '#3b5b8c', shirt: '#3b5b8c', leg: '#2b3140'},
  BD: {skin: '#B9805A', hair: '#1a1210', style: 'panjabi', top: '#2f6f5e', shirt: '#F3EDE2', leg: '#F3EDE2', head: 'topi'},
  IN: {skin: '#A8714C', hair: '#16110d', style: 'panjabi', top: '#c9822b', shirt: '#F3EDE2', leg: '#F3EDE2'},
  JP: {skin: '#EBC6A4', hair: '#14110f', style: 'kimono', top: '#2b3a67', shirt: '#F3EDE2', leg: '#1d2540'},
  SA: {skin: '#B98B66', hair: '#1a1410', style: 'thobe', top: '#F3EDE2', shirt: '#F3EDE2', leg: '#F3EDE2', head: 'ghutra'},
  NG: {skin: '#6b4630', hair: '#0f0c0a', style: 'panjabi', top: '#2a6a8a', shirt: '#F3EDE2', leg: '#2a6a8a'},
};

/* ---- lipsync: viseme from word timing (vowel by vowel inside each word) ---- */
const WORDS = (timeline.captions as any[]).flatMap((p) => p.words) as {w: string; t0: number; t1: number}[];
const VOW: Record<string, 'A' | 'O' | 'E'> = {a: 'A', e: 'E', i: 'E', y: 'E', o: 'O', u: 'O'};
export const visemeAt = (t: number): {shape: 'A' | 'O' | 'E' | 'M'; open: number} => {
  const w = WORDS.find((x) => t >= x.t0 - 0.02 && t <= x.t1 + 0.04);
  if (!w) return {shape: 'M', open: 0};
  const v = w.w.toLowerCase().match(/[aeiouy]/g) || ['a'];
  const u = Math.min(0.999, Math.max(0, (t - w.t0) / Math.max(0.06, w.t1 - w.t0)));
  const k = Math.floor(u * v.length);
  return {shape: VOW[v[k]], open: 0.25 + 0.75 * Math.sin((u * v.length - k) * Math.PI)};
};

const Mouth: React.FC<{v: {shape: 'A' | 'O' | 'E' | 'M'; open: number}; ex: number}> = ({v, ex}) => {
  const y = -526, x = ex * 0.6, o = v.open;
  if (v.shape === 'M' || o < 0.08) return <path d={`M${-18 + x} ${y} Q${x} ${y + 7} ${18 + x} ${y}`} stroke="#3a1a14" strokeWidth={5} fill="none" strokeLinecap="round" />;
  const rx = v.shape === 'O' ? 8 + 8 * o : v.shape === 'E' ? 22 : 16 + 4 * o;
  const ry = v.shape === 'O' ? 6 + 14 * o : v.shape === 'E' ? 3 + 9 * o : 4 + 16 * o;
  return (
    <g transform={`translate(${x} 0)`}>
      <ellipse cx={0} cy={y + ry * 0.4} rx={rx} ry={ry} fill="#3a1a14" />
      {v.shape !== 'O' ? <rect x={-rx * 0.7} y={y + ry * 0.4 - ry} width={rx * 1.4} height={Math.min(8, ry)} rx={3} fill="#F3EDE2" /> : null}
      <ellipse cx={0} cy={y + ry * 0.4 + ry * 0.5} rx={rx * 0.55} ry={ry * 0.4} fill="#b5483c" />
    </g>
  );
};

const pose = (act: Act, f: number): {l: [number, number]; r: [number, number]; legs: number} => {
  const s = Math.sin(f / 7);
  switch (act) {
    case 'read': return {l: [22, 100], r: [22, 100], legs: 0};
    case 'write': return {l: [10, 70], r: [24 + Math.sin(f / 2.2) * 4, 88 + Math.sin(f / 1.6) * 8], legs: 0};
    case 'point': return {l: [6, 8], r: [-112 + Math.sin(f / 20) * 4, -8], legs: 0};
    case 'search': return {l: [6, 8], r: [-128, 128], legs: 0};
    case 'walk': return {l: [s * 18, 10], r: [-s * 18, 10], legs: s * 18};
    case 'wave': return {l: [6, 8], r: [-150, -30 + Math.sin(f / 4) * 28], legs: 0};
    case 'shock': return {l: [-38, -70], r: [-38, -70], legs: 0};
    case 'swim': return {l: [-160 + ((f * 6) % 360), 0], r: [20 + ((f * 6) % 360), 0], legs: 0};
    case 'think': return {l: [22, 100], r: [28, 150], legs: 0};
    default: return {l: [6 + s * 2, 8], r: [6 - s * 2, 8], legs: 0};
  }
};

const Arm: React.FC<{side: 1 | -1; a: [number, number]; c: string; skin: string; cuff?: string}> = ({side, a, c, skin, cuff}) => {
  const sx = 72 * side, sy = -440, k = side;
  return (
    <g transform={`rotate(${k * a[0]} ${sx} ${sy})`}>
      <rect x={sx - 22} y={sy - 10} width={44} height={128} rx={22} fill={c} />
      <g transform={`rotate(${k * a[1]} ${sx} ${sy + 110})`}>
        <rect x={sx - 19} y={sy + 100} width={38} height={112} rx={19} fill={c} />
        {cuff ? <rect x={sx - 21} y={sy + 190} width={42} height={14} rx={6} fill={cuff} /> : null}
        <ellipse cx={sx} cy={sy + 226} rx={21} ry={24} fill={skin} />
        <ellipse cx={sx - 16 * side} cy={sy + 218} rx={7} ry={14} fill={skin} transform={`rotate(${-18 * side} ${sx - 16 * side} ${sy + 218})`} />
        <path d={`M${sx - 8} ${sy + 240} v8 M${sx} ${sy + 242} v8 M${sx + 8} ${sy + 240} v8`} stroke="rgba(0,0,0,0.25)" strokeWidth={3} strokeLinecap="round" />
      </g>
    </g>
  );
};

const Garment: React.FC<{L: Look}> = ({L}) => {
  switch (L.style) {
    case 'suit':
      return (
        <>
          <path d="M-34 -470 L0 -400 L34 -470 Z" fill={L.shirt} />
          <path d="M-92 -470 L-34 -470 L0 -400 L-30 -300 L-92 -300 Z M92 -470 L34 -470 L0 -400 L30 -300 L92 -300 Z" fill="rgba(0,0,0,0.22)" />
          {L.tie ? <path d="M-8 -455 L8 -455 L12 -360 L0 -340 L-12 -360 Z" fill={L.tie} /> : null}
          <circle cx={0} cy={-300} r={5} fill="rgba(0,0,0,0.5)" /><circle cx={0} cy={-260} r={5} fill="rgba(0,0,0,0.5)" />
          {L.cap ? <circle cx={-50} cy={-420} r={12} fill="#d8b24a" /> : null}
        </>
      );
    case 'casual':
      return <ellipse cx={0} cy={-470} rx={40} ry={20} fill={L.shirt} stroke="rgba(0,0,0,0.2)" strokeWidth={3} />;
    case 'panjabi':
      return (
        <>
          <rect x={-96} y={-300} width={192} height={160} rx={30} fill={L.top} />
          <rect x={-14} y={-470} width={28} height={330} fill="rgba(0,0,0,0.18)" />
          {[-430, -380, -330].map((y) => <circle key={y} cx={0} cy={y} r={6} fill={L.shirt} />)}
          <rect x={-30} y={-482} width={60} height={22} rx={8} fill={L.shirt} opacity={0.9} />
        </>
      );
    case 'thobe':
      return (
        <>
          <rect x={-96} y={-300} width={192} height={290} rx={24} fill={L.top} />
          <rect x={-10} y={-470} width={20} height={200} fill="rgba(0,0,0,0.12)" />
          <rect x={-34} y={-482} width={68} height={22} rx={8} fill="#e4dccb" />
        </>
      );
    case 'kimono':
      return (
        <>
          <path d="M-60 -470 L40 -280 L-6 -276 L-92 -440 Z M60 -470 L-40 -280 L6 -276 L92 -440 Z" fill={L.shirt} opacity={0.92} />
          <rect x={-92} y={-340} width={184} height={50} rx={8} fill="#7a1f1f" />
          <rect x={-96} y={-290} width={192} height={150} rx={26} fill={L.top} />
        </>
      );
  }
};

export const Person: React.FC<{x: number; y: number; s?: number; outfit: Outfit; act?: Act; f: number; look?: number; flip?: boolean; prop?: 'folder' | 'briefcase' | null; seed?: string; waist?: boolean; country?: Country; talk?: boolean; face?: {head: string; mouths: string[]}}> = ({x, y, s = 1, outfit, act = 'idle', f, look = 0, flip, prop = null, seed = 'p', waist, country, talk, face}) => {
  const L: Look = {...LOOK[outfit], ...(country ? COUNTRY[country] : {})} as Look;
  const t0 = useContext(TimeCtx);
  const v = talk ? visemeAt(t0 + f / 30) : {shape: 'M' as const, open: 0};
  const P = pose(act, f);
  const breathe = 1 + Math.sin(f / 22 + random(seed) * 6) * 0.012;
  const bob = act === 'walk' ? Math.abs(Math.sin(f / 7)) * -10 : 0;
  const blink = f % (110 + Math.floor(random(seed + 'b') * 50)) < 4 ? 0.1 : 1;
  const ex = look * 10;
  const bare = outfit === 'swim';
  const long = L.style === 'thobe' || L.style === 'panjabi';
  const hx = Math.sin(f / 40) * 2 + (talk ? Math.sin(f / 6) * 1.4 * v.open : 0);
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${(flip ? -1 : 1) * s} ${s})`}>
      {!waist ? <ellipse cx={0} cy={6} rx={130} ry={20} fill="rgba(0,0,0,0.42)" /> : null}
      {!waist ? (
        <>
          <g transform={`rotate(${P.legs} -34 -250)`}><rect x={-60} y={-260} width={52} height={262} rx={22} fill={L.leg} /><path d="M-70 -6 h70 v14 a8 8 0 0 1 -8 8 h-54 a10 10 0 0 1 -8 -22 z" fill="#141210" /></g>
          <g transform={`rotate(${-P.legs} 34 -250)`}><rect x={8} y={-260} width={52} height={262} rx={22} fill={L.leg} /><path d="M2 -6 h70 v14 a8 8 0 0 1 -8 8 h-54 a10 10 0 0 1 -8 -22 z" fill="#141210" /></g>
        </>
      ) : null}
      <g transform={`translate(0 -250) scale(1 ${breathe}) translate(0 250)`}>
        <Arm side={-1} a={P.l} c={bare ? L.skin : L.top} skin={L.skin} cuff={bare || long ? undefined : L.shirt} />
        <rect x={-92} y={-470} width={184} height={250} rx={46} fill={L.top} />
        {bare ? <rect x={-92} y={-260} width={184} height={46} rx={14} fill={L.leg} /> : null}
        {outfit === 'diver' ? <rect x={-20} y={-470} width={40} height={200} rx={10} fill="#2b3a4a" /> : <Garment L={L} />}
        <rect x={-24} y={-506} width={48} height={50} fill={L.skin} />
        <g transform={`rotate(${look * 6 + hx} 0 -500)`}>
          {face ? (
            <>
              <image href={staticFile(face.head)} x={-130} y={-720} width={260} height={300} />
              {talk ? <image href={staticFile(face.mouths[{M: 0, A: 1, O: 2, E: 3}[v.shape] % face.mouths.length])} x={-50} y={-560} width={100} height={60} /> : null}
            </>
          ) : (
            <>
              <ellipse cx={-70} cy={-560} rx={12} ry={19} fill={L.skin} /><ellipse cx={70} cy={-560} rx={12} ry={19} fill={L.skin} />
              <ellipse cx={0} cy={-566} rx={70} ry={78} fill={L.skin} />
              <ellipse cx={-70} cy={-560} rx={5} ry={10} fill="rgba(0,0,0,0.12)" /><ellipse cx={70} cy={-560} rx={5} ry={10} fill="rgba(0,0,0,0.12)" />
              <path d="M-72 -580 C-76 -660 76 -664 72 -580 C56 -612 -40 -620 -72 -580 Z" fill={L.hair} />
              {L.head === 'topi' ? <path d="M-62 -618 Q0 -672 62 -618 L58 -596 L-58 -596 Z" fill="#F3EDE2" stroke="rgba(0,0,0,0.25)" strokeWidth={3} /> : null}
              {L.head === 'ghutra' ? <><path d="M-84 -600 Q0 -690 84 -600 L96 -470 L-96 -470 Z" fill="#F3EDE2" opacity={0.96} /><ellipse cx={0} cy={-626} rx={80} ry={14} fill="none" stroke="#141210" strokeWidth={9} /><ellipse cx={0} cy={-566} rx={62} ry={72} fill={L.skin} /></> : null}
              {L.cap ? <><rect x={-80} y={-660} width={160} height={52} rx={18} fill={L.cap} /><rect x={-90} y={-616} width={180} height={14} rx={7} fill="#0e1524" /></> : null}
              <path d={`M${ex * 0.3 - 6} -566 Q${ex * 0.3 - 14} -540 ${ex * 0.3} -536 Q${ex * 0.3 + 8} -538 ${ex * 0.3 + 6} -542`} stroke="rgba(0,0,0,0.3)" strokeWidth={4} fill="none" strokeLinecap="round" />
              <g transform={`translate(${ex} 0)`}>
                {[-26, 26].map((cx) => (
                  <g key={cx}>
                    <ellipse cx={cx} cy={-568} rx={12} ry={11 * blink} fill="#F3EDE2" />
                    <circle cx={cx + look * 3} cy={-568} r={6.5 * blink} fill="#1a1410" />
                    <circle cx={cx + look * 3 + 2} cy={-571} r={2} fill="#fff" opacity={blink} />
                  </g>
                ))}
                <path d={act === 'shock' ? 'M-42 -596 L-12 -604 M12 -604 L42 -596' : 'M-40 -590 L-12 -594 M12 -594 L40 -590'} stroke={L.hair === '#16181c' ? '#333' : L.hair} strokeWidth={6} strokeLinecap="round" />
              </g>
              {L.glasses ? <g fill="none" stroke="#F3EDE2" strokeWidth={5}><rect x={-52 + ex} y={-584} width={46} height={36} rx={10} /><rect x={6 + ex} y={-584} width={46} height={36} rx={10} /><path d={`M${-6 + ex} -570 L${6 + ex} -570`} /></g> : null}
              {L.mask ? <rect x={-60} y={-596} width={120} height={56} rx={20} fill="rgba(140,200,230,0.55)" stroke="#0b0c0e" strokeWidth={8} /> : null}
              {act === 'shock' ? <ellipse cx={ex * 0.6} cy={-520} rx={12} ry={16} fill="#3a1a14" /> : <Mouth v={v} ex={ex} />}
            </>
          )}
        </g>
        {prop === 'folder' && (act === 'read' || act === 'think') ? <g><rect x={-86} y={-360} width={172} height={120} rx={8} fill="#c9a46a" /><rect x={-86} y={-360} width={172} height={18} fill="#b58f55" /><circle cx={0} cy={-300} r={14} fill="#B22222" /></g> : null}
        {prop === 'briefcase' ? <g><rect x={-90} y={-340} width={180} height={110} rx={12} fill="#5b3a22" /><rect x={-30} y={-356} width={60} height={20} rx={8} fill="none" stroke="#3b2414" strokeWidth={8} /><rect x={-90} y={-300} width={180} height={8} fill="#3b2414" /></g> : null}
        <Arm side={1} a={P.r} c={bare ? L.skin : L.top} skin={L.skin} cuff={bare || long ? undefined : L.shirt} />
      </g>
    </g>
  );
};