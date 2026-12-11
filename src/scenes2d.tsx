import React from 'react';
import {random} from 'remotion';
import {theme} from './theme';
import {Person} from './character';

const C = theme.colors;
type P = {f: number};
const AU_FACE = {
  head: 'faces/au.png',
  mouths: ['faces/au-mouth-closed.png', 'faces/au-mouth-a.png', 'faces/au-mouth-o.png', 'faces/au-mouth-e.png'],
};

/* ---------- primitives ---------- */
const wave = (y: number, amp: number, len: number, ph: number) => {
  let d = `M-40 ${y}`;
  for (let x = -40; x <= 1960; x += 40) d += ` L${x} ${(y + Math.sin(x / len + ph) * amp + Math.sin(x / (len * 0.43) - ph * 1.3) * amp * 0.35).toFixed(1)}`;
  return d + ' L1960 1120 L-40 1120 Z';
};

const Sky: React.FC<{a: string; b: string}> = ({a, b}) => {
  const id = `sky${a}${b}`.replace(/#/g, '');
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width={1920} height={1080} fill={`url(#${id})`} />
    </>
  );
};

const Sea: React.FC<P & {y?: number; rough?: number; tint?: string}> = ({f, y = 640, rough = 1, tint = '#1d3b4f'}) => (
  <g>
    <path d={wave(y, 10 * rough, 140, f / 14)} fill={tint} />
    <path d={wave(y + 60, 16 * rough, 110, -f / 11)} fill="#17303f" />
    <path d={wave(y + 150, 22 * rough, 90, f / 9)} fill="#11242f" />
    {new Array(14).fill(0).map((_, i) => {
      const x = (random(`fm${i}`) * 2200 + f * (1 + random(`fs${i}`)) * 2) % 2100 - 90;
      return <rect key={i} x={x} y={y + 30 + random(`fy${i}`) * 300} width={60 + random(`fw${i}`) * 90} height={4} rx={2} fill="rgba(243,237,226,0.35)" />;
    })}
    <WaveHighlights f={f} y={y + 12} />
    {new Array(6).fill(0).map((_, i) => (
      <path key={`reflection-${i}`} d={`M${520 + i * 180} ${y + 220 + (i % 2) * 34} q55 -10 110 0 q55 10 110 0`} stroke="rgba(242,165,58,0.12)" strokeWidth={8} fill="none" />
    ))}
  </g>
);

const Foam: React.FC<P & {x: number; y: number; at?: number}> = ({f, x, y, at = 0}) => {
  const t = (((f - at) % 60) + 60) % 60 / 60;
  return (
    <g opacity={1 - t}>
      {new Array(10).fill(0).map((_, i) => {
        const a = (i / 10) * Math.PI - Math.PI;
        const d = 40 + t * 220 * (0.6 + random(`fo${i}`) * 0.6);
        return <circle key={i} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d * 0.8} r={10 + random(`fr${i}`) * 16} fill="#F3EDE2" opacity={0.7} />;
      })}
    </g>
  );
};

const Rocks: React.FC<{y: number}> = ({y}) => (
  <g>
    <path d={`M-40 ${y + 120} L120 ${y - 20} L300 ${y + 30} L430 ${y - 60} L600 ${y + 80} L600 1120 L-40 1120 Z`} fill="#24211d" />
    <path d={`M1320 ${y + 90} L1480 ${y - 30} L1640 ${y + 20} L1780 ${y - 70} L1960 ${y + 60} L1960 1120 L1320 1120 Z`} fill="#24211d" />
    <path d={`M120 ${y - 20} L300 ${y + 30} L200 ${y + 60} Z`} fill="#34302a" />
  </g>
);

const Room: React.FC<{wall?: string; floorY?: number}> = ({wall = '#2a2420', floorY = 820}) => (
  <>
    <rect width={1920} height={1080} fill={wall} />
    <rect y={floorY} width={1920} height={1080 - floorY} fill="#1a1512" />
    <rect y={floorY - 8} width={1920} height={10} fill="#3a2f27" />
  </>
);

const LampGlow: React.FC<P & {x: number; y: number; r?: number}> = ({f, x, y, r = 520}) => {
  const fl = 0.85 + Math.sin(f / 5) * 0.04 + (random(`lf${Math.floor(f / 3)}`) > 0.94 ? -0.15 : 0);
  return (
    <>
      <defs>
        <radialGradient id={`lg${x}${y}`}>
          <stop offset="0" stopColor={C.amber} stopOpacity={0.55 * fl} />
          <stop offset="1" stopColor={C.amber} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r} fill={`url(#lg${x}${y})`} />
    </>
  );
};

const Desk: React.FC<{y?: number}> = ({y = 760}) => (
  <g>
    <rect x={420} y={y} width={1080} height={34} rx={6} fill="#6f4728" />
    {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${470 + i * 170} ${y + 8} q60 -8 120 0`} stroke="rgba(243,198,126,0.18)" strokeWidth={4} fill="none" />)}
    <rect x={440} y={y + 34} width={1040} height={300} fill="#3e2918" />
    <rect x={440} y={y + 34} width={1040} height={10} fill="rgba(0,0,0,0.3)" />
    <path d={`M470 ${y + 70} H1450 M470 ${y + 140} H1450 M470 ${y + 210} H1450`} stroke="rgba(197,139,75,0.12)" strokeWidth={5} />
  </g>
);

const GroundShadow: React.FC<{x: number; y: number; w?: number; o?: number}> = ({x, y, w = 260, o = 0.34}) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={w * 0.12} fill="#090807" opacity={o} />
);

const Chair: React.FC<{x: number; y: number; scale?: number; rot?: number; color?: string}> = ({x, y, scale = 1, rot = 0, color = '#24211d'}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
    <GroundShadow x={0} y={10} w={190} o={0.3} />
    <path d="M-72 -155 Q0 -190 72 -155 L58 -18 Q0 8 -58 -18 Z" fill={color} stroke="#14110f" strokeWidth={10} />
    <path d="M-54 -120 Q0 -145 54 -120 M-52 -80 Q0 -105 52 -80" stroke="rgba(243,237,226,0.16)" strokeWidth={6} fill="none" />
    <path d="M-54 -16 L-82 115 M54 -16 L82 115 M-82 115 L82 115" stroke="#171311" strokeWidth={14} fill="none" strokeLinecap="round" />
    <path d="M-58 -105 Q0 -130 58 -105" stroke="rgba(243,237,226,0.14)" strokeWidth={8} fill="none" />
  </g>
);

const WaveHighlights: React.FC<P & {y: number; count?: number; color?: string}> = ({f, y, count = 8, color = '#d9e1df'}) => (
  <g fill="none" stroke={color} strokeLinecap="round">
    {new Array(count).fill(0).map((_, i) => {
      const x = (i * 280 + f * (1.2 + (i % 3) * 0.3)) % 2200 - 140;
      const yy = y + (i % 3) * 42 + Math.sin(f / 18 + i) * 5;
      return <path key={i} d={`M${x} ${yy} q35 -14 70 0 q35 14 70 0`} strokeWidth={4 + (i % 2) * 2} opacity={0.22 + (i % 3) * 0.08} />;
    })}
  </g>
);

const DocumentContent: React.FC<{x: number; y: number; w: number; h: number; title?: string; redaction?: number}> = ({x, y, w, h, title = 'CASE FILE 001', redaction = 0}) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M${-w / 2 + 24} ${-h / 2 + 16} H${w / 2 - 24} V${h / 2 - 16} H${-w / 2 + 24} Z`} fill="rgba(255,255,255,0.22)" />
    <text x={-w / 2 + 28} y={-h / 2 + 42} fontFamily={theme.fonts.type} fontSize={22} fill="#3b3127">{title}</text>
    <text x={w / 2 - 28} y={-h / 2 + 42} textAnchor="end" fontFamily={theme.fonts.type} fontSize={17} fill="#7c6c59">ARCHIVE · 1967</text>
    <path d={`M${-w / 2 + 28} ${-h / 2 + 62} H${w / 2 - 28}`} stroke="#a58e70" strokeWidth={3} />
    {new Array(7).fill(0).map((_, i) => {
      const width = i % 3 === 2 ? w * 0.58 : w - 56;
      const blocked = redaction > 0.35 && (i === 2 || i === 5);
      return (
        <g key={i}>
          <rect x={-w / 2 + 28} y={-h / 2 + 88 + i * 30} width={width} height={9} rx={4} fill={blocked ? '#171311' : '#8d8171'} opacity={blocked ? Math.min(1, redaction * 1.2) : 0.75} />
          {blocked ? <rect x={-w / 2 + 28 + width + 12} y={-h / 2 + 88 + i * 30} width={Math.max(0, w - width - 68)} height={9} rx={4} fill="#8d8171" opacity={0.6} /> : null}
        </g>
      );
    })}
    <text x={w / 2 - 30} y={h / 2 - 22} textAnchor="end" fontFamily={theme.fonts.type} fontSize={18} fill="#b22222" opacity={0.85}>EVIDENCE COPY</text>
  </g>
);

const SubscribeFollow: React.FC<P & {outro?: boolean}> = ({f, outro = false}) => {
  const p = Math.min(1, Math.max(0, f / 18));
  return (
    <g opacity={p} transform={`translate(960 ${outro ? 735 : 780}) scale(${0.82 + p * 0.18})`}>
      <rect x={-360} y={-58} width={310} height={116} rx={24} fill="#c62828" />
      <rect x={70} y={-58} width={290} height={116} rx={24} fill={C.amber} />
      <text x={-205} y={18} textAnchor="middle" fontFamily={theme.fonts.display} fontSize={52} fill={C.paper}>SUBSCRIBE</text>
      <text x={215} y={18} textAnchor="middle" fontFamily={theme.fonts.display} fontSize={52} fill="#17110d">FOLLOW</text>
      <path d={`M-415 78 L415 78`} stroke={C.paper} strokeWidth={3} opacity={0.35 + Math.sin(f / 8) * 0.1} />
    </g>
  );
};

const NewspaperScene: React.FC<P> = ({f}) => {
  const reveal = Math.min(1, f / 28);
  const tilt = Math.sin(f / 24) * 1.2;
  return (
    <>
      <rect width={1920} height={1080} fill="#171311" />
      <rect x={350} y={100} width={1220} height={860} rx={18} fill="#2a211b" opacity={0.8} />
      <g transform={`translate(960 530) rotate(${tilt}) scale(${0.82 + reveal * 0.18})`}>
        <rect x={-560} y={-390} width={1120} height={780} fill="#e8ddc8" stroke="#a88d65" strokeWidth={12} />
        <text x={0} y={-275} textAnchor="middle" fontFamily={theme.fonts.display} fontSize={92} fill="#1a1612">THE ARGUS</text>
        <path d="M-500 -220 L500 -220" stroke="#1a1612" strokeWidth={8} />
        <text x={0} y={-120} textAnchor="middle" fontFamily={theme.fonts.display} fontSize={66} fill="#b22222">PM MISSING</text>
        <rect x={-440} y={-70} width={420} height={250} fill="#5f6b6d" opacity={0.7} />
        <path d="M-400 130 Q-260 10 -120 130 M-400 165 Q-250 45 -100 165" stroke="#e8ddc8" strokeWidth={12} fill="none" opacity={0.8} />
        {new Array(5).fill(0).map((_, i) => <rect key={i} x={50} y={-55 + i * 55} width={400 - (i % 2) * 70} height={14} fill="#72695e" opacity={0.8} />)}
        <rect x={-440} y={225} width={890} height={16} fill="#72695e" />
        <rect x={-440} y={260} width={710} height={16} fill="#72695e" />
      </g>
      <SubscribeFollow f={f} outro />
    </>
  );
};

const Folder: React.FC<{x: number; y: number; w?: number; open?: number; seal?: number; stamp?: string; redact?: number; rot?: number}> = ({x, y, w = 360, open = 0, seal = 0, stamp, redact = 0, rot = 0}) => {
  const h = w * 0.72;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2} y={-h / 2 - 22} width={w * 0.38} height={30} rx={8} fill="#b58f55" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill="#c9a46a" />
      {open > 0 ? (
        <g>
          <rect x={-w / 2 + 16} y={-h / 2 + 14} width={w - 32} height={h - 28} fill="#F3EDE2" />
          <DocumentContent x={0} y={0} w={w - 32} h={h - 28} redaction={redact} />
          {new Array(3).fill(0).map((_, i) => (
            <rect key={i} x={-w / 2 + 40} y={-h / 2 + 66 + i * 60} width={(w - 80) * 0.7 * Math.min(1, Math.max(0, redact * 3 - i))} height={20} fill="#0d0c0b" />
          ))}
          <path d={`M${-w / 2} ${-h / 2} L${-w / 2 + w * (1 - open)} ${-h / 2 - 30 * open} L${-w / 2 + w * (1 - open)} ${h / 2 - 30 * open} L${-w / 2} ${h / 2} Z`} fill="#d8b77e" opacity={1 - open * 0.9} />
        </g>
      ) : null}
      {seal > 0 ? (
        <g>
          <circle cx={0} cy={0} r={60 + seal * 18} fill="#D8402F" opacity={0.25 * seal} />
          <circle cx={0} cy={0} r={46} fill="#B22222" />
          <circle cx={0} cy={0} r={30} fill="none" stroke="#7a1414" strokeWidth={6} />
        </g>
      ) : null}
      {stamp ? (
        <g transform="rotate(-12)">
          <rect x={-w * 0.36} y={-40} width={w * 0.72} height={80} rx={8} fill="none" stroke="#B22222" strokeWidth={8} />
          <text x={0} y={22} textAnchor="middle" fontFamily={theme.fonts.display} fontSize={62} fill="#B22222">{stamp}</text>
        </g>
      ) : null}
    </g>
  );
};

/* ---------- scenes (subject kept inside x 660..1260 so 9:16 crops still work) ---------- */
const Surf: React.FC<P & {swimmer?: boolean}> = ({f, swimmer}) => {
  const sink = Math.max(0, (f - 60) / 90);
  return (
    <>
      <Sky a="#3a3c40" b="#7c7a72" />
      <rect y={420} width={1920} height={40} fill="rgba(243,237,226,0.12)" />
      <Sea f={f} y={470} rough={2.4} />
      {swimmer ? (
        <g opacity={Math.max(0, 1 - sink)}>
          <Person x={960} y={760 + sink * 90 + Math.sin(f / 8) * 10} s={0.42} outfit="swim" act="swim" f={f} waist seed="sw" />
          <path d={wave(700 + Math.sin(f / 9) * 6, 14, 60, f / 6)} fill="#17303f" opacity={0.95} />
        </g>
      ) : null}
      <Rocks y={820} />
      <Foam f={f} x={420} y={830} />
      <Foam f={f} x={1600} y={830} at={30} />
    </>
  );
};

const Shore: React.FC<P & {jacket?: boolean}> = ({f, jacket}) => {
  const walkP = Math.min(1, f / 120);
  return (
    <>
      <Sky a="#4b4a47" b="#9a8f7c" />
      <Sea f={f} y={420} rough={1.4} />
      <path d="M-40 700 Q960 600 1960 700 L1960 1120 L-40 1120 Z" fill="#b8a27f" />
      <path d={`M-40 ${662 + Math.sin(f / 20) * 14} Q960 ${600 + Math.sin(f / 20) * 14} 1960 ${662 + Math.sin(f / 20) * 14}`} stroke="rgba(243,237,226,0.6)" strokeWidth={10} fill="none" />
      {jacket ? (
        <>
          <path d="M760 880 Q840 760 980 790 Q1060 820 1040 900 Z" fill="#3a3631" />
          <path d="M820 800 L900 780 L960 800 L940 850 L840 850 Z" fill="#9c7b55" />
          <Person x={1150} y={960} s={0.62} outfit="friend" act={f > 40 ? 'shock' : 'search'} f={f} look={-1} seed="fr" />
        </>
      ) : (
        <>
          {new Array(7).fill(0).map((_, i) => (
            <ellipse key={i} cx={960 + (i % 2 ? 26 : -26)} cy={1040 - i * 50} rx={14} ry={22} fill="#7d6b52" opacity={Math.max(0, 1 - i * 0.14 - f / 260)} />
          ))}
          <Person x={960} y={700 - walkP * 60} s={0.5 - walkP * 0.22} outfit="swim" act="walk" f={f} flip seed="hw" />
        </>
      )}
    </>
  );
};

const BeachWalk: React.FC<P> = ({f}) => (
  <>
    <Sky a="#4f5257" b="#a89b82" />
    <Sea f={f} y={430} rough={1.6} />
    <path d="M-40 640 Q960 560 1960 640 L1960 1120 L-40 1120 Z" fill="#b39d78" />
    {[700, 830, 960, 1090, 1220].map((x, i) => (
     <Person key={i} x={x + (f * 0.6) % 40} y={930 + (i % 2) * 16} s={0.5} outfit={i === 2 ? 'holt' : 'friend'} act={i === 2 && f > 70 ? 'point' : 'walk'} f={f + i * 5} seed={`b${i}`} face={i === 2 ? AU_FACE : undefined} talk={i === 2} />
    ))}
  </>
);

const Diver: React.FC<P & {mode: 'surface' | 'enter' | 'mask'}> = ({f, mode}) => {
  if (mode === 'mask') {
    return (
      <>
        <Sky a="#3d4146" b="#8d8a80" />
        <Sea f={f} y={460} rough={1.6} />
        <Rocks y={760} />
        <Person x={960} y={980} s={0.62} outfit="swim" act={f < 50 ? 'idle' : 'point'} f={f} look={1} seed="hm" />
        <g transform="translate(830 640) rotate(-12)"><rect x={-60} y={-26} width={120} height={52} rx={20} fill="rgba(140,200,230,0.6)" stroke="#0b0c0e" strokeWidth={8} /></g>
        <Foam f={f} x={1500} y={770} />
      </>
    );
  }
  if (mode === 'enter') {
    return (
      <>
        <Sky a="#3a3d42" b="#827e74" />
        <Sea f={f} y={460} rough={2} />
        <path d="M-40 820 Q960 760 1960 820 L1960 1120 L-40 1120 Z" fill="#a8946f" />
        <Person x={860 + f * 0.8} y={900 - f * 0.4} s={0.55} outfit="diver" act="walk" f={f} flip seed="d1" />
        <Person x={1060 + f * 0.8} y={920 - f * 0.4} s={0.55} outfit="diver" act="walk" f={f + 6} flip seed="d2" />
        <Foam f={f} x={960} y={800} />
      </>
    );
  }
  const rise = Math.min(1, f / 40);
  return (
    <>
      <rect width={1920} height={1080} fill="#0b161d" />
      <Sea f={f} y={300} rough={1.2} tint="#14303f" />
      <Person x={960} y={1100 - rise * 260} s={0.75} outfit="diver" act={f > 50 ? 'wave' : 'idle'} f={f} waist seed="ds" />
      {new Array(16).fill(0).map((_, i) => (
        <circle key={i} cx={900 + random(`bx${i}`) * 140} cy={1080 - ((f * 4 + i * 70) % 800)} r={4 + random(`br${i}`) * 8} fill="none" stroke="rgba(243,237,226,0.5)" strokeWidth={3} />
      ))}
    </>
  );
};

const Search: React.FC<P & {plane?: boolean}> = ({f, plane}) => (
  <>
    <Sky a="#2f3237" b="#6d6a63" />
    <Sea f={f} y={520} rough={2.2} />
    {plane ? (
      <g transform={`translate(${-300 + f * 9} ${260 + Math.sin(f / 30) * 10})`}>
        <rect x={-120} y={-18} width={240} height={36} rx={18} fill="#cfd6e0" />
        <rect x={-30} y={-110} width={60} height={220} rx={12} fill="#b9c1cc" />
        <rect x={-130} y={-50} width={30} height={60} rx={8} fill="#b9c1cc" />
      </g>
    ) : null}
    {[700, 1220].map((x, i) => {
      const by = 600 + Math.sin(f / 10 + i) * 18;
      return (
        <g key={i} transform={`translate(${x} ${by}) rotate(${Math.sin(f / 12 + i) * 6})`}>
          <path d="M-150 0 L150 0 L110 60 L-110 60 Z" fill="#B22222" />
          <rect x={-40} y={-50} width={80} height={50} fill="#F3EDE2" />
          <path d={`M0 -40 L${-500 + Math.sin(f / 20 + i) * 200} 400 L${-300 + Math.sin(f / 20 + i) * 200} 400 Z`} fill="rgba(242,165,58,0.12)" />
        </g>
      );
    })}
    <Person x={960} y={1040} s={0.6} outfit="police" act="search" f={f} look={Math.sin(f / 30)} seed="po" />
  </>
);

const Wreck: React.FC<P> = ({f}) => (
  <>
    <Sky a="#3b3d40" b="#7f7a70" />
    <Sea f={f} y={560} rough={1.8} />
    <path d="M520 640 L1120 600 L1200 760 L560 800 Z" fill="#5a3a24" />
    <path d="M600 640 L640 520 L700 640 Z" fill="#4a2f1d" />
    {[700, 820, 940, 1060].map((x) => <circle key={x} cx={x} cy={700} r={20} fill="#2a1a10" stroke="#8a6a3a" strokeWidth={6} />)}
    <path d={wave(760, 18, 70, f / 7)} fill="#17303f" />
    <Person x={1260} y={1000} s={0.5} outfit="swim" act="point" f={f} look={-1} flip seed="wr" />
    {[0, 1, 2].map((i) => {
      const gx = (f * 3 + i * 260) % 1900;
      return <path key={i} d={`M${gx} ${200 + i * 40} q20 -20 40 0 q20 -20 40 0`} stroke="#F3EDE2" strokeWidth={5} fill="none" />;
    })}
  </>
);

const Periscope: React.FC<P> = ({f}) => {
  const up = Math.min(1, f / 50);
  return (
    <>
      <rect width={1920} height={1080} fill="#070b10" />
      <circle cx={1300} cy={220} r={70} fill="#e8e1d2" opacity={0.9} />
      <Sea f={f} y={560} rough={0.8} tint="#0f1c26" />
      <g transform={`translate(960 ${640 - up * 240})`}>
        <rect x={-18} y={0} width={36} height={300} fill="#3b4148" />
        <rect x={-18} y={-40} width={80} height={44} rx={8} fill="#3b4148" />
        <rect x={40} y={-32} width={16} height={28} fill={C.amber} opacity={0.6 + Math.sin(f / 6) * 0.3} />
      </g>
      <path d={wave(630, 10, 80, f / 10)} fill="#0c1820" />
    </>
  );
};

const Pool: React.FC<P> = ({f}) => (
  <>
    <Sky a="#3a2a3a" b="#c27a4a" />
    <rect y={520} width={1920} height={560} fill="#d9d2c4" />
    <rect x={260} y={600} width={1400} height={400} rx={10} fill="#2c7fa0" />
    {new Array(8).fill(0).map((_, i) => <rect key={i} x={260} y={640 + i * 46} width={1400} height={3} fill="rgba(255,255,255,0.18)" />)}
    <g transform={`translate(${700 + ((f * 2.4) % 600)} 0)`}>
      <Person x={0} y={860} s={0.36} outfit="swim" act="swim" f={f} waist seed="pl" />
    </g>
    <rect x={260} y={810} width={1400} height={200} fill="#2c7fa0" opacity={0.85} />
    <text x={960} y={480} textAnchor="middle" fontFamily={theme.fonts.display} fontSize={56} fill="#F3EDE2" opacity={0.85}>SWIM CENTRE</text>
  </>
);

const Fence: React.FC<P> = ({f}) => (
  <>
    <Sky a="#3e4044" b="#8c8577" />
    <Sea f={f} y={520} rough={1.6} />
    <rect y={760} width={1920} height={320} fill="#7d6f58" />
    {new Array(16).fill(0).map((_, i) => <rect key={i} x={i * 128} y={600} width={10} height={260} fill="#2a2623" />)}
    {[640, 700, 760].map((y) => <path key={y} d={`M0 ${y} L1920 ${y + Math.sin(f / 20) * 2}`} stroke="#4a443d" strokeWidth={4} />)}
    <g transform={`translate(960 610) rotate(${Math.sin(f / 18) * 3})`}>
      <rect x={-200} y={0} width={400} height={170} rx={8} fill="#e8d9b8" stroke="#B22222" strokeWidth={10} />
      <text x={0} y={70} textAnchor="middle" fontFamily={theme.fonts.display} fontSize={70} fill="#B22222">DANGER</text>
      <text x={0} y={130} textAnchor="middle" fontFamily={theme.fonts.display} fontSize={40} fill="#2a2623">MILITARY AREA</text>
    </g>
    <Person x={1240} y={1030} s={0.55} outfit="police" act="point" f={f} flip look={-1} seed="fe" />
  </>
);

const Corridor: React.FC<P> = ({f}) => {
  const k = Math.min(1, f / 150);
  return (
    <>
      <rect width={1920} height={1080} fill="#14110f" />
      <path d="M0 0 L860 420 L1060 420 L1920 0 Z" fill="#1f1a16" />
      <path d="M0 1080 L860 620 L1060 620 L1920 1080 Z" fill="#251e18" />
      <path d="M0 0 L860 420 L860 620 L0 1080 Z" fill="#2a231d" />
      <path d="M1920 0 L1060 420 L1060 620 L1920 1080 Z" fill="#2a231d" />
      <rect x={860} y={420} width={200} height={200} fill="#3a2c1e" />
      <LampGlow f={f} x={960} y={470} r={360} />
      <circle cx={960} cy={460} r={16} fill={C.amber} />
      <Person x={960} y={640 + k * 330} s={0.18 + k * 0.42} outfit="archivist" act="walk" f={f} prop="folder" seed="cw" />
    </>
  );
};

const DeskScene: React.FC<P & {variant: 'open' | 'close' | 'brief' | 'sealed' | 'case'}> = ({f, variant}) => {
  const openP = Math.min(1, f / 40);
  const open = variant === 'close' ? 1 - openP : variant === 'open' || variant === 'case' ? openP : 0;
  return (
    <>
      <Room />
      <LampGlow f={f} x={1360} y={560} r={600} />
      <rect x={1300} y={560} width={120} height={14} rx={6} fill="#2a1f16" />
      <path d="M1340 560 L1380 460 L1440 470" stroke="#2a1f16" strokeWidth={10} fill="none" />
      <path d="M1400 440 L1480 470 L1450 510 Z" fill="#3a2c1e" />
      <Person x={960} y={980} s={0.74} outfit="archivist" act={variant === 'brief' ? 'idle' : variant === 'case' ? 'think' : variant === 'sealed' ? 'read' : 'write'} prop={variant === 'brief' ? 'briefcase' : variant === 'sealed' ? 'folder' : null} f={f} look={0.3} seed="ad" />
      <Desk y={780} />
      <Chair x={560} y={900} scale={0.85} rot={-4} />
      <GroundShadow x={960} y={1018} w={460} o={0.28} />
      {variant !== 'brief' && variant !== 'sealed' ? <Folder x={960} y={760} w={330} open={open} redact={variant === 'case' ? 0 : Math.min(1, f / 90)} rot={-4} /> : null}
      {variant === 'case' ? (
        <g>
          <rect x={1080} y={700} width={240} height={80} rx={10} fill="#5b3a22" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={1120 + i * 40} y={680 - ((f * 1.2 + i * 30) % 120)} width={90} height={110} fill="#F3EDE2" opacity={1 - ((f * 1.2 + i * 30) % 120) / 120} transform={`rotate(${i * 8 - 8} 1160 700)`} />
          ))}
        </g>
      ) : null}
      {variant === 'sealed' ? <circle cx={960} cy={620} r={40 + Math.sin(f / 8) * 10} fill="#D8402F" opacity={0.25} /> : null}
    </>
  );
};

const Office: React.FC<P> = ({f}) => (
  <>
    <Room wall="#2d2721" />
    <rect x={1260} y={160} width={420} height={420} fill="#5f6c74" />
    <path d="M1470 160 L1470 580 M1260 370 L1680 370" stroke="#2d2721" strokeWidth={14} />
    <path d={`M1260 580 L1680 580 L${1500 + Math.sin(f / 40) * 20} 1080 L${900 + Math.sin(f / 40) * 20} 1080 Z`} fill="rgba(200,210,220,0.08)" />
     <Person x={960} y={980} s={0.72} outfit="holt" act="write" f={f} seed="ho" face={AU_FACE} talk />
    <Desk y={780} />
    <Folder x={1180} y={760} w={220} open={1} rot={6} />
    <g transform="translate(560 300)">
      <circle r={70} fill="#e6dccb" stroke="#3a2c1e" strokeWidth={10} />
      <path d={`M0 0 L${Math.sin(f / 30) * 50} ${-Math.cos(f / 30) * 50}`} stroke="#1a1410" strokeWidth={6} />
      <path d={`M0 0 L${Math.sin(f / 360) * 34} ${-Math.cos(f / 360) * 34}`} stroke="#1a1410" strokeWidth={9} />
    </g>
  </>
);

const Corkboard: React.FC<P> = ({f}) => {
  const pins: [number, number][] = [[700, 280], [960, 220], [1220, 300], [760, 520], [1180, 540], [960, 430]];
  const lines: [number, number][] = [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [0, 1]];
  return (
    <>
      <Room wall="#241f1b" />
      <rect x={520} y={140} width={880} height={560} rx={10} fill="#8a6a45" stroke="#4a3624" strokeWidth={16} />
      {pins.map(([x, y], i) => (
        <g key={i} transform={`rotate(${(random(`cp${i}`) - 0.5) * 10} ${x} ${y})`}>
          <rect x={x - 70} y={y - 55} width={140} height={110} fill={i === 5 ? '#F3EDE2' : '#d9cfbd'} />
          <rect x={x - 54} y={y - 40} width={108} height={64} fill={i === 5 ? '#B22222' : '#6f6658'} opacity={0.75} />
        </g>
      ))}
      {lines.map(([a, b], i) => {
        const p = Math.min(1, Math.max(0, (f - i * 10) / 16));
        const [x1, y1] = pins[a];
        const [x2, y2] = pins[b];
        return <path key={i} d={`M${x1} ${y1} L${x1 + (x2 - x1) * p} ${y1 + (y2 - y1) * p}`} stroke="#D8402F" strokeWidth={5} />;
      })}
      {pins.map(([x, y], i) => <circle key={i} cx={x} cy={y - 50} r={9} fill="#B22222" />)}
      <Person x={1180} y={1060} s={0.7} outfit="archivist" act="point" f={f} flip look={-1} seed="co" />
    </>
  );
};

const Cabinet: React.FC<P> = ({f}) => {
  const out = Math.min(1, f / 30);
  return (
    <>
      <Room wall="#26211c" />
      <LampGlow f={f} x={960} y={200} r={600} />
      <g transform="translate(560 260)">
        <rect width={320} height={560} rx={8} fill="#5f6266" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${i === 1 ? out * 60 : 0} ${20 + i * 135})`}>
            <rect x={16} width={288} height={120} rx={6} fill={i === 1 ? '#74787d' : '#6a6e73'} stroke="#aeb1ad" strokeWidth={3} opacity={0.95} />
            <text x={42} y={36} fontFamily={theme.fonts.type} fontSize={16} fill="#d9cfbd">FILE {String(i + 1).padStart(2, '0')}</text>
            <rect x={130} y={50} width={60} height={14} rx={7} fill="#2c2e31" />
            {i === 1 ? [0, 1, 2, 3, 4].map((j) => <rect key={j} x={300 + j * 8} y={-20 - j * 2} width={6} height={60} fill="#c9a46a" />) : null}
          </g>
        ))}
      </g>
      <Person x={1150} y={1010} s={0.72} outfit="archivist" act={f > 30 ? 'read' : 'point'} prop="folder" f={f} flip look={-1} seed="ca" />
    </>
  );
};

const Files: React.FC<P & {variant: 'lift' | 'seal' | 'redact'}> = ({f, variant}) => (
  <>
    <Room wall="#1e1a16" />
    <LampGlow f={f} x={960} y={500} r={620} />
    {variant === 'lift'
      ? new Array(18).fill(0).map((_, i) => {
          const x = 560 + (i % 6) * 160;
          const y = 160 + Math.floor(i / 6) * 150;
          const me = i === 8;
          const lift = me ? Math.min(1, f / 40) : 0;
           return (
             <g key={i} transform={me ? `rotate(${-lift * 6} ${x + 70} ${y})` : undefined}>
               <rect x={x} y={y - lift * 80} width={140} height={120} rx={6} fill={me ? '#f0d49a' : '#c9a46a'} stroke="#6b4a2b" strokeWidth={4} />
               <rect x={x + 14} y={y - lift * 80 + 20} width={112} height={7} rx={3} fill="#3b2b1e" opacity={0.7} />
               <rect x={x + 14} y={y - lift * 80 + 42} width={82} height={6} rx={3} fill="#3b2b1e" opacity={0.55} />
               <text x={x + 70} y={y - lift * 80 + 92} textAnchor="middle" fontFamily={theme.fonts.type} fontSize={14} fill="#3b2b1e">{me ? 'HOLT' : 'ARCHIVE'}</text>
             </g>
           );
        })
      : null}
    {variant === 'seal' ? <Folder x={960} y={420} w={520} seal={0.6 + Math.sin(f / 8) * 0.4} rot={-3} /> : null}
    {variant === 'redact' ? <Folder x={960} y={400} w={520} open={1} redact={Math.min(1, f / 60)} stamp={f > 50 ? 'CLASSIFIED' : undefined} rot={-3} /> : null}
    <Person x={variant === 'lift' ? 960 : 1300} y={1080} s={0.62} outfit="archivist" act={variant === 'redact' ? 'write' : variant === 'seal' ? 'think' : 'search'} prop="folder" f={f} flip={variant !== 'lift'} look={-0.5} seed="fi" />
  </>
);

const Meeting: React.FC<P> = ({f}) => (
  <>
    <Room wall="#2a2622" />
    <rect x={760} y={120} width={400} height={240} fill="#384048" />
    <path d="M800 320 L880 240 L960 290 L1060 180 L1120 220" stroke={C.amber} strokeWidth={8} fill="none" />
     <Person x={960} y={900} s={0.6} outfit="holt" act={f % 120 < 60 ? 'point' : 'idle'} f={f} seed="me" face={AU_FACE} talk />
    <path d="M460 800 L1460 800 L1600 1080 L320 1080 Z" fill="#4a3220" />
    {[560, 760, 1160, 1360].map((x, i) => (
      <g key={i} transform={`translate(${x} ${760 + Math.abs(x - 960) * 0.1})`}>
        <rect x={-50} y={-130} width={100} height={150} rx={14} fill="#1f1a16" />
      </g>
    ))}
  </>
);

const Court: React.FC<P> = ({f}) => (
  <>
    <Room wall="#1f1915" floorY={860} />
    <LampGlow f={f} x={960} y={300} r={500} />
    {[460, 700, 1220, 1460].map((x) => <rect key={x} x={x - 30} y={120} width={60} height={740} fill="#2c231c" />)}
    <Person x={960} y={840} s={0.62} outfit="judge" act={f % 150 < 80 ? 'read' : 'think'} prop="folder" f={f} seed="ju" />
    <rect x={620} y={640} width={680} height={240} fill="#4a3220" />
    <rect x={600} y={620} width={720} height={30} fill="#5b3c25" />
    <g transform={`translate(1200 600) rotate(${f % 90 < 8 ? -30 + (f % 90) * 4 : 0})`}>
      <rect x={-50} y={-20} width={100} height={36} rx={8} fill="#2a1a10" />
      <rect x={-6} y={10} width={12} height={70} fill="#2a1a10" />
    </g>
  </>
);

const Projector: React.FC<P> = ({f}) => {
  const fl = 0.75 + random(`pj${Math.floor(f / 2)}`) * 0.25;
  return (
    <>
      <rect width={1920} height={1080} fill="#0b0908" />
      <rect x={560} y={100} width={800} height={460} fill="#d8d0c0" opacity={0.85 * fl} />
      <g opacity={0.8}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Person key={i} x={680 + i * 120 + (f % 200)} y={520} s={0.22} outfit="friend" act="walk" f={f + i * 4} seed={`pf${i}`} />
        ))}
      </g>
      <rect x={560} y={100} width={800} height={460} fill="rgba(20,16,12,0.35)" />
      <path d="M-40 240 L560 100 L560 560 L-40 380 Z" fill="rgba(242,165,58,0.10)" opacity={fl} />
      <Person x={960} y={1120} s={0.8} outfit="archivist" act="think" prop="folder" f={f} waist seed="pa" />
    </>
  );
};

/** image number (from the old episode) -> 2D scene. */
export const Scene2D: React.FC<{id: number; f: number}> = ({id, f}) => {
  let node: React.ReactNode;
  switch (id) {
    case 1: case 17: node = <Projector f={f} />; break;
    case 2: node = <Corridor f={f} />; break;
    case 3: node = <DeskScene f={f} variant="close" />; break;
    case 4: node = <Corkboard f={f} />; break;
    case 5: node = <DeskScene f={f} variant="brief" />; break;
    case 6: node = <DeskScene f={f} variant="sealed" />; break;
    case 7: node = <Cabinet f={f} />; break;
    case 8: node = <DeskScene f={f} variant="open" />; break;
    case 9: node = <Diver f={f} mode="surface" />; break;
    case 10: node = <Diver f={f} mode="enter" />; break;
    case 11: node = <Diver f={f} mode="mask" />; break;
    case 12: node = <Meeting f={f} />; break;
    case 13: node = <Court f={f} />; break;
    case 14: node = <Office f={f} />; break;
    case 15: node = <Pool f={f} />; break;
    case 16: node = <Fence f={f} />; break;
    case 18: node = <BeachWalk f={f} />; break;
    case 19: node = <Files f={f} variant="lift" />; break;
    case 20: node = <Shore f={f} />; break;
    case 21: node = <Files f={f} variant="seal" />; break;
    case 22: node = <Shore f={f} jacket />; break;
    case 23: node = <DeskScene f={f} variant="case" />; break;
    case 24: node = <Periscope f={f} />; break;
    case 25: node = <Search f={f} />; break;
    case 26: node = <Wreck f={f} />; break;
    case 27: node = <Files f={f} variant="redact" />; break;
    case 28: node = <Surf f={f} swimmer />; break;
    case 29: node = <Search f={f} plane />; break;
    case 30: node = <NewspaperScene f={f} />; break;
    default: node = <Surf f={f} />;
  }
  return (
    <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
      {node}
    </svg>
  );
};
