---
name: edit-gamerecap
description: Edit a talking-head sports game recap (Thai or English, 9:16) into the user's approved game-recap reel in After Effects + Remotion (Vikings vs 49ers "3 ช็อตเด็ด", 2026-11-23) - frame-break card hook with the best plays + neon result, full-frame real game B-roll (fit when the play is lost), presenter beats with two-line kinetic type and real cutouts rising from behind the presenter (no marker boxes), running score card, play-explainer MG on a field diagram, key lines on footage, then sports-hype sound in Premiere. Self-contained engine, Remotion template and full example. Use whenever the user says "edit-gamerecap", "สรุปเกม", "ไฮไลต์เกม", "สรุปผลการแข่งขัน", "ช็อตเด็ด", "การ์ดสกอร์", "อธิบายจังหวะการเล่น", "ของโผล่จากหลังผู้บรรยาย", "สไตล์ V49", or gives a raw recap of a game plus highlights to edit - even without naming the skill. NOT for history/brand explainers (edit-chaserslab), jersey reveals (edit-srelix) or the Oregon B-roll style.
---

# edit-gamerecap: sports game-recap reel

Status 2026-11-23: **approved on one real job**: Vikings vs 49ers "3 ช็อตเด็ด" (35–10), v1 → v4 plus sound, exported and delivered. This skill is standalone: its engine, Remotion template, helpers and example data all live in this folder, so nothing here depends on another style skill.

Talk to the user in Thai. Write code, data and prompts in English. The skill covers the **edit style only**. Who exports and where the file goes is decided per job: a reviewer exports, or the user asks.

## Read first
| When | File |
|---|---|
| Always | `references/style-recipe.md`: the look, with every number (layout, sizes, timings, colours) and the user's review rules |
| Planning beats / data | `references/engine.md` (EDL + CFG schema, helpers, build/QC commands, traps) + `assets/example_v49/scripts/make_v1_data.py` … `make_v4_data.py` |
| The approved timeline, start to end | `references/case-study-v49.md` + `assets/example_v49/stills/` (12 frames from the delivered reel) |
| Score card, play explainer, grid background | `assets/remotion-template/src/recap.tsx` (`Score`, `PickSix`) + `kit.tsx` (`GridBg`, palette, fonts) + `v4.tsx` (`FocusText`, `Tag`, `Marker`, `Grain`) |
| Sound | `references/sound.md` + `assets/example_v49/sound/` (cue list + self-contained plan builder) + `scripts/sound/` |

## The look in one breath
Defaults; the user's notes for a job override them.
- **Hook, ~5 s:** frame-break presenter card at the bottom. The top card cycles 4 of the best plays (stadium/matchup, TD, catch, defensive play). Neon two-part result line at y 880: "<team> ชนะขาดลอย" → "35 ต่อ 10".
- **Presenter, full frame:** staircase punch-ins (`pzKeys`) with a flash cut-in.
  - When the beat has a hero word or asset: the word sits behind the head, or at the top (y 300) when an asset pops up. The real cutout rises from behind the presenter just under the word, its lower part hidden behind the head and shoulders.
  - The punchline is a two-line kinetic slam: white ~120 px at y 1240, orange ~170–180 px at y 1385.
  - **No marker boxes on full-frame presenter beats.**
- **Story: full-frame real game footage.** Audit the crop of every bleed beat: wide plays, broadcast graphics and two-player action go to `fit`, clear single-player close-ups stay full bleed. Key lines only, about one per 5 s: slam for names and yardage, track for Latin names, blur for moods, marker for a key sentence on B-roll or cards.
- **Score card between plays:** a frame-break card beat. The top card is the Remotion `Score` (980×840), rendered once on programme time; digits roll up with an orange glow, and a pill label carries only the presenter's words ("ต้นควอเตอร์ 2", "ก่อนพักครึ่ง", "สกอร์สุดท้าย").
- **One play-explainer MG** for the signature play: field diagram, pass arc, X on the interception, orange return line, end-zone flash, "PICK SIX" slam, a photo print of the real moment.
- **Colours:** CHASERS LAB CI (orange #fd780f accent, jet #343434, off-white #fdfcf8); team colours stay real.
- **Transitions:** `glitch` on B-roll cuts, `flash` into presenter and cards.
- **Ending:** CTA question as two-line kinetic on the presenter ("ช็อตไหน / ตราตรึงใจ?").
- **Sound:** varied whoosh/swish/suckback on cuts, camera shutter on light flashes, a rising whoosh or riser timed so it peaks as each pop-up lands, UI sounds only on Remotion MG, crowd beds only under live game footage, hype hip-hop/rock music with its drop placed inside the play explainer.

## Workflow
Track steps in the task list. Ask only real decisions:
- which plays become the hook, the pop-ups and the explainer MG
- footage downloads (each needs the user's OK)
- music, and any Epidemic downloads

1. **Set up `<job>/`:**
   - copy `scripts/jsx/*` + `scripts/py/*` into `<job>/scripts/`
   - copy `assets/remotion-template` → `<job>/remotion`, then run `npm install`
   - check the DB Helvethaica X / DB Adman X fonts with `font_names.py`
   - start **AfterFX.exe with a project first**: AE 2027 quits after an `AfterFX.com -r` call that launched it
2. **Analyse:**
   - `analyze_source.py`
   - word-level transcript (video-transcriber MCP, large-v3, no hotwords). Re-run skipped stretches in chunks with `transcribe.py --slice`, then `merge_words.py`. Find phrase times with `wt.py` / `words_at.py`.
   - RVM luma matte (`matte_rvm.py --luma`) for the frame break, behind-head words and pop-ups
   - measure the head centre (used for HEADY and the frame break)
3. **Footage:**
   - official game highlights (NFL / team channels) via `yt-dlp ytsearch` metadata first, then `--download-sections` H.264 for only the moments needed (with OK). The broll-agent skill can collect a package.
   - every in-point checked on a dense sheet (`sheet_dense.py --step 0.33`)
   - player cutouts from broadcast frames with rembg `birefnet-general`. Remove other teams' gear and logos that touch the player, and look at each cutout on grey and on dark at full size.
4. **Beat plan** in `make_v1_data.py` (copy the example):
   - beats are contiguous from 0 to the reel end
   - presenter beats carry `behind` (word / `img` pop-up)
   - card beats for the score
   - `mg` beats for Remotion scenes
   - `TX` key lines from the word times, each inside SAFE
5. **Remotion:**
   - set `data.json` `dur`
   - set the `TEAMS` / `EV` / `CARDS` block in `recap.tsx` from the script (only scores and labels the presenter says)
   - adapt `PickSix` geometry to the play
   - check frames with `node stills.mjs <Comp> <sec>…`
   - render `Score`, `BgGrid` and the explainer to **new file names** each round
6. **Build:**
   - `reel_config_vN.js` + `build_vN.jsx`, then run with `run_jsx.ps1 -AfterFX "<AE 2027 AfterFX.com>"`
   - the log must show `expression errors: 0`, `breakout above cards: N` and `saved`
   - QC frames with a `qc_frames_vN.jsx` (example), opened in the already-running AE, at the hook, each pop-up (rising + settled), each score card, the explainer and fit beats
   - check that faces are clear, the head stays in front of the top card, text is inside SAFE, and no presenter beat has a marker
7. **Review:** open the main comp in AE (`open_main_vN.jsx`) and tell the user which timecodes changed. The user previews in AE/PR. Don't render preview files unless the user asks for one in that job.
8. **Revisions:** add one `make_vN_data.py` per round that exec's the previous one and patches it, so earlier versions stay buildable.
9. **Sound** once the user OKs the picture in AE: follow `references/sound.md`.
10. **Close:** update this skill's references with new rules and the case study, and update memory.

## Safety rails
- Footage downloads, Epidemic downloads and AI credits each need the user's explicit OK.
- Real players and events only with real footage or photos; Wikimedia stills are credited on screen.
- People the script doesn't name: show them, but tag only the source on screen.
- On-screen facts (scores, yards, quarters) come only from the script.
- The voice on A1 stays untouched.
- Never build while Adobe Media Encoder is exporting.
