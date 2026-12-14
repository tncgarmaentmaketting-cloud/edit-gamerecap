"""Vikings vs 49ers v1 (first edit-gamerecap job) -> scripts/edl_v1.js + qc/beats_v1.json + qc/beats_v1.md
Times come from analysis/words.json (MCP large-v3 run 1 + 16 kHz chunk re-runs, merge_v49.py).
On-screen text uses the script's own wording. User picks 2026-11-23: card-run hook; MG = DepthQB, Score card, PickSix.
"""
import json
from pathlib import Path

JOB = Path(__file__).resolve().parent.parent
J = str(JOB).replace("\\", "/") + "/"
DUR = 153.48
SAFE = {"x0": 64, "x1": 940, "y0": 260, "y1": 1480}
BR, REN = J + "assets/broll/", J + "render/"
MEDIA = {
    "IW": BR + "iw.mp4",   # SNF intro: Mexico City skyline, matchup graphic, stadium aerial, 49ers walkout
    "KT": BR + "kt.mp4",   # Kittle 8-yd TD (SNF highlights 4:55-5:24)
    "EV": BR + "ev.mp4",   # Evans one-handed 4-yd TD (NFL clip, live + replays)
    "EB": BR + "eb.mp4",   # Evans TD broadcast angle (SNF highlights 7:17-7:48)
    "PS": BR + "ps.mp4",   # Ji'Ayir Brown pick-six (NFL clip)
    "PB": BR + "pb.mp4",   # pick-six broadcast angle (SNF highlights 8:02-8:42)
    "FN": BR + "fn.mp4",   # end of game 35-10, handshakes
    "PU": BR + "pu.mp4",   # Purdy best plays (49ers)
    "DF": BR + "df.mp4",   # 49ers defense, Buckner (49ers official)
    "JD": BR + "jd.mp4",   # sack + Jefferson frustrated (49ers official)
    "OB": BR + "ob.mp4",   # Odell Beckham one-handed catch 2014 (NFL)
    "FG": BR + "fg.mp4",   # Vikings 48-yd FG -> 10-14
    "PR": BR + "pr.mp4",   # Purdy postgame press conference (49ers), 720p
    "KITTLE": BR + "kittle.jpg",   # Wikimedia, All-Pro Reels, CC BY-SA 2.0
    "DQB": REN + "DepthQB_v1.mp4", "PSX": REN + "PickSix_v1.mp4", "SCORE": REN + "Score_v1.mp4",
}
MG = {"grade": "none", "noShade": True, "mg": True}
HEADY = 720  # presenter head centre y (head roughly [540, 720], top of hair ~ 560)

def bl(i, t0, t1, m, inp, zoom=(112, 100), **kw):
    return dict(id=i, t0=t0, t1=t1, mode="bleed", media=m, inp=inp, zoom=list(zoom), focusX=kw.pop("focusX", 0.5), **kw)
def fit(i, t0, t1, m, inp, **kw):
    return bl(i, t0, t1, m, inp, zoom=(108, 113), fit=True, **kw)
def pres(i, t0, t1, **kw):
    return dict(id=i, t0=t0, t1=t1, mode="pres", **kw)
def card(i, t0, t1, m, inp=0.0, **kw):
    return dict(id=i, t0=t0, t1=t1, mode="card", media=m, inp=inp, zoom=kw.pop("zoom", [100, 106]), **kw)
def score(i, t0, t1):  # the Score render runs on programme time, so in-point = t0
    return card(i, t0, t1, "SCORE", t0, zoom=[100, 100], grade="none", noShade=True)
def mg(i, t0, t1, m, **kw):
    return dict(id=i, t0=t0, t1=t1, mode="bleed", media=m, inp=0.0, zoom=[100, 100], **MG, **kw)
def kin(text, t0, color="o", size=300, dy=-150):
    return [{"text": text, "font": "kw", "size": size, "color": color, "x": 540, "y": HEADY + dy, "t0": t0, "kind": "kinetic", "fitW": 860}]

b = [
    # ---- hook: frame-break card run, best plays cycling in the top card ----
    card("H1", 0.00, 1.36, "IW", 9.8),                     # stadium aerial + matchup graphic (49ers ชนะ Vikings)
    card("H2", 1.36, 2.24, "KT", 14.2),                    # Kittle TD celebration
    card("H3", 2.24, 3.56, "EV", 33.4, focusX=0.55),       # Evans one-hander, slow-mo
    card("H4", 3.56, 5.02, "PS", 11.4),                    # Brown into the end zone (35 ต่อ 10)
    pres("P01", 5.02, 9.20, pzKeys=[[5.02, 104], [6.3, 104], [6.45, 118], [9.2, 122]], trans="flash", behind=kin("3 ช็อตเด็ด", 6.42)),
    fit("B01", 9.20, 11.40, "IW", 14.0, trans="glitch"),   # stadium at night (เมื่อช่วงเช้าที่ผ่านมา)
    bl("B02", 11.40, 13.34, "IW", 17.3),                   # 49ers walkout (49ers พบกับ Vikings)
    card("P02", 13.34, 16.56, "IW", 3.4, trans="flash"),   # matchup graphic (คู่ที่หลายคนจับตามอง)
    mg("DQB", 16.56, 34.12, "DQB", trans="glitch"),        # depth: Vikings -> Cousins -> previous game -> Cousins + Jefferson
    fit("B03", 34.12, 37.56, "PU", 0.5, trans="glitch"),   # 49ers offense (เกมรุกสุดหลากหลาย)
    bl("B04", 37.56, 39.20, "DF", 9.2, focusX=0.55),       # Buckner (เกมรับก็เหนียวแน่น)
    pres("P03", 39.20, 42.40, pzKeys=[[39.2, 100], [40.5, 104], [40.65, 118], [42.4, 120]], trans="flash", behind=kin("SUPER BOWL", 40.62, size=230)),
    card("P04", 42.40, 46.22, "PU", 39.0),                 # 49ers drive (ฟอร์มการเล่นในปีนี้ / 3 ช็อตเด่น)
    # ---- shot 1: Kittle ----
    fit("B05", 46.22, 48.02, "KITTLE", 0.0, trans="flash"),  # George Kittle (Wikimedia photo)
    fit("B06", 48.02, 51.00, "KT", 3.0, trans="glitch"),   # 2nd & 4, early Q2
    score("C1", 51.00, 53.14),                              # 7-7
    fit("B07", 53.14, 60.06, "KT", 4.6, trans="glitch"),   # Purdy looks, throws to Kittle, end zone
    fit("B08", 60.06, 63.24, "KT", 13.4),                   # celebration + KITTLE TOUCHDOWN graphic
    fit("B09", 63.24, 66.28, "KT", 21.0),                  # replay with Smith / Kittle tags
    score("C2", 66.28, 68.20),                              # 14-7
    pres("P05", 68.20, 71.96, pzKeys=[[68.2, 104], [70.6, 106], [70.75, 120], [71.96, 122]], trans="flash", behind=kin("ช็อตที่ 2", 70.74)),
    # ---- shot 2: Evans ----
    bl("B10", 71.96, 75.96, "EV", 22.0, trans="glitch", focusX=0.65),   # one-hand catch, close angle
    fit("B11", 75.96, 77.40, "OB", 9.0),                   # Odell Beckham 2014 (นึกว่า Odell Beckham)
    fit("B12", 77.40, 79.40, "FG", 6.0, trans="glitch"),   # Vikings 48-yd FG
    score("C3", 79.40, 81.08),                              # 10-14
    pres("P06", 81.08, 83.00, pz=[104, 112], trans="flash"),
    fit("B13", 83.00, 87.44, "EV", 2.0, trans="glitch"),   # 2nd & goal, Purdy throws to the corner
    bl("B14", 87.44, 90.94, "EB", 27.0, focusX=0.6),       # one-handed catch in the end zone
    bl("B15", 90.94, 93.60, "EB", 18.0, focusX=0.55),      # Evans celebrates + EVANS TOUCHDOWN graphic
    score("C4", 93.60, 95.54),                              # 21-10
    # ---- shot 3: pick-six ----
    pres("P07", 95.54, 100.80, pzKeys=[[95.54, 100], [96.5, 100], [96.65, 116], [99.4, 118], [99.55, 124], [100.8, 126]], trans="flash", behind=kin("ช็อตที่ 3", 96.62)),
    fit("B16", 100.80, 104.84, "JD", 0.0, trans="glitch"),  # sack + Jefferson (หนีออกจากมือ Vikings)
    fit("B17", 104.84, 109.80, "PB", 0.0),                  # Vikings drive starts (กลับมาลงเกมรุก)
    card("P08", 109.80, 113.86, "PS", 0.0, trans="flash"),  # Cousins under centre (หวังจะทำแต้มไล่)
    fit("B18", 113.86, 118.44, "PS", 4.0, trans="glitch"),  # the throw, Brown jumps the route
    fit("B19", 118.44, 123.44, "PS", 8.6),                  # return to the end zone
    mg("PSX", 123.44, 128.74, "PSX", trans="glitch"),       # pick-six explainer
    pres("P09", 128.74, 133.56, pzKeys=[[128.74, 104], [131.5, 106], [131.65, 118], [133.56, 120]], trans="flash"),
    score("C5", 133.56, 137.20),                            # 28-10 before half-time
    fit("B20", 137.20, 139.10, "FN", 0.0, trans="glitch"),  # late game, 35-10
    bl("B21", 139.10, 142.00, "FN", 9.4, focusX=0.68),       # handshakes after the game
    score("C6", 142.00, 144.26),                            # 35-10 final
    bl("B22", 144.26, 147.06, "PR", 1.0, trans="glitch"),  # Purdy, postgame press conference
    pres("P10", 147.06, DUR, pz=[104, 112], trans="flash"),
]
def B(i): return next(x for x in b if x["id"] == i)
for x, y in zip(b, b[1:]):
    assert abs(x["t1"] - y["t0"]) < 1e-6, (x["id"], y["id"])
assert abs(b[-1]["t1"] - DUR) < 1e-6

def cl(text, t0, t1, y, anim="marker", size=96, font="thai", **kw):
    return dict(kind="cl", anim=anim, text=text, t0=t0, t1=t1, y=y, size=size, font=font, x=502, maxW=860, **kw)
TX = [
    dict(kind="neon", text="49ers ชนะขาดลอย", t0=0.05, t1=3.52, y=880, size=130, font="neonB"),
    dict(kind="neon", text="35 ต่อ 10", t0=3.56, t1=5.00, y=880, size=150, font="neonB"),
    cl("49ers vs Vikings", 11.60, 13.34, 1300, anim="track", size=100, font="kw"),
    cl("คู่ที่หลายคนจับตามอง", 13.84, 16.50, 880, anim="marker", size=90),
    cl("เกมรุกสุดหลากหลาย", 35.82, 37.56, 1300, anim="track", size=96),
    cl("เกมรับเหนียวแน่น", 37.60, 39.20, 1300, anim="blur", size=100),
    cl("3 ช็อตเด่นในเกมนี้", 44.08, 46.22, 880, anim="marker", size=90),
    cl("GEORGE KITTLE", 47.16, 48.02, 1250, anim="slam", size=120, font="kw", glow=True),
    dict(kind="label", text="ภาพ: All-Pro Reels / CC BY-SA 2.0", t0=46.30, t1=48.00, y=1440),
    cl("ต้นควอเตอร์ 2", 49.88, 51.00, 1300, anim="track", size=96),
    cl("Brock Purdy", 53.14, 55.30, 1300, anim="track", size=100, font="kw"),
    cl("8 หลา", 60.70, 63.24, 1250, anim="slam", size=190, font="kw", glow=True),
    cl("ทัชดาวน์ที่ 2 ในเกม", 63.40, 66.28, 1300, anim="marker", size=92),
    cl("MIKE EVANS", 72.88, 75.96, 1250, anim="slam", size=130, font="kw", glow=True),
    dict(kind="label", text="Odell Beckham Jr. (2014)", t0=76.00, t1=77.40, y=1300),
    cl("ห่างกันแค่ 4 แต้ม", 81.90, 83.00, 1300, anim="marker", size=96),
    cl("รับบอลมือเดียว", 88.40, 90.94, 1300, anim="slam", size=130, font="kw", glow=True),
    cl("4 หลา", 91.70, 93.60, 1250, anim="slam", size=190, font="kw", glow=True),
    cl("ต้องยอมรับว่าสวยจริง ๆ", 98.74, 100.80, 1300, anim="marker", size=88),
    cl("หนีออกจากมือ Vikings", 101.40, 104.84, 1300, anim="blur", size=96),
    cl("Kirk Cousins", 113.86, 115.70, 1300, anim="track", size=100, font="kw"),
    cl("JI'AYIR BROWN", 115.80, 118.44, 1250, anim="slam", size=120, font="kw", glow=True),
    cl("18 หลา", 121.86, 123.44, 1250, anim="slam", size=190, font="kw", glow=True),
    cl("เคยห่างกันแค่ 4 แต้ม", 131.60, 133.56, 1300, anim="marker", size=90),
    cl("3 TOUCHDOWN", 145.70, 147.06, 1250, anim="slam", size=130, font="kw", glow=True),
    cl("ช็อตไหนตราตรึงใจ?", 148.40, 150.60, 1300, anim="marker", size=90),
    dict(kind="label", text="คอมเมนต์คุยกันหน่อยนะ", t0=150.70, t1=DUR, y=1330),
]
for i, x in enumerate(TX):
    x["id"] = f"K{i + 1:02d}"
    assert SAFE["y0"] <= x["y"] <= SAFE["y1"], ("outside safe area", x)

edl = {"root": "", "media": MEDIA, "beats": b, "texts": TX}
(JOB / "scripts/edl_v1.js").write_text("// generated by make_v1_data.py - do not hand-edit\nvar EDL = " +
                                       json.dumps(edl, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
(JOB / "qc").mkdir(exist_ok=True)
json.dump({"beats": b, "media": MEDIA}, open(JOB / "qc/beats_v1.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
md = ["# Vikings vs 49ers v1 beats", ""] + [f"- {x['id']:5s} {x['mode']:5s} {x['t0']:6.2f}-{x['t1']:6.2f} ({x['t1']-x['t0']:.2f}s) {x.get('media', '')} inp {x.get('inp', '')} {'FIT' if x.get('fit') else ''} {x.get('trans', '')}" for x in b]
md += ["", "## Key text (AE)", ""] + [f"- {x['id']} {x['t0']:.2f}-{x['t1']:.2f} {x['kind']}/{x.get('anim', '')} y{x['y']} {x['text']}" for x in TX]
(JOB / "qc/beats_v1.md").write_text("\n".join(md), encoding="utf-8")
print(f"v1 beats {len(b)}: card {sum(x['mode'] == 'card' for x in b)}, pres {sum(x['mode'] == 'pres' for x in b)}, fit {sum(bool(x.get('fit')) for x in b)}, texts {len(TX)}")
