#!/usr/bin/env node
/**
 * Unsealed Archive render tool.
 *
 * Upload a bundle (zip) -> validate it -> render an MP4 -> download.
 *
 *   bundle.zip
 *     timeline.json
 *     audio/master.wav
 *     imgs/img01.jpg ... imgNN.jpg
 *
 * Start:  node render-tool/server.mjs       (http://localhost:3100)
 *
 * Design notes
 * - Renders run one at a time (a queue). They share the template in the repo,
 *   so parallel jobs would overwrite each other's images/audio.
 * - Users upload DATA (timeline.json + media), never code. Nothing from the
 *   bundle is executed.
 */
import express from 'express';
import multer from 'multer';
import AdmZip from 'adm-zip';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const REPO = path.resolve(HERE, '..');
const JOBS = path.join(HERE, '.jobs');
const PORT = Number(process.env.PORT || 3100);
const OVERLAY_KINDS = new Set([
  'dateType', 'yearCount', 'brandTitle', 'caseTitle', 'chapter', 'stat', 'quote', 'location',
  'bigtext', 'legend', 'theory', 'stamp', 'stack', 'lower', 'verdict', 'big85', 'source', 'endcard',
]);

fs.mkdirSync(JOBS, { recursive: true });

// ---------------------------------------------------------------- helpers
const rid = () => crypto.randomBytes(6).toString('hex');
const dir = (...p) => path.join(...p);
const exists = (p) => fs.existsSync(p);

async function walkFor(name, root, depth = 2) {
  const hits = [];
  async function rec(d, left) {
    let ents;
    try {
      ents = await fsp.readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of ents) {
      const full = dir(d, e.name);
      if (e.isFile() && e.name.toLowerCase() === name) hits.push(full);
      else if (e.isDirectory() && left > 0 && !e.name.startsWith('.')) await rec(full, left - 1);
    }
  }
  await rec(root, depth);
  return hits;
}

function findDir(names, root) {
  for (const n of names) {
    const p = dir(root, n);
    if (exists(p) && fs.statSync(p).isDirectory()) return p;
  }
  return null;
}

// ---------------------------------------------------------------- validation
async function validate(projectDir) {
  const errors = [];
  const warnings = [];

  const tlHits = await walkFor('timeline.json', projectDir, 2);
  if (!tlHits.length) {
    return { ok: false, errors: ['timeline.json not found in the bundle'], warnings, stats: null };
  }
  const tlPath = tlHits[0];
  let tl;
  try {
    tl = JSON.parse(await fsp.readFile(tlPath, 'utf8'));
  } catch (e) {
    return { ok: false, errors: [`timeline.json is not valid JSON: ${e.message}`], warnings, stats: null };
  }

  const fps = Number(tl.fps);
  const duration = Number(tl.duration);
  if (!Number.isFinite(fps) || fps <= 0 || fps > 120) errors.push(`fps must be 1..120 (got ${tl.fps})`);
  if (!Number.isFinite(duration) || duration <= 0) errors.push(`duration must be > 0 (got ${tl.duration})`);

  const shots = Array.isArray(tl.shots) ? tl.shots : null;
  if (!shots || !shots.length) errors.push('shots[] is empty or missing');

  const captions = Array.isArray(tl.captions) ? tl.captions : [];
  const overlays = Array.isArray(tl.overlays) ? tl.overlays : [];

  // images
  const imgDir = findDir(['imgs', 'images'], projectDir) || projectDir;
  const wanted = new Set();
  for (const s of shots || []) {
    if (!Number.isInteger(s.img)) {
      errors.push(`shot at ${s.start}s has a non-integer img (${s.img})`);
      continue;
    }
    wanted.add(s.img);
    if (!(Number(s.end) > Number(s.start))) errors.push(`shot img${s.img}: end (${s.end}) <= start (${s.start})`);
    if (Number.isFinite(duration) && Number(s.end) > duration + 0.05)
      errors.push(`shot img${s.img} ends at ${s.end}s but duration is ${duration}s`);
    if (!['in', 'out', 'panR', 'panL', 'punch', undefined].includes(s.preset))
      warnings.push(`shot img${s.img}: unknown preset "${s.preset}" (falls back to default)`);
    if (!['cut', 'fade', 'whip', 'flash', 'dip', undefined].includes(s.trans))
      warnings.push(`shot img${s.img}: unknown transition "${s.trans}" (falls back to cut)`);
  }
  const missingImgs = [];
  for (const i of [...wanted].sort((a, b) => a - b)) {
    const f = dir(imgDir, `img${String(i).padStart(2, '0')}.jpg`);
    const alt = dir(imgDir, `img${i}.jpg`);
    if (!exists(f) && !exists(alt)) missingImgs.push(`img${String(i).padStart(2, '0')}.jpg`);
  }
  if (missingImgs.length) errors.push(`missing images: ${missingImgs.join(', ')}`);

  // audio
  const audio =
    (exists(dir(projectDir, 'audio', 'master.wav')) && dir(projectDir, 'audio', 'master.wav')) ||
    (exists(dir(projectDir, 'master.wav')) && dir(projectDir, 'master.wav')) ||
    null;
  if (!audio) warnings.push('no audio/master.wav - the video will render silent');

  // captions / overlays
  for (const c of captions) {
    if (!Array.isArray(c.words) || !c.words.length) errors.push(`caption page at ${c.t0}s has no words[]`);
  }
  for (const o of overlays) {
    if (!OVERLAY_KINDS.has(o.kind)) errors.push(`unknown overlay kind "${o.kind}" at ${o.t0}s`);
    if (!(Number(o.dur) > 0)) errors.push(`overlay "${o.kind}" at ${o.t0}s has no duration`);
  }

  // gaps in shot coverage (warning only)
  if (shots && shots.length) {
    const sorted = [...shots].sort((a, b) => a.start - b.start);
    for (let i = 1; i < sorted.length; i++) {
      const gap = sorted[i].start - sorted[i - 1].end;
      if (gap > 0.15) warnings.push(`black gap ${gap.toFixed(2)}s before ${sorted[i].start}s`);
    }
  }

  const frames = Number.isFinite(fps) && Number.isFinite(duration) ? Math.ceil(duration * fps) : 0;
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      fps,
      duration,
      frames,
      estimatedMinutes: frames ? +(frames / (fps * 60)).toFixed(2) : 0,
      shots: shots?.length || 0,
      images: wanted.size,
      captions: captions.length,
      overlays: overlays.length,
      audio: audio ? path.basename(audio) : null,
      timelinePath: path.relative(projectDir, tlPath).replace(/\\/g, '/'),
      projectDir,
      imgDir,
      audioPath: audio,
    },
  };
}

// ---------------------------------------------------------------- queue
const queue = [];
const jobs = new Map();
let busy = false;

function setJob(id, patch) {
  const j = jobs.get(id) || {};
  Object.assign(j, patch, { updatedAt: Date.now() });
  jobs.set(id, j);
  return j;
}

async function runQueue() {
  if (busy) return;
  const next = queue.shift();
  if (!next) return;
  busy = true;
  try {
    await renderJob(next);
  } catch (e) {
    setJob(next.id, { state: 'failed', error: String(e?.message || e) });
  } finally {
    busy = false;
    runQueue();
  }
}

async function renderJob({ id, projectDir, imgDir, audioPath, scale, crf }) {
  const out = dir(JOBS, id, 'video.mp4');
  setJob(id, { state: 'preparing', progress: 0, log: [] });

  // stage media into the template (serialised by the queue)
  const dstImgs = dir(REPO, 'public', 'imgs');
  fs.mkdirSync(dstImgs, { recursive: true });
  for (const f of fs.readdirSync(dstImgs)) if (/^img\d+\.(jpg|png)$/i.test(f)) fs.unlinkSync(dir(dstImgs, f));
  for (const f of fs.readdirSync(imgDir)) {
    if (/^img\d+\.jpe?g$/i.test(f) || /^img\d+\.png$/i.test(f)) fs.copyFileSync(dir(imgDir, f), dir(dstImgs, f));
  }
  if (audioPath) {
    fs.mkdirSync(dir(REPO, 'public', 'audio'), { recursive: true });
    fs.copyFileSync(audioPath, dir(REPO, 'public', 'audio', 'master.wav'));
  }
  const tlHits = await walkFor('timeline.json', projectDir, 2);
  fs.copyFileSync(tlHits[0], dir(REPO, 'src', 'timeline.json'));

  const args = [
    'remotion', 'render', 'src/index.ts', 'Main', out,
    '--codec', 'h264',
    '--crf', String(crf),
    '--scale', String(scale),
    '--concurrency', String(Math.max(1, os.cpus().length - 1)),
    '--overwrite',
  ];

  setJob(id, { state: 'rendering', startedAt: Date.now(), command: `npx ${args.join(' ')}` });

  await new Promise((resolve, reject) => {
    const child = spawn('npx', args, {
      cwd: REPO,
      shell: process.platform === 'win32',
      env: { ...process.env, FORCE_COLOR: '0' },
    });
    let tail = '';
    const onData = (buf) => {
      tail += buf.toString();
      const lines = tail.split(/\r?\n/);
      tail = lines.pop() || '';
      const job = jobs.get(id);
      for (const line of lines) {
        const m = line.match(/Rendered (\d+)\/(\d+)/) || line.match(/Encoded (\d+)\/(\d+)/);
        if (m) {
          const [, a, b] = m;
          const pct = Math.min(99, Math.round((Number(a) / Number(b)) * 100));
          setJob(id, { progress: pct, frame: Number(a), framesTotal: Number(b) });
        }
        if (/^\+|Bundling|error|Error/.test(line) && line.trim()) {
          const log = (job?.log || []).concat(line.trim()).slice(-12);
          setJob(id, { log });
        }
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`remotion exited with code ${code}`));
    });
  });

  if (!exists(out)) throw new Error('render finished but no mp4 was produced');
  setJob(id, { state: 'done', progress: 100, file: out, bytes: fs.statSync(out).size, finishedAt: Date.now() });
}

// ---------------------------------------------------------------- http
const app = express();
app.use(express.json());
app.use(express.static(dir(HERE, 'public')));

const upload = multer({ dest: path.join(JOBS, 'tmp'), limits: { fileSize: 2 * 1024 * 1024 * 1024 } });

app.post('/api/upload', upload.single('bundle'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'no bundle uploaded' });
    const id = rid();
    const projectDir = dir(JOBS, id, 'project');
    fs.mkdirSync(projectDir, { recursive: true });

    const zip = new AdmZip(req.file.path);
    for (const e of zip.getEntries()) {
      if (e.entryName.includes('..') || path.isAbsolute(e.entryName)) {
        return res.status(400).json({ error: `unsafe path in zip: ${e.entryName}` });
      }
    }
    zip.extractAllTo(projectDir, true);
    fs.unlink(req.file.path, () => {});

    const report = await validate(projectDir);
    jobs.set(id, { id, state: 'validated', createdAt: Date.now(), projectDir, report });
    res.json({ id, ...report, projectDir: undefined, imgDir: undefined, audioPath: undefined });
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) });
  }
});

app.post('/api/render', async (req, res) => {
  const { id, quality = '720p', crf = 18 } = req.body || {};
  const job = jobs.get(id);
  if (!job) return res.status(404).json({ error: 'unknown project - upload first' });
  if (!job.report?.ok) return res.status(400).json({ error: 'project has validation errors' });

  const scale = quality === '1080p' ? 1 : 0.66667;
  queue.push({ id, ...job.report.stats, scale, crf: Number(crf) });
  setJob(id, { state: 'queued', progress: 0, error: null });
  runQueue();
  res.json({ id, state: 'queued', position: queue.length });
});

app.get('/api/jobs/:id', (req, res) => {
  const j = jobs.get(req.params.id);
  if (!j) return res.status(404).json({ error: 'not found' });
  const { projectDir, file, ...safe } = j;
  res.json({ ...safe, hasFile: !!file, queueLength: queue.length, busy });
});

app.get('/api/jobs/:id/download', (req, res) => {
  const j = jobs.get(req.params.id);
  if (!j?.file || !exists(j.file)) return res.status(404).send('no file yet');
  res.download(j.file, `video_${req.params.id}.mp4`);
});

app.get('/api/health', (_req, res) => res.json({ ok: true, busy, queue: queue.length, cores: os.cpus().length }));

app.listen(PORT, () => {
  console.log(`render tool  ->  http://localhost:${PORT}`);
  console.log(`template     ->  ${REPO}`);
  console.log(`cores        ->  ${os.cpus().length} (renders use ${Math.max(1, os.cpus().length - 1)} threads)`);
});
