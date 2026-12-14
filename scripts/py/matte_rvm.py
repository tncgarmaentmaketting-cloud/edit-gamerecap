"""Presenter alpha matte with Robust Video Matting (ONNX) -> RGBA PNG sequence.
Usage: python matte_rvm.py <ffmpeg_path_file> <model.onnx> <video> <t0> <t1> <out_dir> [--ratio 0.25] [--luma] [--size WxH]
--luma writes only the alpha as 8-bit grayscale PNG (m_%04d.png) for use as an AE luma track matte.
Frames are numbered from 0 at t0. Recurrent state carries across frames (temporal stability)."""
import subprocess, sys, os, numpy as np, onnxruntime as ort
from PIL import Image
FF = open(sys.argv[1]).read().strip(); model, video = sys.argv[2], sys.argv[3]
t0, t1, out = float(sys.argv[4]), float(sys.argv[5]), sys.argv[6]
ratio = float(sys.argv[sys.argv.index('--ratio') + 1]) if '--ratio' in sys.argv else 0.25
luma = '--luma' in sys.argv
os.makedirs(out, exist_ok=True)
W, H = 1920, 1080
if '--size' in sys.argv:
    W, H = [int(v) for v in sys.argv[sys.argv.index('--size') + 1].lower().split('x')]
else:   # probe the real frame size (vertical sources are common)
    import re
    info = subprocess.run([FF, '-hide_banner', '-i', video], capture_output=True, text=True, errors='replace').stderr
    m = re.search(r', (\d{3,5})x(\d{3,5})[, ]', info)
    if m: W, H = int(m.group(1)), int(m.group(2))
print('matte size', W, H, flush=True)
p = subprocess.Popen([FF, '-v', 'error', '-ss', f'{t0}', '-i', video, '-t', f'{t1 - t0}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
s = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
rec = [np.zeros([1, 1, 1, 1], np.float32)] * 4
dr = np.array([ratio], np.float32); n = 0
while True:
    buf = p.stdout.read(W * H * 3)
    if len(buf) < W * H * 3: break
    img = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    src = (img.astype(np.float32) / 255).transpose(2, 0, 1)[None]
    fgr, pha, *rec = s.run(None, {'src': src, 'r1i': rec[0], 'r2i': rec[1], 'r3i': rec[2], 'r4i': rec[3], 'downsample_ratio': dr})
    a = (((pha[0, 0] - 0.35) / 0.5).clip(0, 1) * 255).astype(np.uint8)  # drop semi-transparent ghosts (mic)
    if luma: Image.fromarray(a, 'L').save(os.path.join(out, f'm_{n:04d}.png'), compress_level=3)
    else: Image.fromarray(np.dstack([img, a]), 'RGBA').save(os.path.join(out, f'matte_{n:04d}.png'), compress_level=1)
    n += 1
    if n % 300 == 0: print('frame', n, flush=True)
print('done', n)
