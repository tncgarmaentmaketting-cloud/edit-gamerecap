"""Vikings vs 49ers v4 sound plan (edit-gamerecap sound template; library only).
Programme time = MAIN_V49_9x16 of project/V49_v4.aep. Outputs cue_sheet.csv, placement_plan.json, asset_manifest.csv;
--mix writes an offline QC mix for loudness checks only (not for the user)."""
import csv, json, os, re, subprocess, sys
import numpy as np

JOB = os.path.dirname(os.path.abspath(__file__))
LIB = r"E:\Ai editing\Epidemic Sound\Library"
VOICE = r"E:/Ai editing/editing/viking vs 49ers/raw.mp4"
FPS = 30.0
SR = 48000

# key: (library file, transient offset in file [onset or env peak], default dB, default trim length or None)
S = {
    "PUNCH":   ("01_Impacts_Hits/ES_237932_Fight, Impact, Punch, Fist, Fat, Short, Only Impact.mp3", 0.0, -8, 0.47),
    "BOOM":    ("01_Impacts_Hits/ES_171607_Designed, Boom, Low Hit.mp3", 0.047, -10, 2.2),
    "RISER":   ("01_Impacts_Hits/ES_190288_Designed, Impact, Cinematic, Riser, Fast, Big Hit, Bomb.mp3", 0.964, -8, 2.6),
    "THUD":    ("01_Impacts_Hits/ES_207714_Designed, Impact, Glitch Impact, Thud 01.mp3", 0.033, -10, None),
    "STAMP":   ("02_Stamps/ES_240841_Office Supplies, Rubber Stamp, Document 01.mp3", 0.015, -6, None),
    "RIP":     ("03_Transitions_Whoosh_Rip/ES_208879_Paper, Rip, Paper Bag, Tear 02.mp3", 0.281, -8, None),
    "AIRW":    ("03_Transitions_Whoosh_Rip/ES_208798_Swooshes, Whoosh, Air, Soft Deep Wavey.mp3", 0.5, -18, 2.4),
    "GLASS":   ("04_UI_Clicks_Pops/ES_259436_User Interface, Click, Pops, Glass, UI, Pops.mp3", 0.0, -14, None),
    "CONFIRM": ("04_UI_Clicks_Pops/ES_259624_User Interface, Click, UI Buttons, Confirm, Menu.mp3", 0.0, -4, None),
    "SELECT":  ("04_UI_Clicks_Pops/ES_259703_User Interface, Click, UI Buttons, Simple, Select.mp3", 0.0, -4, None),
    "SLIDE":   ("05_Paper_Foley/ES_171000_Paper, Friction, Sheet, Laminated, Slide On Wooden Table.mp3", 0.232, -16, None),
    "PIN":     ("05_Paper_Foley/ES_181853_Objects, Misc, Pin, Needle, Drop On Table 01.mp3", 0.01, -24, None),
    "DROP":    ("05_Paper_Foley/ES_190730_Paper, Impact, Letter, Drop On Table 02.mp3", 0.161, -12, None),
    "TAPE":    ("05_Paper_Foley/ES_225919_Sticky Tape, Rip 02.mp3", 0.122, -16, None),
    "TYPE":    ("06_Writing_Typing/ES_176854_Communications, Typewriter, Typewriter, Vintage, Tippo, Keys, Buttons 10.mp3", 0.047, -14, 0.13),
    "MARKER":  ("06_Writing_Typing/ES_207514_Marker Pen, Scribble On Empty Cardboard Box 02.mp3", 0.005, -14, None),
    "CHIME":   ("09_Stings/ES_251983_Musical, Chime, Twinkle, Wood, Positive, Short 02.mp3", 0.001, -18, None),
    "AIR":     ("03_Transitions_Whoosh_Rip/ES_259558_Swooshes, Whoosh, Designed, Generic, Air.mp3", 0.307, -14, None),
    "CROWD":   ("12_Ambience_Beds/ES_168037_Crowds, Sport, Stadium Crowd, Stadium Crowd Walla.mp3", 0.0, -14, None),
    "ELEC":    ("07_Electric_Glitch/ES_230320_Electricity, Buzz & Hum, Electric Stutters.mp3", 0.001, -18, 0.45),
    "MUSIC":   ("10_Music_Documentary/ES_101367_Straight Fuego - Matt Large.mp3", 0.0, -25, None),
    "ARENA":   ("12_Ambience_Beds/ES_167669_Crowds, Sport, Arena Crowds, Distant Cheerleaders 01.mp3", 0.0, -14, None),
    "DRIBBLE": ("08_Sports_Whistles/ES_223116_Sports, Court, Basketball, Indoor, Ball Dribbling, Combinations, No Feet, Slow.mp3", 0.061, -6, None),
    "SQUEAK":  ("08_Sports_Whistles/ES_214737_Sports, Court, Gym, Shoe Squeaks.mp3", 0.0, -4, None),
    "ROOM":    ("12_Ambience_Beds/ES_201632_Ambience, Room Tone, Empty Office, Deep, Quiet.mp3", 0.0, 4, None),
    "SHUT1":   ("14_Camera_Shutter/ES_153091_Communications, Camera, KMZ Zenit 12XP Camera, Shutter 01.mp3", 0.193, -8, None),
    "SHUT2":   ("14_Camera_Shutter/ES_190229_Communications, Camera, Digital Camera, Canon EOS 5D, Shutter.mp3", 0.387, -8, None),
    "WBIG":    ("03_Transitions_Whoosh_Rip/ES_177404_Swooshes, Whoosh, Big, Cinematic.mp3", 0.626, -13, None),
    "WBIG2":   ("03_Transitions_Whoosh_Rip/ES_198890_Swooshes, Whoosh, Cinematic, Big 02.mp3", 0.774, -14, 2.5),
    "WAIRY":   ("03_Transitions_Whoosh_Rip/ES_218094_Swooshes, Whoosh, Classic, Airy, Cinematic.mp3", 1.223, -14, None),
    "WDEEP":   ("03_Transitions_Whoosh_Rip/ES_239146_Swooshes, Swish, Deep, Short, Roll Fast.mp3", 0.209, -12, None),
    "SWA":     ("03_Transitions_Whoosh_Rip/ES_155064_Swooshes, Swish, Swoosh, Short, Fast, Multiple 02.mp3", 0.10, -13, 0.3),
    "SWB":     ("03_Transitions_Whoosh_Rip/ES_155064_Swooshes, Swish, Swoosh, Short, Fast, Multiple 02.mp3", 0.07, -13, 0.3),
    "SWC":     ("03_Transitions_Whoosh_Rip/ES_155064_Swooshes, Swish, Swoosh, Short, Fast, Multiple 02.mp3", 0.07, -13, 0.3),
    "SWD":     ("03_Transitions_Whoosh_Rip/ES_155064_Swooshes, Swish, Swoosh, Short, Fast, Multiple 02.mp3", 0.06, -13, 0.3),
    "DBL1":    ("03_Transitions_Whoosh_Rip/ES_161352_Swooshes, Whoosh, Double, Clean, Smooth, Variations, Short, Fast 01.mp3", 0.66, -14, 0.9),
    "DBL2":    ("03_Transitions_Whoosh_Rip/ES_161352_Swooshes, Whoosh, Double, Clean, Smooth, Variations, Short, Fast 01.mp3", 0.62, -14, 0.9),
    "SUCK1":   ("01_Impacts_Hits/ES_259781_Designed, Riser, Suckback, Reverse Transition, Build Up Effect, Short, Fast.mp3", 0.36, -13, 0.55),
    "SUCK2":   ("01_Impacts_Hits/ES_259781_Designed, Riser, Suckback, Reverse Transition, Build Up Effect, Short, Fast.mp3", 0.47, -13, 0.55),
    "RCLEAN":  ("01_Impacts_Hits/ES_174066_Designed, Riser, Transition, Fast, Short, Clean 01.mp3", 1.94, -12, 2.15),
    "RDRAM":   ("01_Impacts_Hits/ES_210010_Designed, Riser, Short Riser, Dramatic.mp3", 1.084, -13, 1.7),
    "RSUSP":   ("01_Impacts_Hits/ES_260364_Designed, Riser, Short, Fast, Build Up, Suspenseful.mp3", 1.21, -15, 1.3),
    "IMPACT18":("01_Impacts_Hits/ES_223593_Designed, Stinger, Trailer, Impact 18.mp3", 0.921, -12, 3.0),
    "DRUMHIT": ("01_Impacts_Hits/ES_229934_Designed, Stinger, Drum Impact, Trailer Hit.mp3", 0.217, -12, 2.5),
    "SWIPE1":  ("04_UI_Clicks_Pops/ES_196460_User Interface, Motion, Swipe 01.mp3", 0.029, -12, None),
    "SWIPE6":  ("04_UI_Clicks_Pops/ES_169436_User Interface, Motion, Swipe 06.mp3", 0.076, -12, None),
    "SWIPE8":  ("04_UI_Clicks_Pops/ES_209854_User Interface, Motion, Swipe 08.mp3", 0.058, -12, None),
    "TAPH":    ("04_UI_Clicks_Pops/ES_259441_User Interface, Alert, Notifications, Notification, Tap, Hollow.mp3", 0.0, -8, None),
    "ACCEPT":  ("04_UI_Clicks_Pops/ES_272505_User Interface, Click, Accept, Select, Digital, Short, Synthetic.mp3", 0.008, -8, None),
    "POSN":    ("04_UI_Clicks_Pops/ES_184688_User Interface, Click, Digital, Video Game, Select, Positive, Notification 05.mp3", 0.003, -10, None),
    "TICK":    ("11_Props_Mechanical/ES_177809_Clocks, Tick, Stopwatch, Swiss 01.mp3", 0.0, -14, None),
    "PROJ":    ("11_Props_Mechanical/ES_221243_Communications, Audio Visual, Analog Film, Movie Projector, Loop.mp3", 0.0, -22, None),
}
# AIRW is a multi-whoosh file: use the swell starting at 10.6 s (peak ~0.5 s after the in point)
SRC_IN = {"AIRW": 10.6, "SWA": 0.0, "SWB": 0.85, "SWC": 1.65, "SWD": 2.48, "DBL1": 0.05, "DBL2": 2.15,
          "SUCK1": 0.40, "SUCK2": 2.70, "RCLEAN": 2.20, "RSUSP": 1.30}

# category -> track pool (A-track numbers); first free track in the pool wins
POOL = {"PUNCH": [5, 6], "BOOM": [5, 6], "RISER": [6, 5], "THUD": [5, 6], "STAMP": [5, 6],
        "RIP": [7, 8], "CONFIRM": [7, 8], "SELECT": [7, 8], "AIRW": [8, 7], "AIR": [8, 7],
        "DROP": [9, 10], "SLIDE": [10, 9], "TAPE": [10, 9], "MARKER": [10, 12],
        "ROOM": [11], "CROWD": [12], "ARENA": [11], "DRIBBLE": [13, 14], "SQUEAK": [11], "PIN": [13, 14], "GLASS": [14, 13], "TYPE": [15, 14], "CHIME": [16], "ELEC": [13, 14], "TICK": [13, 14], "PROJ": [12], "SHUT1": [16, 15], "SHUT2": [16, 15], "WBIG": [8, 7], "WBIG2": [8, 7], "WAIRY": [8, 7],
        "WDEEP": [8, 7], "SWA": [8, 7], "SWB": [8, 7], "SWC": [8, 7], "SWD": [8, 7], "DBL1": [8, 7], "DBL2": [8, 7], "SUCK1": [6, 5],
        "SUCK2": [6, 5], "RCLEAN": [6, 5], "RDRAM": [6, 5], "RSUSP": [6, 5], "IMPACT18": [5, 6], "DRUMHIT": [5, 6],
        "SWIPE1": [9, 10], "SWIPE6": [9, 10], "SWIPE8": [9, 10], "TAPH": [7, 8], "ACCEPT": [7, 8], "POSN": [7, 8]}

# (cue id, hit time, sound, visual event, x position for pan or None, level override or None, trim override or None)
C = []
def cue(t, snd, ev, x=None, db=None, dur=None):
    C.append({"t": round(t, 3), "snd": snd, "event": ev, "x": x, "db": db, "dur": dur})

# Vikings vs 49ers v4 sound (edit-gamerecap sound recipe, references/sound.md):
# Remotion MG (PickSix explainer, Score card pop / digit rolls) = UI sounds only (clicks, pops, swipes, alerts).
# Everything else (AE glitch/hard cuts, frame-break cards sliding in, key text slams/tracks/markers, kinetic text,
# pop-ups rising from behind the presenter) = whoosh / swoosh / swish / riser; camera shutter on light flashes.
# No impacts, stamps, typing or foley. Crowd beds only under the live game-footage runs.
# Programme time = MAIN_V49_9x16 of project/V49_v4.aep (qc/beats_v4.json + scripts/edl_v4.js + remotion/src/v49.tsx).

# extra slices of the multi-variation library files (in-point, transient offset after the in-point)
S["FLYBY"] = ("03_Transitions_Whoosh_Rip/ES_228125_Swooshes, Swish, Short, Bright, Fast, Flyby.mp3", 0.386, -13, None)
S["REVW"] = ("03_Transitions_Whoosh_Rip/ES_203939_Swooshes, Whoosh, Short, Deep Reversed, Dry.mp3", 0.431, -13, None)
S["BLOCK"] = ("04_UI_Clicks_Pops/ES_259657_User Interface, Alert, Warnings, Alert, Blocked.mp3", 0.0, -12, None)
_AW = "03_Transitions_Whoosh_Rip/ES_208798_Swooshes, Whoosh, Air, Soft Deep Wavey.mp3"
S["AIRW2"] = (_AW, 0.4, -18, 2.2)     # swell 13.2-15.9 (peak ~13.6)
S["AIRW3"] = (_AW, 1.2, -18, 2.8)     # swell 16.0-19.5 (peak ~17.2), slow rise
S["AIRW4"] = (_AW, 1.4, -17, 3.2)     # swell 4.8-9.4 (peak ~6.2), slow rise (whoosh-up)
_DB = "03_Transitions_Whoosh_Rip/ES_161352_Swooshes, Whoosh, Double, Clean, Smooth, Variations, Short, Fast 01.mp3"
S["DBL3"] = (_DB, 0.40, -14, 1.0)     # 3rd variation 4.25-5.3
_SK = "01_Impacts_Hits/ES_259781_Designed, Riser, Suckback, Reverse Transition, Build Up Effect, Short, Fast.mp3"
S["SUCK3"] = (_SK, 0.42, -13, 0.6)    # 3rd of 5 (peak ~5.4)
S["SUCK4"] = (_SK, 0.40, -13, 0.6)    # 4th (peak ~7.7)
S["SUCK5"] = (_SK, 0.45, -13, 0.6)    # 5th (peak ~9.9)
SRC_IN.update({"AIRW2": 13.2, "AIRW3": 16.0, "AIRW4": 4.8, "DBL3": 4.25, "SUCK3": 5.0, "SUCK4": 7.3, "SUCK5": 9.45})
POOL.update({"FLYBY": [8, 7], "REVW": [6, 5], "BLOCK": [7, 8], "AIRW2": [8, 7], "AIRW3": [6, 5], "AIRW4": [6, 5],
             "DBL3": [8, 7], "SUCK3": [6, 5], "SUCK4": [6, 5], "SUCK5": [6, 5]})

# ---- hook 0-5.02: frame-break presenter card run (stadium + matchup graphic, Kittle TD, Evans one-hander, Brown pick-six)
cue(0.00, "WBIG", "hook open: card run, stadium + matchup graphic; neon '49ers ชนะขาดลอย'", None, -13)
cue(1.36, "SWA", "top card: Kittle touchdown", None, -13)
cue(2.24, "FLYBY", "top card: Evans one-hander", None, -13)
cue(3.56, "SWB", "top card: Brown pick-six + neon '35 ต่อ 10'", None, -13)
# ---- intro
cue(5.02, "SHUT1", "light flash: presenter", None, -7)
cue(6.42, "WBIG2", "behind-head '3 ช็อตเด็ด'", None, -15, 2.0)
cue(9.20, "SUCK1", "glitch cut: stadium at night (fit)", None, -13)
cue(11.40, "WDEEP", "cut: 49ers walkout + '49ers vs Vikings' tracks in", None, -12)
cue(13.34, "SHUT2", "light flash: SNF matchup graphic full frame", None, -8)
cue(13.84, "AIRW", "'คู่ที่หลายคนจับตามอง' tracks in", None, -18)
# ---- Cousins is back (full-frame B-roll)
cue(16.56, "SUCK2", "glitch cut: Vikings TD graphic", None, -13)
cue(19.02, "DBL1", "cut: Cousins-era plays (Packers game)", None, -14)
cue(19.66, "AIRW2", "'QB จอมเก๋า' tracks in", None, -19)
cue(21.40, "REVW", "cut: Week 10 Cousins close-up + 'KIRK COUSINS' tracks in", None, -12)
cue(22.90, "AIR", "cut: Cousins after the win + 'หลายคนมีความหวังขึ้น' blurs in", None, -15)
cue(24.66, "SUCK3", "glitch cut: previous game (Vikings vs Bills, 4th-down break-up)", None, -13)
cue(26.40, "SWC", "cut: 3rd-down incomplete (fit)", None, -13)
cue(26.90, "WAIRY", "'ปาทิ้งปาขว้าง' slam", None, -17)
cue(28.00, "SWD", "cut: QB drops his head on the sideline", None, -14)
cue(29.34, "SHUT1", "light flash: Cousins + Jefferson photo", None, -8)
cue(31.90, "RCLEAN", "flash to presenter, Jefferson rises from behind the head + 'JEFFERSON' (riser peaks as he lands)", None, -12)
cue(33.02, "DBL2", "kinetic 'ดีใจ กระโดดโลดเต้น / ลูกพี่ใหญ่กลับมาแล้ว' (one hit on the key line)", None, -14)
# ---- 49ers offence / defence, Super Bowl
cue(34.12, "SWA", "glitch cut: 49ers offence", None, -13)
cue(35.82, "AIRW3", "'เกมรุกสุดหลากหลาย' tracks in", None, -19)
cue(37.56, "FLYBY", "cut: 49ers defence + 'เกมรับเหนียวแน่น' blurs in", None, -13)
cue(39.20, "SHUT2", "light flash: presenter", None, -8)
cue(40.90, "RDRAM", "Lombardi Trophy rises from behind the head + 'SUPER BOWL'", None, -13)
cue(42.40, "SWB", "frame-break card slides in: 49ers offence", None, -13)
cue(44.08, "REVW", "marker '3 ช็อตเด่นในเกมนี้'", None, -13)
# ---- shot 1: Kittle
cue(46.22, "SHUT1", "light flash: Kittle photo", None, -8)
cue(47.16, "WBIG", "'GEORGE KITTLE' slam", None, -14)
cue(48.02, "SUCK4", "glitch cut: the Kittle play", None, -13)
cue(49.88, "AIR", "'ต้นควอเตอร์ 2' tracks in", None, -16)
cue(51.00, "SWC", "score card slides in (card 1)", None, -13)
cue(51.30, "CONFIRM", "Remotion score: 7-7 rolls in + 'ต้นควอเตอร์ 2' pops (UI)", None, -5)
cue(53.14, "SWD", "glitch cut: the play + 'Brock Purdy' tracks in", None, -13)
cue(60.70, "WBIG2", "'8 หลา' slam", None, -15, 2.0)
cue(63.30, "DBL3", "cut: replay + marker 'ทัชดาวน์ที่ 2 ในเกม'", None, -14)
cue(66.28, "FLYBY", "score card slides in (card 2)", None, -13)
cue(66.36, "SELECT", "Remotion score card pops in (UI)", None, -6)
cue(67.66, "SWIPE6", "Remotion score: 49ers 7 -> 14 rolls (UI)", None, -12)
# ---- shot 2: Evans
cue(68.20, "SHUT2", "light flash: presenter", None, -8)
cue(71.10, "RSUSP", "Mike Evans rises from behind the head + 'ช็อตที่ 2' (build-up peaks as he lands)", None, -14)
cue(71.96, "SUCK5", "glitch cut: Evans one-hand catch", None, -13)
cue(72.88, "WAIRY", "'MIKE EVANS' slam", None, -17)
cue(75.96, "SWA", "cut: Odell Beckham Jr. 2014", None, -14)
cue(77.40, "SUCK1", "glitch cut: Vikings field goal", None, -13)
cue(79.40, "WDEEP", "score card slides in (card 3)", None, -12)
cue(79.50, "ACCEPT", "Remotion score: Vikings 7 -> 10 rolls + 'ครึ่งแรก' (UI)", None, -8)
cue(81.08, "SHUT1", "light flash: presenter", None, -8)
cue(81.90, "WBIG", "behind-head '10–14'", None, -14)
cue(82.30, "AIR", "kinetic 'ห่างกัน แค่ / 4 แต้ม' (one hit on '4 แต้ม')", None, -16)
cue(83.00, "SUCK2", "glitch cut: the Evans play", None, -13)
cue(87.44, "DBL1", "cut: end-zone angle", None, -14)
cue(88.40, "WBIG2", "'รับบอลมือเดียว' slam", None, -15, 2.0)
cue(90.94, "SWC", "cut: second angle", None, -13)
cue(91.70, "WBIG", "'4 หลา' slam", None, -14)
cue(93.60, "FLYBY", "score card slides in (card 4)", None, -13)
cue(93.76, "TAPH", "Remotion score: 49ers 14 -> 21 rolls (UI)", None, -8)
# ---- shot 3: Ji'Ayir Brown pick-six
cue(95.54, "SHUT2", "light flash: presenter", None, -8)
cue(97.05, "AIRW4", "Ji'Ayir Brown rises from behind the head + 'ช็อตที่ 3' (slow whoosh-up)", None, -16)
cue(99.86, "DBL2", "kinetic 'ต้องยอมรับว่า / สวยจริง ๆ' + punch-in (one hit)", None, -14)
cue(100.80, "SUCK3", "glitch cut: sack + Jefferson", None, -13)
cue(101.40, "AIRW", "'หนีออกจากมือ Vikings' blurs in", None, -18)
cue(104.84, "SWD", "cut: Vikings drive", None, -14)
cue(109.80, "SHUT2", "light flash: frame-break card (Brown)", None, -8)
cue(113.86, "SUCK4", "glitch cut: Cousins throw + 'Kirk Cousins' tracks in", None, -13)
cue(115.80, "WBIG2", "'JI'AYIR BROWN' slam", None, -15, 2.0)
cue(118.44, "DBL3", "cut: Brown's return", None, -14)
cue(121.86, "WAIRY", "'18 หลา' slam", None, -17)
# ---- PickSix explainer (Remotion): UI only
cue(123.44, "SWIPE1", "glitch into the PickSix MG (UI)", None, -11)
cue(124.40, "SWIPE6", "the pass arc draws to the catch point (UI)", None, -12)
cue(125.32, "CONFIRM", "'PICK SIX' slams (UI)", None, -4)
cue(126.44, "BLOCK", "X on the interception + marker 'สกัดบอล' (UI alert)", None, -11)
cue(127.20, "SWIPE8", "return run to the end zone + '18 หลา' (UI)", None, -11)
cue(127.92, "POSN", "end zone flashes: TOUCHDOWN (UI)", None, -10)
# ---- 'it was only 4 points' -> final score
cue(128.74, "SHUT1", "light flash: presenter", None, -8)
cue(131.60, "REVW", "behind-head '10–14' + kinetic 'เคยห่างกัน แค่'", None, -13)
cue(132.40, "AIR", "kinetic '4 แต้ม' (one hit per group)", None, -16)
cue(133.56, "SWA", "score card slides in (card 5)", None, -13)
cue(133.64, "SELECT", "Remotion score card pops in (UI)", None, -6)
cue(135.40, "SWIPE8", "Remotion score: 49ers 21 -> 28 rolls + 'ก่อนพักครึ่ง' (UI)", None, -11)
cue(137.20, "SUCK5", "glitch cut: end of the game", None, -13)
cue(139.10, "SWB", "cut: 49ers celebrate", None, -13)
cue(142.00, "DBL1", "score card slides in (card 6)", None, -14)
cue(142.36, "GLASS", "Remotion score: final 35-10 rolls + 'สกอร์สุดท้าย' (UI)", None, -12)
cue(144.26, "SUCK1", "glitch cut: Purdy press conference", None, -13)
cue(145.70, "WAIRY", "'3 TOUCHDOWN' slam (closing accent)", None, -15)
cue(147.06, "REVW", "light flash: presenter CTA", None, -12)
cue(149.30, "DBL2", "kinetic 'ช็อตไหน / ตราตรึงใจ?' (one hit)", None, -14)

# beds: crowd only under the live game-footage runs (none under the Remotion MG scenes or the presenter)
BEDS = [(0.0, 5.02, 20.0, "CROWD", -21), (53.14, 66.28, 30.0, "CROWD", -21), (83.0, 93.6, 5.0, "ARENA", -20),
        (113.86, 123.44, 2.0, "CROWD", -21), (137.2, 142.0, 18.0, "ARENA", -19)]
BED_EVENT = ["stadium crowd under the hook card run", "stadium crowd under the Kittle touchdown play + replay",
             "arena crowd under the Evans one-hand catch run", "stadium crowd under the Cousins throw / Brown pick-six",
             "arena cheers under the end of the game"]

# Music: "Limitless" (LONELY.ROBOT, alternative hip hop / alt rock, epic, high energy, 140 BPM, 155.96 s).
# In 0.38 so the kick (file 1.74) lands on the 2nd hook cut (1.36), the drop after the quiet break (file 125.18) lands at
# 124.80 inside the PickSix MG, and the track's final hit (file 151.5-152.2) decays out at ~152.4-153 under the CTA,
# on the reel end (153.48). Level as AND1 round 1 (-29 before the voice offset).
MUSIC_FILE = "10_Music_Documentary/ES_253661_Limitless - LONELY.ROBOT.mp3"
MUSIC_PICK = [(0.0, 153.48, 0.38, -29, 0.05, 0.8)]

# variety check: the same sound key never twice within 4 s; report usage
_last = {}
for _c in sorted(C, key=lambda c: c["t"]):
    if _c["snd"] in _last and _c["t"] - _last[_c["snd"]] < 4.0:
        print("REPEAT <4s:", _c["snd"], _last[_c["snd"]], "->", _c["t"])
    _last[_c["snd"]] = _c["t"]


def snap(t):
    return round(t * FPS) / FPS


def build():
    busy = {}
    plan = []
    for i, c in enumerate(sorted(C, key=lambda c: c["t"]), 1):
        f, off, db, trim = S[c["snd"]]
        src_in = SRC_IN.get(c["snd"], 0.0)
        dur = c["dur"] or trim or None
        if dur is None:
            dur = idx_len[f] - src_in
        at = snap(max(0.0, c["t"] - off))
        end = at + dur
        trk = None
        for tk in POOL[c["snd"]]:
            if busy.get(tk, -1) <= at + 1e-6:
                trk = tk
                break
        if trk is None:
            for tk in range(5, 17):
                if tk != 11 and busy.get(tk, -1) <= at + 1e-6:
                    trk = tk
                    break
        busy[trk] = end
        plan.append({"cue_id": "SFX%03d" % i, "t": c["t"], "snd": c["snd"], "file": os.path.join(LIB, f), "track": trk,
                     "at": at, "in": src_in, "out": round(src_in + dur, 3), "db": c["db"] if c["db"] is not None else db,
                     "x": c["x"], "event": c["event"], "fade_in": 0.005, "fade_out": 0.015 if dur < 1 else 0.08})
    for j, (a, b, so, snd, db) in enumerate(BEDS, 1):
        plan.append({"cue_id": "BED%02d" % j, "t": a, "snd": snd, "file": os.path.join(LIB, S[snd][0]), "track": POOL[snd][0],
                     "at": snap(a), "in": so, "out": so + (snap(b) - snap(a)), "db": db, "x": None,
                     "event": BED_EVENT[j - 1],
                     "fade_in": 0.03 if a == 0 else 0.08, "fade_out": 0.35})   # later beds start on a cut
    for k, (a, b, so, db, fi, fo) in enumerate(MUSIC_PICK, 1):
        plan.append({"cue_id": "MUS%02d" % k, "t": a, "snd": "MUSIC", "file": os.path.join(LIB, MUSIC_FILE), "track": 3,
                     "at": snap(a), "in": round(so, 4), "out": round(so + snap(b) - snap(a), 4), "db": db, "x": None,
                     "event": "music bed 'Limitless' (LONELY.ROBOT) part %d" % k, "fade_in": fi, "fade_out": fo})
    return plan


def tc(t):
    f = int(round(t * FPS))
    return "%02d:%02d:%02d:%02d" % (f // 108000, f // 1800 % 60, f // 30 % 60, f % 30)


idx = json.load(open(os.path.join(LIB, "sfx_index.json"), encoding="utf8"))
idx_len = {s["file"]: s["length_s"] for s in idx["sounds"]}
TITLE = {s["file"]: s["title"] for s in idx["sounds"]}
plan = build()
# This raw voice is hot (-7.6 LUFS, TP +0.7) vs the -13.2 LUFS the library levels were approved against:
# lift every non-voice clip by the difference so the balance under the voice stays the approved one.
VOICE_OFFSET_DB = 2.5   # raw voice -10.7 LUFS (TP -2.1 dBTP) vs the approved -13.2 balance
for p_ in plan:
    p_["db"] = round(p_["db"] + VOICE_OFFSET_DB, 2)
json.dump(plan, open(os.path.join(JOB, "placement_plan.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)

with open(os.path.join(JOB, "cue_sheet.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh)
    w.writerow(["cue_id", "timecode", "t", "event", "sound", "library_file", "at", "in", "out", "level_db", "pan_x", "track", "status"])
    for p in plan:
        w.writerow([p["cue_id"], tc(p["t"]), p["t"], p["event"], p["snd"], os.path.basename(p["file"]), p["at"], p["in"], p["out"],
                    p["db"], p["x"] if p["x"] is not None else "", "A%d" % p["track"], "planned"])
with open(os.path.join(JOB, "asset_manifest.csv"), "w", newline="", encoding="utf-8-sig") as fh:
    w = csv.writer(fh)
    w.writerow(["cue_id", "epidemic_title", "asset_id", "category", "local_file", "usage_timecode", "premiere_track", "license_status", "status", "notes"])
    for p in plan:
        rel = os.path.relpath(p["file"], LIB).replace("\\", "/")
        w.writerow([p["cue_id"], TITLE.get(rel, ""), os.path.basename(p["file"]).split("_")[1], rel.split("/")[0], p["file"], tc(p["at"]),
                    "A%d" % p["track"], "user-confirmed", "shortlisted", "library sound (approved on earlier jobs)"])

# overlap self-check
by = {}
for p in plan:
    by.setdefault(p["track"], []).append(p)
for tk, ps in by.items():
    ps.sort(key=lambda p: p["at"])
    for a, b in zip(ps, ps[1:]):
        if a["at"] + (a["out"] - a["in"]) > b["at"] + 1e-6:
            print("OVERLAP A%d %s %s" % (tk, a["cue_id"], b["cue_id"]))
print("cues", len([p for p in plan if p["cue_id"].startswith("SFX")]), "beds", len(BEDS), "tracks", sorted(by))

if "--mix" in sys.argv:
    ff = os.environ["FFMPEG"]
    cache = {}

    def dec(path):
        if path not in cache:
            raw = subprocess.run([ff, "-v", "error", "-i", path, "-map", "0:a:0", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
            info = subprocess.run([ff, "-hide_banner", "-i", path], capture_output=True, text=True, errors="replace").stderr
            cache[path] = (np.frombuffer(raw, np.float32).reshape(-1, 2), " mono" in info or "1 channels" in info)
        return cache[path]

    voice, _ = dec(VOICE)
    n = len(voice)
    sfx = np.zeros((n, 2), np.float32)
    for p in plan:
        a, mono = dec(p["file"])
        seg = a[int(p["in"] * SR):int(p["out"] * SR)].copy()
        g = 10 ** (p["db"] / 20)
        seg *= g
        fi, fo = int(p["fade_in"] * SR), int(p["fade_out"] * SR)
        if fi and len(seg) > fi:
            seg[:fi] *= np.linspace(0, 1, fi)[:, None]
        if fo and len(seg) > fo:
            seg[-fo:] *= np.linspace(1, 0, fo)[:, None]
        if p["x"] is not None and not mono:
            att = 10 ** (-9 * abs(p["x"] - 540) / 540 / 20)
            seg[:, 1 if p["x"] < 540 else 0] *= att
        s0 = int(p["at"] * SR)
        e0 = min(n, s0 + len(seg))
        sfx[s0:e0] += seg[:e0 - s0]
    out = os.path.join(JOB, "qc")
    os.makedirs(out, exist_ok=True)

    def wav(name, x):
        path = os.path.join(out, name)
        subprocess.run([ff, "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s24le", path],
                       input=np.ascontiguousarray(x, np.float32).tobytes())
        return path
    wav("mix_offline.wav", voice + sfx)
    wav("stem_sfx.wav", sfx)
    print("offline mix written to", out)

# usage check (V49): no key more than 5 times in the reel, none twice within 4 s (repeats printed above)
from collections import Counter
_u = Counter(c["snd"] for c in C)
_over = {k: v for k, v in _u.items() if v > 5}
print("distinct sounds", len(_u), "| max uses", max(_u.values()), "| over 5:", _over or "none")
print("usage", dict(sorted(_u.items(), key=lambda kv: -kv[1])))
_files = Counter(S[c["snd"]][0] for c in C)
print("distinct library files", len(_files))
