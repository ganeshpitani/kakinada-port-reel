# Flicker scan: % of pixels that flip brightness up/down/up within 4 frames (z-fighting / shadow swim), per shot.
import json, sys, numpy as np
from PIL import Image
S = json.load(open('data/shots.json', encoding='utf-8')); dirs = sys.argv[1:]
def load(d, i): return np.asarray(Image.open(f'{d}/f_{i:05d}.jpg').convert('L').resize((180, 320)), dtype=np.float32)
res = {}
for d in dirs:
    res[d] = {}
    for s in S:
        a, b = int(s['start'] * 30) + 10, int(s['end'] * 30) - 10; vals = []
        for i0 in range(a, b - 4, 9):
            L = [load(d, i) for i in range(i0, i0 + 4)]; dd = [L[i + 1] - L[i] for i in range(3)]
            f = ((np.abs(dd[0]) > 12) & (np.abs(dd[1]) > 12) & (np.sign(dd[0]) != np.sign(dd[1]))) | ((np.abs(dd[1]) > 12) & (np.abs(dd[2]) > 12) & (np.sign(dd[1]) != np.sign(dd[2])))
            vals.append(f.mean() * 100)
        res[d][s['id']] = max(vals) if vals else 0
print('shot   ' + '  '.join(f'{d.split("/")[-1]:>14}' for d in dirs))
for s in S: print(f"{s['id']}    " + '  '.join(f"{res[d][s['id']]:13.2f}%" for d in dirs))
json.dump(res, open('review/flicker.json', 'w'), indent=1)
