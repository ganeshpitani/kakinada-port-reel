# script.txt + work/chunks.txt (pause-edge times) -> data/timings.json, audio/line_XX.wav
import json, re, subprocess
script = {}
for ln in open("../script.txt", encoding="utf-8"):
    m = re.match(r"\[(\d+)\]\s*(.+)", ln.strip())
    if m: script[int(m[1])] = m[2].strip()
NUM = {"1805": 4, "1866": 5, "1997": 6, "1999": 6, "23": 4, "12": 2, "50,000": 4}
def syl(w):
    if w in NUM: return NUM[w]
    w = re.sub(r"[^a-z]", "", w.lower())
    return 1 if not w else max(1, len(re.findall(r"[aeiouy]+", w)))
lines = {}
for raw in open("work/chunks.txt", encoding="utf-8"):
    if not raw.strip() or raw.startswith("#"): continue
    li, s, e, txt = [p.strip() for p in raw.split("|", 3)]
    li, s, e = int(li), float(s), float(e)
    phr = [p.split() for p in txt.split(" / ")]
    words = [w for p in phr for w in p]
    wt = [syl(w) + (0.6 if re.search(r"[,.?!—]$", w) else 0) for w in words]
    tot, t, k = sum(wt), s, 0
    L = lines.setdefault(li, {"line": li, "start": s, "end": e, "phrases": [], "words": []})
    L["end"] = e
    for p in phr:
        ps = t
        for w in p:
            d = (e - s) * wt[k] / tot; L["words"].append({"w": w, "s": round(t, 2), "e": round(t + d * .92, 2)}); t += d; k += 1
        L["phrases"].append({"text": " ".join(p), "start": round(ps, 2), "end": round(t, 2)})
out = []
for i in sorted(lines):
    L = lines[i]; joined = " ".join(w["w"] for w in L["words"])
    assert joined == script[i], f"line {i} text mismatch:\n {joined}\n {script[i]}"
    L["text"] = script[i]; L["duration"] = round(L["end"] - L["start"], 2)
    out.append({k: L[k] for k in ("line", "start", "end", "duration", "text", "phrases", "words")})
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "../voice.wav", "-ss", f"{max(0, L['start'] - .05):.2f}",
                    "-to", f"{min(77.39, L['end'] + .08):.2f}", f"audio/line_{i:02d}.wav"], check=True)
assert sorted(lines) == list(range(1, 12)), "missing lines"
json.dump({"source": "voice.wav", "duration": 77.39, "fps": 30, "frames": 2322, "lines": out},
          open("data/timings.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for L in out: print(f"{L['line']:>2} {L['start']:6.2f} {L['end']:6.2f} {L['duration']:5.2f}  {len(L['phrases'])} phrases | {L['words'][0]['w']} ... {L['words'][-1]['w']}")
