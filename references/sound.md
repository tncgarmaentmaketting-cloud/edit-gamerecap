# Sound: game-recap recipe and Premiere pipeline

Start only after the user has OK'd the picture in AE. Use only library sounds (`E:\Ai editing\Epidemic Sound\Library`, with its `sfx_index.json`). Epidemic downloads need an explicit OK. The `sound-design-premiere` skill holds the library guide and the 16-track layout. This recipe is what was approved on V49: 90 SFX + 5 beds, approved first time.

## Recipe
- **Remotion MG (score card, play explainer) = UI sounds only:**
  - card pop: Select / Confirm / Accept
  - digit roll: UI swipe
  - final score: Glass pop
  - the X on the interception: Alert "Blocked"
  - end-zone flash: Positive
- **Everything else = whoosh family:**
  - **Glitch cuts:** suckback / reverse whoosh / fast swish. Use different variations of the multi-take files (slice a file into variations with their own in-points).
  - **Light flashes:** camera shutter (two shutters alternating).
  - **Frame-break cards sliding up:** swish / flyby / deep whoosh.
  - **Key-line slams:** big whoosh. **Tracks and blurs:** soft air whoosh, low level (−16 to −19 dB).
  - **Pop-ups rising from behind the presenter:** a riser or slow whoosh-up timed so its peak lands as the asset settles. Use a different one for each pop-up (clean riser, drum riser, suspense build, wavey air).
  - **Kinetic two-line punchlines:** one double-whoosh hit on the key line, not one per word.
- **No impacts, stamps, typing or foley** in this style.
- **Crowd beds:** stadium / arena only, under live game-footage runs (hook card run, each play run). Nothing under the presenter or the Remotion MG. Level −19 to −21 dB, with fades.
- **Music:** hype alt hip-hop / rock (V49: "Limitless", LONELY.ROBOT, 140 BPM) at about −26.5 dB after the offset, constant under the continuous voice. Choose the in-point so that:
  - the first kick lands on the 2nd hook cut
  - the drop after the quiet break lands inside the play-explainer MG
  - the track's own final hit decays out on the reel end

  The library alternatives are "Winner Takes All" and "From the Jump", both used on other jobs.
- **Variety:** the same sound key never twice within 4 s, no key more than 5 times per reel. The plan script prints both checks.
- **Levels:**
  - measure the raw voice first (integrated LUFS + true peak)
  - lift every non-voice clip by voice LUFS − (−13.2) (V49: −10.7 → +2.5 dB)
  - keep the voice on A1 at 0 dB with no effects
  - judge from the offline QC mix whether a limiter is needed (V49: −1.2 dBTP, none)

## Pipeline (files in `scripts/sound/` + `assets/example_v49/sound/`)
1. **Cue list:** copy `assets/example_v49/sound/plan_v49_v4.py` to `<job>/sound/plan_<job>.py`. It's self-contained: sound dict `S`, `POOL` tracks, `cue()`, builder, variety check and `--mix`.
   - Replace the cue block (from "# ---- hook" to `MUSIC_PICK`) with the new job's cues. Use `cues_v49_v4.py` as the pattern: one `cue(t, key, event, pan, dB, dur)` per visual event, at programme time from `qc/beats_vN.json` + the EDL texts + the Remotion scene times.
   - Set `VOICE`, `VOICE_OFFSET_DB`, `MUSIC_FILE`, `MUSIC_PICK`, `BEDS`.
   - Run `python -X utf8 plan_<job>.py` (writes cue_sheet.csv, placement_plan.json, asset_manifest.csv), then `--mix` for the offline loudness QC. The mix is for my own check: never send it, and never treat it as the deliverable.
2. **XML:** `make_premiere_xml.py`: set `RENDER` (raw.mp4), `NFR` (frames), `SEQ`. It writes FCP7 XML with V1 = raw video, A1 = raw voice 0 dB, A3 = music, A5–A16 = SFX and beds, each clip's level in its Audio Levels filter.
3. **Premiere via BridgeTalk from AE:** `pr_eval.py <file.js>` sends a Premiere ExtendScript body through the open AE 2027 and prints the result. In order:
   - `pr_1_project.js`: create / open `<job>/sound/<job>_sound.prproj`. Premiere 2027's `app.newProject(path)` opened it; Premiere 2026 needed `app.openDocument(path, true, true, true)`.
   - `pr_2_xml.js`: import the XML, which creates the sequence.
   - `pr_3a_dl_import.js`: `importAEComps` of the main comp (Dynamic Link). It often outlasts BridgeTalk's timeout but finishes; re-probe with `pr_probe.js`.
   - `pr_3b_dl_place.js`: put the DL comp on V2 and remove its audio. If the XML made only V1, add V2 with QE `addTracks(1, 1, 0)`. The DL item is named `<comp>/<file>.aep`.
   - `pr_a1.js`: confirm A1 is the raw voice at 0 dB.
   - `pr_readback.js`: dump every clip (track, start, in-point, level) to `qc/pr_readback.csv`, then match it against placement_plan.json (V49: 96/96).
   - Edit the paths and names at the top of each `.js` for the job.
4. Open the sequence with the playhead at 0 and report to the user:
   - music, SFX count, beds and levels
   - what isn't verified: nobody has listened yet
   - anything that needs downloads

## Traps
- A JS `"\n"` inside a BridgeTalk body arrives as a literal backslash-n. Use `String.fromCharCode(10)`.
- An "ERR timeout" from BridgeTalk doesn't mean the Premiere call failed. Long calls (DL import, export) keep running. Check the result on disk or re-probe before retrying.
- A Premiere export of this sequence measures 3 dB under the offline mix (A1 pan law), the same on Oregon Jersey and V49. Expect it; don't "fix" levels for it.
