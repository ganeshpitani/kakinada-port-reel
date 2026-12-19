# Contact sheets: 4 shots per sheet (rows) x start/mid/end (cols).  python -I tools/contact_sheets.py
import json, os
from PIL import Image, ImageDraw, ImageFont
D = 'review/preview'; QA = json.load(open(f'{D}/qa.json', encoding='utf-8'))
ids = sorted(QA); fw, fh = 270, 480; head = 46; pad = 10
F = ImageFont.truetype('fonts/Inter-ExtraBold.otf', 19); f = ImageFont.truetype('fonts/Inter-ExtraBold.otf', 14)
for n in range(0, len(ids), 4):
    grp = ids[n:n + 4]; img = Image.new('RGB', (pad + 3 * (fw + pad), len(grp) * (fh + head + pad) + pad), (16, 18, 24)); d = ImageDraw.Draw(img)
    for r, sid in enumerate(grp):
        q = QA[sid]; y = pad + r * (fh + head + pad)
        bad = [k for k, v in q['checks'].items() if not v['pass']]
        d.text((pad, y + 2), f"{sid} · line [{q['line']}] · {q['start']:.2f}–{q['end']:.2f} s", font=F, fill=(240, 240, 240))
        d.text((pad, y + 25), ('FLAGS: ' + ', '.join(bad)) if bad else 'all checks pass', font=f, fill=(255, 110, 110) if bad else (110, 220, 140))
        for c, k in enumerate(['start', 'mid', 'end']):
            im = Image.open(f'{D}/{sid}_{k}.png').convert('RGB').resize((fw, fh)); x = pad + c * (fw + pad); img.paste(im, (x, y + head))
            d.rectangle([x, y + head + fh - 22, x + 92, y + head + fh], fill=(16, 18, 24)); d.text((x + 6, y + head + fh - 20), f"{k} {q['frames'][k]['t']:.2f}s", font=f, fill=(230, 230, 230))
    out = f'review/contact_{n // 4 + 1:02d}_{grp[0]}-{grp[-1]}.png'; img.save(out); print(out)
