import {Easing} from 'remotion';

export const theme = {
  w: 1920,
  h: 1080,
  colors: {
    bg: '#121110',
    charcoal: '#1b1a18',
    amber: '#F2A53A',
    amberDeep: '#B9782A',
    red: '#B22222',
    redHot: '#D8402F',
    paper: '#F3EDE2',
    dim: '#A89F90',
    ink: 'rgba(10,8,6,0.62)',
    inkHeavy: 'rgba(10,8,6,0.82)',
  },
  fonts: {
    display: "'Bebas Neue', Impact, 'Arial Narrow', sans-serif",
    body: "'Inter', 'Helvetica Neue', Arial, sans-serif",
    type: "'Special Elite', 'Courier New', monospace",
  },
  ease: {
    linear: Easing.linear,
    outExpo: Easing.bezier(0.16, 1, 0.3, 1),
    outBack: Easing.bezier(0.34, 1.56, 0.64, 1),
    inOutSine: Easing.inOut(Easing.sin),
    inCubic: Easing.in(Easing.cubic),
    outCubic: Easing.out(Easing.cubic),
    outQuad: Easing.out(Easing.quad),
    kb: Easing.bezier(0.33, 0, 0.25, 1),
  },
  spring: {
    pop: {damping: 14, stiffness: 170, mass: 0.7},
    soft: {damping: 22, stiffness: 110, mass: 0.9},
    slam: {damping: 11, stiffness: 240, mass: 0.6},
  },
  motion: {inFrames: 20, outFrames: 10, stagger: 4},
  safe: {x: 96, top: 80, bottom: 96},
} as const;
