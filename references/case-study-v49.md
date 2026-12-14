# Case study: Vikings vs 49ers "3 ช็อตเด็ด" (approved 2026-11-23)

**Raw:** Thai presenter in a living room (Patriots jersey, seated, head ≈ [540, 720]), 153.48 s, recapping 49ers 35–10 Vikings (Week 11, Mexico City). The data in `assets/example_v49/scripts/` is the **final v4**: `make_v4_data.py` exec's v3 → v2 → v1. Stills are in `assets/example_v49/stills/`.

## Final timeline (v4)
| Time | Beat | Content |
|---|---|---|
| 0–5.02 | H1–H4 card | **Hook card run:** stadium + matchup graphic, Kittle TD, Evans one-hander, Brown pick-six. Neon "49ers ชนะขาดลอย" → "35 ต่อ 10" at y 880 |
| 5.02–9.20 | P01 pres | "3 ช็อตเด็ด" behind the head (text only) |
| 9.20–13.34 | B01 fit, B02 | stadium at night, 49ers walkout + "49ers vs Vikings" (track) |
| 13.34–16.56 | B02b fit | SNF matchup graphic full frame + "คู่ที่หลายคนจับตามอง" |
| 16.56–24.66 | V1–V4 | **Cousins returns (B-roll):** Vikings TD graphic, Cousins-era plays, Week 10 close-up, after the win. Key lines "QB จอมเก๋า", "KIRK COUSINS", "หลายคนมีความหวังขึ้น" |
| 24.66–29.34 | V5, V5b fit, V6 | **"เกมก่อนหน้านี้":** the previous game's misses (4th-down break-up, incomplete, QB's head down). Slam "ปาทิ้งปาขว้าง", source tag only |
| 29.34–31.60 | V7 fit | Cousins + Jefferson photo (Wikimedia, credited) |
| 31.60–34.12 | P02j pres | Jefferson PNG rises from behind, "JEFFERSON" at the top, kinetic "ดีใจ กระโดดโลดเต้น / ลูกพี่ใหญ่กลับมาแล้ว" |
| 34.12–39.20 | B03 fit, B04 | 49ers offence / defence + track/blur lines |
| 39.20–42.40 | P03 pres | Lombardi Trophy rises, "SUPER BOWL" at the top, credit label |
| 42.40–46.22 | P04 card | 49ers drive + marker "3 ช็อตเด่นในเกมนี้" |
| 46.22–68.20 | B05–B09, C1, C2 | **Shot 1, Kittle:** photo + slam name, 2nd & 4, score 7–7, the play, "8 หลา", replay, score 14–7 |
| 68.20–71.96 | P05 pres | Evans rises, "ช็อตที่ 2" |
| 71.96–95.54 | B10–B15, C3, C4, P06 | **Shot 2, Evans:** one-hand catch, Odell Beckham 2014 (label), Vikings FG, score 10–14, presenter "10–14" behind the head + kinetic "ห่างกัน แค่ / 4 แต้ม", the play, "รับบอลมือเดียว", "4 หลา", score 21–10 |
| 95.54–100.80 | P07 pres | Brown rises, "ช็อตที่ 3", kinetic "ต้องยอมรับว่า / สวยจริง ๆ" |
| 100.80–123.44 | B16–B19, P08 card | **Shot 3:** sack + Jefferson, Vikings drive, Cousins under centre (card), the throw, "JI'AYIR BROWN", the return, "18 หลา" |
| 123.44–128.74 | PSX mg | **PickSix explainer** (Remotion) |
| 128.74–133.56 | P09 pres | "10–14" behind the head + kinetic "เคยห่างกัน แค่ / 4 แต้ม" |
| 133.56–147.06 | C5, B20, B21, C6, B22 | score 28–10 (ก่อนพักครึ่ง), end of game, handshakes, final 35–10, Purdy press conference + "3 TOUCHDOWN" |
| 147.06–153.48 | P10 pres | CTA kinetic "ช็อตไหน / ตราตรึงใจ?" + label |

**Totals:** 52 beats, 194 AE layers, 0 expression errors.

## Assets
- **B-roll:** broll-agent package (NFL / 49ers / NBC highlights) plus 6 yt-dlp section downloads (Week 10 Cousins game, Week 9 Vikings vs Bills misses), each with the user's OK.
- **Wikimedia photos:** Kittle, Cousins + Jefferson, Lombardi Trophy; credited on screen.
- **Cutouts:** birefnet-general from broadcast frames (Evans, Brown, Jefferson) and the trophy photo. A helmet of another team touching Jefferson was painted out.
- **Remotion:** `Score` (980×840, full length), `PickSix` (5.3 s) and `BgGrid` (full length).

## Rounds
- **v1:** depth MG for the Cousins story; markers on presenter beats.
- **v2:** B-roll replaced the depth MG; kinetic type + pop-ups replaced the markers; matchup full frame.
- **v3:** the previous game's misses; "3 ช็อตเด็ด" text only; Jefferson pop-up beat.
- **v4:** pop-up layout, word at the top and asset under it, no face covered. Approved.
- **Sound:** 90 SFX + 5 crowd beds, "Limitless", read-back 96/96. Approved, then exported by request.
