# edit-gamerecap: file map
- `SKILL.md`: the look and the workflow. `references/`: style-recipe, engine, sound, case-study-v49.
- `scripts/jsx/`: AE engine (build_reel.jsx + cl_lib.jsx + mg_lib.jsx) + run_jsx.ps1. Copy into `<job>/scripts/`.
- `scripts/py/`: analysis, transcription merge, matte, cutouts, crop audit, contact sheets, render verify.
- `scripts/sound/`: FCP XML generator + Premiere BridgeTalk scripts (edit the paths at the top for each job).
- `assets/remotion-template/`: Remotion project (Score, PickSix, BgGrid + kit). `npm install` in the job copy; put per-job images in `public/img/`.
- `assets/example_v49/`: the approved job's data scripts (v1-v4), config, QC/open JSX, beats, sound cue list + plan builder, 12 reference stills.
