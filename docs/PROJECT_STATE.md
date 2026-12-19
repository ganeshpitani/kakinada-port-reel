# PROJECT_STATE — Kakinada Port Evolution (3D explainer, code only)

Status: **BRIEF — waiting for approval** (Prompt 1). Setup tests all passed (Prompt 0, see `setup_test/`).

## 1. Format
| Item | Decision |
|---|---|
| Aspect / size | 9:16, **draft 540x960**, final 1080x1920 only after approval |
| FPS | 30 |
| Duration | Same as voice.wav: **77.39 s = 2322 frames** |
| Platform | YouTube Shorts + Instagram Reels |
| Audio | voice.wav unchanged (24 kHz mono). Muxed as AAC 48 kHz, no music unless asked |
| Project folder | `kakinada-v4/` (v1–v3, the low-poly, modern and noir folders are not touched) |

## 2. Language
- Narration: Telugu + English mix, from voice.wav.
- Subtitles: Roman Telugu exactly as written in script.txt, broken by phrase (2–5 words, max 2 lines), word-timed, KEYS words highlighted.
- Keyword pop-ups: **YES**, for KEYS only: Kakinada, Cocanada, 1805, Hope Island, Vakalapudi, 1866, Anchorage, 1997, Deep Water, 50,000, Bay of Bengal.

## 3. Look
- Style: **stylized 3D** (soft low-poly with smooth shading, real shadows and fog, PBR-lite water). One world model is reused across all eras.
- Mood: **warm documentary**.
- Era grades: **1805 sepia**, **1866 dusk blue** (lamp glow), **1997+ bright daylight**. Grades cross-fade at era cuts and never hard-switch.

## 4. Content rules
- **Hope Island:** a long, thin, pale sand spit with low dunes and sparse scrub, curving across the bay mouth. No forest. It is introduced with a wide top-down/map shot, labelled "Hope Island · ~23 km long".
- **Shallow water:** a cut-away water cross-section with a vertical **depth gauge**. A ship's keel stops above the shallow seabed and a red "too shallow" band appears.
- **12 m channel:** a **cross-section** of the dredged channel with a 12 m dimension line and a 50,000 DWT ship sitting in it.
- **Lighthouse (proposed):** line 5 shows the **1866** beacon/lamp lighting up at dusk. A short tag "masonry tower 1878–79" appears as the tower rises, so the 1866 label never sits on the later tower. Line 11 brings back the lit tower.
- Facts come only from FACT NOTES (see conflicts below).
- Every shot gets a new beat within 2.0 s (pop-in, zoom, expression change, or water/boat motion). Entrances and camera moves use spring/easeOutBack/softBack, never linear.

## 5. Characters: up to 3, rounded 3D figures (not flat cut-outs)
1. **Colonial officer** (1805 trade, line 3)
2. **Boatman / dock worker** (anchorage cargo boats, line 7)
3. **Port engineer** (1997+ deep-water port, lines 9–10)

Each figure has a volume body, a simple face with 2–3 expressions, a contact shadow and an idle sway.

## 6. Shot logic (high level, timings come after alignment)
Hook wide (bay + spit, line 1) → title (2) → 1805 sepia trade (3) → map wide, then spit close (4) → dusk lighthouse (5) → shallow gauge (6) → anchorage + boats (7) → question beat (8) → 1997 port build (9) → channel section + ship docking (10) → finale wide pull-back with lighthouse and port (11).
Each location gets a **wide establishing shot before any close-up**.

## 7. Must avoid (checked on every contact sheet)
- Cropped subjects. Close-ups without a wide shot first.
- Flat cardboard people.
- Labels covering the main subject. Labels auto-fit inside the safe area, above the bottom ~22% caption/UI zone.
- Scenes that don't match: same coastline, spit, lighthouse position and sun direction logic in every era.

## 8. Conflicts / risks
1. **"23 km" wording:** Script line 4 says "Bayata 23 kilometer-la" (sounds like 23 km *away*). FACT NOTES say ~23 km *long*. Proposal: the on-screen label says "~23 km long" and the voice stays as is.
2. **Lighthouse date:** The script says it was built in 1866, but the notes say the masonry tower is from 1878–79. This is handled by the split shown in §4.
3. **"Oil lamp" (line 5):** This is not in FACT NOTES. Proposal: show a lamp glow visually, but don't add an "oil lamp" text label.
4. **"50,000 ton-la" vs "~50,000 DWT":** The label will read "up to ~50,000 DWT".
5. **Cut-out style vs "no flat cardboard people":** Earlier reels used 2D paper cut-outs. This one uses rounded 3D figures, so it will look different from v1–v3.
6. **Pause count:** 12 detected pauses vs 11 lines. Lines are split by aligning the script to the pauses, not by pause count, and checked by ear.
7. **Render time:** The final 1080x1920 has 4x the pixels. Estimate is ~15–40 min, plus a 540 draft of ~6–15 min.
8. **Captions:** Phrase captions (up to 5 words) are longer than the 1–3 word style of earlier reels. They are kept to a max of 2 lines.

## 9. Next steps (after approval)
Align audio → shot list with timings → build world → 540 draft + contact sheet → review → 1080 final.

---
# PROMPT 2 — AUDIO TIMING  (status: **waiting for approval**)

**Method:** The text comes only from `script.txt`. No speech model is used for the words. Times come from ffmpeg silencedetect, checked at −30/−35/−40 dB, plus a 20 ms loudness envelope. Words in each chunk are spread by syllable count, and the build checks that every line joins back to script.txt exactly.
Forced aligner: not used (the user said no model is needed). A Whisper trial translated the speech to English, so it was only used as a rough check on the gaps.

Files: `kakinada-v4/work/chunks.txt` (editable cut map) · `kakinada-v4/tools/build_timings.py` · `kakinada-v4/data/timings.json` · `kakinada-v4/audio/line_01..11.wav` · `kakinada-v4/review/waveform.png`

| Line | Start | End | Dur | First … last word | Confidence |
|---|---|---|---|---|---|
| 1 | 0.00 | 6.02 | 6.02 | Bay … kaapadindi! | High (speech starts at 0.00, no lead-in) |
| 2 | 6.62 | 12.00 | 5.38 | Idi … maarindi? | High |
| 3 | 12.84 | 20.68 | 7.84 | 1805 … ayyevi. | High |
| 4 | 21.76 | 29.92 | 8.16 | Enduku … chestundi. | High cuts; **medium** internal split at 27.74 |
| 5 | 30.86 | 39.24 | 8.38 | Kaani … nilichindi. | High |
| 6 | 40.36 | 44.30 | 3.94 | Oka … raalekapoyevi. | High |
| 7 | 44.76 | 50.74 | 5.98 | Anduke … vachedi. | High |
| 8 | 51.64 | 53.82 | 2.18 | Mari … maarindi? | High |
| 9 | 54.36 | 61.64 | 7.28 | 1997 … ayyindi. | High |
| 10 | 62.28 | 67.92 | 5.64 | Ippudu … avtunnayi! | **Medium** ("Ippudu" is a short 0.36 s burst) |
| 11 | 68.92 | 77.35 | 8.43 | 1866 … Port! | High; **"Kakinada Port!" ends ~0.04 s before file end** |

Speech total 72.36 s + gaps 5.03 s = 77.39 s = voice.wav (2322 frames @ 30 fps).
Breaths at ~21.3, 39.8, 51.2 and 68.4 s (about −41 dB) are left out of the lines.
Phrases: 48 in total, all 2–5 words, split at pauses and commas. Phrase times inside a chunk are estimates (±0.15 s).

**Listen to:** line_04 (does "cyclones nunchi" fall before the 27.7 s pause?), line_10 (start at 62.28), line_11 (ending, no tail room), line_01 (no lead-in).

---
# PROMPT 3 — STYLE BIBLE  (status: **waiting for approval**)
- `kakinada-v4/style_bible.md`: palette, lighting, camera, safe area, type, labels, transitions, water, characters. The values live in code: `src/style.js`, `src/world_base.js`, `src/water.js`, `src/overlay.js`, `src/ship.js`.
- `kakinada-v4/review/palette_swatch.png`: built from `src/style.js` by `tools/swatch.py`.
- `kakinada-v4/review/style_test_1805.png` (+ `_guides.png`): lit 3-mast ship on wave-shader water in the 1805 palette, label "COCANADA · 1805 · Godavari delta trade" auto-placed outside the ship box, subtitle "1805 lo British time lo" with keyword highlight. Rendered at 540×960 in ~0.4 s/frame.
- Geography is locked for all eras: sea to the east, coast to the west running N–S, Hope Island spit to the NE.
- Fixes found while testing: square sails disappear in broadside views, so ships are framed 30–50° off the bow. Keyword scaling ate spaces, fixed with a 0.07 em margin.
- Open items: the 1805 water still reads olive-brown under the sepia grade (on purpose, could be bluer). The 1866 and 1997 palettes are defined but not test-rendered yet.

---
# PROMPT 4 — CHARACTERS  (status: **waiting for approval**)
Code: `kakinada-v4/src/characters.js`, which provides `createCharacter(type, { expression })`. It returns `{ root, J (joints), setPose(name, t, opt), setExpression(name), props }`.
Build: lathe / cylinder / sphere / capsule volumes only. No planes for bodies or clothes. Joint tree hips→spine→chest→neck→head, chest→sh→el→wr, hips→hip→kn→an.
Every figure is 1.78 m and about 4.6 heads tall. One shared face style: oval eyes with a catch-light, capsule brows, round nose, torus mouth. Expressions: neutral, smile, surprised, worried, proud. Idle breathing, sway and a blink every 3.1 s mean no pose is ever frozen.

| Type | Role / era | Age, build | Clothing (palette) | Accessories | Poses |
|---|---|---|---|---|---|
| officer | Colonial (East India Co.) civil officer, 1805 | ~40, medium | navy tailcoat with 2 tails, cream waistcoat, cravat, breeches, black boots, brown hair with sideburns | top hat, brass telescope | idle, walk, point, telescope |
| boatman | Telugu boatman / cargo carrier, 19th c. anchorage | ~30, lean | knee-length cream dhoti with pleat, indigo cotton vest, madder-red shoulder cloth and head cloth (talapaga), moustache, barefoot | jute sack | idle, walk, carry (sack on shoulder), lift |
| engineer | Port engineer, 1997+ | ~35, woman, slim | light-blue shirt, orange hi-vis vest with reflective bands, navy trousers, brown safety boots, low braid | yellow hard hat, clipboard | idle, walk, point |

Images: `review/turn_{officer,boatman,engineer}.png`, `review/poses_{…}.png`. Walk clips: `review/walk/walk_{…}.mp4` (2 s, 540×960, 60 frames, ~0.11 s/frame) and `review/walk/walk_contact.png`.
Notes for the storyboard: film the carrying boatman from his LEFT, because from his right the sack hides his face. `lift` is the weakest pose (the dhoti tilts with the pelvis), so keep it short or behind boat gunwales. Walk speed is 1.2 m/s at cadence 1, so feet don't slide.

---
# PROMPT 5 — WORLD MAP  (status: **waiting for approval**)
Code: `kakinada-v4/src/world.js`, which provides `await createWorld({ renderer, scene, era, lighthouse })`. It returns `{ A(name), anchors, views, heightAt, setEra(era, {lighthouse}), setFogScale(s), focusShadow(center, size), update(t, cam), props, water }`.
Data: `kakinada-v4/data/anchors.json` is the only source of geography, anchors and named camera views. Every scene must import it through `createWorld`.

**Scale:** horizontal distances are compressed **10:1** (1 world m = 10 real m, so 100 world m = 1 km). Vertical and all objects (ships, people, buildings, lighthouse) are true size.
Hope Island: 2.3 km world ≈ 23 km real, about 85 m wide, 3.2 m high. Bay width ~800 m world ≈ 8 km. Lighthouse 1150 m north of the quay ≈ 11.5 km real. Bay depth −3.6 m, sea shelf falling to −20 m east of the spit.

**Anchors (x, y, z; +x east, −z north):** quay (0,1.6,0) · town (−260,2.6,40) · bay_center (420,0,150) · anchorage (470,0,−420) · island_tip (855,2,−950) · island_mid (800,2,250) · lighthouse (−130,3,−1150) · channel_start (1050,0,−1350) · channel_bend (560,0,−760) · open_sea (1700,0,−200) · delta (300,2,1650).

**What `era` changes (never geography):**
- Colours and light come from `src/style.js`.
- 1805: jetty, godowns, about 80 tiled houses, country boats, 3 sailing ships at the anchorage.
- 1866: the same plus the lamp beacon with a glow light. `lighthouse:'tower'` switches to the 1878–79 masonry tower.
- 1997+: concrete wharf, 3 cranes, 360 containers, 6 silos, a 190 m bulk carrier at the berth, 15 pairs of channel buoys, a larger town, and the masonry tower.
- Vegetation is sparse in every era: about 1 low bush per 25 m on the spit, palm belts on the mainland, low mangrove clumps in the delta.

**Renders (540×960, 1997):** `review/world_map_top.png` (1080×1600, top-down with labelled anchors, scale bar and north arrow), `review/world_aerial_sea.png`, `review/world_from_bay.png`, `review/world_from_lighthouse.png`, and `review/world_era_compare.png` (same view in 1805 / 1866 / 1997).

| View | World build | First frame (shader compile) | GPU render | Capture incl. readback + PNG |
|---|---|---|---|---|
| aerial_sea | 1.29 s | 0.53 s | 7 ms | 212 ms |
| from_bay | 1.26 s | 0.41 s | 6 ms | 128 ms |
| from_lighthouse | 1.33 s | 0.51 s | 8 ms | 131 ms |

Readback and PNG writing dominate. At ~0.13–0.25 s per frame, the 2322-frame draft is about 5–10 min before characters and labels.

**Fixes made:**
- Water now follows the camera with a dense centre grid, so waves stay sharp up close and the sea still reaches the horizon. Waves are calmer in the bay and bigger outside the spit.
- Sky blends to fog after tone mapping, so there is no horizon seam.
- Far land is added beyond the terrain.
- The lighthouse was moved 70 m inland off the beach.

**Known limits:**
- The terrain grid is ~11 m, so beach edges look stepped in extreme close-ups. Close shots (quay, lighthouse base, people) will add a local detail patch.
- The 1866 aerial is dark by design (dusk). Close 1866 shots rely on the lamp glow.

---
# PROMPT 6 — PROPS & VEHICLES
## Batch 1 (status: **waiting for approval**): ship, country boat, lighthouse, anchored fleet
Code in `kakinada-v4/assets/`: `common.js`, `ship.js` → `createSailingShip({era, scale, sails:'set'|'furled'})`, `boat.js` → `createCountryBoat({era, length, cargo:'rice'|'cotton'|'mixed'|'none', oars, seed})` + `createSack(kind)`, `lighthouse.js` → `createLighthouse({kind:'beacon'|'tower', era, lit})`, `fleet.js` → `createAnchoredFleet({era, count, seed, spread, heading})`. Preview page: `assets/preview.html?asset=…`.
`src/world.js` now builds its boats, anchored ships and lighthouse from these assets (one source of truth).

| Asset | True size | Triangles | Image |
|---|---|---|---|
| Sailing ship (1805) | hull 42 m, 56 m with bowsprit, mainmast 35.5 m | 1,727 (furled 1,510) | `review/assets/ship.png` |
| Country cargo boat | 9 m × 2.5 m, 1.2 m deep, waterline at y = 0 | 3,080 (with 20 sacks/bales) | `review/assets/boat.png` |
| 1866 lamp beacon | 17.5 m timber trestle + glazed lantern, warm glow when lit | 512 (+ glow) | `review/assets/lighthouse.png` |
| Masonry tower (1878–79) | 35.7 m incl. lantern, keeper's hut | 492 | same |
| Anchored fleet | ship at 1.0 / 0.82 / 0.70 / 0.62, sails furled, same heading ±10°, anchor cable | ~1,510 per ship | `review/assets/fleet.png` |
| Scale check | tower, beacon, ship, boat, 3 people (1.78 m) on a 5 m grid + ×5 inset | – | `review/assets/scale.png` |

**Simplified:**
- The ship is a generic East-Indiaman-like merchant ship, not a specific vessel. Rigging is reduced to stays only (no ratlines or running rigging). Gun-port squares are decorative.
- The country boat is a generic plank-built rowed lighter. No mast or sail. The seams are shown as one dark strake.
- The beacon and the tower are generic reconstructions, not surveyed. No "oil lamp" text: the lamp is shown only as glow. The tower's lantern and gallery are simplified, with no lens and a solid railing band.
- Sacks are low-poly pillows (rice: jute tan). Cotton bales are boxes with straps.

**Performance note:** each character is ~18–19k triangles, about 10× a ship. If a scene has more than 5 people I'll lower the sphere segments (SEG 18 → 12, about −50%).
Batches 2–3 still to do: bulk carrier, quay/wharf/cranes, cargo piles, depth gauge + 12 m channel section.

---
# PROMPT 7 — STORYBOARD  (status: **waiting for approval**)
- `kakinada-v4/storyboard.md`: table of 22 shots (S01–S22) with time, type, camera move, camera start → end + target, on-screen assets, what each shot proves, labels/pop-ups, era, beats and transitions. Risk list at the end.
- `kakinada-v4/data/shots.json` is the machine-readable source (from `tools/make_shots.py`). Scenes will read the cameras and beats from it. `tools/storyboard.py` checks it: contiguous 0–77.39 s, cuts only on line/phrase starts, every shot 2–6 s, no gap > 2 s between beats, no close-ups, each location opens wide or medium. **Result: 0 errors.**
- `kakinada-v4/review/storyboard_map.png`: top-down map with every camera start (dot), move (arrow), look target (dashed), era colour, and section lines A/B.
- Era sequence: 1805 [1–4] → 1866 dusk [5] → 19th-c. sepia day [6–7] → 1997 [8–10] → 1866 → 1997 [11].
- Depends on unapproved Batches 2–3 (bulk carrier turnaround, wharf/cranes asset, cargo piles, depth gauge + sections).

---
# PROMPT 8 — SCENE PREVIEWS  (status: **waiting for approval**)
**New engine** (needed to render any shot):
- `kakinada-v4/index.html` + `src/engine.js` provide `renderAt(t)` for the whole 0–77.39 s timeline.
- Each era is a separate world, cross-faded through render targets for era dissolves and cut dissolves. Cameras come from `data/shots.json` and are eased with `softBack`, with an optional hold before a pan.
- Per-shot props and characters, labels auto-placed outside the subject, stamps, title, word-timed subtitles with keyword pop, a 2-frame flash on question beats, and a shake on "problem".
- Motion helpers are in `web/lib.js` (`spring`, `easeOutBack`, `softBack`, `popIn`).
- Section diagrams are in `assets/section.js` (**preview grade, Batch 3 not yet approved**): A = shallow approach with no numbers, B = 12 m channel cross-section.

**Previews:** `review/preview/Sxx_{start,mid,end}.png` (start frame is taken 0.32 s in when the shot opens with a dissolve). Contact sheets `review/contact_01…06.png` (4 shots each). QA table: `review/qa_report.md`. Raw data: `review/preview/qa.json`.

**Checks:**
- subject inside the frame and not cropped
- labels/stamps/subtitle inside the safe area, plus labels must point at an on-screen anchor
- labels not over the subject
- labels not over each other
- era palette: nearest-palette pixel classification plus a dusk/day luminance test
- camera never below the water/ground or inside an object (oriented boxes)

**Result:** 19 shots were flagged on the first honest pass and fixed. The final run has **22/22 shots passing all 6 checks**. A full preview pass (66 frames + 300 camera samples) takes ~30 s.
Also fixed: subtitles moved left of the right action rail; the title auto-fits the width; keyword pop no longer eats spaces.

**Look at these closely** (they pass the checks but are weak on screen):
- S07 end: the turn to the horizon spit is just haze.
- S09: the calm-bay-vs-surf contrast barely reads.
- S10: the beacon is too small to see it "spring up".
- S12: the beacon glow is tiny next to the ship.
- S13: the short gauge and "too shallow" text are small. That's the key proof shot and needs Batch 3 polish.
- S15 end: the ferry boats are far and small.
- S22: the cargo heaps are too small to tell rice, fertilizer and coal apart.
- S04/S16: during dissolves, both eras render (2× cost).

---
# PROMPT 9 — DRAFT VIDEO  (status: **waiting for notes**)
- Renderer: `kakinada-v4/tools/render.mjs [w h budgetSec outDir]`. Frame i is rendered at t = i/30 (time-driven). Frames already on disk are skipped, and each call stops before its time budget. Shadows are now set every frame and the channel-dredge geometry is quantised, so output depends only on t.
- Render: 2322 frames at 540×960 in **one 200 s chunk (0.084 s/frame)**. The resume check reports `DONE 2322/2322`. Frames are in `kakinada-v4/work/frames540/` with a subtitle log `subtitles.jsonl`.
- Bug found and fixed during the render: in the cross-fade out of a cut-away diagram, the overlay used the next shot's stage (crash at S13→S14). All frames were re-rendered after the fix.
- `kakinada-v4/renders/draft.mp4`: H.264 CRF 18 + **original voice.wav PCM copied, bit-identical (verified)**. Video 2322 frames = 77.400 s, audio 77.390 s, so the difference is 0.010 s (< 1 frame).
- `kakinada-v4/renders/draft_aac.mp4`: same video with AAC 192 kHz-48k audio, for players and phones that won't play PCM in MP4.
- `kakinada-v4/review/draft_contact_2s.png`: one frame every 2 s (39 frames).
- `kakinada-v4/review/sync_report.md`: every line's subtitle starts 0–2 frames **before** its audio (worst −67 ms, by design). It is never late.

---
# PROMPT 10 — FIXES (step 1–2, status: **waiting for approval of the fix before the 1080 render**)
User note: "at 26 seconds frames are blinking".
- **Cause:** dissolve frames were drawn through an off-screen render target, which tone-maps the fog/haze. Normal frames apply the haze after tone mapping. The first and last dissolve frames therefore jumped in brightness: 84% of pixels changed at 23.73 s and 82% at 27.77 s around the S08 map shot. All 18 dissolve/flash windows in the video had the same seam.
- **Fix (`src/engine.js`):** both sides of a dissolve are now rendered with the normal on-screen path. The outgoing image is copied to a 2D layer and faded on top. The white flash is a DOM layer.
- **Re-rendered:** only the 335 frames inside the 18 transition windows (39 s).
- **Check:** after the fix, the frame-to-frame change at the seams is 1.0–1.2% (normal water shimmer). The only remaining sudden changes are the 3 intentional 2-frame white flashes at 11.15 / 21.76 / 53.04 s (question beats). Removable on request.
- Before/after: `kakinada-v4/review/fix26/before_after.png`. Updated draft: `kakinada-v4/renders/draft_v2.mp4`.
- **Note 2 ("at 23 s the overhead scene is blinking"):** the S08 top-down map (23.4–28.1 s, camera 4 km up) had depth fighting. Low land (the spit and the shore, 0–3 m above the water) and the water surface flickered against each other because the near clip plane was 0.3 m. Shadow edges also crawled.
  Fix: the near plane now scales with the camera's height above ground (2%, 0.3–120 m). The shadow centre snaps to shadow-map texels. Shadow size is constant per shot.
  The three white question flashes were removed because they also read as blinking; the push-ins stay.
  Result: S08 flicker went from 12.6% to 0.4% of pixels, with no whole-frame jumps outside planned cuts.
  Full 540 re-render: `work/frames540_v3`. Video: `kakinada-v4/renders/draft_v3.mp4` (2322 frames, 77.40 s, AAC). Proof: `review/fix26/flicker_before_after.png`.

---
# PROMPT 10 — FINAL  (status: **DONE**)
- Final render: 2322 frames at 1080×1920 in 2 resumable chunks (225 s + 67 s, 0.12 s/frame) → `kakinada-v4/work/frames1080`.
- `kakinada-v4/renders/final.mp4`: H.264 High CRF 17, 1080×1920, 30 fps, AAC 320k 48 kHz stereo (from voice.wav), faststart, 54.2 MB.
- Final checks:
  - **Duration:** video 77.400 s / audio 77.390 s (0.01 s < 1 frame).
  - **Audio:** present throughout, envelope correlation with voice.wav 1.0000, 0 of 637 speech windows missing, last word at 77.2 s present.
  - **Shot QA at 1080×1920:** 22/22 shots pass (subject not cropped, labels/stamps/subtitles in the safe area, labels clear of subject and of each other, era palette, camera clear).
  - **Blinking:** no whole-frame jumps outside planned cuts. S08 overhead flicker mean 0.03%.
- `kakinada-v4/renders/cover.png` (1080×1920): dusk frame of the lit 1866 beacon (37.75 s, no subtitle) with "KAKINADA PORT / 1805 → Deep Water Port" inside the safe area.
- `kakinada-port-source.zip`: everything needed to re-render (see README_RENDER.md inside).

---
# v2 UPGRADE — "much better, not generic, upgrade the port"  (status: **DONE**)
Story, timing, voice and shot plan are unchanged. Visual overhaul (v1 is kept in `kakinada-v4/backup_v1/`):
- **Cinematic post** (`src/post.js`, three.js addons in `vendor/addons/`): GTAO ambient occlusion (radius scales with camera distance), NaN/Inf sanitiser, Unreal bloom, per-era colour grade (1805 sepia/warm, 1866 teal-orange dusk, 1997 clean), vignette, deterministic film grain, ACES output, SMAA.
- **Sky:** drifting fbm cloud deck lit by the sun, sun disc (soft at dusk).
- **Water:** terrain height map gives turquoise shallows and animated surf foam along beaches and Hope Island, plus fine ripple normals. Sun glint is capped per era (no blow-outs).
- **Terrain:** noise detail, field banding and wet sand. **Palms:** curved trunks with 9 drooping fronds (instanced).
- **Modern port kit** (`assets/port.js`, `assets/bulkcarrier.js`):
  - concrete wharf with quay wall, kerb, safety line, crane rails, bollards, rubber fenders and light masts
  - asphalt yard with lane markings
  - 3 lattice-boom harbour cranes with slewing house, counterweight, cab and animated grab
  - container block with corrugated texture; corrugated warehouses
  - 6 silos with a conveyor gallery and hopper; coal ridge and rice/fertilizer bag stacks under sheds
  - rail siding with 16 hopper wagons; 10 trucks circulating
  - lofted 190 m bulk carrier: bulbous bow, boot-top, 7 hatch covers, 4 deck cranes, 5-tier superstructure with windows, bridge wings, banded funnel, lifeboats, mooring lines
  - 2 tugs in S20; channel buoys with lit lamps; pastel town with roof water tanks
- **1805/1866:** godowns with tiled hip roofs, verandahs and doors; plank jetty with rails; brighter beacon halo; S10 camera moved closer.
- **Camera:** pans now slerp the view direction, giving even angular speed with no 2-frame whips.

**Bugs found and fixed during v2:**
1. Dusk sun disc and water glint blew out to white, so disc strength and glint are now per era.
2. NaN pixels in the cut-away diagrams were smeared by bloom into black or stale frames, fixed by the sanitise pass.
3. Pans after holds jumped in about 2 frames, fixed by the slerp.

**Final v2 checks:**
- **Duration and audio:** 2322 frames = 77.400 s vs audio 77.390 s. Envelope correlation 1.0000, 0/637 speech windows missing.
- **Shot QA at 1080×1920:** 22/22 pass.
- **Frame scan:** 0 black frames and 0 one-frame blinks. The only large frame changes left are the deliberate quick turn in S07 and the crane-up start in S18.

**Files:**
- `kakinada-v4/renders/final_v2.mp4`: 1080×1920, H.264 CRF 20 (max 18 Mbps), AAC 320k, 136 MB.
- `kakinada-v4/renders/cover.png` (dusk beacon) and `cover_port.png` (modern port).
- `kakinada-port-source-v2.zip`.
