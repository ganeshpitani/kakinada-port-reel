# data/shots.json + data/timings.json -> checks + storyboard.md
import json
S = json.load(open('data/shots.json', encoding='utf-8')); T = json.load(open('data/timings.json', encoding='utf-8'))
DUR = T['duration']; errs, warns = [], []
cuts_ok = {0.0} | {L['start'] for L in T['lines']} | {p['start'] for L in T['lines'] for p in L['phrases']}
prev = 0.0
for s in S:
    if abs(s['start'] - prev) > 1e-6: errs.append(f"{s['id']}: gap/overlap at {prev}->{s['start']}")
    prev = s['end']
    if not (2.0 <= s['dur'] <= 6.0): errs.append(f"{s['id']}: duration {s['dur']} outside 2-6 s")
    if round(s['start'], 2) not in {round(c, 2) for c in cuts_ok}: errs.append(f"{s['id']}: cut {s['start']} not on a line/phrase start")
    b = sorted(set([s['start']] + s['beats'] + [s['end']]))
    g = max(b2 - b1 for b1, b2 in zip(b, b[1:]))
    if g >= 2.0: errs.append(f"{s['id']}: {g:.2f} s without a beat")
    s['_gap'] = g
    if 'CLOSE' in s['type']: warns.append(f"{s['id']}: close-up")
if abs(prev - DUR) > 0.01: errs.append(f'last shot ends {prev}, audio {DUR}')
for L in T['lines']:
    sh = [s for s in S if str(L['line']) in str(s['line']).split('-') or (isinstance(s['line'], str) and int(s['line'].split('-')[0]) <= L['line'] <= int(s['line'].split('-')[1]))]
    if not sh or sh[0]['start'] > L['start'] + 1e-6 or sh[-1]['end'] < L['end'] - 1e-6: errs.append(f"line {L['line']} not covered by its shots")
seen = set()
for s in S:
    if s['location'] not in seen and not s['type'].startswith('WIDE') and not s['type'].startswith('MEDIUM'): errs.append(f"{s['id']}: new location opens tighter than medium")
    seen.add(s['location'])
print('ERRORS:', errs or 'none'); print('WARN:', warns or 'none')
lab = lambda s: '<br>'.join(f"**{l['text']}**{(' / ' + l['sub']) if l.get('sub') else ''} ({l['kind']}, {l.get('anchor') or l.get('zone')}, {l['t']:.2f}s)" for l in s['labels']) or '–'
v = lambda a: '(' + ', '.join(str(round(x)) for x in a) + ')'
out = ['# STORYBOARD — Kakinada Port Evolution', '',
       f'Source of truth: `data/shots.json` (made by `tools/make_shots.py`), checked by `tools/storyboard.py` against `data/timings.json`. '
       f'{len(S)} shots, 0.00–{DUR:.2f} s, cuts only on line/phrase starts, every shot 2–6 s, longest gap between beats {max(s["_gap"] for s in S):.2f} s. '
       'Camera positions are world metres from `data/anchors.json` (+x east, −z north). Map: `review/storyboard_map.png`.', '',
       '| Shot | Line | Time (dur) | Type · move | Camera start → end (target) | On screen (approved assets) | Proves | Label / pop-up | Era | Beats (s) | Transition in |',
       '|---|---|---|---|---|---|---|---|---|---|---|']
for s in S:
    c = s['cam']
    cam = 'diagram stage (off-map), section ' + s['section'] if s['section'] else f"{v(c['from_'])} → {v(c['to'])}<br>tgt {v(c['target_from'])} → {v(c['target_to'])}, fov {c['fov']}"
    out.append(f"| {s['id']} | [{s['line']}] | {s['start']:.2f}–{s['end']:.2f} ({s['dur']:.2f}) | {s['type']} · {c['move']} | {cam} | {s['on_screen']} | {s['proves']} | {lab(s)} | {s['era']} | {', '.join(f'{b:.2f}' for b in s['beats'])} | {s['transition_in']} |")
open('storyboard.md', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('storyboard.md written')
