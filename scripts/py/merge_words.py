"""Merge MCP words.json (good stretches) with transcribe.py slices (stretches Whisper skipped).
Output analysis/words.json in transcribe.py format [{start,end,text,words:[{s,e,w}]}]."""
import json
A = "analysis/"
mcp = json.load(open(A + "words_mcp.json", encoding="utf-8"))["segments"]
def conv(s): return {"start": s["start"], "end": s["end"], "text": s["text"],
                     "words": [{"s": w["start"], "e": w["end"], "w": w["word"]} for w in s.get("words", [])]}
# ranges taken from slices: [a, b)
SL = [("words_s64.json", 64.0, 74.24), ("words_s74.json", 74.24, 91.98)]
def in_sl(t): return any(a <= t < b for _, a, b in SL)
out = []
for s in mcp:
    s = conv(s)
    s["words"] = [w for w in s["words"] if not in_sl(w["s"])]
    if s["words"]:
        s["start"], s["end"] = s["words"][0]["s"], s["words"][-1]["e"]; s["src"] = "mcp"; out.append(s)
for f, a, b in SL:
    for s in json.load(open(A + f, encoding="utf-8")):
        ws = [w for w in s["words"] if a <= w["s"] < b]
        if ws: out.append({"start": ws[0]["s"], "end": ws[-1]["e"], "text": s["text"], "words": ws, "src": f})
out.sort(key=lambda s: s["start"])
json.dump(out, open(A + "words.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
for s in out: print("%6.2f-%6.2f %-14s %s" % (s["start"], s["end"], s["src"], "".join(w["w"] for w in s["words"])))
