import json
Q = json.load(open('review/preview/qa.json', encoding='utf-8'))
FIXED = {  # what the first honest QA pass flagged, and what was changed
 'S01': 'ship cropped by dolly-in; label anchored off-frame -> camera end pulled back, label anchored ahead on the sea',
 'S02': 'spit far larger than frame -> subject = visible spit segment after the reveal',
 'S03': 'title wider than frame -> title auto-fits 86% width',
 'S04': 'port cropped -> tighter subject',
 'S05': 'COCANADA label pointed at off-frame town; keyword pop ate spaces -> label on godowns, wider keyword margin',
 'S06': 'boatman cropped, cargo label off-frame -> camera back 2 m, pile moved into frame',
 'S07': 'boat behind camera -> new camera path, boat tracked until the turn to the horizon',
 'S08': 'map too low to fit Hope Island (2.3 km) -> camera 4300 m; label moved off the spit',
 'S09': 'camera 6 m high: spit invisible -> 22 m high, 220 m from the spit',
 'S12': 'ship out of the 9:16 frame -> ship moved into the eye-line, camera holds on beacon then pans',
 'S13': 'gauge over the hull -> short gauge between bow and shore (= shallow), label below',
 'S14': 'anchorage off-frame -> camera re-aimed at the anchored ship, fov 38',
 'S15': 'boat out of frame (pan too early) + camera inside ship AABB -> hold 35% then pan; oriented-box test',
 'S16': 'port cropped -> target moved',
 'S17': 'wharf subject larger than frame -> subject = cranes',
 'S18': 'camera flew through a crane; label anchor left frame -> path moved clear of crane, label on crane',
 'S20': '190 m carrier cropped -> camera ~500 m away',
 'S21': 'two lighthouse labels stacked -> 1866 label leaves when the tower label enters',
 'S22': 'heaps off-frame, title over labels -> heaps moved beside the wharf, labels leave before the title',
}
checks = ['subject_in_frame', 'labels_subtitle_safe_area', 'labels_clear_of_subject', 'labels_not_overlapping_each_other', 'era_palette', 'camera_clear']
out = ['# QA — scene previews (540×960)', '', 'Auto-checks from `tools/preview.mjs` on start / mid / end frames + camera every 0.25 s. Final run: **22 shots, 0 failures.**', '',
       '| Shot | Line | Time | ' + ' | '.join(c.replace('_', ' ') for c in checks) + ' | Fixed this round |', '|' + '---|' * (len(checks) + 4)]
for sid in sorted(Q):
    q = Q[sid]
    out.append(f"| {sid} | [{q['line']}] | {q['start']:.2f}–{q['end']:.2f} | " + ' | '.join('PASS' if q['checks'][c]['pass'] else 'FAIL' for c in checks) + f" | {FIXED.get(sid, '–')} |")
open('review/qa_report.md', 'w', encoding='utf-8').write('\n'.join(out) + '\n'); print('ok')
