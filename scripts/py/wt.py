# Find start-end times of phrases in a word/char-level transcript (Thai has no spaces, so matching is done on the
# concatenated characters). Usage: python wt.py <words.json> "หมวก" "45-38" ...
#   words.json = [{"w": "...", "s": start, "e": end}, ...] (video-transcriber MCP words.json, or transcribe.py output)
import json, sys
sys.stdout.reconfigure(encoding="utf-8")

if len(sys.argv) < 3: raise SystemExit("usage: wt.py <words.json> <phrase> [phrase ...]")
W = json.load(open(sys.argv[1], encoding="utf-8"))
if isinstance(W, dict): W = W.get("words") or W.get("segments") or []
txt = ""; idx = []
for k, w in enumerate(W):
    for ch in (w.get("w") or w.get("word") or ""):
        if ch.strip(): txt += ch; idx.append(k)
for q in sys.argv[2:]:
    qq = q.replace(" ", ""); hits = []; p = txt.find(qq)
    while p >= 0:
        a = W[idx[p]]; b = W[idx[p + len(qq) - 1]]
        hits.append("%.2f-%.2f" % (a.get("s", a.get("start", 0)), b.get("e", b.get("end", 0)))); p = txt.find(qq, p + 1)
    print(q, ":", ", ".join(hits) or "-")
