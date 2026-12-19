# Palette swatch from src/style.js  ->  review/palette_swatch.png
import re, json
from PIL import Image, ImageDraw, ImageFont
src = open('src/style.js', encoding='utf-8').read()
eras = {}
for era in ('1805', '1866', '1997'):
    blk = src[src.index(f'{era}: {{'):]; blk = blk[:blk.index('shadowRadius')]
    eras[era] = [(k, v) for k, v in re.findall(r"(\w+): '(#[0-9A-Fa-f]{6})'", blk)]
ui = re.findall(r"(\w+): '(#[0-9A-Fa-f]{6})'", src[src.index('UI'):src.index('ERA')])
F = ImageFont.truetype('fonts/Inter-ExtraBold.otf', 26); f = ImageFont.truetype('fonts/Inter-ExtraBold.otf', 15)
SW, SH, COLS = 128, 92, 8
REN = {'color': 'sun light', 'sky': 'ambient sky', 'ground': 'ambient gnd'}
names = {'1805': '1805  ·  SEPIA MORNING', '1866': '1866  ·  DUSK BLUE + LAMP', '1997': '1997+  ·  BRIGHT DAYLIGHT'}
rows = [(names[e], eras[e]) for e in eras] + [('UI  ·  TEXT / LABELS (all eras)', ui)]
H = 40 + sum(60 + ((len(c) + COLS - 1) // COLS) * (SH + 52) for _, c in rows)
img = Image.new('RGB', (40 + COLS * (SW + 12), H), (16, 18, 24)); d = ImageDraw.Draw(img); y = 30
for title, cols in rows:
    d.text((20, y), title, font=F, fill=(240, 240, 240)); y += 44
    for i, (k, v) in enumerate(cols):
        x = 20 + (i % COLS) * (SW + 12); yy = y + (i // COLS) * (SH + 52)
        d.rounded_rectangle([x, yy, x + SW, yy + SH], 10, fill=v, outline=(60, 60, 70))
        d.text((x, yy + SH + 4), REN.get(k, k), font=f, fill=(200, 200, 205)); d.text((x, yy + SH + 22), v.upper(), font=f, fill=(130, 130, 140))
    y += ((len(cols) + COLS - 1) // COLS) * (SH + 52) + 16
img.save('review/palette_swatch.png'); print('saved', img.size)
