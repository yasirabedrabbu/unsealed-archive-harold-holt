#!/usr/bin/env node
/**
 * Project doctor: verifies every file the pipeline depends on, and says exactly
 * what is broken. Read-only - it never writes or renders.
 *
 *   node scripts/doctor.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const p = (...s) => path.join(ROOT, ...s);
const rel = (x) => path.relative(ROOT, x).replace(/\\/g, '/');

let pass = 0;
let warn = 0;
let fail = 0;
const rows = [];
const ok = (m) => (pass++, rows.push(['ok', m]));
const wr = (m) => (warn++, rows.push(['warn', m]));
const no = (m) => (fail++, rows.push(['fail', m]));

const read = (f) => fs.readFileSync(f);
const magic = (f, hex) => fs.existsSync(f) && read(f).subarray(0, hex.length / 2).toString('hex') === hex;
const size = (f) => (fs.existsSync(f) ? fs.statSync(f).size : 0);
const mb = (b) => (b / 1e6).toFixed(1) + ' MB';

// ------------------------------------------------------------ 1. structure
const STRUCT = [
  'src/index.ts', 'src/Root.tsx', 'src/Main.tsx', 'src/theme.ts', 'src/fonts.tsx',
  'src/shots.tsx', 'src/captions.tsx', 'src/overlays.tsx', 'src/layers.tsx', 'src/logo.tsx',
  'scripts/make-assets.mjs', 'scripts/make-demo-timeline.mjs', 'scripts/make-bundle.mjs',
  'scripts/build.py', 'render-tool/server.mjs', 'render-tool/public/index.html',
  'remotion.config.ts', 'tsconfig.json', 'package.json', 'README.md', '.gitignore',
  'assets/voice/README.md',
];
for (const f of STRUCT) {
  if (fs.existsSync(p(f))) ok(f);
  else no(`missing ${f}`);
}

// ------------------------------------------------------------ 2. timeline
let tl = null;
if (!fs.existsSync(p('src/timeline.json'))) {
  no('src/timeline.json missing — run `npm run demo` or `python scripts/build.py`');
} else {
  try {
    tl = JSON.parse(read(p('src/timeline.json')));
    ok(`timeline.json parses (${mb(size(p('src/timeline.json')))})`);
  } catch (e) {
    no(`timeline.json is not valid JSON: ${e.message}`);
  }
}

if (tl) {
  const fps = tl.fps;
  const dur = tl.duration;
  Number.isFinite(fps) && fps > 0 ? ok(`fps = ${fps}`) : no(`fps invalid: ${tl.fps}`);
  Number.isFinite(dur) && dur > 0 ? ok(`duration = ${dur}s (${Math.ceil(dur * fps)} frames)`) : no(`duration invalid: ${tl.duration}`);
  Number.isFinite(tl.voiceEnd) ? ok(`voiceEnd = ${tl.voiceEnd}s`) : wr('voiceEnd missing (Main.tsx uses it for the bug position)');

  const shots = Array.isArray(tl.shots) ? tl.shots : [];
  shots.length ? ok(`shots = ${shots.length}`) : no('shots[] empty');

  let orderBad = 0;
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    if (!(s.end > s.start)) orderBad++;
    if (i && s.start < shots[i - 1].end - 0.001) orderBad++;
  }
  orderBad ? no(`${orderBad} shot(s) overlap or run backwards`) : ok('shots are ordered, non-overlapping');

  const beyond = shots.filter((s) => dur && s.end > dur + 0.05);
  beyond.length ? no(`${beyond.length} shot(s) extend past duration`) : ok('all shots inside duration');

  const refs = [...new Set(shots.map((s) => s.img))].sort((a, b) => a - b);
  const missing = refs.filter((i) => !fs.existsSync(p('public/imgs', `img${String(i).padStart(2, '0')}.jpg`)));
  missing.length
    ? no(`missing images: ${missing.map((i) => 'img' + String(i).padStart(2, '0') + '.jpg').join(', ')}`)
    : ok(`all ${refs.length} referenced images present`);

  const caps = Array.isArray(tl.captions) ? tl.captions : [];
  const badCaps = caps.filter((c) => !Array.isArray(c.words) || !c.words.length);
  caps.length ? ok(`caption pages = ${caps.length} (${caps.reduce((n, c) => n + c.words.length, 0)} words)`) : wr('no captions');
  badCaps.length ? no(`${badCaps.length} caption page(s) with no words`) : null;

  const ov = Array.isArray(tl.overlays) ? tl.overlays : [];
  const KINDS = new Set(['dateType','yearCount','brandTitle','caseTitle','chapter','stat','quote','location','bigtext','legend','theory','stamp','stack','lower','verdict','big85','source','endcard']);
  const badOv = ov.filter((o) => !KINDS.has(o.kind) || !(o.dur > 0));
  ov.length ? ok(`overlays = ${ov.length}`) : wr('no overlays (chapter cards/stamps will be missing)');
  badOv.length ? no(`${badOv.length} overlay(s) with unknown kind or no dur`) : null;

  if (tl.demo) wr('timeline.json is the DEMO (24s) — real episode still needs assets/voice/*.mp3 + *.srt');
}

// ------------------------------------------------------------ 3. media
const imgDir = p('public/imgs');
if (fs.existsSync(imgDir)) {
  const jpgs = fs.readdirSync(imgDir).filter((f) => /^img\d+\.jpg$/.test(f));
  const broken = jpgs.filter((f) => !magic(path.join(imgDir, f), 'ffd8ff'));
  jpgs.length ? ok(`${jpgs.length} images in public/imgs`) : no('public/imgs is empty — run `npm run assets`');
  broken.length ? no(`${broken.length} image(s) are not valid JPEG: ${broken.slice(0, 5).join(', ')}`) : null;
} else no('public/imgs missing — run `npm run assets`');

const imgsSrc = p('assets/images');
if (fs.existsSync(imgsSrc)) {
  const list = fs.readdirSync(imgsSrc).filter((f) => /\.jpe?g$/i.test(f));
  list.length ? ok(`${list.length} source photos in assets/images`) : no('assets/images empty');
} else no('assets/images missing');

const wav = p('public/audio/master.wav');
if (!fs.existsSync(wav)) no('public/audio/master.wav missing — run `npm run assets`');
else if (!magic(wav, '52494646')) no('master.wav is not a RIFF/WAV file');
else {
  const secs = (size(wav) - 44) / (44100 * 2 * 2);
  if (tl && Math.abs(secs - tl.duration) > 2) wr(`master.wav is ${secs.toFixed(1)}s but timeline is ${tl.duration}s`);
  else ok(`master.wav ${secs.toFixed(1)}s, ${mb(size(wav))}`);
  if (secs > 25 && size(wav) < 3e6) wr('master.wav looks like silence (placeholder)');
  else if (size(wav) < 1e6) wr('master.wav is tiny — probably the silent placeholder');
}

const fontDir = p('public/fonts');
const FONTS = ['bebas-neue-latin-400-normal.woff2','inter-latin-400-normal.woff2','inter-latin-800-normal.woff2','special-elite-latin-400-normal.woff2'];
if (!fs.existsSync(fontDir)) no('public/fonts missing — run `npm run assets`');
else {
  const bad = FONTS.filter((f) => !magic(path.join(fontDir, f), '774f4632'));
  bad.length ? no(`fonts invalid/missing: ${bad.join(', ')}`) : ok(`4/4 fonts are valid woff2`);
}

const grainDir = p('public/grain');
if (!fs.existsSync(grainDir)) no('public/grain missing — run `npm run assets`');
else {
  const bad = [0,1,2].filter((i) => !magic(path.join(grainDir, `grain${i}.png`), '89504e47'));
  bad.length ? no(`grain tiles invalid: ${bad.join(', ')}`) : ok('3/3 grain tiles are valid PNG');
}

// ------------------------------------------------------------ 4. map
const mapFile = p('scripts/image-map.json');
if (!fs.existsSync(mapFile)) no('scripts/image-map.json missing — run `npm run assets`');
else {
  const map = JSON.parse(read(mapFile));
  const keys = Object.keys(map).sort((a, b) => a - b);
  const gone = keys.filter((k) => !fs.existsSync(p('assets/images', map[k])));
  gone.length ? no(`image-map points at ${gone.length} missing file(s)`) : ok(`image-map: ${keys.length} entries resolve`);
}

// ------------------------------------------------------------ 5. deps
const DEPS = ['remotion','@remotion/cli','@remotion/renderer','react','react-dom','express','multer','adm-zip','typescript'];
for (const d of DEPS) {
  const pj = p('node_modules', d, 'package.json');
  if (fs.existsSync(pj)) {
    const v = JSON.parse(read(pj)).version;
    ok(`${d} ${v}`);
  } else no(`${d} not installed — run \`npm install\``);
}
const pkg = JSON.parse(read(p('package.json')));
const declared = { ...pkg.dependencies, ...pkg.devDependencies };
for (const d of DEPS) if (!declared[d]) no(`${d} is installed but NOT in package.json (will be pruned)`);

// ------------------------------------------------------------ report
const tag = { ok: 'PASS', warn: 'WARN', fail: 'FAIL' };
const w = Math.max(...rows.map((r) => r[1].length));
console.log('');
for (const [k, m] of rows) console.log(`  ${tag[k]}  ${m.padEnd(w)}`);
console.log(`\n  ${pass} passed, ${warn} warning(s), ${fail} failure(s)\n`);

const out = p('out');
if (fs.existsSync(out)) {
  const files = fs.readdirSync(out).filter((f) => !f.startsWith('.'));
  console.log(`  out/: ${files.length ? files.map((f) => `${f} (${mb(size(path.join(out, f)))})`).join(', ') : 'empty'}\n`);
}

process.exit(fail ? 1 : 0);
