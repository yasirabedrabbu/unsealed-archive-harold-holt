#!/usr/bin/env node
/**
 * scripts/build.py writes the generated timeline to public/timeline.json
 * (it also writes public/audio/master.wav). The composition imports
 * src/timeline.json, so promote it.
 *
 *   node scripts/promote-timeline.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const from = path.join(ROOT, 'public', 'timeline.json');
const to = path.join(ROOT, 'src', 'timeline.json');

if (!fs.existsSync(from)) {
  console.error('! public/timeline.json not found - run `python scripts/build.py` first');
  process.exit(1);
}

const tl = JSON.parse(fs.readFileSync(from, 'utf8'));
fs.copyFileSync(from, to);

const mm = Math.floor(tl.duration / 60);
const ss = String(Math.round(tl.duration % 60)).padStart(2, '0');
console.log(
  `+ src/timeline.json <- public/timeline.json  ${mm}:${ss}, ` +
    `${tl.shots?.length ?? 0} shots, ${tl.captions?.length ?? 0} captions, ${tl.overlays?.length ?? 0} overlays`
);
