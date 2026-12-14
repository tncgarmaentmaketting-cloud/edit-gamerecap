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
