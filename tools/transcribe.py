# faster-whisper word timestamps (CPU int8). usage: python -I tools/transcribe.py work/v16.raw en work/words_en.json
import sys, json, numpy as np
from faster_whisper import WhisperModel
src, lang, out = sys.argv[1:4]
m = WhisperModel("medium", device="cpu", compute_type="int8")
a = np.fromfile(src, dtype=np.int16).astype(np.float32) / 32768.0
segs, _ = m.transcribe(a, language=lang, word_timestamps=True, vad_filter=False, beam_size=5)
res = []
for s in segs:
    res.append({"s": s.start, "e": s.end, "text": s.text, "words": [{"w": w.word, "s": w.start, "e": w.end, "p": w.probability} for w in s.words]})
    print(f"{s.start:6.2f}-{s.end:6.2f} {s.text}", flush=True)
json.dump(res, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
