"""Vikings vs 49ers v2 (user review 2026-11-23 of v1):
- 16.56-34.12: DepthQB MG removed -> full-frame B-roll (Packers-game plays, Week 10 Cousins close-up / bench / after the win,
  Jefferson frustrated with the QB in the previous game, the Cousins + Jefferson photo)
- full-frame presenter beats: no markers -> kinetic typography (two-line slam) + real cutouts rising from behind the presenter
  (football, Lombardi Trophy, Mike Evans, Ji'Ayir Brown) and the score "10-14" behind the head
- 13.34-16.56 "คู่ที่หลายคนจับตามอง": the SNF matchup graphic full frame (fit) instead of the small card"""
import json
from pathlib import Path
HERE = Path(__file__).parent
exec((HERE / "make_v1_data.py").read_text(encoding="utf-8"))
DL, CUT = J + "assets/dl/", J + "assets/cut/"
MEDIA.pop("DQB", None)
MEDIA.update({
    "CR": BR + "cr.mp4",                 # Vikings vs Packers Week 10 (Cousins' first game back), NFL clip
    "JF": BR + "jf.mp4",                 # Jefferson frustrated with the QB (Vikings vs Lions, FOX)
    "W10C": DL + "w10_cousins.mp4",      # Week 10 highlights 0:21.6-0:24.8, Cousins #8 close
    "W10B": DL + "w10_bench.mp4",        # Week 10 highlights 4:46.6-4:51.6, Vikings sideline celebrating
    "W10F": DL + "w10_final.mp4",        # Week 10 highlights 14:38.2-14:43.6, Cousins after the 30-10 win
    "CJ": BR + "cousins_jefferson.jpg",  # Wikimedia, All-Pro Reels, CC BY-SA 2.0
    "BALL": CUT + "ball.png",            # Wikimedia "Wilson NFL game ball", Euan Morrison, CC BY 2.0
    "TROPHY": CUT + "trophy.png",        # Wikimedia "Lombardi Trophy at Lambeau Field", Gonzo fan2007, CC BY 4.0
    "EVANS": CUT + "evans.png",          # broadcast frame (pu.mp4 75.0 s)
    "BROWN": CUT + "brown.png",          # broadcast frame (ps.mp4 40.6 s)
})

# ---- 13.34-16.56: matchup graphic full frame; 16.56-34.12: full-frame B-roll instead of the depth MG ----
i0 = next(k for k, x in enumerate(b) if x["id"] == "P02")
i1 = next(k for k, x in enumerate(b) if x["id"] == "DQB")
new = [
    fit("B02b", 13.34, 16.56, "IW", 3.4, trans="flash"),     # MIN 7-2 vs SF 8-1 over Mexico City (คู่ที่หลายคนจับตามอง)
    fit("V1", 16.56, 19.02, "CR", 12.9, trans="glitch"),     # Vikings TOUCHDOWN graphic (ทีม Vikings)
    fit("V2", 19.02, 21.30, "CR", 0.8),                      # Cousins-era plays, K. COUSINS bug (QB จอมเก๋ากลับมาคืนถิ่น)
    bl("V3", 21.30, 22.90, "W10C", 0.8, focusX=0.42),        # Cousins #8 close (Kirk Cousins)
    bl("V4", 22.90, 24.66, "W10F", 0.6, focusX=0.45),        # Cousins after the win (หลายคนมีความหวังขึ้น)
    bl("V5", 24.66, 27.00, "JF", 14.0, trans="glitch", focusX=0.6),  # Jefferson glaring at the QB (เกมก่อนหน้า)
    bl("V6", 27.00, 29.34, "JF", 19.5, focusX=0.55),         # Jefferson alone on the bench (เล่นอะไรก็ไม่รู้)
    fit("V7", 29.34, 31.60, "CJ", 0.0, trans="flash"),       # Cousins + Jefferson photo (พอ Kirk Cousins กลับมา)
    bl("V8", 31.60, 34.12, "W10B", 1.0, trans="glitch", focusX=0.5),  # Vikings sideline celebrating (ดีใจกระโดดโลดเต้น)
]
b[i0:i1 + 1] = new
for x, y in zip(b, b[1:]):
    assert abs(x["t1"] - y["t0"]) < 1e-6, (x["id"], y["id"])

# ---- behind-the-head pop-ups (real cutouts) on full-frame presenter beats ----
def pop(img, t0, x, y, h, rot=0, rise=460, glow=26, fade=0):
    d = {"img": img, "t0": t0, "x": x, "y": y, "h": h, "rot": rot, "rise": rise, "glow": glow}
    if fade: d["fadeBottom"] = fade
    return d
def score_behind(t0):
    return {"text": "10–14", "font": "kw", "size": 260, "color": "w", "x": 540, "y": HEADY - 150, "t0": t0, "kind": "kinetic", "fitW": 860}
B("P01")["behind"] = [pop("BALL", 6.42, 650, 540, 360, rot=-12, fade=0.45)] + B("P01")["behind"]
B("P03")["behind"] = [pop("TROPHY", 40.62, 690, 600, 1000, rot=3, rise=620, fade=0.25)] + B("P03")["behind"]
B("P05")["behind"] = [pop("EVANS", 70.86, 360, 650, 720, rot=-4, fade=0.35)] + B("P05")["behind"]
B("P06")["behind"] = [score_behind(81.90)]
B("P07")["behind"] = [pop("BROWN", 96.78, 740, 660, 900, rot=5, fade=0.2)] + B("P07")["behind"]
B("P09")["behind"] = [score_behind(131.60)]

# ---- texts: no markers on full-frame presenter beats -> two-line kinetic typography ----
presT = [(x["t0"], x["t1"]) for x in b if x["mode"] == "pres"]
def on_pres(x): return any(a <= x["t0"] < z for a, z in presT)
TX = [x for x in TX if not (x["kind"] == "cl" and x.get("anim") == "marker" and on_pres(x))]
for x in TX:
    if x["text"] == "คู่ที่หลายคนจับตามอง": x.update(anim="track", y=1300, size=96)
def kl(text, t0, t1, y, size, color="w"):
    return dict(kind="kinetic", text=text, t0=t0, t1=t1, y=y, size=size, color=color, font="kw", x=540)
TX += [
    kl("ห่างกัน แค่", 81.62, 83.00, 1240, 120), kl("4 แต้ม", 82.30, 83.00, 1385, 180, "o"),
    kl("ต้องยอมรับว่า", 98.74, 100.80, 1240, 120), kl("สวยจริง ๆ", 99.86, 100.80, 1385, 170, "o"),
    kl("เคยห่างกัน แค่", 131.60, 133.56, 1240, 120), kl("4 แต้ม", 132.40, 133.56, 1385, 180, "o"),
    kl("ช็อตไหน", 148.42, 150.62, 1240, 130), kl("ตราตรึงใจ?", 149.30, 150.62, 1385, 170, "o"),
    # 16.56-34.12 B-roll key lines (script wording)
    dict(kind="cl", anim="track", text="QB จอมเก๋า", t0=19.66, t1=21.30, y=1300, size=110, font="kw", x=502, maxW=860),
    dict(kind="cl", anim="track", text="KIRK COUSINS", t0=21.44, t1=22.90, y=1300, size=120, font="kw", x=502, maxW=860),
    dict(kind="cl", anim="blur", text="หลายคนมีความหวังขึ้น", t0=23.0, t1=24.66, y=1300, size=96, font="thai", x=502, maxW=860),
    dict(kind="cl", anim="slam", text="ปาทิ้งปาขว้าง", t0=26.90, t1=29.34, y=1260, size=150, font="kw", x=502, maxW=860, glow=True),
    dict(kind="label", text="ภาพ: All-Pro Reels / CC BY-SA 2.0", t0=29.40, t1=31.56, y=1440),
    dict(kind="cl", anim="marker", text="ลูกพี่ใหญ่กลับมาแล้ว", t0=33.02, t1=34.12, y=1300, size=92, font="thai", x=502, maxW=860),
    # photo credits for the pop-ups
    dict(kind="label", text="ภาพ: Gonzo fan2007 / CC BY 4.0", t0=40.9, t1=42.36, y=1440),
    dict(kind="label", text="ภาพ: Euan Morrison / CC BY 2.0", t0=6.7, t1=9.16, y=1440),
]
TX.sort(key=lambda x: x["t0"])
for i, x in enumerate(TX):
    x["id"] = f"K{i + 1:02d}"
    assert SAFE["y0"] <= x["y"] <= SAFE["y1"], ("outside safe area", x)
assert not any(x["kind"] == "cl" and x.get("anim") == "marker" and on_pres(x) for x in TX)

edl = {"root": "", "media": MEDIA, "beats": b, "texts": TX}
(JOB / "scripts/edl_v2.js").write_text("// generated by make_v2_data.py - do not hand-edit\nvar EDL = " + json.dumps(edl, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
json.dump({"beats": b, "media": MEDIA}, open(JOB / "qc/beats_v2.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"v2 beats {len(b)}: card {sum(x['mode'] == 'card' for x in b)}, pres {sum(x['mode'] == 'pres' for x in b)}, fit {sum(bool(x.get('fit')) for x in b)}, texts {len(TX)}, pop-ups {sum(1 for x in b for y in x.get('behind', []) if 'img' in y)}")
