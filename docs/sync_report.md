# SYNC REPORT — draft.mp4 (30 fps)

Subtitle start = first rendered frame whose on-screen subtitle shows the line's first phrase (logged from the DOM while rendering). Audio start = first frame at or after the line start in `timings.json`. Positive delta = subtitle late.

| Line | Audio start (s) | Audio frame | Subtitle frame | Subtitle time (s) | Delta (frames) | Delta (ms) | First phrase |
|---|---|---|---|---|---|---|---|
| [1] | 0.00 | 0 | 0 | 0.000 | +0 | +0 | Bay of Bengal lo |
| [2] | 6.62 | 199 | 198 | 6.600 | -1 | -33 | Idi Kakinada Port story — |
| [3] | 12.84 | 386 | 384 | 12.800 | -2 | -67 | 1805 lo British time lo |
| [4] | 21.76 | 653 | 652 | 21.733 | -1 | -33 | Enduku ee place special? |
| [5] | 30.86 | 926 | 925 | 30.833 | -1 | -33 | Kaani ships ki daari |
| [6] | 40.36 | 1211 | 1210 | 40.333 | -1 | -33 | Oka problem undedi! |
| [7] | 44.76 | 1343 | 1342 | 44.733 | -1 | -33 | Anduke idi |
| [8] | 51.64 | 1550 | 1548 | 51.600 | -2 | -67 | Mari Kakinada modern hub ga |
| [9] | 54.36 | 1631 | 1630 | 54.333 | -1 | -33 | 1997 lo Kakinada |
| [10] | 62.28 | 1869 | 1867 | 62.233 | -2 | -67 | Ippudu 12 meter-la |
| [11] | 68.92 | 2068 | 2067 | 68.900 | -1 | -33 | 1866 Vakalapudi |

Worst offset: 2 frame(s). The engine shows each phrase from 0.05 s before its first word (a lead of ≤ 2 frames by design), so the text never appears after the voice.
