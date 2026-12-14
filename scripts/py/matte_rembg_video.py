"""Per-frame subject matte with rembg (for footage where RVM fails, e.g. a white mesh net over the head).

Usage: python matte_rembg_video.py <ffmpeg_path_file> <video> <t0> <t1> <out_dir> [--model isnet-general-use]
Writes 8-bit luma PNGs m_%04d.png (frame 0 = t0) at the clip's own size, for an AE luma track matte.
Per-frame segmentation can flicker at edges; a light temporal median over 3 frames is applied.
"""
import os
import re
import subprocess
import sys

import numpy as np
from PIL import Image
from rembg import new_session, remove

FF = open(sys.argv[1]).read().strip()
video, t0, t1, out = sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
model = sys.argv[sys.argv.index('--model') + 1] if '--model' in sys.argv else 'isnet-general-use'
os.makedirs(out, exist_ok=True)
info = subprocess.run([FF, '-hide_banner', '-i', video], capture_output=True, text=True, errors='replace').stderr
W, H = [int(v) for v in re.search(r', (\d{3,5})x(\d{3,5})[, ]', info).groups()]
p = subprocess.Popen([FF, '-v', 'error', '-ss', f'{t0}', '-i', video, '-t', f'{t1 - t0}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
sess = new_session(model)
alphas = []
while True:
    buf = p.stdout.read(W * H * 3)
    if len(buf) < W * H * 3:
        break
    img = Image.fromarray(np.frombuffer(buf, np.uint8).reshape(H, W, 3))
    a = np.asarray(remove(img, session=sess, only_mask=True), dtype=np.uint8)
    alphas.append(a)
    if len(alphas) % 20 == 0:
        print('frame', len(alphas), flush=True)
A = np.stack(alphas).astype(np.float32)
for i in range(len(A)):   # temporal median of 3 frames against edge flicker
    lo, hi = max(0, i - 1), min(len(A), i + 2)
    m = np.median(A[lo:hi], axis=0)
    m = np.clip((m - 30) / (225 - 30), 0, 1) * 255
    Image.fromarray(m.astype(np.uint8), 'L').save(os.path.join(out, f'm_{i:04d}.png'))
print('done', len(A), W, H)
