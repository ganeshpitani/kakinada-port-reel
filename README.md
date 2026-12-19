# kakinada-port-reel

**Kakinada Port Evolution**: a 77-second 9:16 (1080×1920, 30 fps) 3D explainer reel in Telugu + English. It is made entirely from code: three.js in headless Chrome, frames driven by time, joined with the original voice track.

1805 Cocanada → Hope Island (natural breakwater) → 1866 Vakalapudi lamp beacon → shallow water and the anchorage port → 1997 Deep Water Port → 12 m channel and 50,000-ton ships today.

## What's inside
| Path | What it is |
|---|---|
| `index.html`, `src/engine.js` | Timeline engine: `renderAt(t)` draws any frame (cameras, eras, dissolves, labels, subtitles) |
| `src/world.js`, `data/anchors.json` | One shared world (coast, Hope Island spit, bay, port, lighthouse). Distances compressed 10:1, objects true size |
| `src/post.js` | Cinematic post: GTAO, NaN sanitiser, bloom, per-era grade, vignette, grain, ACES, SMAA |
| `src/water.js`, `src/world_base.js` | Wave water with shallows, surf foam and ripples; sky with clouds; lights and fog per era |
| `src/characters.js` | Jointed 3D characters (officer 1805, boatman, port engineer) |
| `assets/` | Ship, country boat, lighthouse (1866 beacon / 1878–79 tower), bulk carrier, modern port kit, section diagrams |
| `data/timings.json`, `data/shots.json` | Voice line/phrase timings and the 22-shot storyboard |
| `tools/` | Timing build, storyboard checks, preview + QA, resumable renderer, flicker scan |
| `docs/` | `PROJECT_STATE.md` (full build log), script, QA and sync reports |
| `style_bible.md`, `storyboard.md` | Look and shot plan |

Videos and rendered frames are **not** in the repo.

## Render
Needs Node 18+, Python 3 (Pillow, numpy), ffmpeg and Google Chrome (path in `tools/*.mjs`).
```bash
npm install                                   # puppeteer-core
python -I tools/make_shots.py && python -I tools/storyboard.py   # shots + checks
node tools/preview.mjs                        # start/mid/end previews + QA (QW=1080 QH=1920 for full size)
JPEGQ=95 node tools/render.mjs 1080 1920 225 work/frames1080     # resumable: repeat until "DONE"
ffmpeg -framerate 30 -i work/frames1080/f_%05d.jpg -i audio/voice.wav -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 20 -maxrate 18M -bufsize 36M -pix_fmt yuv420p \
  -c:a aac -b:a 320k -ar 48000 -ac 2 -movflags +faststart renders/final.mp4
```
Every frame is a pure function of `t = frame / 30`, so renders are repeatable and can resume.
