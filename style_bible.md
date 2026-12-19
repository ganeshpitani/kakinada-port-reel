# STYLE BIBLE — Kakinada Port Evolution

The code holds the values: `src/style.js` (palette, sun, fog), `src/world_base.js` (renderer, sky, lights), `src/water.js`, `src/overlay.js` (text and labels).
If this file and the code disagree, **the code wins**. Update both together.
Swatch: `review/palette_swatch.png`. Test still: `review/style_test_1805.png` (`_guides` version shows the safe areas).

World scale: **1 unit = 1 m**. Map shots use a separate miniature map of the bay (1 unit = 50 m) and never mix with port-scale objects in one shot.

## 1. Palette (hex)
| Role | 1805 sepia morning | 1866 dusk blue + lamp | 1997+ bright daylight |
|---|---|---|---|
| Sky top / horizon | #B98F5E / #EED7A8 | #1C2A4D / #E58F66 | #3F8FE0 / #D3EAF8 |
| Fog | #E3C89B | #38476A | #CFE3F0 |
| Sea / deep sea | #6F9A98 / #46696A | #34557F / #1E3352 | #1E7FA6 / #0F4F72 |
| Foam | #F1E3C4 | #C9D3E6 | #FFFFFF |
| Sand (beach, Hope Island) | #D8B98A | #A89A86 | #EAD6A8 |
| Land / scrub | #9C8A5A / #6F6A3E | #4F5A52 / #36423C | #7FA55A / #4E7F3A |
| Wood / light wood | #6B4A2E / #9A6E43 | #4A3A33 / #6E5A4C | #8A5A34 / #B07B4C |
| Sail cloth / rope | #EBDDB8 / #3B2A1C | #C9C3B6 / #2A2220 | #F4F1EA / #3A3A3A |
| **Accent** | #C8642B rust (pennants, label bar) | #FFC35A lamp glow | #F2A31B crane yellow |
| Extra | – | – | steel #9AA6B2; containers #D2452F #2F6FD2 #2FA36B #E8B22F |

UI, the same in all eras: ink/outline **#0B0F18**, text **#FFFFFF**, keyword **#FFC93C**, label card rgba(11,15,24,0.72).
1805 also gets a light CSS grade on the 3D canvas only (sepia .16, saturate .92) plus a warm vignette. Text never gets the grade.

## 2. Lighting (one sun per era, fixed for the whole era)
Geography is the same in every era and comes only from `data/anchors.json` (see `src/world.js`): **mainland coast to the west running north–south, Hope Island a long thin sand spit about 800 m east of it running parallel to the coast (joined to the Godavari delta in the south, open at its northern tip), calm Kakinada Bay between them, open Bay of Bengal east of the spit.** The port sits on the bay shore. Vakalapudi lighthouse is on the mainland coast about 1150 m (≈ 11.5 km real) north of the port. Distances are compressed 10:1. Objects are true size.

| Era | Sun azimuth / elevation | Sun colour / intensity | Ambient sky / ground (hemi) | Shadow radius | Fog (FogExp2, local shots; wide/aerial shots scale it ×0.04–0.1 with `W.setFogScale`) | Exposure |
|---|---|---|---|---|---|---|
| 1805 | 100° (E) / 22° | #FFD9A0 / 2.6 | #F3DDB0 / #6B5A3C, 0.9 | 4 (soft) | #E3C89B, 0.0042 | 1.15 |
| 1866 | 255° (W, setting over land) / 6° | #FF9A5C / 1.2 + lamp point light #FFC35A | #6A7CAC / #2A3040, 1.5 | 6 (softest) | #38476A, 0.0060 | 1.35 |
| 1997+ | 160° (SSE) / 55° | #FFFFFF / 3.0 | #CFE8FF / #5C6E4A, 1.0 | 2 (crisp) | #CFE3F0, 0.0028 | 1.0 |

- Renderer: ACES Filmic, sRGB output, PCF shadows at 2048². The shadow box is fitted to each shot's subject (±60 m for a ship, ±150 m for the port).
- Era change = cross-fade of every value over 0.6 s (§7). The sun never jumps inside an era.

## 3. Camera
- **Lens:** vertical FOV **50° wide / 40° standard / 32° close**. Never wider than 55° (distorts on 9:16), never tighter than 28°.
- **Allowed moves:** dolly (push/pull), orbit (around the subject), crane (rise/fall), slow lateral truck. No handheld shake, except a single 0.3 s impact shake on a "problem" beat (line 6).
- **Speed limits** (port scale): dolly ≤ 12 m/s, orbit ≤ 10°/s, crane ≤ 4 m/s, FOV change ≤ 6°/s. On map shots the same in screen terms: the subject crosses at most 25% of the frame per second.
- **Easing:** every move uses `softBack` (camera pushes) or `spring`/`easeOutBack` (props and labels). **Never linear.**
- **Shot length:** minimum 2.0 s, maximum 6 s. **A new beat every < 2.0 s** inside every shot (pop-in, zoom step, label, expression change, boat or bird motion).
- **Always start wide:** each new location opens on an establishing wide (subject whole, at most 60% of frame height) before any mid or close shot.
- **Framing:** the subject's screen box lives inside the subject zone (§4). Nothing important touches a frame edge. An automatic check fails a shot if the subject's projected box is cut by > 3%.
- Horizon at 50–58% of frame height for sea shots, so the sky leaves room for labels.

## 4. Safe area (9:16)
| Zone | 1080×1920 | 540×960 | Rule |
|---|---|---|---|
| Top platform UI | y 0–230 (12%) | 0–115 | No text, no key subject |
| Bottom platform UI | y 1536–1920 (20%) | 768–960 | No text, no key subject |
| Right action rail | x 929–1080, y 1114–1536 | x 464–540, y 557–768 | No text |
| Side margins | 6% each side (65 px) | 32 px | Text inside |
| **Subject zone** | y 230–1230 | 115–615 | Key subject's box lives here |
| **Label zone** | y 230–1229 | 115–614 | Labels only here |
| **Subtitle band** | bottom edge at y 1498 (78%) | 749 | Max 2 lines, grows upward |

## 5. Typography
- **Subtitles:** Inter ExtraBold (800), **64 px @1080** (32 @540), line-height 1.15, white, 7 px #0B0F18 stroke (paint-order stroke) plus a soft drop shadow. Centred, 2–5 words, max 2 lines.
- **Keyword highlight** (KEYS words): colour #FFC93C, springs to scale 1.12 on its word time, then settles to 1.0. 0.07 em side margin so the scaled word doesn't eat the spaces.
- **Labels:** Inter ExtraBold **34 px @1080**, with a 24 px sub-line (opacity .8, tracking .04 em). Dark card rgba(11,15,24,.72), 14 px radius, 7 px left bar in the era accent colour.
- **Keyword pop-up stamp** (years and big numbers: 1805, 1866, 1997, 50,000, 12 m): Caladea Bold **150 px @1080**, #FFC93C with an 8 px ink stroke. Pops in with `easeOutBack` (0.45 s), holds ≥ 1.2 s, exits with a 0.25 s scale-down and fade. Only one stamp on screen at a time, always in the label zone and never over the subject box.
- Fonts are local: `fonts/Inter-ExtraBold.otf`, `fonts/Inter-Black.otf`, `fonts/Caladea-Bold.ttf`. All 70 script characters are covered.

## 6. Label design (never cover the subject)
1. Each label has a **3D anchor** (a world point on the subject: mast top, lighthouse lamp, spit tip, berth).
2. Each frame: project the subject's bounding box to a screen box, then try label positions in order **above → left → right → below**. Each one is clamped to the label zone and rejected if it overlaps any subject box (+2.5% padding) or another label.
3. If nothing fits, the label goes to the top of the label zone and the leader line gets longer. A label never sits over the subject.
4. A white 2 px leader line runs from the label edge to the anchor, ending in a dot in the accent colour.
5. Max **2 labels** on screen. A label enters with `popIn` (spring, 0.5 s), stays ≥ 1.5 s, and leaves before the cut.
6. Numbers in labels follow FACT NOTES wording: "~23 km long", "up to ~50,000 DWT", "~12 m channel", "masonry tower 1878–79".

## 7. Transitions
| Change | Transition | Length |
|---|---|---|
| Same location, new beat | Hard cut on a word, or a camera move continuing | 0 |
| New location, same era | **Whip pan** (motion blur streak, camera yaw 35°) | 8 frames (0.27 s) |
| Map ↔ 3D scene | **Zoom-through** (push into the map point, cross-dissolve to the scene) | 12 frames (0.4 s) |
| **Era change** (1805→1866, 1866→anchorage, →1997) | **Time dissolve**: grade and sky cross-fade, plus the year stamp popping in | 18 frames (0.6 s) |
| Question beats (lines 2, 8) | Quick push-in plus a 2-frame white flash | 6 frames |
| Start / end | Frame 0 is already the hook wide (no fade-in). The final frame holds the end wide (no fade-out) | – |

Cuts and transitions land on line boundaries from `data/timings.json` or on phrase starts, never mid-word.

## 8. Water
- **Colour:** the era `sea` hex as albedo, reflections from the era sky, foam ring in the era `foam` colour at hull waterlines and the shore.
- **Waves:** 4 summed sine waves in the vertex shader (wavelengths 38/21/11/6.5 m, weights 1/.55/.30/.16) with analytic normals. Amplitude **0.18–0.22 m** in the bay (behind Hope Island) and **0.55 m** on the open sea outside the spit. Speed uses the deep-water relation √(g·k). Floating props bob with the same waves on the CPU (`heightAt`).
- **Reflection (fast):** no planar reflection pass. A PMREM env map of the era sky, built once per era, gives Fresnel reflections. Roughness 0.12 and env intensity 1.35 give the sun glint. Cost is one draw call. The 1805 test still rendered in **~0.4 s per frame** at 540×960, including the 360×360 water grid.
- **Shallow-water / channel diagrams:** cut-away cross-sections use a flat shaded section face (era `seaDeep` gradient to `sand`) with a depth gauge (ticks every 2 m) and a 12 m dimension line, in the same palette. No separate infographic style.

## 9. Characters (from brief)
Rounded 3D figures (capsule body, sphere head, simple face, 2–3 expressions), not flat cut-outs. Clothing uses the era palette. Each figure gets a contact shadow and an idle sway. They are about 1.75 m tall on the port scale and stand only in the subject zone.
