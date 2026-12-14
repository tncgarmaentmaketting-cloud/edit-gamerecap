# Glowing-subject variants of a REAL cutout for a hook MG (Oregon v3: chrome helmets that glow blue -> green).
# The glow region = cutout alpha inside a feathered ellipse; it is re-coloured from its own luminance (detail kept) and gets a
# soft halo on a padded canvas. All variants of one cutout share the same canvas, so MG pieces swap in place without jumping.
# It is an effect on a real photo, not an AI image.
#
# Usage:
#   python glow_cutouts.py <cutout.png> <out_prefix> --ellipse CX CY RX RY [--hues 205,115] [--plain] [--halo 36]
#                          [--strength 1.0] [--crop-ell] [--pad 90] [--review review.jpg]
#   python glow_cutouts.py <cutout.png> <out_prefix> --auto-helmet ...   (ellipse on the top of the matte = head/helmet)
# Writes <out_prefix>_plain_pad.png (with --plain) and <out_prefix>_glow_<hue>.png. Ellipse values are in cutout px:
# measure them on the cutout (e.g. open it, or print the matte bbox) - a wrong ellipse tints the shoulders.
import argparse, colorsys
import numpy as np
from PIL import Image, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument("cutout"); ap.add_argument("prefix")
ap.add_argument("--ellipse", nargs=4, type=float, metavar=("CX", "CY", "RX", "RY"))
ap.add_argument("--auto-helmet", action="store_true", help="estimate the ellipse from the top of the matte")
ap.add_argument("--hues", default="205,115", help="comma list of hue degrees (205 blue, 115 green, 30 orange, 0 red)")
ap.add_argument("--plain", action="store_true", help="also write the un-glowed version on the same padded canvas")
ap.add_argument("--halo", type=float, default=36); ap.add_argument("--strength", type=float, default=1.0)
ap.add_argument("--crop-ell", action="store_true", help="keep only the ellipse (drop neighbours/patches)")
ap.add_argument("--pad", type=int, default=90)
ap.add_argument("--trim", action="store_true", help="crop to content (only when there is a single variant)")
ap.add_argument("--review", help="write a review sheet on grey")
a = ap.parse_args()
PAD = a.pad


def helmet_top_ellipse(al, band=(0.35, 0.65), ry_f=0.115, rx_f=0.050):
    m = al > 0.5; ih, iw = m.shape
    b0, b1 = int(band[0] * iw), int(band[1] * iw)
    rows = np.where(m[:, b0:b1].sum(1) > 40)[0]
    top = rows[0] if len(rows) else 0
    r = min(int(top + 0.06 * ih), ih - 1); cols = np.where(m[r, b0:b1])[0]
    cx = (cols.mean() if len(cols) else (b1 - b0) / 2) + b0
    return cx, top + ry_f * ih * 0.95, rx_f * iw, ry_f * ih


def glow(im, ell, hue, strength):
    arr = np.asarray(im, np.float32) / 255
    rgb, al = arr[..., :3], arr[..., 3]
    ih, iw = al.shape; cx, cy, rx, ry = ell
    yy, xx = np.mgrid[0:ih, 0:iw]
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    if a.crop_ell: al = al * np.clip((1.08 - d) / 0.08, 0, 1)
    mask = al * np.clip((1.15 - d) / 0.25, 0, 1)
    lum = 0.3 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2]
    col = np.array(colorsys.hsv_to_rgb(hue / 360, 0.85, 1.0), np.float32)
    rec = np.clip(lum[..., None] ** 0.8 * 1.3, 0, 1) * col
    m3 = (mask * strength)[..., None]
    rgb2 = rgb * (1 - m3) + rec * m3
    H2, W2 = ih + 2 * PAD, iw + 2 * PAD
    hal = np.zeros((H2, W2), np.float32); hal[PAD:PAD + ih, PAD:PAD + iw] = mask
    hal = np.asarray(Image.fromarray((hal * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(a.halo)), np.float32) / 255
    hal = np.clip(hal * 1.6, 0, 1) * 0.85 * strength
    halo = np.zeros((H2, W2, 4), np.float32); halo[..., :3] = col; halo[..., 3] = hal
    fg = np.zeros((H2, W2, 4), np.float32); fg[PAD:PAD + ih, PAD:PAD + iw, :3] = rgb2; fg[PAD:PAD + ih, PAD:PAD + iw, 3] = al
    A = fg[..., 3:4] + halo[..., 3:4] * (1 - fg[..., 3:4])   # fg over halo
    C = (fg[..., :3] * fg[..., 3:4] + halo[..., :3] * halo[..., 3:4] * (1 - fg[..., 3:4])) / np.maximum(A, 1e-6)
    return Image.fromarray((np.dstack([np.clip(C, 0, 1), np.clip(A, 0, 1)]) * 255).astype(np.uint8), "RGBA")


src = Image.open(a.cutout).convert("RGBA")
if a.ellipse: ell = tuple(a.ellipse)
elif a.auto_helmet: ell = helmet_top_ellipse(np.asarray(src, np.float32)[..., 3] / 255)
else: raise SystemExit("give --ellipse CX CY RX RY or --auto-helmet")
print("ellipse", [round(v) for v in ell], "in", src.size)
outs = []
hues = [float(h) for h in a.hues.split(",") if h.strip()]
if a.plain: outs.append(("plain_pad", glow(src, ell, hues[0] if hues else 0, 0.0)))
for h in hues: outs.append(("glow_%d" % h, glow(src, ell, h, a.strength)))
for tag, im in outs:
    if a.trim and len(outs) == 1: im = im.crop(im.getbbox())
    p = "%s_%s.png" % (a.prefix, tag); im.save(p); print(p, im.size)
if a.review:
    th = 420; row = [im.resize((int(im.width * th / im.height), th)) for _, im in outs]
    S = Image.new("RGB", (sum(r.width for r in row) + 20 * len(row), th + 20), (128, 128, 128)); x = 10
    for r in row: S.paste(r, (x, 10), r); x += r.width + 20
    S.save(a.review, quality=88); print(a.review)
