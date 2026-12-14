"""Technical QC of a delivered MP4 against its source.

Usage: python -X utf8 verify_render.py <source.mp4> <render.mp4> <qc_dir>
Checks: stream format, frame count, full decode, black/freeze segments, audio sync offset +
residual + loudness + stream MD5, dark-edge frames (zoom/insert gaps), and writes a 2-second
contact sheet (final_contact_2s.jpg) for visual review. Report: verify_report.json.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from _ffmpeg import ffmpeg_path  # noqa: E402

FF = ffmpeg_path()
SRC, OUT, QC = sys.argv[1], sys.argv[2], Path(sys.argv[3])
QC.mkdir(parents=True, exist_ok=True)


def run(args):
    return subprocess.run([FF, "-hide_banner", *args], capture_output=True, text=True, encoding="utf-8", errors="replace")


def stream_info(path):
    err = run(["-i", path]).stderr
    dur = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    v = re.search(r"Video: (\w+).*?, (\d+)x(\d+).*?, ([\d.]+) fps", err)
    a = re.search(r"Audio: (\w+).*?, (\d+) Hz, (\w+)", err)
    return {
        "duration_s": int(dur[1]) * 3600 + int(dur[2]) * 60 + float(dur[3]) if dur else None,
        "video": {"codec": v[1], "w": int(v[2]), "h": int(v[3]), "fps": float(v[4])} if v else None,
        "audio": {"codec": a[1], "rate": int(a[2]), "layout": a[3]} if a else None,
    }


def pcm(path):
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def audio_md5(path):
    return run(["-v", "error", "-i", path, "-map", "0:a", "-c", "copy", "-f", "md5", "-"]).stdout.strip()


rep = {"source": stream_info(SRC), "render": stream_info(OUT)}
rep["decode_errors"] = run(["-v", "error", "-i", OUT, "-map", "0:v", "-f", "null", "-"]).stderr.strip().splitlines()[:20]
frames = re.findall(r"frame=\s*(\d+)", run(["-i", OUT, "-map", "0:v", "-f", "null", "-"]).stderr)
rep["frame_count"] = int(frames[-1]) if frames else None
bf = run(["-i", OUT, "-vf", "scale=360:-1,blackdetect=d=0.1:pix_th=0.08,freezedetect=n=0.002:d=1.0", "-an", "-f", "null", "-"]).stderr
rep["black_segments"] = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", bf)
rep["freeze_segments"] = re.findall(r"freeze_start: ([\d.]+)", bf)

a, b = pcm(SRC), pcm(OUT)
n = min(len(a), len(b))
win = min(n, 16000 * 20)
corr = np.fft.irfft(np.fft.rfft(b[:win], 2 * win) * np.conj(np.fft.rfft(a[:win], 2 * win)))
lag = int(np.argmax(corr))
lag = lag - 2 * win if lag > win else lag
diff = a[:n] - b[:n]
rep["audio"] = {
    "sync_offset_ms": round(lag / 16.0, 2),
    "residual_rms_db": round(float(20 * np.log10(np.sqrt(np.mean(diff ** 2)) + 1e-12)), 1),
    "src_md5": audio_md5(SRC), "render_md5": audio_md5(OUT),
}
rep["audio"]["bit_identical"] = rep["audio"]["src_md5"] == rep["audio"]["render_md5"]
for name, path in (("src", SRC), ("render", OUT)):
    m = re.search(r"I:\s+(-?[\d.]+) LUFS", run(["-i", path, "-vn", "-af", "ebur128=framelog=quiet", "-f", "null", "-"]).stderr)
    rep["audio"][f"{name}_lufs"] = float(m[1]) if m else None

raw = subprocess.run([FF, "-v", "error", "-i", OUT, "-vf", "scale=360:640", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, 640, 360).astype(np.int16)
edges = np.minimum.reduce([f[:, :, :1].mean(axis=(1, 2)), f[:, :, -1:].mean(axis=(1, 2)), f[:, :1, :].mean(axis=(1, 2)), f[:, -1:, :].mean(axis=(1, 2))])
fps = (rep["render"]["video"] or {}).get("fps", 30.0)
rep["dark_edge_frames_s"] = [round(i / fps, 2) for i in np.nonzero(edges < 25)[0]][:50]

run(["-y", "-i", OUT, "-vf", "fps=0.5,scale=180:-1,tile=7x6", "-frames:v", "1", "-q:v", "3", str(QC / "final_contact_2s.jpg")])
(QC / "verify_report.json").write_text(json.dumps(rep, indent=1, ensure_ascii=False, default=float), encoding="utf-8")
print(json.dumps(rep, indent=1, ensure_ascii=False, default=float))
