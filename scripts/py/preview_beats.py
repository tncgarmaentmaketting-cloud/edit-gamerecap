# Fast B-roll QC before any AE build: simulates build_reel.jsx's 9:16 cover crop (zoom, focusX/Y), `fit` beats
# (blurred cover + width-fitted image) and blur boxes for every bleed beat. 4 tiles per beat (start, 1/3, 2/3, end).
# Catches wrong shots, cuts inside a clip, burned-in banners and heads cropped off - all far cheaper than an AE render.
# Usage: python preview_beats.py <beats.json> <media_root> <out_prefix> [beat ids...]
#   beats.json = {"beats": [...], "media": {...}} written by the job's make_vN_data.py (qc/beats_vN.json)
#   media_root = EDL.root (relative media paths are joined to it)
import io, json, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
from _ffmpeg import ffmpeg_path

FF = ffmpeg_path()
if len(sys.argv) < 4: raise SystemExit(__doc__ if __doc__ else "usage: preview_beats.py <beats.json> <media_root> <out_prefix> [ids]")
D = json.load(open(sys.argv[1], encoding="utf-8"))
ROOT = sys.argv[2].replace("\\", "/").rstrip("/") + "/"
OUT = sys.argv[3]
only = set(sys.argv[4:])
W, H, TW = 1080, 1920, 216


def path(m):
    p = D["media"][m]
    return p if ":" in p else ROOT + p


def frame(p, t):
    if p.lower().endswith((".jpg", ".png", ".jpeg", ".webp")): return Image.open(p).convert("RGB")
    r = subprocess.run([FF, "-v", "error", "-ss", "%.3f" % t, "-i", p, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True)
    return Image.open(io.BytesIO(r.stdout)).convert("RGB")


def cover(im, z, fx, fy):
    iw, ih = im.size; s = max(W / iw, H / ih) * z
    sw, sh = iw * s, ih * s; left = W / 2 - iw * fx * s; top = H / 2 - ih * fy * s
    left = min(0, max(W - sw, left)); top = min(0, max(H - sh, top))
    big = im.resize((int(sw + 1), int(sh + 1)), Image.BILINEAR)
    return big.crop((int(-left), int(-top), int(-left) + W, int(-top) + H))


def render(b, k):
    d = b["t1"] - b["t0"]; tt = [0.02, d / 3, 2 * d / 3, d - 0.05][k]; z0, z1 = b.get("zoom", [100, 108]); z = (z0 + (z1 - z0) * tt / d) / 100
    im = frame(path(b["media"]), (b.get("inp") or 0) + tt)
    c = cover(im, z, b.get("focusX", 0.5), b.get("focusY", 0.5))
    if b.get("fit"):
        c = ImageEnhance.Brightness(c.filter(ImageFilter.GaussianBlur(30))).enhance(0.6)
        s = W / im.width * z; f = im.resize((W if z <= 1 else int(W * z), int(im.height * s)))
        c.paste(f, (int((W - f.width) / 2), int(b.get("fitY", H * 0.4) - f.height / 2)))
    for bx in b.get("blur", []):
        reg = c.crop(tuple(bx)).filter(ImageFilter.GaussianBlur(14)); c.paste(reg, (bx[0], bx[1]))
    t = c.resize((TW, int(TW * H / W))); dr = ImageDraw.Draw(t)
    dr.rectangle([0, 0, 120, 14], fill=(0, 0, 0)); dr.text((2, 1), "%s %.1f+%.1f" % (b["id"], b.get("inp") or 0, tt), fill=(255, 255, 0))
    return t


beats = [b for b in D["beats"] if b["mode"] == "bleed" and (not only or b["id"] in only)]
per = 12   # beats per sheet, 2 beats (8 tiles) per row
for s in range(0, len(beats), per):
    grp = beats[s:s + per]; rows = (len(grp) + 1) // 2; th = int(TW * H / W)
    S = Image.new("RGB", (TW * 8 + 12, th * rows), (40, 40, 40))
    for i, b in enumerate(grp):
        for k in range(4):
            S.paste(render(b, k), ((i % 2) * (TW * 4 + 12) + k * TW, (i // 2) * th))
    out = "%s_%02d.jpg" % (OUT, s // per); S.save(out, quality=82); print(out, [b["id"] for b in grp])
