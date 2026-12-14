# Style recipe: game recap (approved on Vikings vs 49ers, 2026-11-23)

Every number below comes from the delivered reel (`assets/example_v49/`). The frame is 1080×1920 at 30 fps. Presenter framing in that job: seated living-room shot, head centre ≈ [540, 720].

## 1. Palette and type
- **Colours:**
  - accent orange `#fd780f`
  - jet `#343434`: text on orange, plates
  - off-white `#fdfcf8`: type
  - real team colours on score badges and diagrams (Vikings `#4F2683`, 49ers `#AA0000`)
- **Fonts (AE PostScript names):**
  - `kw` = DBHelvethaicaX-83BlkExt: names, numbers, kinetic type
  - `thai` = DBHelvethaicaX-75Bd: sentences
  - `label` = DBHelvethaicaMonX-65Med
  - `neonB` = DBAdmanX-BoldItalic: hook neon
  - Remotion uses the same faces from `public/fonts` (ASCII file names).
- **SAFE box:** x 64–940, y 260–1480. Every text `y` is asserted inside it in the data script.

## 2. Hook (0 → ~5 s): frame-break card run
- **Beats:** 4 `card` beats from t = 0, each 0.9–1.5 s. The top card shows the best plays, each a different subject: stadium/matchup graphic → touchdown celebration → the signature catch (slow-mo) → the defensive play.
- **Presenter:** in the bottom card. The head breaks out of the card (`frameBreak`) and stays in front of the top card.
- **Text:** `neon` at y 880 (the top card's bottom edge), size 130 then 150: first the result ("49ers ชนะขาดลอย"), then the score ("35 ต่อ 10") on the last hook cut.
- **Then:** a flash cut into the presenter full frame.

## 3. Full-frame presenter beats (`pres`)
- **Push-ins:** a staircase, `pzKeys` = [[t0, 104], [hit − 0.15, 104–106], [hit, 116–120], [t1, 120–126]]. The jump lands on the spoken key word, and `trans: "flash"` comes in on the cut.
- **No marker boxes on these beats** (user, v2). Use only kinetic type and pop-ups.
- **Word behind the head, no asset:**
  - `behind: kin(text, t, size 230–300)` at y = head y − 150, orange, `fitW` 860
  - used for "3 ช็อตเด็ด" and the score "10–14" (white, size 260)
- **Pop-up asset** (real cutout rising from behind the presenter):
  - `behind: [word, img]`, in that order, so the asset draws above the word. The presenter matte still goes in front of both.
  - **Word:** at the top of the frame, y 300, size ≤ 210 ("SUPER BOWL", "ช็อตที่ 2", "JEFFERSON").
  - **Asset:**
    - `pop(img, t, x, y = 400 + h/2, h, rot ±3–5, rise 460–620, glow 26, fade 0.2–0.45)`, so the top sits just under the word, at y ≈ 400
    - the lower part sits behind the head and shoulders, with x inside the body (360–740)
    - cropped cutouts need `fadeBottom`
    - sizes used: trophy h 1000, players h 720–900
  - **Motion:** damped-overshoot rise from y + rise, scale 90 → 100 %, 0.15 s fade-in, orange glow.
  - **User rule v4:** no word may cover the asset's face. An asset floating off to the side above the shoulder reads wrong.
  - **What to pop:**
    - the player on "ช็อตที่ 2/3"
    - the trophy on "Super Bowl"
    - the player the presenter reacts to ("Jefferson ดีใจ")
    - text-only when the line is a title ("3 ช็อตเด็ด")
- **Kinetic punchline:** `kl()` lines, kind `kinetic`, font kw, x 540.
  - First line: white, size 110–130, y 1240.
  - Second line: orange, size 150–180, y 1385, starting ~0.7 s later, on the key word.
  - Examples: "ห่างกัน แค่ / 4 แต้ม", "ต้องยอมรับว่า / สวยจริง ๆ", "ดีใจ กระโดดโลดเต้น / ลูกพี่ใหญ่กลับมาแล้ว", "ช็อตไหน / ตราตรึงใจ?" (CTA).

## 4. Game footage (`bleed` / `fit`)
- **Full bleed:** zoom (112 → 100), `focusX` on the subject.
- **Fit:** zoom (108 → 113): blurred cover behind a width-fitted frame.
- **Audit every bleed beat** with `audit_fit.py` (reel crop next to the full source). These go to `fit`:
  - wide all-22 plays
  - broadcast graphics (matchup, TD graphic)
  - two-player action
  - stills
  Close single-player shots stay full bleed. When in doubt, the user prefers the whole frame.
- **"Detail" means full frame** (user, v2): a matchup graphic in a small top card read as unclear.
- **Story passages** (a player returns, the previous game, the QB struggling) are **full-frame real B-roll**, not a depth/parallax MG. The user replaced a depth MG with 8 B-roll shots in v2.
- **Real people only in real footage or photos.** Wikimedia stills get a credit `label` at y 1440. People the script doesn't name get a source tag only, e.g. "ภาพ: Vikings vs Bills (Week 9)".
- **Beat length:** 1.3–5 s, cut on phrase starts. `glitch` on B-roll-to-B-roll story cuts, `flash` into presenter, cards and stills.

## 5. Key lines on footage and cards (AE `cl` texts)
About one line per 5 s, script wording only. All lines use x 502, maxW 860, y 1250–1300.

| anim | font | size | for | examples |
|---|---|---|---|---|
| `slam` + glow | kw | 120–190 | names, yardage | "MIKE EVANS", "8 หลา", "18 หลา", "3 TOUCHDOWN" |
| `track` | kw / thai | 96–120 | Latin names, context | "Brock Purdy", "Kirk Cousins", "ต้นควอเตอร์ 2" |
| `blur` | thai | 96–100 | mood | "เกมรับเหนียวแน่น", "หนีออกจากมือ Vikings" |
| `marker` | thai | 88–96 | one key sentence | "ทัชดาวน์ที่ 2 ในเกม" |

- `marker` goes only on B-roll and cards, never on full-frame presenter beats.
- `label` pills are used for credits and source tags (y 1440).

## 6. Score card (`card` beats + Remotion `Score`)
- **Placement:** one card after every scoring play, plus the half-time and final scores. Each card lasts 1.7–3.6 s.
- **Frame-break layout:**
  - presenter card below: `pcard` {w 980, h 551, x 540, y 1426, r 34}
  - top card: `card` {w 980, h 840, x 540, y 560, r 34}
  - background: `CFG.bg` = Remotion `BgGrid` (dark grid + orange floor glow)
- **Render:** `Score` renders once for the full reel length on **programme time**, so every score card beat uses in-point = t0, zoom 100, grade none, noShade (the `score()` helper).
- **Inside the card:**
  - "SCORE" kicker
  - team badges in team colours
  - digits roll up (0.45 s, back-ease), and the changed side glows orange for ~1.5 s
  - a score that changed before the card opened shows already settled
  - a pill label with the presenter's words
- **`CARDS` in `recap.tsx`** must equal the card beats' t0 list, because the card pop-in animation keys on it.

## 7. Play-explainer MG (`mg` beat, Remotion `PickSix`)
- **When:** one per reel, on the play the presenter defines ("แล้วจังหวะนี้เรียกว่า…"). About 5.3 s.
- **Build order, keyed to word times:**
  1. grid background, then a print of the real broadcast moment (tilted photo card, source tag)
  2. the field diagram draws in (end zone in orange gradient, yard lines)
  3. the QB dot (team colour) and a dashed pass arc
  4. the term slams at the top ("PICK SIX", glow)
  5. an orange X pops on the catch point, with marker "สกัดบอล"
  6. the orange return line + ball run to the end zone, with the yardage label
  7. the end zone flashes, with the line "แล้ววิ่งกลับไปทำ TOUCHDOWN"
- **Other plays** (sack, fumble return, 4th-down stop): keep the field + dot + path grammar.

## 8. Ending
- After the final score card: the postgame press conference B-roll + a slam stat ("3 TOUCHDOWN").
- Then the presenter full frame with the two-line CTA kinetic and a small label "คอมเมนต์คุยกันหน่อยนะ".

## 9. Review rules collected from the user (V49 v1 → v4)
1. v2: frames 16–34 of the depth MG → full-frame B-roll. No markers on full presenter beats: kinetic + pop-ups instead. The matchup graphic goes full frame.
2. v3: "เกมก่อนหน้านี้" = the actual previous game's misses (Wentz incompletions, his head down on the sideline). Title beats are text only (the football pop-up was removed). The player's reaction line became a presenter beat with his PNG rising from behind.
3. v4: text must not cover the pop-up's face. Word at the top, asset under it, asset drawn above the word.
4. v4 picture approved, then sound approved; exported and delivered as is.
