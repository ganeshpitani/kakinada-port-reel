# Re-render: Kakinada Port Evolution
Needs Node 18+, Python 3 (Pillow, numpy), ffmpeg and Google Chrome (path set in tools/*.mjs).
```
cd kakinada-v4
npm install                         # puppeteer-core
python -I tools/build_timings.py    # voice.wav cut map (work/chunks.txt) -> data/timings.json   [optional, already built]
python -I tools/make_shots.py && python -I tools/storyboard.py   # shots.json + storyboard checks
node tools/preview.mjs              # start/mid/end previews + QA  (QW=1080 QH=1920 for full size)
JPEGQ=95 node tools/render.mjs 1080 1920 225 work/frames1080      # resumable; repeat until "DONE"
ffmpeg -framerate 30 -i work/frames1080/f_%05d.jpg -i ../voice.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 320k -ar 48000 -ac 2 -movflags +faststart renders/final.mp4
```
Every frame is a pure function of time t = frame/30 (index.html → renderAt(t)).
