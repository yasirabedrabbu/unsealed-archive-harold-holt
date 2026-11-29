# assets/voice

Drop the narration sources here, using exactly these names:

```
1.mp3   2.mp3   3.mp3
1.srt   2.srt   3.srt
```

`scripts/build.py` reads them from this folder, cuts the spoken citation notes
("Smithsonian Magazine", "Wikipedia", "Jolt 5 the briefcase" …), assembles the
voice track, and writes `public/audio/master.wav` plus the real `timeline.json`.

Until these files exist, `npm run demo` writes a 24-second placeholder timeline
and `npm run assets` writes a silent `master.wav`.
