"""Analyse source footage before designing motion.

Usage: python analyze_source.py <video> <out_dir> [--presenter-crop x,y,w,h as fractions]
Writes to out_dir: source_report.json, contact_*.jpg (every ~3 s), cut_candidates.txt
- stream facts (duration, w/h, fps, audio)
- integrated loudness
- scene-change scores on the presenter region (candidates only: verify frame pairs!)
"""
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _ffmpeg import ffmpeg_path  # noqa: E402

FF = ffmpeg_path()
src, out = sys.argv[1], Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
crop = "0.45,0.3,0.55,0.6"
if "--presenter-crop" in sys.argv:
    crop = sys.argv[sys.argv.index("--presenter-crop") + 1]
cx, cy, cw, ch = [float(v) for v in crop.split(",")]


def run(args):
    return subprocess.run([FF, "-hide_banner", *args], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr


info = run(["-i", src])
dur = re.search(r"Duration: (\d+):(\d+):([\d.]+)", info)
v = re.search(r"Video: (\w+).*?, (\d+)x(\d+).*?, ([\d.]+) fps", info)
a = re.search(r"Audio: (\w+).*?, (\d+) Hz, (\w+)", info)
duration = int(dur[1]) * 3600 + int(dur[2]) * 60 + float(dur[3])
rep = {
    "duration_s": duration,
    "video": {"codec": v[1], "w": int(v[2]), "h": int(v[3]), "fps": float(v[4])} if v else None,
    "audio": {"codec": a[1], "rate": int(a[2]), "layout": a[3]} if a else None,
}
lo = run(["-i", src, "-vn", "-af", "ebur128=framelog=quiet", "-f", "null", "-"])
m = re.search(r"I:\s+(-?[\d.]+) LUFS", lo)
rep["integrated_lufs"] = float(m[1]) if m else None

sc = run(["-i", src, "-vf", f"crop=iw*{cw}:ih*{ch}:iw*{cx}:ih*{cy},scale=160:-1,select='gt(scene,0.06)',metadata=print:key=lavfi.scene_score",
          "-an", "-f", "null", "-"])
times = re.findall(r"pts_time:([\d.]+)", sc)
scores = re.findall(r"scene_score=([\d.]+)", sc)
cands = [(float(t), float(s)) for t, s in zip(times, scores)]
(out / "cut_candidates.txt").write_text("\n".join(f"{t:.3f}\t{s:.3f}" for t, s in cands), encoding="utf-8")
rep["cut_candidates_strong"] = [round(t, 3) for t, s in cands if s >= 0.14]

# contact sheets: 9 frames per sheet, every ~3 s
step = 3.0
t = 0.5
k = 0
while t < duration:
    ts = [t + i * step for i in range(9) if t + i * step < duration]
    sel = "+".join(f"eq(n\\,{int(x * rep['video']['fps'])})" for x in ts)
    run(["-y", "-i", src, "-vf", f"select='{sel}',scale=200:-1,tile={len(ts)}x1", "-frames:v", "1", "-vsync", "0", str(out / f"contact_{k:02d}.jpg")])
    t += 9 * step
    k += 1

(out / "source_report.json").write_text(json.dumps(rep, indent=1), encoding="utf-8")
print(json.dumps(rep, indent=1))
