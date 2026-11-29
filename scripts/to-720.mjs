#!/usr/bin/env node
/**
 * Downscale the 1080p master to a true 720p file.
 *
 * `remotion render --scale=0.66667` fails because 1080 * 0.66667 = 720.0036,
 * and Remotion requires integer frame dimensions. Rendering the 1080p master
 * and resampling with ffmpeg is exact, and gives a cleaner 720p downscale.
 *
 *   node scripts/to-720.mjs [in.mp4] [out.mp4]
 */
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

const ROOT = process.cwd();
const inFile = path.resolve(process.argv[2] || path.join(ROOT, 'out', 'video_1080.mp4'));
const outFile = path.resolve(process.argv[3] || path.join(ROOT, 'out', 'video.mp4'));

if (!fs.existsSync(inFile)) {
  console.error(`! source not found: ${inFile}`);
  console.error('  run `npm run render:1080` first');
  process.exit(1);
}

const ffmpeg = process.env.FFMPEG || ffmpegPath;
if (!ffmpeg || !fs.existsSync(ffmpeg)) {
  console.error('! ffmpeg not found (npm i -D ffmpeg-static)');
  process.exit(1);
}

const args = [
  '-y', '-v', 'error',
  '-i', inFile,
  '-vf', 'scale=1280:720:flags=lanczos',
  '-c:v', 'libx264', '-crf', '18', '-preset', 'medium',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
  '-c:a', 'copy',
  outFile,
];

const t0 = Date.now();
const r = spawnSync(ffmpeg, args, {stdio: 'inherit'});
if (r.status !== 0) {
  console.error(`! ffmpeg failed (exit ${r.status})`);
  process.exit(r.status || 1);
}

const mb = (n) => `${(n / 1e6).toFixed(1)} MB`;
console.log(
  `+ ${path.basename(outFile)}  1280x720  ${mb(fs.statSync(inFile).size)} -> ${mb(fs.statSync(outFile).size)}  ` +
    `(${((Date.now() - t0) / 1000).toFixed(0)}s)`
);
