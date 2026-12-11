import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from './theme';
import {Logo} from './logo';
import timeline from './timeline.json';

const {colors: C, fonts: F, ease: E, spring: SP} = theme;
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const exitP = (f: number, D: number) => interpolate(f, [D - 10, D], [1, 0], {...cl, easing: E.inCubic});
const inP = (f: number, d = 0, len = 18) => interpolate(f, [d, d + len], [0, 1], {...cl, easing: E.outExpo});
const sp = (f: number, fps: number, d = 0, cfg: any = SP.pop) => Math.max(0, spring({frame: f - d, fps, config: cfg}));
const shadow = '0 4px 22px rgba(0,0,0,0.9), 0 0 3px rgba(0,0,0,0.8)';
const PRIMARY_OVERLAYS = new Set([
  'dateType', 'yearCount', 'brandTitle', 'caseTitle', 'chapter', 'stat', 'quote',
  'location', 'bigtext', 'legend', 'theory', 'stamp', 'stack', 'verdict', 'big85', 'endcard',
]);
const overlayLane = (kind: string) => PRIMARY_OVERLAYS.has(kind) ? 'primary' : kind;

const useF = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {f: f / (fps / 30), fps: 30};
};

const Letters: React.FC<{text: string; f: number; delay?: number; step?: number; style?: React.CSSProperties}> = ({text, f, delay = 0, step = 2, style}) => (
  <span style={{display: 'inline-block', whiteSpace: 'pre', ...style}}>
    {text.split('').map((ch, i) => {
      const p = interpolate(f, [delay + i * step, delay + i * step + 10], [0, 1], {...cl, easing: E.outExpo});
      return (
        <span key={i} style={{display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * 38}px) scale(${0.85 + 0.15 * p})`}}>
          {ch === ' ' ? '\u00A0' : ch}
        </span>
      );
    })}
  </span>
);

const typedSlice = (text: string, f: number, start: number, len: number) => {
  const p = interpolate(f, [start, start + len], [0, 1], {...cl, easing: E.outCubic});
  return text.slice(0, Math.floor(p * text.length + 0.0001));
};

const Caret: React.FC<{f: number; h: number}> = ({f, h}) => (
  <span style={{display: 'inline-block', width: Math.round(h * 0.16), height: h, background: C.amber, marginLeft: 10, verticalAlign: 'middle', opacity: Math.floor(f / 8) % 2 === 0 ? 1 : 0}} />
);

const Scrim: React.FC<{p: number; a?: number}> = ({p, a = 0.5}) => <AbsoluteFill style={{background: `rgba(8,6,4,${a * p})`}} />;

const DateType: React.FC<any> = ({o, D}) => {
  const {f} = useF();
  const n = o.text.length;
  const subP = inP(f, 6 + n * 2 + 6, 18);
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <Scrim p={inP(f, 0, 12)} a={0.35} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 410, textAlign: 'center'}}>
        <span style={{fontFamily: F.type, fontSize: 116, color: C.paper, letterSpacing: 6, textShadow: shadow}}>
          {typedSlice(o.text, f, 6, n * 2)}
          <Caret f={f} h={92} />
        </span>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 590, textAlign: 'center', opacity: subP, transform: `translateY(${(1 - subP) * 16}px)`}}>
        <span style={{fontFamily: F.type, fontSize: 40, color: C.amber, letterSpacing: 10, textShadow: shadow}}>{o.sub}</span>
      </div>
      <div style={{position: 'absolute', left: 560, width: 800 * subP, top: 572, height: 3, background: C.amber, opacity: 0.8}} />
    </AbsoluteFill>
  );
};

const YearCount: React.FC<any> = ({o, D}) => {
  const {f, fps} = useF();
  const endC = o.big ? D - 38 : D - 22;
  const y = Math.round(interpolate(f, [8, endC], [o.y0, o.y1], {...cl, easing: E.inOutSine}));
  const slam = o.big ? sp(f, fps, D - 34, SP.slam) : 0;
  const pulse = interpolate(f, [endC, endC + 6, endC + 14], [1, 1.07, 1], {...cl, easing: E.outCubic});
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <Scrim p={inP(f, 0, 12)} a={0.42} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 170, textAlign: 'center', transform: `scale(${pulse})`, opacity: inP(f, 0, 12)}}>
        <span style={{fontFamily: F.display, fontSize: 400, lineHeight: '360px', color: C.paper, letterSpacing: 8, textShadow: shadow}}>{y}</span>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', opacity: inP(f, 10, 16)}}>
        <span style={{fontFamily: F.type, fontSize: 34, color: C.amber, letterSpacing: 7, textShadow: shadow}}>{o.label}</span>
      </div>
      {o.big ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', opacity: Math.min(1, slam * 2), transform: `scale(${0.6 + 0.4 * slam}) translateX(${Math.sin(f * 2.3) * (1 - slam) * 10}px)`}}>
          <span style={{fontFamily: F.display, fontSize: 200, lineHeight: '190px', color: C.redHot, letterSpacing: 10, textShadow: shadow}}>{o.big} YEARS</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const BrandTitle: React.FC<any> = ({D}) => {
  const {f, fps} = useF();
  const ls = sp(f, fps, 2, SP.soft);
  const glow = 0.5 + 0.5 * Math.sin(f / 18);
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <Scrim p={inP(f, 0, 16)} a={0.62} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 170, display: 'flex', justifyContent: 'center', opacity: ls, transform: `translateY(${(1 - ls) * 40 + Math.sin(f / 30) * 3}px) scale(${0.55 + 0.45 * ls})`}}>
        <Logo size={250} glow={glow} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 450, textAlign: 'center'}}>
        <Letters text="UNSEALED ARCHIVE" f={f} delay={14} step={2} style={{fontFamily: F.display, fontSize: 190, color: C.paper, letterSpacing: 10, textShadow: shadow}} />
      </div>
      <div style={{position: 'absolute', left: 560, width: 800 * inP(f, 40, 24), top: 650, height: 3, background: C.amber}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 676, textAlign: 'center'}}>
        <span style={{fontFamily: F.type, fontSize: 42, color: C.amber, letterSpacing: 8, textShadow: shadow}}>{typedSlice('EVIDENCE FIRST. RUMORS LAST.', f, 50, 48)}</span>
      </div>
    </AbsoluteFill>
  );
};

const CaseTitle: React.FC<any> = ({o, D}) => {
  const {f} = useF();
  const idx = o.title.indexOf('HAROLD');
  const l1 = o.title.slice(0, idx).trim();
  const l2 = o.title.slice(idx);
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <div style={{position: 'absolute', left: 0, top: 250, height: 520, width: 1500 * inP(f, 0, 16), background: `linear-gradient(90deg, ${C.inkHeavy}, rgba(10,8,6,0))`}} />
      <div style={{position: 'absolute', left: 120, top: 300, opacity: inP(f, 4, 12), transform: `translateX(${(1 - inP(f, 4, 14)) * -60}px)`}}>
        <span style={{fontFamily: F.type, fontSize: 36, color: C.redHot, letterSpacing: 8, border: `3px solid ${C.redHot}`, padding: '6px 20px', display: 'inline-block'}}>{o.num}</span>
      </div>
      <div style={{position: 'absolute', left: 120, top: 380}}>
        <Letters text={l1} f={f} delay={10} step={1.5} style={{fontFamily: F.display, fontSize: 130, color: C.paper, letterSpacing: 6, textShadow: shadow, lineHeight: '130px'}} />
      </div>
      <div style={{position: 'absolute', left: 120, top: 500}}>
        <Letters text={l2} f={f} delay={34} step={2} style={{fontFamily: F.display, fontSize: 250, color: C.amber, letterSpacing: 8, textShadow: shadow, lineHeight: '240px'}} />
      </div>
    </AbsoluteFill>
  );
};

const Chapter: React.FC<any> = ({o, D}) => {
  const {f, fps} = useF();
  const big = !!o.big;
  const ns = sp(f, fps, 3, SP.soft);
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      {big ? <Scrim p={inP(f, 0, 10)} a={0.7} /> : null}
      <div style={{position: 'absolute', left: 0, top: 330, height: 300, width: 1500 * inP(f, 0, 16), background: `linear-gradient(90deg, ${C.inkHeavy}, rgba(10,8,6,0))`}} />
      <div style={{position: 'absolute', left: 120, top: 345, opacity: ns, transform: `translateX(${(1 - ns) * -80}px) scale(${0.9 + 0.1 * ns})`}}>
        <span style={{fontFamily: F.display, fontSize: 250, lineHeight: '250px', color: 'transparent', WebkitTextStroke: `3px ${big ? C.redHot : C.amber}`, letterSpacing: 4}}>{o.num}</span>
      </div>
      <div style={{position: 'absolute', left: 410, top: 372, opacity: inP(f, 8, 12)}}>
        <span style={{fontFamily: F.type, fontSize: 30, color: big ? C.redHot : C.amber, letterSpacing: 10}}>CHAPTER</span>
      </div>
      <div style={{position: 'absolute', left: 408, top: 412}}>
        <Letters text={o.title} f={f} delay={10} step={2} style={{fontFamily: F.display, fontSize: big ? 190 : 138, lineHeight: '150px', color: C.paper, letterSpacing: 6, textShadow: shadow}} />
      </div>
      <div style={{position: 'absolute', left: 410, top: 590, width: 760 * inP(f, 22, 26), height: 4, background: big ? C.redHot : C.amber}} />
    </AbsoluteFill>
  );
};

const Stat: React.FC<any> = ({o, D}) => {
  const {f} = useF();
  const wipe = interpolate(f, [0, 16], [100, 0], {...cl, easing: E.outExpo});
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <div style={{position: 'absolute', left: 96, top: 270, display: 'flex', gap: 64, padding: '28px 56px 30px 40px', background: C.ink, borderLeft: `7px solid ${C.amber}`, clipPath: `inset(0 ${wipe}% 0 0)`, transform: `translateY(${Math.sin(f / 36) * 3}px)`}}>
        {o.items.map((it: any, i: number) => {
          const numeric = /^\d{1,4}$/.test(it.value);
          const v = parseInt(it.value, 10);
          const from = v > 1000 ? v - 70 : 0;
          const cur = numeric ? Math.round(interpolate(f, [8 + i * 6, 34 + i * 6], [from, v], {...cl, easing: E.outCubic})) : 0;
          return (
            <div key={i}>
              <div style={{fontFamily: F.type, fontSize: 30, color: C.amber, letterSpacing: 5, opacity: inP(f, 6 + i * 6, 14), transform: `translateY(${(1 - inP(f, 6 + i * 6, 14)) * 14}px)`}}>{it.label}</div>
              <div style={{fontFamily: F.display, fontSize: 190, lineHeight: '190px', color: C.paper, letterSpacing: 4, textShadow: shadow}}>
                {numeric ? cur : <Letters text={it.value} f={f} delay={10 + i * 6} step={2} />}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Quote: React.FC<any> = ({o, D}) => {
  const {f} = useF();
  const words = o.text.split(' ');
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <Scrim p={inP(f, 0, 10)} a={0.55} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center', opacity: inP(f, 0, 14)}}>
        <span style={{fontFamily: F.type, fontSize: 34, color: C.dim, letterSpacing: 8}}>{o.label}</span>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 390, textAlign: 'center', display: 'flex', justifyContent: 'center', gap: 36}}>
        {words.map((wd: string, i: number) => {
          const p = interpolate(f, [4 + i * 5, 4 + i * 5 + 12], [0, 1], {...cl, easing: E.outBack});
          return <span key={i} style={{fontFamily: F.display, fontSize: 210, lineHeight: '210px', color: C.amber, letterSpacing: 6, opacity: Math.min(1, p * 1.6), transform: `translateY(${(1 - p) * 60}px) scale(${0.8 + 0.2 * p})`, textShadow: shadow, display: 'inline-block'}}>{wd}</span>;
        })}
      </div>
      <div style={{position: 'absolute', left: 460, top: 625, width: 1000 * inP(f, 14, 26), height: 4, background: C.redHot}} />
    </AbsoluteFill>
  );
};

const Location: React.FC<any> = ({o, D}) => {
  const {f} = useF();
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <div style={{position: 'absolute', left: 96, top: 92, display: 'flex', alignItems: 'center', gap: 18, padding: '14px 30px 14px 20px', background: C.ink, borderLeft: `6px solid ${C.redHot}`, transform: `translateX(${(1 - inP(f, 0, 16)) * -120}px)`, opacity: inP(f, 0, 12)}}>
        <svg width="30" height="40" viewBox="0 0 30 40"><path d="M15 0 C6 0 0 7 0 15 C0 26 15 40 15 40 C15 40 30 26 30 15 C30 7 24 0 15 0 z" fill={C.redHot} /><circle cx="15" cy="15" r="6" fill={C.paper} /></svg>
        <span style={{fontFamily: F.type, fontSize: 34, color: C.paper, letterSpacing: 5, textShadow: shadow}}>{typedSlice(o.text, f, 8, o.text.length * 1.8)}</span>
      </div>
    </AbsoluteFill>
  );
};

const BigText: React.FC<any> = ({o, D}) => {
  const {f, fps} = useF();
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <Scrim p={inP(f, 0, 8)} a={0.55} />
      <div style={{position: 'absolute', left: 0, right: 0, top: o.lines.length > 1 ? 270 : 380, textAlign: 'center'}}>
        {o.lines.map((ln: string, i: number) => {
          const s = sp(f, fps, i * 14, SP.slam);
          const shake = f < i * 14 + 8 ? Math.sin(f * 3) * 6 : 0;
          return (
            <div key={i} style={{fontFamily: F.display, fontSize: o.lines.length > 1 ? 250 : 190, lineHeight: o.lines.length > 1 ? '240px' : '200px', color: i === 0 ? C.paper : C.amber, letterSpacing: 8, opacity: Math.min(1, s * 2), transform: `scale(${1.5 - 0.5 * s}) translateX(${shake}px)`, textShadow: shadow}}>
              {ln}
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 460, top: o.lines.length > 1 ? 780 : 600, width: 1000 * inP(f, 16, 24), height: 5, background: C.redHot}} />
    </AbsoluteFill>
  );
};

const Legend: React.FC<any> = ({D}) => {
  const {f, fps} = useF();
  const pills = [['SUPPORTED', C.amber], ['DISPUTED', C.paper], ['UNPROVEN', C.redHot]];
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <Scrim p={inP(f, 0, 12)} a={0.5} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center', opacity: inP(f, 0, 14)}}>
        <span style={{fontFamily: F.type, fontSize: 44, color: C.paper, letterSpacing: 12}}>EVIDENCE RATING</span>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 430, display: 'flex', justifyContent: 'center', gap: 44}}>
        {pills.map(([t, col], i) => {
          const s = sp(f, fps, 12 + i * 13, SP.pop);
          return (
            <div key={i} style={{fontFamily: F.display, fontSize: 118, lineHeight: '120px', color: col as string, border: `6px solid ${col}`, padding: '10px 40px', letterSpacing: 6, opacity: Math.min(1, s * 2), transform: `scale(${0.6 + 0.4 * s}) rotate(${(1 - s) * -6}deg)`, background: 'rgba(10,8,6,0.5)'}}>
              {t}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Theory: React.FC<any> = ({o, D}) => {
  const {f, fps} = useF();
  const s = sp(f, fps, 2, SP.soft);
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <div style={{position: 'absolute', left: 0, top: 230, height: 470, width: 1500 * inP(f, 0, 16), background: `linear-gradient(90deg, ${C.inkHeavy}, rgba(10,8,6,0))`}} />
      <div style={{position: 'absolute', left: 120, top: 262, opacity: inP(f, 4, 12)}}>
        <span style={{fontFamily: F.type, fontSize: 40, color: C.amber, letterSpacing: 14}}>THEORY</span>
      </div>
      <div style={{position: 'absolute', left: 112, top: 300, opacity: s, transform: `translateX(${(1 - s) * -90}px) scale(${0.9 + 0.1 * s})`}}>
        <span style={{fontFamily: F.display, fontSize: 380, lineHeight: '380px', color: 'transparent', WebkitTextStroke: `4px ${C.redHot}`}}>{o.n}</span>
      </div>
      <div style={{position: 'absolute', left: 360, top: 372}}>
        <Letters text={o.title} f={f} delay={10} step={2} style={{fontFamily: F.display, fontSize: o.title.length > 12 ? 128 : 170, lineHeight: '180px', color: C.paper, letterSpacing: 6, textShadow: shadow}} />
      </div>
      <div style={{position: 'absolute', left: 364, top: 580, width: 700 * inP(f, 22, 26), height: 4, background: C.amber}} />
    </AbsoluteFill>
  );
};

const Stamp: React.FC<any> = ({o, D}) => {
  const {f, fps} = useF();
  const col = o.tone === 'ok' ? C.amber : C.redHot;
  const s = sp(f, fps, 3, SP.slam);
  const shake = f < 14 ? Math.sin(f * 4.1) * (14 - f) * 0.9 : 0;
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <div style={{position: 'absolute', left: 1020, top: 260, transform: `rotate(-7deg) scale(${2.6 - 1.6 * s}) translate(${shake}px, ${shake * 0.6}px)`, opacity: Math.min(1, s * 2.2), transformOrigin: 'center'}}>
        <div style={{border: `12px double ${col}`, padding: '12px 44px', background: 'rgba(10,8,6,0.42)'}}>
          <div style={{fontFamily: F.display, fontSize: 210, lineHeight: '200px', color: col, letterSpacing: 8, opacity: 0.95}}>{o.text}</div>
          <div style={{fontFamily: F.type, fontSize: 28, color: col, letterSpacing: 8, textAlign: 'center', opacity: 0.9}}>EVIDENCE RATING</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Stack: React.FC<any> = ({o, D}) => {
  const {f, fps} = useF();
  const n = o.items.length;
  const top = 250;
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <div style={{position: 'absolute', left: 0, top: top - 40, height: 120 + n * 132 + (o.header ? 60 : 0), width: 1500 * inP(f, 0, 14), background: `linear-gradient(90deg, ${C.inkHeavy}, rgba(10,8,6,0))`}} />
      {o.header ? (
        <div style={{position: 'absolute', left: 120, top: top - 10, opacity: inP(f, 2, 12)}}>
          <span style={{fontFamily: F.type, fontSize: 36, color: C.amber, letterSpacing: 12}}>{o.header}</span>
        </div>
      ) : null}
      {o.items.map((it: any, i: number) => {
        const lf = f - (it.t - o.t0) * fps;
        const p = interpolate(lf, [0, 14], [0, 1], {...cl, easing: E.outBack});
        return (
          <div key={i} style={{position: 'absolute', left: 120, top: top + (o.header ? 60 : 0) + i * 132, display: 'flex', alignItems: 'center', gap: 28, opacity: Math.min(1, p * 1.6), transform: `translateX(${(1 - p) * -120}px)`}}>
            <div style={{width: 10, height: 96, background: i === n - 1 ? C.redHot : C.amber}} />
            <span style={{fontFamily: F.display, fontSize: 124, lineHeight: '124px', color: C.paper, letterSpacing: 5, textShadow: shadow}}>{it.text}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Lower: React.FC<any> = ({o, D}) => {
  const {f} = useF();
  const p = inP(f, 0, 18);
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <div style={{position: 'absolute', left: 96, bottom: 262, display: 'flex', gap: 24, padding: '16px 48px 18px 26px', background: C.ink, transform: `translateX(${(1 - p) * -140}px)`, opacity: p}}>
        <div style={{width: 8, background: C.amber, height: 108 * p}} />
        <div>
          <div style={{fontFamily: F.display, fontSize: 84, lineHeight: '84px', color: C.paper, letterSpacing: 5}}>{typedSlice(o.line1, f, 8, 22)}</div>
          <div style={{fontFamily: F.type, fontSize: 30, color: C.amber, letterSpacing: 5, marginTop: 6}}>{o.line2}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Verdict: React.FC<any> = ({o, D}) => {
  const {f, fps} = useF();
  const wf = (o.wordAt - o.t0) * fps;
  const s = sp(f, fps, wf, SP.slam);
  const flash = interpolate(f, [wf, wf + 8], [0.4, 0], {...cl, easing: E.outCubic});
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <Scrim p={inP(f, 0, 12)} a={0.5} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center'}}>
        <span style={{fontFamily: F.type, fontSize: 42, color: C.amber, letterSpacing: 9}}>{typedSlice(o.label, f, 4, 34)}</span>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 410, textAlign: 'center', opacity: Math.min(1, s * 2), transform: `scale(${2.2 - 1.2 * s})`}}>
        <span style={{fontFamily: F.display, fontSize: 340, lineHeight: '320px', color: C.paper, letterSpacing: 12, textShadow: shadow}}>{o.word}</span>
      </div>
      <AbsoluteFill style={{background: C.amber, opacity: flash, mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};

const Big85: React.FC<any> = ({o, D}) => {
  const {f, fps} = useF();
  const c0 = (o.t_count0 - o.t0) * fps, c1 = (o.t_count1 - o.t0) * fps, slam = (o.t_slam - o.t0) * fps, one = (o.t_one - o.t0) * fps;
  const cols = 17, cw = 78, ch = 62, left = (1920 - (cols * cw - 14)) / 2, top = 120;
  const count = Math.round(interpolate(f, [c0, c1], [0, 85], {...cl, easing: E.inOutSine}));
  const ss = sp(f, fps, slam, SP.slam);
  const flash = interpolate(f, [slam, slam + 9], [0.38, 0], {...cl, easing: E.outCubic});
  const oneP = interpolate(f, [one, one + 12], [0, 1], {...cl, easing: E.outExpo});
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <Scrim p={inP(f, 0, 14)} a={0.6} />
      {Array.from({length: 85}).map((_, i) => {
        const at = c0 + (i / 85) * (c1 - c0);
        const p = interpolate(f, [at, at + 10], [0, 1], {...cl, easing: E.outBack});
        const isOne = i === 42;
        const dim = isOne ? 1 : 1 - 0.72 * oneP;
        const x = left + (i % cols) * cw, y = top + Math.floor(i / cols) * ch;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, width: 64, height: 48, opacity: Math.min(1, p * 1.5) * dim, transform: `scale(${(0.4 + 0.6 * p) * (isOne ? 1 + 0.55 * oneP : 1)})`, zIndex: isOne ? 5 : 1, filter: isOne && oneP > 0.1 ? `drop-shadow(0 0 ${22 * oneP}px ${C.amber})` : undefined}}>
            <svg width="64" height="48" viewBox="0 0 64 48"><path d="M0 8 a4 4 0 0 1 4 -4 h18 l5 6 h33 a4 4 0 0 1 4 4 v30 a4 4 0 0 1 -4 4 h-56 a4 4 0 0 1 -4 -4 z" fill={isOne ? C.amber : C.amberDeep} /><circle cx="32" cy="30" r="6" fill={C.red} /></svg>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', transform: `scale(${f >= slam ? 1.35 - 0.35 * ss : 1})`}}>
        <span style={{fontFamily: F.display, fontSize: 280, lineHeight: '240px', color: f >= slam ? C.amber : C.paper, letterSpacing: 8, textShadow: shadow}}>{count}</span>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 725, textAlign: 'center', opacity: inP(f, c0, 16)}}>
        <span style={{fontFamily: F.type, fontSize: 32, color: C.paper, letterSpacing: 7, textShadow: shadow}}>DROWNINGS IN VICTORIA · BODIES NEVER FOUND</span>
      </div>
      <AbsoluteFill style={{background: C.amber, opacity: flash, mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};

const Source: React.FC<any> = ({o, D}) => {
  const {f} = useF();
  const p = inP(f, 0, 16);
  return (
    <AbsoluteFill style={{opacity: exitP(f, D)}}>
      <div style={{position: 'absolute', left: 96, bottom: 252, display: 'flex', alignItems: 'center', gap: 16, padding: '10px 26px 10px 18px', background: C.ink, borderLeft: `5px solid ${C.amber}`, transform: `translateX(${(1 - p) * -100}px)`, opacity: p}}>
        <span style={{fontFamily: F.type, fontSize: 24, color: C.dim, letterSpacing: 5}}>SOURCE</span>
        <span style={{fontFamily: F.type, fontSize: 28, color: C.amber, letterSpacing: 4}}>{typedSlice(o.text, f, 6, o.text.length * 1.4)}</span>
      </div>
    </AbsoluteFill>
  );
};

const Bell: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={C.paper} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
);

const EndCard: React.FC<any> = ({D}) => {
  const {f, fps} = useF();
  const btn = sp(f, fps, 34, SP.pop);
  const pulse = 1 + 0.025 * Math.sin(f / 7);
  const fadeEnd = interpolate(f, [D - 24, D], [1, 0], {...cl, easing: E.inCubic});
  return (
    <AbsoluteFill style={{opacity: fadeEnd}}>
      <Scrim p={inP(f, 0, 16)} a={0.68} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 80, display: 'flex', justifyContent: 'center', opacity: inP(f, 4, 16), transform: `translateY(${(1 - inP(f, 4, 20)) * 30}px)`}}>
        <Logo size={170} glow={0.5 + 0.5 * Math.sin(f / 18)} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 262, textAlign: 'center'}}>
        <Letters text="UNSEALED ARCHIVE" f={f} delay={10} step={2} style={{fontFamily: F.display, fontSize: 150, color: C.paper, letterSpacing: 9, textShadow: shadow}} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 440, display: 'flex', justifyContent: 'center', opacity: Math.min(1, btn * 2), transform: `scale(${(0.6 + 0.4 * btn) * pulse})`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, background: '#CC1F1F', padding: '16px 52px', borderRadius: 18, boxShadow: '0 10px 40px rgba(0,0,0,0.6)'}}>
          <span style={{fontFamily: F.display, fontSize: 92, lineHeight: '96px', color: C.paper, letterSpacing: 6}}>SUBSCRIBE</span>
          <Bell size={64} />
        </div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 610, textAlign: 'center'}}>
        <div style={{fontFamily: F.type, fontSize: 30, color: C.amber, letterSpacing: 9}}>{typedSlice('NEXT FILE', f, 60, 20)}</div>
        <div style={{fontFamily: F.type, fontSize: 42, color: C.paper, letterSpacing: 4, marginTop: 14, textShadow: shadow}}>{typedSlice('A DISAPPEARANCE CAUGHT ON CAMERA.', f, 76, 44)}</div>
        <div style={{fontFamily: F.type, fontSize: 42, color: C.paper, letterSpacing: 4, marginTop: 6, textShadow: shadow}}>{typedSlice('STILL, NO ONE KNOWS WHAT HAPPENED.', f, 110, 46)}</div>
      </div>
    </AbsoluteFill>
  );
};

export const Bug: React.FC = () => {
  const {f} = useF();
  const p = inP(f, 0, 24);
  return (
    <div style={{position: 'absolute', top: 54, right: 80, display: 'flex', alignItems: 'center', gap: 12, opacity: 0.62 * p + Math.sin(f / 50) * 0.04, transform: `translateY(${(1 - p) * -16}px)`}}>
      <Logo size={58} />
      <span style={{fontFamily: F.display, fontSize: 34, letterSpacing: 5, color: C.paper, textShadow: shadow}}>UNSEALED ARCHIVE</span>
    </div>
  );
};

const MAP: Record<string, React.FC<any>> = {
  dateType: DateType, yearCount: YearCount, brandTitle: BrandTitle, caseTitle: CaseTitle, chapter: Chapter, stat: Stat,
  quote: Quote, location: Location, bigtext: BigText, legend: Legend, theory: Theory, stamp: Stamp, stack: Stack,
  lower: Lower, verdict: Verdict, big85: Big85, source: Source, endcard: EndCard,
};

export const Overlays: React.FC = () => {
  const {fps} = useVideoConfig();
  return (
    <>
      {(timeline.overlays as any[]).map((o, i) => {
        const C_ = MAP[o.kind];
        if (!C_) return null;
        const from = Math.round(o.t0 * fps);
        const lane = overlayLane(o.kind);
        const nextSameLane = (timeline.overlays as any[])
          .slice(i + 1)
          .find((candidate) => overlayLane(candidate.kind) === lane && candidate.t0 >= o.t0);
        const effectiveDur = nextSameLane
          ? Math.min(o.dur, Math.max(0.45, nextSameLane.t0 - o.t0))
          : o.dur;
        const D = Math.round(effectiveDur * 30);
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, Math.round(effectiveDur * fps))}>
            <C_ o={o} D={D} />
          </Sequence>
        );
      })}
    </>
  );
};
