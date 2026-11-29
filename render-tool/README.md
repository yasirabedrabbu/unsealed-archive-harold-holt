# Render tool

Local web app: upload a video bundle, validate it, render an MP4, download it.

```bash
npm run tool          # http://localhost:3100
```

## What you upload

A single `.zip`:

```
timeline.json          required — duration, fps, shots, captions, overlays
audio/master.wav       optional — silent render if omitted
imgs/img01.jpg …       every index referenced by timeline.shots[].img
```

Nothing from the zip is executed. The server only reads JSON and copies media
into the template's `public/`. That is why this is safer than pasting code:
a bundle cannot run anything on the machine.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/upload` | multipart `bundle` → `{ id, ok, errors, warnings, stats }` |
| POST | `/api/render` | `{ id, quality: "720p"\|"1080p", crf }` → queues a render |
| GET | `/api/jobs/:id` | `{ state, progress, frame, framesTotal, log }` |
| GET | `/api/jobs/:id/download` | the finished MP4 |
| GET | `/api/health` | cores, busy, queue length |

## How a render runs

1. Zip is extracted to `render-tool/.jobs/<id>/project/`.
2. `validate()` checks fps/duration, shot ranges, that every referenced image
   exists, caption pages, overlay kinds, and shot gaps.
3. The queue (one render at a time) stages images + audio into `../public`,
   copies `timeline.json` into `../src`, then spawns
   `npx remotion render src/index.ts Main …`.
4. Progress is parsed from Remotion's own `Rendered n/N` output.
5. The MP4 is written to `.jobs/<id>/video.mp4` and streamed on download.

Serial by design: every job shares the template's `public/` and
`src/timeline.json`, so parallel renders would overwrite each other.
To parallelise, give each job its own copy of `src/` + `public/` and a
`node_modules` junction.

## Before you offer this to other people

- **Remotion licence:** free for individuals and teams up to 3; a paid company
  licence is needed to sell renders as a service. Verify on remotion.dev.
- **Validation limits:** the checks catch broken bundles, not bad content.
  A valid timeline can still produce a video with wrong claims.
- **Storage:** `.jobs/` grows with every render; add a cleanup job for production.
