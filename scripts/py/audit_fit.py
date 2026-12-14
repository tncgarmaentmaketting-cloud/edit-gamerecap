"""Side-by-side audit: the 9:16 reel crop (as built) next to the full source frame, mid-beat, for every bleed video beat."""
import json, subprocess, io, sys
from PIL import Image, ImageDraw
sys.path.insert(0, "scripts"); from _ffmpeg import ffmpeg_path
FF = ffmpeg_path(); D = json.load(open("qc/beats_v1.json", encoding="utf-8"))
rows = []
for b in D["beats"]:
    m = D["media"].get(b.get("media", ""), "")
    if b["mode"] != "bleed" or not m.endswith(".mp4") or "/render/" in m: continue
    t = b["inp"] + (b["t1"] - b["t0"]) / 2
    im = Image.open(io.BytesIO(subprocess.run([FF, "-v", "error", "-ss", f"{t:.2f}", "-i", m, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True).stdout)).convert("RGB")
    iw, ih = im.size; s = 1920 / ih * b["zoom"][0] / 100; cw = 1080 / s; cx = iw * b.get("focusX", 0.5)
    x0 = max(0, min(iw - cw, cx - cw / 2)); crop = im.crop((int(x0), 0, int(x0 + cw), ih)).resize((180, 320))
    full = im.resize((569, 320)); d = ImageDraw.Draw(full); d.rectangle([x0 * 569 / iw, 0, (x0 + cw) * 569 / iw, 319], outline=(255, 120, 15), width=3)
    r = Image.new("RGB", (760, 320), (30, 30, 30)); r.paste(crop, (0, 0)); r.paste(full, (190, 0)); ImageDraw.Draw(r).text((4, 4), b["id"], fill=(255, 255, 0)); rows.append(r)
cols = 3; H = (len(rows) + cols - 1) // cols
S = Image.new("RGB", (760 * cols, 330 * H), (0, 0, 0))
for i, r in enumerate(rows): S.paste(r, ((i % cols) * 760, (i // cols) * 330))
S.save("qc/audit_fit.jpg", quality=85); print(len(rows))
