import React from 'react';
import {random} from 'remotion';

export type Outfit = 'archivist' | 'holt' | 'swim' | 'diver' | 'police' | 'friend' | 'judge';
export type Act = 'idle' | 'read' | 'write' | 'point' | 'search' | 'walk' | 'wave' | 'shock' | 'swim' | 'think';

const LOOK: Record<Outfit, {top: string; shirt: string; leg: string; hair: string; skin: string; glasses?: boolean; cap?: string; mask?: boolean}> = {
  archivist: {top: '#6b4a2b', shirt: '#F3EDE2', leg: '#2b2622', hair: '#2a1d14', skin: '#E3AE8A', glasses: true},
  holt: {top: '#1f2a44', shirt: '#F3EDE2', leg: '#1a2238', hair: '#b9b4ab', skin: '#E8B796'},
  swim: {top: '#E8B796', shirt: '#E8B796', leg: '#123a5c', hair: '#b9b4ab', skin: '#E8B796'},
  diver: {top: '#16181c', shirt: '#16181c', leg: '#16181c', hair: '#16181c', skin: '#D9A07E', mask: true},
  police: {top: '#22324f', shirt: '#cfd6e0', leg: '#1b263d', hair: '#3a2c20', skin: '#D9A07E', cap: '#18233a'},
  friend: {top: '#9c7b55', shirt: '#efe4cf', leg: '#4a3f33', hair: '#5a3e25', skin: '#E3AE8A'},
  judge: {top: '#121212', shirt: '#F3EDE2', leg: '#121212', hair: '#dedad2', skin: '#E3AE8A', glasses: true},
};

/** angles in degrees, + = toward the body centre. [upper, fore] */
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

const Arm: React.FC<{side: 1 | -1; a: [number, number]; c: string; skin: string}> = ({side, a, c, skin}) => {
  const sx = 72 * side;
  const sy = -440;
  const k = side; // + angle moves the hand toward x = 0
  return (
    <g transform={`rotate(${k * a[0]} ${sx} ${sy})`}>
      <rect x={sx - 22} y={sy - 10} width={44} height={128} rx={22} fill={c} />
      <g transform={`rotate(${k * a[1]} ${sx} ${sy + 110})`}>
        <rect x={sx - 19} y={sy + 100} width={38} height={112} rx={19} fill={c} />
        <circle cx={sx} cy={sy + 222} r={22} fill={skin} />
      </g>
    </g>
  );
};

/**
 * Flat 2D character. Origin = feet centre, about 640 units tall at scale 1.
 * Every part is SVG, so it animates from `f` (scene frame).
 */
export const Person: React.FC<{x: number; y: number; s?: number; outfit: Outfit; act?: Act; f: number; look?: number; flip?: boolean; prop?: 'folder' | 'briefcase' | null; seed?: string; waist?: boolean}> = ({x, y, s = 1, outfit, act = 'idle', f, look = 0, flip, prop = null, seed = 'p', waist}) => {
  const L = LOOK[outfit];
  const P = pose(act, f);
  const breathe = 1 + Math.sin(f / 22 + random(seed) * 6) * 0.012;
  const bob = act === 'walk' ? Math.abs(Math.sin(f / 7)) * -10 : 0;
  const cyc = 110 + Math.floor(random(seed + 'b') * 50);
  const blink = f % cyc < 4 ? 0.1 : 1;
  const ex = look * 10;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${(flip ? -1 : 1) * s} ${s})`}>
      {!waist ? <ellipse cx={0} cy={4} rx={120} ry={18} fill="rgba(0,0,0,0.35)" /> : null}
      {!waist ? (
        <>
          <g transform={`rotate(${P.legs} -34 -250)`}><rect x={-60} y={-260} width={52} height={262} rx={22} fill={L.leg} /><rect x={-66} y={-14} width={66} height={22} rx={10} fill="#141210" /></g>
          <g transform={`rotate(${-P.legs} 34 -250)`}><rect x={8} y={-260} width={52} height={262} rx={22} fill={L.leg} /><rect x={2} y={-14} width={66} height={22} rx={10} fill="#141210" /></g>
        </>
      ) : null}
      <g transform={`translate(0 -250) scale(1 ${breathe}) translate(0 250)`}>
        <Arm side={-1} a={P.l} c={outfit === 'swim' ? L.skin : L.top} skin={L.skin} />
        <rect x={-92} y={-470} width={184} height={250} rx={46} fill={L.top} />
        {outfit === 'swim' ? <rect x={-92} y={-260} width={184} height={46} rx={14} fill={L.leg} /> : null}
        {outfit !== 'swim' && outfit !== 'diver' ? <path d="M-34 -470 L0 -400 L34 -470 Z" fill={L.shirt} /> : null}
        {outfit === 'holt' || outfit === 'judge' ? <path d="M-8 -455 L8 -455 L12 -360 L0 -340 L-12 -360 Z" fill="#7a1f1f" /> : null}
        {outfit === 'police' ? <circle cx={-50} cy={-420} r={12} fill="#d8b24a" /> : null}
        {outfit === 'diver' ? <rect x={-20} y={-470} width={40} height={200} rx={10} fill="#2b3a4a" /> : null}
        <rect x={-24} y={-500} width={48} height={44} fill={L.skin} />
        <g transform={`rotate(${look * 6 + Math.sin(f / 40) * 2} 0 -500)`}>
          <ellipse cx={0} cy={-566} rx={70} ry={78} fill={L.skin} />
          <ellipse cx={-70} cy={-560} rx={12} ry={18} fill={L.skin} />
          <ellipse cx={70} cy={-560} rx={12} ry={18} fill={L.skin} />
          <path d="M-72 -580 C-76 -660 76 -664 72 -580 C56 -612 -40 -620 -72 -580 Z" fill={L.hair} />
          {L.cap ? <><rect x={-80} y={-660} width={160} height={52} rx={18} fill={L.cap} /><rect x={-90} y={-616} width={180} height={14} rx={7} fill="#0e1524" /></> : null}
          <g transform={`translate(${ex} 0)`}>
            <ellipse cx={-26} cy={-566} rx={8} ry={9 * blink} fill="#1a1410" />
            <ellipse cx={26} cy={-566} rx={8} ry={9 * blink} fill="#1a1410" />
            <path d="M-40 -590 L-12 -594 M12 -594 L40 -590" stroke={L.hair === '#16181c' ? '#333' : L.hair} strokeWidth={6} strokeLinecap="round" />
          </g>
          {L.glasses ? <g fill="none" stroke="#F3EDE2" strokeWidth={5}><rect x={-50 + ex} y={-584} width={44} height={34} rx={10} /><rect x={6 + ex} y={-584} width={44} height={34} rx={10} /><path d={`M${-6 + ex} -570 L${6 + ex} -570`} /></g> : null}
          {L.mask ? <rect x={-60} y={-596} width={120} height={56} rx={20} fill="rgba(140,200,230,0.55)" stroke="#0b0c0e" strokeWidth={8} /> : null}
          {act === 'shock' ? <ellipse cx={ex * 0.6} cy={-520} rx={12} ry={16} fill="#3a1a14" /> : <path d={`M${-18 + ex * 0.6} -526 Q${ex * 0.6} ${act === 'wave' ? -510 : -518} ${18 + ex * 0.6} -526`} stroke="#3a1a14" strokeWidth={5} fill="none" strokeLinecap="round" />}
        </g>
        {prop === 'folder' && (act === 'read' || act === 'think') ? <g><rect x={-86} y={-360} width={172} height={120} rx={8} fill="#c9a46a" /><rect x={-86} y={-360} width={172} height={18} fill="#b58f55" /><circle cx={0} cy={-300} r={14} fill="#B22222" /></g> : null}
        {prop === 'briefcase' ? <g><rect x={-90} y={-340} width={180} height={110} rx={12} fill="#5b3a22" /><rect x={-30} y={-356} width={60} height={20} rx={8} fill="none" stroke="#3b2414" strokeWidth={8} /><rect x={-90} y={-300} width={180} height={8} fill="#3b2414" /></g> : null}
        <Arm side={1} a={P.r} c={outfit === 'swim' ? L.skin : L.top} skin={L.skin} />
      </g>
    </g>
  );
};