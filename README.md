# PPTX Animation Player

A web app that plays a PowerPoint file's own click-triggered animations, PowerPoint-presenter-style: upload a `.pptx`, then click **Next** and the next animated line/object (fade, fly in, zoom, wipe, appear, etc.) reveals itself, exactly per the animation timeline authored inside the file. It does not synthesize new transitions over static slides — it parses PowerPoint's animation XML (`<p:timing>`) directly.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), upload a `.pptx` with click animations, and step through it with the Next/Prev buttons, arrow keys, or spacebar. The thumbnail sidebar jumps to any slide.

## How it works

- `lib/pptx-parser/` unzips the `.pptx` (a ZIP of XML) and parses shapes, text, images, and the animation timing tree into a JSON "manifest" (`types/manifest.ts`).
- `app/api/upload/route.ts` runs that parser server-side on upload.
- `components/SlidePlayer.tsx` drives a click-step state machine; `lib/player/` computes which elements are revealed and which CSS entrance animation (`app/animations.css`) to play.

## Known v1 scope limits

- No motion-path animations (`p:animMotion`), embedded video/audio, or interactive/trigger-based animations (only the linear "click Next" timeline is supported).
- Entrance animations only; exit/emphasis effects are not replayed.
- View/play only — no editing.
- Fonts map to CSS `font-family` with a generic fallback; no font embedding.
- Tables, SmartArt, and charts render as a labeled placeholder box, not their real content.
- No slide layout/master inheritance — only explicit per-shape formatting is used.
- Prev jumps instantly to the previous state rather than reverse-animating.
- Large files may hit hosting body-size limits (e.g. ~4.5MB on Vercel serverless).
