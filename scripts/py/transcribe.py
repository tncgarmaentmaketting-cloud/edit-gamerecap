"""Word-level transcription (faster-whisper) robust to PyAV issues.

Usage: python -X utf8 transcribe.py <video> <out_words.json> [--model small] [--lang th]
       [--prompt "domain terms"] [--slice START END]
Decodes audio with ffmpeg to 16 kHz mono and passes a numpy array (avoids PyAV API breaks).
Prints segments; writes [{start,end,text,words:[{s,e,w}]}]. Use --slice to re-run a stretch
Whisper skipped. Thai spelling is rough — use it for timing, not for verbatim captions.
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from _ffmpeg import ffmpeg_path  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("video")
ap.add_argument("out")
ap.add_argument("--model", default="small")
ap.add_argument("--lang", default="th")
ap.add_argument("--prompt", default="")
ap.add_argument("--slice", nargs=2, type=float)
a = ap.parse_args()

raw = subprocess.run([ffmpeg_path(), "-v", "error", "-i", a.video, "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                     capture_output=True).stdout
audio = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
off = 0.0
if a.slice:
    off = a.slice[0]
    audio = audio[int(a.slice[0] * 16000):int(a.slice[1] * 16000)]

from faster_whisper import WhisperModel  # noqa: E402

model = WhisperModel(a.model, device="cpu", compute_type="int8")
segs, _ = model.transcribe(audio, language=a.lang, word_timestamps=True, vad_filter=False, initial_prompt=a.prompt or None)
res = []
for s in segs:
    res.append({"start": s.start + off, "end": s.end + off, "text": s.text,
                "words": [{"s": w.start + off, "e": w.end + off, "w": w.word} for w in s.words]})
    print(f"{s.start + off:6.2f}-{s.end + off:6.2f} {s.text}", flush=True)
Path(a.out).write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
