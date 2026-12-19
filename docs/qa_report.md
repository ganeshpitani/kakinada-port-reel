# QA — scene previews (540×960)

Auto-checks from `tools/preview.mjs` on start / mid / end frames + camera every 0.25 s. Final run: **22 shots, 0 failures.**

| Shot | Line | Time | subject in frame | labels subtitle safe area | labels clear of subject | labels not overlapping each other | era palette | camera clear | Fixed this round |
|---|---|---|---|---|---|---|---|---|---|
| S01 | [1] | 0.00–3.50 | PASS | PASS | PASS | PASS | PASS | PASS | ship cropped by dolly-in; label anchored off-frame -> camera end pulled back, label anchored ahead on the sea |
| S02 | [1] | 3.50–6.62 | PASS | PASS | PASS | PASS | PASS | PASS | spit far larger than frame -> subject = visible spit segment after the reveal |
| S03 | [2] | 6.62–8.72 | PASS | PASS | PASS | PASS | PASS | PASS | title wider than frame -> title auto-fits 86% width |
| S04 | [2] | 8.72–12.84 | PASS | PASS | PASS | PASS | PASS | PASS | port cropped -> tighter subject |
| S05 | [3] | 12.84–16.86 | PASS | PASS | PASS | PASS | PASS | PASS | COCANADA label pointed at off-frame town; keyword pop ate spaces -> label on godowns, wider keyword margin |
| S06 | [3] | 16.86–19.89 | PASS | PASS | PASS | PASS | PASS | PASS | boatman cropped, cargo label off-frame -> camera back 2 m, pile moved into frame |
| S07 | [3-4] | 19.89–23.42 | PASS | PASS | PASS | PASS | PASS | PASS | boat behind camera -> new camera path, boat tracked until the turn to the horizon |
| S08 | [4] | 23.42–28.06 | PASS | PASS | PASS | PASS | PASS | PASS | map too low to fit Hope Island (2.3 km) -> camera 4300 m; label moved off the spit |
| S09 | [4] | 28.06–30.86 | PASS | PASS | PASS | PASS | PASS | PASS | camera 6 m high: spit invisible -> 22 m high, 220 m from the spit |
| S10 | [5] | 30.86–34.44 | PASS | PASS | PASS | PASS | PASS | PASS | – |
| S11 | [5] | 34.44–37.98 | PASS | PASS | PASS | PASS | PASS | PASS | – |
| S12 | [5] | 37.98–40.36 | PASS | PASS | PASS | PASS | PASS | PASS | ship out of the 9:16 frame -> ship moved into the eye-line, camera holds on beacon then pans |
| S13 | [6] | 40.36–44.76 | PASS | PASS | PASS | PASS | PASS | PASS | gauge over the hull -> short gauge between bow and shore (= shallow), label below |
| S14 | [7] | 44.76–47.18 | PASS | PASS | PASS | PASS | PASS | PASS | anchorage off-frame -> camera re-aimed at the anchored ship, fov 38 |
| S15 | [7] | 47.18–51.64 | PASS | PASS | PASS | PASS | PASS | PASS | boat out of frame (pan too early) + camera inside ship AABB -> hold 35% then pan; oriented-box test |
| S16 | [8] | 51.64–54.36 | PASS | PASS | PASS | PASS | PASS | PASS | port cropped -> target moved |
| S17 | [9] | 54.36–58.28 | PASS | PASS | PASS | PASS | PASS | PASS | wharf subject larger than frame -> subject = cranes |
| S18 | [9] | 58.28–62.28 | PASS | PASS | PASS | PASS | PASS | PASS | camera flew through a crane; label anchor left frame -> path moved clear of crane, label on crane |
| S19 | [10] | 62.28–65.14 | PASS | PASS | PASS | PASS | PASS | PASS | – |
| S20 | [10] | 65.14–68.92 | PASS | PASS | PASS | PASS | PASS | PASS | 190 m carrier cropped -> camera ~500 m away |
| S21 | [11] | 68.92–72.00 | PASS | PASS | PASS | PASS | PASS | PASS | two lighthouse labels stacked -> 1866 label leaves when the tower label enters |
| S22 | [11] | 72.00–77.39 | PASS | PASS | PASS | PASS | PASS | PASS | heaps off-frame, title over labels -> heaps moved beside the wharf, labels leave before the title |
