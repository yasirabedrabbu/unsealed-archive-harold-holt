#!/usr/bin/env node
/**
 * Packages the current project into an uploadable bundle for render-tool.
 *
 *   out/bundle-demo.zip
 *     timeline.json          (from src/timeline.json)
 *     audio/master.wav       (from public/audio/master.wav, if present)
 *     imgs/imgNN.jpg         (every image referenced by the timeline)
 *
 * Run:  node scripts/make-bundle.mjs [name]
 */
import fs from 'node:fs';
import path from 'node:path';
import AdmZip from 'adm-zip';

const ROOT = process.cwd();
const p = (...s) => path.join(ROOT, ...s);
const name = process.argv[2] || 'bundle-demo';
const out = p('out', `${name}.zip`);

const tl = JSON.parse(fs.readFileSync(p('src', 'timeline.json'), 'utf8'));
const zip = new AdmZip();

zip.addFile('timeline.json', Buffer.from(JSON.stringify(tl, null, 1)));

const imgs = [...new Set((tl.shots || []).map((s) => s.img))].sort((a, b) => a - b);
let missing = 0;
for (const i of imgs) {
  const f = p('public', 'imgs', `img${String(i).padStart(2, '0')}.jpg`);
  if (fs.existsSync(f)) zip.addLocalFile(f, 'imgs');
  else {
    console.warn(`! missing public/imgs/img${String(i).padStart(2, '0')}.jpg`);
    missing++;
  }
}

const wav = p('public', 'audio', 'master.wav');
if (fs.existsSync(wav)) zip.addLocalFile(wav, 'audio');
else console.warn('! no public/audio/master.wav - bundle will be silent');

fs.mkdirSync(p('out'), { recursive: true });
zip.writeZip(out);

const mb = (fs.statSync(out).size / 1e6).toFixed(1);
console.log(`+ ${path.relative(ROOT, out)}  ${mb} MB  (${imgs.length - missing} images, audio ${fs.existsSync(wav) ? 'yes' : 'no'})`);
if (missing) process.exit(1);
