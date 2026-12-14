"""Track a head in a luma matte sequence -> centre + radii per frame in FOOTAGE pixels (for AE marks that follow it).

Usage: python track_head.py <matte_dir> <f0> <f1> <out.json> [--region x0,y0,x1,y1] [--headh 170] [--fps 30] [--step 2]
  matte_dir : m_%04d.png luma frames (frame 0 = clip start), e.g. from matte_rembg_video.py / matte_rvm.py
  f0, f1    : first/last clip frame of the window (e.g. hook inp 3.0 s -> 90 .. 185)
  region    : fractions of the frame where the head can be (default 0.15,0,0.75,0.45)
  headh     : head height in footage px measured from the top of the matte (hair/hood top -> chin)
Output: {"fps":30,"keys":[[t_local, cx, cy, rx, ry], ...]} with t_local = (f - f0)/fps, smoothed over 5 frames.
In AE, map footage px to comp px with the footage layer's toComp() so the marks stay locked to the moving shot.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

opt, args, i = {}, [], 1
while i < len(sys.argv):
    if sys.argv[i].startswith('--'): opt[sys.argv[i][2:]] = sys.argv[i + 1]; i += 2
    else: args.append(sys.argv[i]); i += 1
mdir, f0, f1, out = args[0], int(args[1]), int(args[2]), args[3]
reg = [float(v) for v in opt.get('region', '0.15,0,0.75,0.45').split(',')]
headh, fps, step = int(opt.get('headh', 170)), float(opt.get('fps', 30)), int(opt.get('step', 2))

raw = []
for f in range(f0, f1 + 1):
    a = np.asarray(Image.open(os.path.join(mdir, f'm_{f:04d}.png')).convert('L')) > 128
    h, w = a.shape
    x0, y0, x1, y1 = int(reg[0] * w), int(reg[1] * h), int(reg[2] * w), int(reg[3] * h)
    sub = a[y0:y1, x0:x1]
    rows = np.where(sub.sum(1) > 30)[0]
    if not len(rows):
        raw.append(raw[-1] if raw else [w / 2, h / 4, 100, 110]); continue
    top = rows[0]
    xs_c, ws = [], []
    for y in range(top + 25, min(top + headh, sub.shape[0])):
        xs = np.where(sub[y])[0]
        if len(xs) > 30:
            xs_c.append((xs.min() + xs.max()) / 2); ws.append(xs.max() - xs.min())
    cx = x0 + float(np.median(xs_c)) if xs_c else raw[-1][0]
    rx = float(np.median(ws)) / 2 if ws else 100
    raw.append([cx, y0 + top + headh / 2, rx, headh / 2])
R = np.array(raw)
S = np.array([R[max(0, i - 2):i + 3].mean(0) for i in range(len(R))])   # 5-frame moving average
keys = [[round(i / fps, 4)] + [round(float(v), 1) for v in S[i]] for i in range(0, len(S), step)]
if (len(S) - 1) % step:
    keys.append([round((len(S) - 1) / fps, 4)] + [round(float(v), 1) for v in S[-1]])
json.dump({'fps': fps, 'f0': f0, 'f1': f1, 'keys': keys}, open(out, 'w'), indent=0)
print('frames', len(S), 'keys', len(keys), 'cx range', S[:, 0].min().round(1), S[:, 0].max().round(1),
      'cy range', S[:, 1].min().round(1), S[:, 1].max().round(1), 'rx', S[:, 2].mean().round(1))
