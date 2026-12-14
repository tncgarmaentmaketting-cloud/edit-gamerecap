"""Print word timestamps for a time range from transcribe.py output (to time text and MG beats to speech).

Usage: python -X utf8 words_at.py <words.json> <t0> <t1>
Thai comes out split into characters with times; Latin words/numbers are whole. Join mentally, or read segments.
"""
import json
import sys

d = json.load(open(sys.argv[1], encoding='utf8'))
t0, t1 = float(sys.argv[2]), float(sys.argv[3])
for s in d:
    if s['end'] < t0 or s['start'] > t1:
        continue
    print(f"[{s['start']:.2f}-{s['end']:.2f}] {s['text'].strip()}")
print(' '.join(f"{w['w'].strip()}@{w['s']:.2f}" for s in d for w in s['words'] if t0 <= w['s'] < t1))
