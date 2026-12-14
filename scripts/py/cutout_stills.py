"""Cut out subjects from stills with rembg -> clean RGBA PNGs + a review sheet on grey.

Usage: python cutout_stills.py <out_dir> <name=path> [<name=path> ...] [--model isnet-general-use]
Set U2NET_HOME to keep the model download out of the user profile.
Alpha clean-up: values < 24 -> 0, > 232 -> 255 (kills faint halos, keeps a soft 1-2 px edge), crop to bbox + 8 px.
"""
import os
import sys

import numpy as np
from PIL import Image
from rembg import new_session, remove

args = [a for a in sys.argv[1:] if not a.startswith('--')]
model = sys.argv[sys.argv.index('--model') + 1] if '--model' in sys.argv else 'isnet-general-use'
if model in args:
    args.remove(model)
out = args[0]
os.makedirs(out, exist_ok=True)
sess = new_session(model)
thumbs = []
for spec in args[1:]:
    name, path = spec.split('=', 1)
    im = Image.open(path).convert('RGB')
    rgba = remove(im, session=sess)
    a = np.asarray(rgba.split()[-1]).astype(np.float32)
    a = np.clip((a - 24) / (232 - 24), 0, 1) * 255
    rgba.putalpha(Image.fromarray(a.astype(np.uint8)))
    bb = rgba.split()[-1].getbbox()
    if bb:
        bb = (max(0, bb[0] - 8), max(0, bb[1] - 8), min(rgba.width, bb[2] + 8), min(rgba.height, bb[3] + 8))
        rgba = rgba.crop(bb)
    rgba.save(os.path.join(out, name + '.png'))
    t = rgba.copy()
    t.thumbnail((420, 420))
    bg = Image.new('RGBA', (440, 440), (128, 128, 128, 255))
    bg.alpha_composite(t, ((440 - t.width) // 2, (440 - t.height) // 2))
    thumbs.append(bg.convert('RGB'))
    print(name, rgba.size, flush=True)
sheet = Image.new('RGB', (440 * len(thumbs), 440))
for i, t in enumerate(thumbs):
    sheet.paste(t, (i * 440, 0))
sheet.save(os.path.join(out, '_review_on_gray.jpg'), quality=88)
