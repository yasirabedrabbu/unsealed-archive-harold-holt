#!/usr/bin/env node
/**
 * Builds everything the Remotion template expects under public/.
 *
 *   assets/images/*.jpg   -> public/imgs/img01.jpg ...  (order from scripts/image-map.json)
 *   @fontsource woff2     -> public/fonts/*.woff2
 *   generated noise       -> public/grain/grain0..2.png
 *   generated silence     -> public/audio/master.wav    (ONLY if missing - placeholder)
 *
 * Run from the project root:  node scripts/make-assets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const p = (...s) => path.join(ROOT, ...s);
const mk = (d) => fs.mkdirSync(d, { recursive: true });
const rel = (x) => path.relative(ROOT, x).replace(/\\/g, '/');

// ---------------------------------------------------------------- PNG writer
const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const grayPng = (w, h, px) => {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // greyscale
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w + 1)] = 0; // filter: none
    px.copy(raw, y * (w + 1) + 1, y * w, y * w + w);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

// ---------------------------------------------------------------- WAV writer
const silentWav = (seconds, sr = 44100, ch = 2) => {
  const frames = Math.round(seconds * sr);
  const data = Buffer.alloc(frames * ch * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(ch, 22);
  h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * ch * 2, 28);
  h.writeUInt16LE(ch * 2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
};

// ---------------------------------------------------------------- 1. images
const IMG_SRC = p('assets', 'images');
const MAP_FILE = p('scripts', 'image-map.json');
mk(p('public', 'imgs'));

if (!fs.existsSync(IMG_SRC)) {
  console.warn(`! missing optional folder: ${rel(IMG_SRC)}; continuing without image assets`);
}

const files = fs.existsSync(IMG_SRC)
  ? fs.readdirSync(IMG_SRC)
      .filter((f) => /\.(jpe?g|png)$/i.test(f))
      .sort((a, b) => a.localeCompare(b, 'en'))
  : [];

let map;
if (fs.existsSync(MAP_FILE)) {
  map = JSON.parse(fs.readFileSync(MAP_FILE, 'utf8'));
} else {
  map = Object.fromEntries(files.map((f, i) => [i + 1, f]));
  fs.writeFileSync(MAP_FILE, JSON.stringify(map, null, 1) + '\n');
  console.log(`+ wrote ${rel(MAP_FILE)} (${files.length} entries, alphabetical order)`);
}

// clear stale numbered images so an old render can never use the wrong photo
for (const f of fs.readdirSync(p('public', 'imgs'))) {
  if (/^img\d+\.(jpg|png)$/i.test(f)) fs.unlinkSync(p('public', 'imgs', f));
}

let copied = 0;
const missing = [];
for (const [idx, name] of Object.entries(map)) {
  const src = p('assets', 'images', name);
  if (!fs.existsSync(src)) {
    missing.push(`${idx} -> ${name}`);
    continue;
  }
  const ext = path.extname(name).toLowerCase();
  if (ext !== '.jpg' && ext !== '.jpeg') {
    console.warn(`! img${String(idx).padStart(2, '0')}: ${name} is ${ext}, template wants .jpg`);
  }
  const out = p('public', 'imgs', `img${String(idx).padStart(2, '0')}.jpg`);
  fs.copyFileSync(src, out);
  copied++;
}
console.log(`+ images: ${copied}/${Object.keys(map).length} -> public/imgs/`);
if (missing.length) console.warn(`! not found in assets/images:\n  ${missing.join('\n  ')}`);

// ---------------------------------------------------------------- 2. fonts
const FONTS = [
  ['@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2', 'bebas-neue-latin-400-normal.woff2'],
  ['@fontsource/inter/files/inter-latin-400-normal.woff2', 'inter-latin-400-normal.woff2'],
  ['@fontsource/inter/files/inter-latin-800-normal.woff2', 'inter-latin-800-normal.woff2'],
  ['@fontsource/special-elite/files/special-elite-latin-400-normal.woff2', 'special-elite-latin-400-normal.woff2'],
];
mk(p('public', 'fonts'));
let fontOk = 0;
for (const [from, to] of FONTS) {
  const src = p('node_modules', ...from.split('/'));
  if (!fs.existsSync(src)) {
    console.warn(`! font missing: ${from}  (run npm install)`);
    continue;
  }
  fs.copyFileSync(src, p('public', 'fonts', to));
  fontOk++;
}
console.log(`+ fonts: ${fontOk}/${FONTS.length} -> public/fonts/`);

// ---------------------------------------------------------------- 3. grain
mk(p('public', 'grain'));
const GW = 960;
const GH = 540;
for (let i = 0; i < 3; i++) {
  const px = Buffer.alloc(GW * GH);
  for (let n = 0; n < px.length; n++) {
    const g = Math.random() + Math.random() + Math.random() - 1.5; // ~N(0, 0.5)
    px[n] = Math.max(0, Math.min(255, Math.round(128 + g * 46)));
  }
  fs.writeFileSync(p('public', 'grain', `grain${i}.png`), grayPng(GW, GH, px));
}
console.log('+ grain: 3 tiles -> public/grain/');

// ---------------------------------------------------------------- 4. audio
mk(p('public', 'audio'));
const AUDIO = p('public', 'audio', 'master.wav');
if (fs.existsSync(AUDIO)) {
  const mb = (fs.statSync(AUDIO).size / 1e6).toFixed(1);
  console.log(`= audio: keeping existing master.wav (${mb} MB)`);
} else {
  let dur = 30;
  try {
    const tl = JSON.parse(fs.readFileSync(p('src', 'timeline.json'), 'utf8'));
    if (typeof tl.duration === 'number') dur = tl.duration + 1;
  } catch {
    /* no timeline yet */
  }
  fs.writeFileSync(AUDIO, silentWav(dur));
  console.warn(`! audio: wrote SILENT placeholder master.wav (${dur}s) - replace with the real mix`);
}

console.log('done.');
