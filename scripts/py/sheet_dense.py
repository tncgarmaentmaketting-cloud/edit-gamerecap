# Dense labelled contact sheet of a clip: one frame every STEP s (or a t0-t1 window), grid with timestamps.
# Usage: python sheet_dense.py <video> <out.jpg> [--step 2] [--t0 0 --t1 dur] [--h 200] [--cols 8]
import argparse, subprocess, os, re, io
from PIL import Image, ImageDraw
import shutil
FF = shutil.which("ffmpeg")
ap = argparse.ArgumentParser(); ap.add_argument("video"); ap.add_argument("out")
ap.add_argument("--step", type=float, default=2.0); ap.add_argument("--t0", type=float, default=0.0)
ap.add_argument("--t1", type=float); ap.add_argument("--h", type=int, default=200); ap.add_argument("--cols", type=int, default=8)
a = ap.parse_args()
e = subprocess.run([FF, "-hide_banner", "-i", a.video], capture_output=True, text=True, errors="replace").stderr
d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", e); dur = int(d[1]) * 3600 + int(d[2]) * 60 + float(d[3])
t1 = min(a.t1 or dur, dur - 0.05); ts = []; t = a.t0
while t <= t1 + 1e-6: ts.append(round(t, 2)); t += a.step
tiles = []
for t in ts:
    p = subprocess.run([FF, "-v", "error", "-ss", str(t), "-i", a.video, "-frames:v", "1", "-vf", f"scale=-2:{a.h}", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True)
    if not p.stdout: continue
    im = Image.open(io.BytesIO(p.stdout)).convert("RGB"); dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, 58, 16], fill=(0, 0, 0)); dr.text((3, 2), f"{t:.1f}", fill=(255, 255, 0)); tiles.append(im)
w = max(i.width for i in tiles); rows = (len(tiles) + a.cols - 1) // a.cols
S = Image.new("RGB", (w * a.cols, a.h * rows), (40, 40, 40))
for k, im in enumerate(tiles): S.paste(im, ((k % a.cols) * w, (k // a.cols) * a.h))
S.save(a.out, quality=85); print(a.out, len(tiles), "frames, dur", round(dur, 2))
