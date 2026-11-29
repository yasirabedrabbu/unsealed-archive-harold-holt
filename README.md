# Unsealed Archive — Harold Holt (Remotion)

16:9 documentary template: Ken Burns shots, word-synced captions, chapter cards,
stamps, source tags, grain/vignette, synthesised music + SFX.

## Folder layout

```
unsealed-archive-harold-holt/
├─ assets/                  ← source material (inputs, never rendered from directly)
│  ├─ images/               30 photos, the only upload that is currently present
│  └─ voice/                1.mp3 2.mp3 3.mp3 + 1.srt 2.srt 3.srt  ← MISSING
├─ public/                  ← generated, read by Remotion via staticFile()
│  ├─ imgs/img01..img30.jpg  (from assets/images, order = scripts/image-map.json)
│  ├─ audio/master.wav       (real mix, or SILENT placeholder)
│  ├─ fonts/*.woff2          (copied from @fontsource)
│  └─ grain/grain0..2.png    (generated noise tiles)
├─ scripts/
│  ├─ make-assets.mjs        builds public/ (images, fonts, grain, audio check)
│  ├─ make-demo-timeline.mjs 24s DEMO timeline so the engine can be previewed
│  └─ build.py               REAL timeline + music + SFX (needs voice + ffmpeg + numpy)
├─ src/                      the composition (theme, shots, captions, overlays)
└─ out/                      renders
```

`src/timeline.json` is the single input the composition reads. It is **generated**,
never hand-edited: `build.py` for the real episode, `make-demo-timeline.mjs` for the demo.

## Commands

```bash
npm install
npm run episode      # python scripts/build.py + promote real timeline  (voice present)
npm run build        # demo timeline + public/ assets
node scripts/doctor.mjs  # verify every file the pipeline needs
npm run studio       # live preview at http://localhost:3000
npm run render       # 720p  -> out/video.mp4
npm run render:1080  # 1080p -> out/video_1080.mp4
npm run typecheck
npm run tool         # render tool at http://localhost:3100
```

Render specifics: `--scale=0.66667` turns the 1920×1080 composition into 1280×720.
`remotion.config.ts` sets `concurrency(1)`; on a 4-core machine raise it to 3–4 for ~3× speed.

## Building the real episode

`assets/voice/` already holds `1-3.mp3` and `1-3.srt`.

1. `npm run episode` — runs `scripts/build.py`, which cuts the spoken citation
   notes, assembles the voice, synthesises music + SFX, loud-norms to −14 LUFS,
   and writes `public/audio/master.wav` + `public/timeline.json`; then promotes
   the timeline to `src/timeline.json`.
2. `npm run assets` — refresh `public/imgs` (and fonts/grain if missing).
3. `npm run render`.

ffmpeg comes from `ffmpeg-static` (`node_modules/ffmpeg-static/ffmpeg.exe`), so no
system install is needed. Python 3 + numpy are required: `python -m pip install numpy`.

## Asset status

| Item | Status |
|---|---|
| 30 photos, 1344×756 | present in `assets/images/` |
| Fonts (Bebas Neue, Inter 400/800, Special Elite) | from `@fontsource`, copied by `npm run assets` |
| Grain tiles | generated |
| `master.wav` | **placeholder silence** — no voiceover on this machine |
| `timeline.json` | **24s demo** — real one needs the mp3 + srt |
| photo → `imgNN` order | **provisional**, alphabetical, in `scripts/image-map.json` |

### Known open items

- **Image order is unverified.** `build.py` addresses photos only by number
  (`shot((1, 0.0), 28, …)`), and the original number→filename list is not in the repo.
  `scripts/image-map.json` is a first guess; fix it, then re-run `npm run assets`.
- **No voice audio** means no real timing: the demo's caption and shot timing is synthetic.
- Source tags in the original script (Wikipedia, Yahoo News, CivFanatics) should be
  replaced with the underlying primary sources before publishing.
