#!/usr/bin/env node
/**
 * Writes a 24-second DEMO src/timeline.json so the engine can be previewed and
 * rendered before the real narration exists.
 *
 * The real timeline is produced by scripts/build.py once the voiceover
 * (1.mp3 / 2.mp3 / 3.mp3) and the .srt files are in assets/voice/.
 *
 * Run from the project root:  node scripts/make-demo-timeline.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'src', 'timeline.json');
const fps = 30;
const SHOT = 3; // seconds per shot
const N = 8;

const LINES = [
  'December 17, 1967.',
  'A Prime Minister suggests a quick swim before lunch.',
  'His friends watch from the shore.',
  'Then he is gone.',
  'No body. No clear answers.',
  'And for the next 38 years, there was no official finding at all.',
  'Tonight we open the file.',
  'And the real mystery may not be what you think.',
];

const PRESETS = ['in', 'panR', 'out', 'punch', 'in', 'panL', 'out', 'in'];
const TRANS = ['dip', 'fade', 'cut', 'flash', 'cut', 'fade', 'whip', 'fade'];

const shots = [];
for (let i = 0; i < N; i++) {
  shots.push({
    img: i + 1,
    start: +(i * SHOT).toFixed(3),
    end: +((i + 1) * SHOT).toFixed(3),
    preset: PRESETS[i],
    trans: TRANS[i],
    fx: 50,
    fy: 50,
  });
}

const captions = [];
for (let i = 0; i < N; i++) {
  const words = LINES[i].split(' ');
  const t0 = i * SHOT + 0.45;
  const t1 = (i + 1) * SHOT - 0.15;
  const step = (t1 - t0) / words.length;
  const ws = words.map((w, k) => ({
    w,
    t0: +(t0 + k * step).toFixed(3),
    t1: +(t0 + (k + 1) * step + 0.12).toFixed(3),
  }));
  captions.push({ t0: ws[0].t0, t1: +(ws[ws.length - 1].t1 + 0.1).toFixed(3), words: ws });
}

const duration = N * SHOT;

const timeline = {
  demo: true,
  fps,
  duration,
  voiceEnd: duration - 0.4,
  shots,
  captions,
  overlays: [
    {
      kind: 'dateType',
      t0: 0.5,
      dur: 2.4,
      text: 'December 17, 1967.',
      sub: 'CHEVIOT BEACH - VICTORIA',
    },
    { kind: 'chapter', t0: 8.8, dur: 2.6, num: '02', title: 'THE BEACH' },
    { kind: 'source', t0: 15.2, dur: 2.2, text: 'SMITHSONIAN MAGAZINE' },
  ],
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(timeline, null, 1) + '\n');
console.log(
  `+ src/timeline.json (DEMO): ${duration}s, ${shots.length} shots, ` +
    `${captions.length} caption pages, ${timeline.overlays.length} overlays, ${duration * fps} frames`
);
