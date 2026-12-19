# Waveform PNG with line cut points.  python -I tools/waveform.py ../voice.wav data/timings.json review/waveform.png
import sys, json, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont

wav, tj, out = sys.argv[1:4]
w = wave.open(wav)
sr, n = w.getframerate(), w.getnframes()
a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768.0
T = json.load(open(tj, encoding="utf-8"))
dur = n / sr

ROWS, RW, RH, PADL, PADT = 4, 2400, 230, 40, 30
per = dur / ROWS
img = Image.new("RGB", (RW + PADL * 2, ROWS * RH + PADT), (18, 20, 26))
d = ImageDraw.Draw(img)
try:
    f = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 18); fs = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 13)
except Exception:
    f = fs = ImageFont.load_default()
COL = [(255, 170, 70), (90, 190, 255)]

def xy(t):
    r = min(int(t // per), ROWS - 1)
    return PADL + (t - r * per) / per * RW, PADT + r * RH, r

for r in range(ROWS):
    y0 = PADT + r * RH; mid = y0 + RH * 0.55
    # line spans as coloured bands
    for L in T["lines"]:
        s, e = max(L["start"], r * per), min(L["end"], (r + 1) * per)
        if e <= s: continue
        x0, x1 = xy(s)[0], PADL + (e - r * per) / per * RW
        d.rectangle([x0, y0 + 22, x1, y0 + RH - 18], fill=tuple(c // 6 for c in COL[L["line"] % 2]))
    # waveform (peak per pixel)
    for px in range(RW):
        t0 = r * per + px / RW * per; t1 = t0 + per / RW
        seg = a[int(t0 * sr):int(t1 * sr)]
        if not len(seg): continue
        h = float(np.abs(seg).max()) * RH * 0.42
        d.line([PADL + px, mid - h, PADL + px, mid + h], fill=(200, 205, 215))
    # second ticks
    for s in range(int(r * per), int((r + 1) * per) + 1):
        x = PADL + (s - r * per) / per * RW
        if PADL <= x <= PADL + RW:
            d.line([x, y0 + RH - 18, x, y0 + RH - 12], fill=(110, 110, 120))
            if s % 2 == 0: d.text((x - 6, y0 + RH - 14), str(s), font=fs, fill=(130, 130, 140))
    # cuts + labels
    for L in T["lines"]:
        c = COL[L["line"] % 2]
        for t, tag in ((L["start"], "S"), (L["end"], "E")):
            x, yy, rr = xy(t)
            if rr != r: continue
            d.line([x, y0 + 20, x, y0 + RH - 18], fill=c, width=2)
        x, yy, rr = xy(L["start"])
        if rr == r: d.text((x + 4, y0 + 1), f"[{L['line']}] {L['start']:.2f}", font=f, fill=c)
d.text((PADL, 4), f"voice.wav  {dur:.2f}s  - bands = script lines, S/E = cut points", font=fs, fill=(160, 160, 170))
img.save(out)
print("saved", out)
