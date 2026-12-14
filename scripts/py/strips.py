# Frame strips around hit times, one labelled sheet per window - used to put each SFX on its exact hit frame
# (the word landing, the stamp, the cut) since nobody here can listen. Labels are programme time.
# Usage: python strips.py <video> <outdir> name:t0:nframes [name:t0:nframes ...] [--fps 30]
import os, subprocess, sys
from PIL import Image, ImageDraw
from _ffmpeg import ffmpeg_path

args = sys.argv[1:]
fps = 30.0
if "--fps" in args: i = args.index("--fps"); fps = float(args[i + 1]); del args[i:i + 2]
if len(args) < 3: raise SystemExit("usage: strips.py <video> <outdir> name:t0:nframes ...")
FF = ffmpeg_path(); SRC, OUT = args[0], args[1]; os.makedirs(OUT, exist_ok=True)
TW, TH = 216, 384
for w in args[2:]:
    name, t0, n = w.split(":"); t0 = float(t0); n = int(n)
    raw = subprocess.run([FF, "-v", "error", "-ss", "%.3f" % t0, "-i", SRC, "-frames:v", str(n), "-vf", "scale=%d:%d" % (TW, TH),
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    sz = TW * TH * 3; fr = [Image.frombytes("RGB", (TW, TH), raw[i * sz:(i + 1) * sz]) for i in range(len(raw) // sz)]
    cols = 8; S = Image.new("RGB", (cols * TW, ((len(fr) + cols - 1) // cols) * (TH + 16)), (30, 30, 30)); d = ImageDraw.Draw(S)
    for i, f in enumerate(fr):
        x, y = (i % cols) * TW, (i // cols) * (TH + 16); S.paste(f, (x, y + 16))
        d.text((x + 4, y + 2), "%.3f" % (round(t0 * fps) / fps + i / fps), fill=(255, 255, 0))
    p = os.path.join(OUT, name + ".jpg"); S.save(p, quality=80); print(p, len(fr), "frames")
