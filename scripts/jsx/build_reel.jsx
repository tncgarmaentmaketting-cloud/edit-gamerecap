// build_reel.jsx - builds an editorial-card reel (.aep) from data. Copy this file + mg_lib.jsx into <job>/scripts/ and add
//   <job>/scripts/reel_config.js  (var CFG = {...}; paths, comp, colours, fonts, layout, presenter framing)
//   <job>/scripts/edl.js          (var EDL = {root, media, beats, texts})
//   <job>/scripts/mg.js           (var MG = {H: {...}, A: {...}}; scene specs, see references/mg-spec.md)  [optional]
// Run with run_jsx.ps1 (AfterFX.com -r) or headless: AfterFX.com -noui -m -r build_reel.jsx (set CFG.quitWhenDone).
// Re-runnable: starts a fresh project (an unsaved/dirty open project is first saved as *_autobackup.aep).
// Layer grammar: grid bg (+drift, light sweep) -> presenter card + frame-break cutout -> B-roll cards / full-frame states /
// MG cut scenes -> text. Source audio lives on one layer (SRC_AUDIO); everything else is muted.
// motion-craft additions (2026-11-17): MG_EASE table, ezKeys/ezFx/ezDist, revealText (texts[].reveal), MG expression sweep.
// Values adapted (MIT) from iart-ai/motion-design-skills@b85e50c skills/animation-principles/references/easing-curves.md and
// iart-ai/kinetic-typography-skills@2b79c81 skills/kinetic-typography/references/reveal-recipes.md.
// Docs + licences: E:/Ai editing/.claude/skills/motion-craft (references/easing-and-timing.md, text-reveals.md, THIRD_PARTY_LICENSES.md).
(function () {
    var SCRIPTS = File($.fileName).parent.fsName.replace(/\\/g, "/") + "/";
    var step = "init", LOG = null;
    function log(s) {   // flushed per line (a stuck build still shows where it stopped)
        if (!LOG) return;   // DrJ 2026-11-10: a reader polling the log can make the reopen fail ("Permission denied") -> retry, never throw
        try { LOG.writeln(s); } catch (e0) {}
        try { LOG.close(); } catch (e1) {}
        for (var k = 0; k < 50; k++) { try { if (LOG.open("a")) return; } catch (e2) {} $.sleep(100); }
    }
    try {
        var cfgName = ($.global.REEL_CONFIG) ? $.global.REEL_CONFIG : "reel_config.js";
        $.evalFile(new File(SCRIPTS + cfgName));
        var P = CFG.jobRoot;                                   // job folder, trailing slash
        LOG = new File(P + "scripts/" + (CFG.log || "build_log.txt")); LOG.encoding = "UTF-8"; LOG.open("w");
        $.evalFile(new File(SCRIPTS + (CFG.edl || "edl.js")));
        var MG = {};
        if (CFG.mg && new File(SCRIPTS + CFG.mg).exists) $.evalFile(new File(SCRIPTS + CFG.mg));
        var W = CFG.comp.w, H = CFG.comp.h, FPS = CFG.comp.fps, DUR = CFG.comp.dur;
        var C = CFG.colors || { w: [0.992, 0.988, 0.973], o: [0.992, 0.471, 0.059], k: [0.204, 0.204, 0.204] };
        var F = CFG.fonts || { thai: "DBHelvethaicaX-75Bd", kw: "DBHelvethaicaX-83BlkExt", num: "DBHelvethaicaX-83BlkExt", label: "DBHelvethaicaMonX-65Med" };
        if (!F.mgLabel) F.mgLabel = F.kw;                      // MG pills use the heavy face (approved look)
        var CARD = CFG.card || { w: 980, h: 740, x: 540, y: 510, r: 34 };
        var PCARD = CFG.pcard || { w: 980, h: 551, x: 540, y: 1386, r: 34 };
        var HEAD = CFG.head || [1000, 520];                    // source point kept centred in full-frame presenter framings
        var FB = CFG.frameBreak || { scale: 80, pos: [458, 192], above: 260 };   // presenter framing inside the card

        step = "project";
        if (app.project && app.project.file) {
            if (app.project.dirty) app.project.save(new File(app.project.file.fsName.replace(/\.aep$/i, "_autobackup.aep")));
            app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES);
        }
        else if (app.project && app.project.dirty && CFG.discardUntitled) app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES);   // a failed earlier build leaves a dirty Untitled project -> newProject() would block on "Save changes?"
        app.newProject();
        var proj = app.project;
        app.beginUndoGroup("build reel");
        var fMedia = proj.items.addFolder("01_media"), fCards = proj.items.addFolder("02_cards"), fPre = proj.items.addFolder("03_precomps");
        function imp(path, seq) {
            var io = new ImportOptions(new File(path));
            if (seq) { io.sequence = true; io.forceAlphabetical = true; }
            var it = proj.importFile(io); it.parentFolder = fMedia; return it;
        }
        var srcItem = imp(CFG.source);
        var bgItem = imp(CFG.bg);
        var matteItem = null, lumaItem = null;
        if (CFG.matteHook) { matteItem = imp(CFG.matteHook, true); matteItem.mainSource.conformFrameRate = FPS; }
        if (CFG.matteFull) { lumaItem = imp(CFG.matteFull, true); lumaItem.mainSource.conformFrameRate = FPS; }
        var mediaItems = {}, presCutComp = null;
        function media(key) {
            if (!mediaItems[key]) { var pth = EDL.media[key]; if (!pth) throw new Error("media key not in EDL.media: " + key);
                var isSeq = /_0000\.png$/i.test(pth);   // e.g. a luma matte folder m_0000.png...
                mediaItems[key] = imp((/^[A-Za-z]:|^\//.test(pth)) ? pth : EDL.root + pth, isSeq);
                if (isSeq) mediaItems[key].mainSource.conformFrameRate = FPS; }
            return mediaItems[key];
        }
        var main = proj.items.addComp(CFG.mainComp || "MAIN_9x16", W, H, 1, DUR, FPS);
        main.motionBlur = true;

        // ---------- helpers ----------
        function roundRect(w, h, r) {
            var K = 0.5523 * r, s = new Shape();
            s.vertices = [[r, 0], [w - r, 0], [w, r], [w, h - r], [w - r, h], [r, h], [0, h - r], [0, r]];
            s.inTangents = [[-K, 0], [0, 0], [0, -K], [0, 0], [K, 0], [0, 0], [0, K], [0, 0]];
            s.outTangents = [[0, 0], [K, 0], [0, 0], [0, K], [0, 0], [-K, 0], [0, 0], [0, -K]];
            s.closed = true; return s;
        }
        function maskRound(layer, w, h, r) { layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom").property("ADBE Mask Shape").setValue(roundRect(w, h, r)); }
        function shadow(layer, op, dist, soft) {
            var fx = layer.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
            fx.property("ADBE Drop Shadow-0001").setValue([0, 0, 0]); fx.property("ADBE Drop Shadow-0002").setValue(op);
            fx.property("ADBE Drop Shadow-0003").setValue(180); fx.property("ADBE Drop Shadow-0004").setValue(dist);
            fx.property("ADBE Drop Shadow-0005").setValue(soft);
        }
        function setP(fx, name, v) { try { fx.property(name).setValue(v); } catch (e) { log("  fx param n/a: " + name); } }
        function grade(layer, g) {   // film | arch | bw (each effect is set right after it is added)
            var film = (g === "film"), E = layer.property("ADBE Effect Parade");
            setP(E.addProperty("ADBE HUE SATURATION"), "Master Saturation", film ? -18 : -45);
            if (g === "bw") setP(E.addProperty("ADBE Tint"), "Amount to Tint", 100);
            var bc = E.addProperty("ADBE Brightness & Contrast 2"); setP(bc, "Contrast", film ? 6 : 12); setP(bc, "Brightness", film ? 0 : -4);
            if (!CFG.noGlowVignette) { var gl = E.addProperty("ADBE Glo2"); setP(gl, "Glow Threshold", 82); setP(gl, "Glow Radius", 30); setP(gl, "Glow Intensity", 0.2); }   // CFG.noGlowVignette (Wrist Coach v2)
            var nz = E.addProperty("ADBE Noise"); setP(nz, "Amount of Noise", film ? 5 : 8);
            try { nz.property("ADBE Noise-0002").setValue(0); } catch (en) { log("  noise colour n/a"); }   // mono noise
            if (!CFG.noGlowVignette) { try { setP(E.addProperty("CC Vignette"), "Amount", film ? 35 : 55); } catch (e) { log("  no CC Vignette"); } }
        }
        function easeAll(prop, inf) {
            for (var k = 1; k <= prop.numKeys; k++) {
                prop.setInterpolationTypeAtKey(k, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
                var sp = prop.propertyValueType === PropertyValueType.TwoD_SPATIAL || prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL;
                var dims = 1; if (!sp && (prop.value instanceof Array)) dims = prop.value.length;
                var e = []; for (var d = 0; d < dims; d++) e.push(new KeyframeEase(0, inf || 75));
                prop.setTemporalEaseAtKey(k, e, e);
                if (prop.propertyValueType === PropertyValueType.TwoD_SPATIAL) { prop.setSpatialAutoBezierAtKey(k, false); prop.setSpatialTangentsAtKey(k, [0, 0, 0], [0, 0, 0]); }
            }
        }

        // ---------- motion-craft: central easing / duration / stagger table (optional CFG.ease overrides) ----------
        // Only NEW elements and fields read it; the engine's older literals (0.32 s, influence 85 ...) are untouched on purpose,
        // so old data files build exactly as before. Curves: cubic-bezier [x1,y1,x2,y2] for keys + closed form in p for expressions.
        var MG_EASE = {
            curves: {
                linear:     { bz: [0, 0, 1, 1],       fx: "p" },
                cubicOut:   { bz: [0.33, 1, 0.68, 1], fx: "1-Math.pow(1-p,3)" },
                quintOut:   { bz: [0.22, 1, 0.36, 1], fx: "1-Math.pow(1-p,5)" },
                expoOut:    { bz: [0.16, 1, 0.3, 1],  fx: "((p>=1)?1:1-Math.pow(2,-10*p))" },
                quartIn:    { bz: [0.5, 0, 0.75, 0],  fx: "p*p*p*p" },
                inOutCubic: { bz: [0.65, 0, 0.35, 1], fx: "((p<0.5)?4*p*p*p:1-Math.pow(-2*p+2,3)/2)" },
                smooth:     { bz: [0.45, 0, 0.55, 1], fx: "p*p*p*(p*(6*p-15)+10)" }
            },
            dur: { text: 0.32, label: 0.24, hero: 0.6, piece: 0.42, mark: 0.45, count: 0.9, bar: 0.6, line: 1.0, pin: 0.45, route: 0.8, exit: 0.22, camera: 1.2 },
            stagger: { chars: 0.03, words: 0.06, lines: 0.08, items: 0.07, cap: 1.0 },
            reveal: {
                mask:   { by: "lines", dur: 0.6, stagger: 0.08, ease: "quintOut" },
                blur:   { by: "words", dur: 0.6, stagger: 0.06, ease: "expoOut", blur: 16 },
                wipe:   { dur: 0.6, ease: "quintOut", dir: "left", feather: 0.12 },
                chars:  { by: "chars", dur: 0.45, stagger: 0.03, ease: "expoOut", rise: 40 },
                weight: { by: "words", dur: 0.8, stagger: 0.05, ease: "inOutCubic", stroke: 0.035 }
            }
        };
        if (CFG.ease) {   // merge: CFG.ease.dur / stagger / curves / reveal.<preset> (one level deeper for reveal presets)
            for (var eg in CFG.ease) { if (!MG_EASE[eg] || typeof CFG.ease[eg] !== "object") continue;
                for (var ek in CFG.ease[eg]) {
                    if (eg === "reveal" && MG_EASE.reveal[ek] && typeof CFG.ease.reveal[ek] === "object") { for (var er in CFG.ease.reveal[ek]) MG_EASE.reveal[ek][er] = CFG.ease.reveal[ek][er]; }
                    else MG_EASE[eg][ek] = CFG.ease[eg][ek]; } }
        }
        function ezCurve(name) { var c = MG_EASE.curves[name || "expoOut"]; if (!c) { log("  ease n/a: " + name + " -> expoOut"); c = MG_EASE.curves.expoOut; } return c; }
        function ezFx(name) { return ezCurve(name).fx; }   // expression text in p (0..1) -> eased 0..1
        function ezDist(px) { return 0.3 * Math.sqrt(Math.max(px, 1) / 200); }   // distance -> duration (s): 0.3 s @ 200 px, ^0.5
        // keys [[t, v], ...] eased with a named cubic-bezier: out influence = x1*100, speed = (y1/x1)*avg slope; in influence = (1-x2)*100,
        // speed = ((1-y2)/(1-x2))*avg. Spatial props use the speed magnitude and zero spatial tangents (no overshoot path).
        function ezKeys(prop, keys, name) {
            var bz = ezCurve(name).bz, i, d;
            for (i = 0; i < keys.length; i++) prop.setValueAtTime(keys[i][0], keys[i][1]);
            var sp = prop.propertyValueType === PropertyValueType.TwoD_SPATIAL || prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL;
            var dims = 1;
            if (!sp && (prop.value instanceof Array)) dims = prop.value.length;
            function slope(a, b, dd) {
                var dt = Math.max(b[0] - a[0], 0.001), va = a[1], vb = b[1], q, s = 0;
                if (sp) { for (q = 0; q < va.length; q++) s += (vb[q] - va[q]) * (vb[q] - va[q]); return Math.sqrt(s) / dt; }
                if (!(va instanceof Array)) return (vb - va) / dt;
                if (vb[dd] === undefined || va[dd] === undefined) return 0;   // 2-value Scale keys on a layer whose Scale reads 3 values
                return (vb[dd] - va[dd]) / dt;
            }
            function clampInf(x) { return Math.max(0.1, Math.min(100, x)); }
            for (i = 0; i < keys.length; i++) {
                var ki = prop.nearestKeyIndex(keys[i][0]), inE = [], outE = [];
                if (name === "linear") { prop.setInterpolationTypeAtKey(ki, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR); continue; }
                prop.setInterpolationTypeAtKey(ki, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
                var nd = sp ? 1 : dims;
                for (d = 0; d < nd; d++) {
                    if (i > 0) { var x2 = Math.min(bz[2], 0.999); inE.push(new KeyframeEase(slope(keys[i - 1], keys[i], d) * (1 - bz[3]) / (1 - x2), clampInf((1 - x2) * 100))); }
                    else inE.push(new KeyframeEase(0, 33.333));
                    if (i < keys.length - 1) { var x1 = Math.max(bz[0], 0.001); outE.push(new KeyframeEase(slope(keys[i], keys[i + 1], d) * bz[1] / x1, clampInf(x1 * 100))); }
                    else outE.push(new KeyframeEase(0, 33.333));
                }
                prop.setTemporalEaseAtKey(ki, inE, outE);
                if (sp) { prop.setSpatialAutoBezierAtKey(ki, false); prop.setSpatialContinuousAtKey(ki, false); prop.setSpatialTangentsAtKey(ki, [0, 0, 0], [0, 0, 0]); }
            }
        }
        function enterSoft(layer, t, kind, cut) {   // 0.32 s expo-like entry (scale + rise + fade); cut = hard cut with a small settle
            var T = layer.property("ADBE Transform Group"), S = T.property("ADBE Scale"), O = T.property("ADBE Opacity"), Ps = T.property("ADBE Position");
            var p = Ps.value, s0 = 94;
            if (kind === "full") s0 = 104;
            if (cut) s0 = 97;
            if (cut && kind === "full") s0 = 103;   // Oregon v1: full-frame hard cut settles from above 100 % (below shows the grid at the edges)
            S.setValueAtTime(t, [s0, s0]); S.setValueAtTime(t + 0.32, [100, 100]); easeAll(S, 85);
            if (!cut) { O.setValueAtTime(t, 0); O.setValueAtTime(t + ((kind === "full") ? 0.16 : 0.24), 100); easeAll(O, 60); }
            if (kind !== "full" && !cut) { Ps.setValueAtTime(t, [p[0], p[1] + 28]); Ps.setValueAtTime(t + 0.32, p); easeAll(Ps, 85); }
        }
        function isFullMode(m) { return m === "hook" || m === "bleed" || m === "pres" || m === "mg"; }
        function prevFullAt(t) { if (t < 0.01) return true;   // Backup v2: a full-frame beat at 0 starts as a hard cut (frame 0 = thumbnail, no fade from the grid)
            for (var z = 0; z < EDL.beats.length; z++) if (Math.abs(EDL.beats[z].t1 - t) < 0.01) return isFullMode(EDL.beats[z].mode); return false; }
        function fadeOut(layer, t) { var O = layer.property("ADBE Transform Group").property("ADBE Opacity"); O.setValueAtTime(t, 100); O.setValueAtTime(t + 0.3, 0); easeAll(O, 60); }
        function coverLayer(comp, item, bw, bh, b, dur) {   // fill a box with an item, keeping its focus point, slow push
            var L = comp.layers.add(item); L.audioEnabled = false;
            var iw = item.width, ih = item.height, s = Math.max(bw / iw, bh / ih) * 100;
            var zz = b.zoom || [100, 106], z0 = zz[0] / 100, z1 = zz[1] / 100;
            var fx = (b.focusX === undefined) ? 0.5 : b.focusX, fy = (b.focusY === undefined) ? 0.5 : b.focusY;
            var T = L.property("ADBE Transform Group");
            T.property("ADBE Anchor Point").setValue([iw * fx, ih * fy]);
            function pos(sc) {
                var x = bw / 2, y = bh / 2, sw = iw * sc / 100, sh = ih * sc / 100;
                var left = x - iw * fx * sc / 100, top = y - ih * fy * sc / 100;
                if (left > 0) x -= left; if (left + sw < bw) x += bw - (left + sw);
                if (top > 0) y -= top; if (top + sh < bh) y += bh - (top + sh);
                return [x, y];
            }
            T.property("ADBE Scale").setValueAtTime(0, [s * z0, s * z0]); T.property("ADBE Scale").setValueAtTime(dur, [s * z1, s * z1]);
            T.property("ADBE Position").setValueAtTime(0, pos(s * z0)); T.property("ADBE Position").setValueAtTime(dur, pos(s * z1));
            easeAll(T.property("ADBE Scale"), 33); easeAll(T.property("ADBE Position"), 33);
            if (b.remap) {   // write new keys first, then drop the defaults (removing all keys hides Time Remapping)
                L.timeRemapEnabled = true; var R = L.property("ADBE Time Remapping");
                for (var k = 0; k < b.remap.length; k++) R.setValueAtTime(b.remap[k][0], b.remap[k][1]);
                for (var kk = R.numKeys; kk >= 1; kk--) { var kt = R.keyTime(kk), mine = false;
                    for (var m2 = 0; m2 < b.remap.length; m2++) if (Math.abs(b.remap[m2][0] - kt) < 0.001) mine = true;
                    if (!mine) R.removeKey(kk); }
                for (var q = 1; q <= R.numKeys; q++) R.setInterpolationTypeAtKey(q, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
            } else if (item instanceof FootageItem && item.mainSource instanceof FileSource && item.duration > 0 && !item.mainSource.isStill) {
                L.startTime = -(b.inp || 0);
            }
            L.outPoint = dur; L.motionBlur = true;
            return L;
        }

        // ---------- background: grid + barely-there movement + faint light sweep ----------
        step = "bg";
        var bg = main.layers.add(bgItem); bg.name = "BG_grid";
        var bs = Math.max(W / bgItem.width, H / bgItem.height) * 100;
        bg.property("ADBE Transform Group").property("ADBE Scale").setValueAtTime(0, [bs * 1.02, bs * 1.02]);
        bg.property("ADBE Transform Group").property("ADBE Scale").setValueAtTime(DUR, [bs * 1.08, bs * 1.08]);
        bg.property("ADBE Transform Group").property("ADBE Position").expression = "value+[14*Math.sin(2*Math.PI*time/23),18*Math.sin(2*Math.PI*time/31+1)]";
        bg.property("ADBE Transform Group").property("ADBE Rotate Z").expression = "0.35*Math.sin(2*Math.PI*time/41)";
        bg.property("ADBE Transform Group").property("ADBE Scale").expression = "value*(1+0.01*Math.sin(2*Math.PI*time/29))";
        var sweepL = main.layers.addSolid([1, 1, 1], "BG_light_sweep", W, H, 1, DUR);
        var swm = sweepL.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), swS = new Shape(), K2 = 0.5523, ex = W * 0.48, ey = H * 0.365;
        swS.vertices = [[W / 2, H / 2 - ey], [W / 2 + ex, H / 2], [W / 2, H / 2 + ey], [W / 2 - ex, H / 2]];
        swS.inTangents = [[-ex * K2, 0], [0, -ey * K2], [ex * K2, 0], [0, ey * K2]];
        swS.outTangents = [[ex * K2, 0], [0, ey * K2], [-ex * K2, 0], [0, -ey * K2]]; swS.closed = true;
        swm.property("ADBE Mask Shape").setValue(swS); swm.property("ADBE Mask Feather").setValue([520, 520]);
        sweepL.blendingMode = BlendingMode.ADD; sweepL.property("ADBE Transform Group").property("ADBE Opacity").setValue(6);
        sweepL.property("ADBE Transform Group").property("ADBE Position").expression = "[" + W / 2 + "+380*Math.sin(2*Math.PI*time/18)," + H / 2 + "+520*Math.sin(2*Math.PI*time/27+0.7)]";

        // ---------- presenter card (+ frame break) ----------
        step = "pres card";
        var pc = proj.items.addComp("PRES_CARD", PCARD.w, PCARD.h, 1, DUR, FPS); pc.parentFolder = fPre;
        var pcs = pc.layers.add(srcItem); pcs.audioEnabled = false; pcs.name = "SRC_card";
        pcs.property("ADBE Transform Group").property("ADBE Scale").setValue([FB.scale, FB.scale]);
        pcs.property("ADBE Transform Group").property("ADBE Position").setValue(FB.pos);
        var cOrg = [PCARD.x - PCARD.w / 2, PCARD.y - PCARD.h / 2], pco = null;
        if (lumaItem) {   // presenter cutout in MAIN coordinates (same transform as inside the card), luma track matte
            pco = proj.items.addComp("PRES_CUTOUT", W, H, 1, DUR, FPS); pco.parentFolder = fPre;
            var cSrc = pco.layers.add(srcItem); cSrc.audioEnabled = false; cSrc.name = "SRC_cut";
            var cMat = pco.layers.add(lumaItem); cMat.name = "MATTE_luma";
            var lays = [cSrc, cMat];
            for (var li = 0; li < 2; li++) { lays[li].startTime = 0;
                lays[li].property("ADBE Transform Group").property("ADBE Scale").setValue([FB.scale, FB.scale]);
                lays[li].property("ADBE Transform Group").property("ADBE Position").setValue([cOrg[0] + FB.pos[0], cOrg[1] + FB.pos[1]]); }
            try { cSrc.setTrackMatte(cMat, TrackMatteType.LUMA); log("track matte: setTrackMatte"); }
            catch (etm) { cMat.moveBefore(cSrc); cSrc.trackMatteType = TrackMatteType.LUMA; log("track matte: legacy " + etm.toString()); }
        }
        function breakMaskShape() {   // card sides + rounded bottom, open FB.above px above the top edge
            var x0 = cOrg[0], x1 = cOrg[0] + PCARD.w, yT = cOrg[1] - (FB.above || 260), yB = cOrg[1] + PCARD.h, r = PCARD.r, K = 0.5523 * r, s = new Shape();
            s.vertices = [[x0, yT], [x1, yT], [x1, yB - r], [x1 - r, yB], [x0 + r, yB], [x0, yB - r]];
            s.inTangents = [[0, 0], [0, 0], [0, 0], [K, 0], [0, 0], [0, K]];
            s.outTangents = [[0, 0], [0, 0], [0, K], [0, 0], [-K, 0], [0, 0]]; s.closed = true; return s;
        }
        var runs = [], cur = null;   // contiguous presenter-card ranges = runs of card/recap beats
        for (var i = 0; i < EDL.beats.length; i++) {
            var b = EDL.beats[i], on = (b.mode === "card" || b.mode === "recap");
            if (on && !cur) { cur = { t0: b.t0, t1: b.t1 }; runs.push(cur); } else if (on) cur.t1 = b.t1; else cur = null;
        }
        for (var r = 0; r < runs.length; r++) {
            var cutIn = prevFullAt(runs[r].t0);
            var L = main.layers.add(pc); L.name = "PRES_card_" + r;
            L.startTime = 0; L.inPoint = runs[r].t0; L.outPoint = Math.min(DUR, runs[r].t1 + ((runs[r].t1 < DUR) ? 0.02 : 0));
            L.property("ADBE Transform Group").property("ADBE Position").setValue([PCARD.x, PCARD.y]);
            maskRound(L, PCARD.w, PCARD.h, PCARD.r); shadow(L, 120, 14, 40);
            if (runs[r].t0 > 0.05) enterSoft(L, runs[r].t0, "card", cutIn);
            L.audioEnabled = false;
            if (!pco) continue;
            var OL = main.layers.addShape(); OL.name = "PRES_frame_" + r;   // the frame that gets broken
            var og = OL.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var orc = og.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
            orc.property("ADBE Vector Rect Size").setValue([PCARD.w, PCARD.h]); orc.property("ADBE Vector Rect Roundness").setValue(PCARD.r);
            var ost = og.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
            ost.property("ADBE Vector Stroke Color").setValue(C.w); ost.property("ADBE Vector Stroke Width").setValue(3);
            OL.property("ADBE Transform Group").property("ADBE Position").setValue([PCARD.x, PCARD.y]);
            OL.property("ADBE Transform Group").property("ADBE Opacity").setValue(70);
            OL.inPoint = L.inPoint; OL.outPoint = L.outPoint;
            if (runs[r].t0 > 0.05) enterSoft(OL, runs[r].t0, "card", cutIn);
            var CU = main.layers.add(pco); CU.name = "PRES_breakout_" + r; CU.audioEnabled = false;
            CU.startTime = 0; CU.inPoint = L.inPoint; CU.outPoint = L.outPoint;
            CU.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([PCARD.x, PCARD.y]);
            CU.property("ADBE Transform Group").property("ADBE Position").setValue([PCARD.x, PCARD.y]);
            CU.property("ADBE Mask Parade").addProperty("ADBE Mask Atom").property("ADBE Mask Shape").setValue(breakMaskShape());
            if (runs[r].t0 > 0.05) enterSoft(CU, runs[r].t0, "card", cutIn);
        }
        log("presenter card runs: " + runs.length);

        // ---------- text helpers ----------
        step = "text helpers";
        function mkText(s, font, size, col, x, y, name, comp, maxW) {
            var t = (comp || main).layers.addText(s); t.name = name;
            var d = t.property("ADBE Text Properties").property("ADBE Text Document"), v = d.value;
            v.resetCharStyle(); v.font = font; v.fontSize = size; v.applyFill = true; v.fillColor = col; v.applyStroke = false;
            v.justification = ParagraphJustification.CENTER_JUSTIFY; v.tracking = 0;
            d.setValue(v);
            t.property("ADBE Transform Group").property("ADBE Position").setValue([x, y]);
            var rr = t.sourceRectAtTime(0, false), mw = maxW || (W - 140);   // auto-fit to the safe width
            if (rr.width > mw) { v = d.value; v.fontSize = Math.floor(size * mw / rr.width); d.setValue(v); }
            return t;
        }
        var IN_EXPR = function (st, du, stepped) {
            return (stepped ? "posterizeTime(12);" : "") + "var t=time-inPoint-" + st + "*(textIndex-1);var p=Math.max(0,Math.min(t/" + du + ",1));" +
                "var e=1-Math.pow(2,-10*p);if(p>=1)e=1;var a=100*(1-e);[a,a,a]";
        };
        function animator(t, nm, props, expr, based) {
            var A = t.property("ADBE Text Properties").property("ADBE Text Animators");
            var idx = A.addProperty("ADBE Text Animator").propertyIndex; A.property(idx).name = nm;
            for (var k in props) A.property(idx).property("ADBE Text Animator Properties").addProperty(k);
            for (var k2 in props) A.property(idx).property("ADBE Text Animator Properties").property(k2).setValue(props[k2]);
            A.property(idx).property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
            var sel = A.property(idx).property("ADBE Text Selectors").property(1);
            sel.property("ADBE Text Range Type2").setValue(based);
            sel.property("ADBE Text Expressible Amount").expression = expr;
        }
        var EXIT_OP = "var e=outPoint-time;var d=0.18;(outPoint<thisComp.duration-0.05&&e<d)?100*Math.pow(Math.max(0,e)/d,1.5):100";
        var DRIFT = "value+[0,-(time-inPoint)*5]";
        // ---------- motion-craft: text reveals (texts[].reveal = mask | blur | wipe | chars | weight; optional fields on the text:
        // dur, stagger, ease, by: chars|words|lines, cap, delay, blur, rise, dir: left|right|up|down, feather, stroke) ----------
        // Thai: AE text selectors count a grapheme cluster (base + above/below vowels + tone marks) as ONE character, so "chars"
        // never separates a mark from its consonant; SARA AM (U+0E33) and spaces count as their own characters.
        var RV_BY = { chars: 1, words: 3, lines: 4 };
        function revealOpts(X) {
            var base = MG_EASE.reveal[X.reveal], R = {}, k;
            if (!base) return null;
            for (k in base) R[k] = base[k];
            var own = ["dur", "stagger", "ease", "by", "cap", "delay", "blur", "rise", "dir", "feather", "stroke"];
            for (k = 0; k < own.length; k++) if (X[own[k]] !== undefined) R[own[k]] = X[own[k]];
            if (R.cap === undefined) R.cap = MG_EASE.stagger.cap;
            if (R.delay === undefined) R.delay = 0;
            return R;
        }
        function revealAmount(R, du, easeName, inv) {   // per-unit stagger; the whole spread is capped (cap - dur) using textTotal; inv: amount 0 -> 100
            return "var D=" + R.delay + ",du=" + du + ",n=Math.max(1,textTotal-1),s=Math.min(" + (R.stagger || 0) + ",Math.max(0," + R.cap + "-du)/n);" +
                "var p=Math.max(0,Math.min((time-inPoint-D-s*(textIndex-1))/du,1));var e=" + ezFx(easeName) + ";if(p>=1)e=1;var a=100*" + (inv ? "e" : "(1-e)") + ";[a,a,a]";
        }
        function revealText(t, X) {
            var R = revealOpts(X);
            if (!R) { log("  reveal n/a: " + X.reveal + " (" + t.name + ")"); return false; }
            var TD = t.property("ADBE Text Properties").property("ADBE Text Document"), tv = TD.value, fs = tv.fontSize;
            var rr = t.sourceRectAtTime(t.inPoint, false), by = RV_BY[R.by] || 3, nl = tv.text.split("\r").length;
            if (X.reveal === "blur") animator(t, "REVEAL_blur", { "ADBE Text Opacity": 0, "ADBE Text Blur": [R.blur, R.blur] }, revealAmount(R, R.dur, R.ease), by);
            else if (X.reveal === "chars") animator(t, "REVEAL_chars", { "ADBE Text Position 3D": [0, R.rise, 0], "ADBE Text Opacity": 0 }, revealAmount(R, R.dur, R.ease), by);
            else if (X.reveal === "mask") {   // each line rises out from under a clip edge; mask padded for stacked Thai marks
                var lh = rr.height / nl, padT = fs * 0.32, padB = fs * 0.14, mk = new Shape();
                var x0 = rr.left - fs, x1 = rr.left + rr.width + fs, y0 = rr.top - padT, y1 = rr.top + rr.height + padB;
                mk.vertices = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; mk.closed = true;
                var ma = t.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); ma.name = "REVEAL_mask"; ma.property("ADBE Mask Shape").setValue(mk);
                var mp = { "ADBE Text Position 3D": [0, (R.rise === undefined) ? lh * 1.1 + padB : R.rise, 0] };
                if (nl > 1) mp["ADBE Text Opacity"] = 0;   // one mask for all lines: a line still below its slot would show through the next line
                animator(t, "REVEAL_mask", mp, revealAmount(R, R.dur, R.ease), by);
            } else if (X.reveal === "wipe") {   // Linear Wipe on the whole layer: Thai-safe, no per-glyph split
                var lw = t.property("ADBE Effect Parade").addProperty("ADBE Linear Wipe");
                var ang = { left: 270, right: 90, up: 0, down: 180 }[R.dir || "left"];
                setP(lw, "Wipe Angle", (ang === undefined) ? 270 : ang); setP(lw, "Feather", Math.round(rr.width * (R.feather || 0)));
                var tc = t.property("ADBE Effect Parade").property("ADBE Linear Wipe").property("Transition Completion");
                ezKeys(tc, [[t.inPoint + R.delay, 100], [t.inPoint + R.delay + R.dur, 0]], R.ease);
            } else if (X.reveal === "weight") {   // faux weight: stroke in the fill colour swells ~0 -> stroke*size (DB fonts are static)
                // AE 2026: the animator Stroke Width ADDS to the document stroke (verified: a 0 value under a 7 px document stroke
                // changed nothing), so the document stroke stays ~0 and the animator ramps 0 -> 100 % of the target width.
                var w0 = rr.width, sw = Math.max(1, Math.round(fs * R.stroke));
                tv.applyStroke = true; tv.strokeColor = tv.fillColor; tv.strokeWidth = sw; tv.strokeOverFill = false; TD.setValue(tv);
                var w1 = t.sourceRectAtTime(t.inPoint, false).width;
                tv = TD.value; if (w1 > w0 + 0.5) tv.fontSize = fs * w0 / w1;   // fit measured with the full stroke
                tv.strokeWidth = 0.1; TD.setValue(tv);
                animator(t, "REVEAL_weight_op", { "ADBE Text Opacity": 0 }, revealAmount(R, R.dur * 0.35, "cubicOut"), by);
                animator(t, "REVEAL_weight", { "ADBE Text Stroke Width": sw }, revealAmount(R, R.dur, R.ease, true), by);
            } else { log("  reveal n/a: " + X.reveal); return false; }
            return true;
        }
        // ---------- motion-craft: number counters (EDL kind "num" + count:{...}, MG counters[] / chart values) ----------
        // Adapted (MIT) from iart-ai/data-animation-skills@6570c0c skills/chart-animation/references/data-pipeline.md: ease the value,
        // round, then format; thousands separator by regex (no toLocaleString / Intl). The text is laid out with the FINAL string.
        function mcEsc(s) { return String(s).replace(/\\/g, "\\\\").replace(/"/g, "\\\""); }
        function mcFmt(v, o) {   // JSX side: final string (layout, fit, data checks)
            var dec = o.dec || 0, sep = (o.sep === undefined) ? "," : o.sep, s = v.toFixed(dec);
            if (sep) { var q = s.split("."); q[0] = q[0].replace(/\B(?=(\d{3})+(?!\d))/g, sep); s = q.join("."); }
            return (o.prefix || "") + s + (o.suffix || "");
        }
        function mcFmtExpr(o) {   // expression side: number v -> formatted string (last statement)
            var dec = o.dec || 0, sep = (o.sep === undefined) ? "," : o.sep;
            return "var s=v.toFixed(" + dec + ");" +
                (sep ? "var q=s.split('.');q[0]=q[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g,\"" + mcEsc(sep) + "\");s=q.join('.');" : "") +
                "\"" + mcEsc(o.prefix || "") + "\"+s+\"" + mcEsc(o.suffix || "") + "\"";
        }
        function mcCountExpr(o, startExpr) {
            var a = o.from || 0;
            return (o.step ? "posterizeTime(" + o.step + ");" : "") + "var p=Math.max(0,Math.min((time-(" + startExpr + "))/" + (o.dur || MG_EASE.dur.count) + ",1));" +
                "var e=" + ezFx(o.ease || "expoOut") + ";if(p>=1)e=1;var v=" + a + "+(" + o.to + "-(" + a + "))*e;" + mcFmtExpr(o);
        }
        function mcAlign(t, a) {   // keep the FINAL string's left/right edge fixed while the digits change width
            if (!a || a === "center") return;
            var tm = Math.max(t.inPoint, t.outPoint - 0.05), TD = t.property("ADBE Text Properties").property("ADBE Text Document"), v = TD.value;
            var r0 = t.sourceRectAtTime(tm, false);
            v.justification = (a === "left") ? ParagraphJustification.LEFT_JUSTIFY : ParagraphJustification.RIGHT_JUSTIFY; TD.setValue(v);
            var r1 = t.sourceRectAtTime(tm, false), P0 = t.property("ADBE Transform Group").property("ADBE Position"), p = P0.value;
            p[0] += (a === "left") ? (r0.left - r1.left) : ((r0.left + r0.width) - (r1.left + r1.width)); P0.setValue(p);
        }
        function mcCount(t, o) {
            mcAlign(t, o.align);
            t.property("ADBE Text Properties").property("ADBE Text Document").expression = mcCountExpr(o, "inPoint+" + (o.delay || 0));
        }
        function animate(t, kind, rv) {   // kind "none" = no animation (e.g. play clock digits that tick); rv = text spec (reveal)
            if (kind === "none") return;
            if (rv && rv.reveal && revealText(t, rv)) {   // motion-craft reveal replaces the kind's entry; exit + drift stay the same
                var TR = t.property("ADBE Transform Group");
                TR.property("ADBE Opacity").expression = EXIT_OP; TR.property("ADBE Position").expression = DRIFT;
                t.motionBlur = true; return;
            }
            // soft word/letter reveal (0.32 s expo, rise + blur, no overshoot); numerals step at 12 fps
            var latin = /^[\x20-\x7E→·?]+$/.test(t.property("ADBE Text Properties").property("ADBE Text Document").value.text);
            if (kind === "kinetic") {   // kinetic typography: per-word slam with damped overshoot, stepped 15 fps, slow push
                animator(t, "IN", { "ADBE Text Position 3D": [0, 60, 0], "ADBE Text Scale 3D": [250, 250, 100], "ADBE Text Rotation": -10, "ADBE Text Opacity": 0 },
                    "posterizeTime(15);var t=time-inPoint-0.07*(textIndex-1);var p=Math.max(0,Math.min(t/0.42,1));var a=100*Math.exp(-5*p)*Math.cos(8*p);if(t<0)a=100;if(p>=1)a=0;[a,a,a]", 3);
                var TK = t.property("ADBE Transform Group");
                TK.property("ADBE Opacity").expression = EXIT_OP;
                TK.property("ADBE Scale").expression = "var p=Math.min(1,(time-inPoint)/Math.max(0.5,outPoint-inPoint));value*(1+0.06*p)";
                t.motionBlur = true; return;
            }
            if (kind === "num") animator(t, "IN", { "ADBE Text Position 3D": [0, -60, 0], "ADBE Text Scale 3D": [170, 170, 100], "ADBE Text Opacity": 0, "ADBE Text Blur": [14, 14] }, IN_EXPR(0.05, 0.3, true), 1);
            else if (kind === "label") animator(t, "IN", { "ADBE Text Position 3D": [0, 16, 0], "ADBE Text Opacity": 0, "ADBE Text Blur": [8, 8] }, IN_EXPR(0.04, 0.24, false), 3);
            else if (latin && kind === "kw") animator(t, "IN", { "ADBE Text Position 3D": [0, 40, 0], "ADBE Text Opacity": 0, "ADBE Text Blur": [10, 10] }, IN_EXPR(0.025, 0.32, false), 1);
            else animator(t, "IN", { "ADBE Text Position 3D": [0, 34, 0], "ADBE Text Opacity": 0, "ADBE Text Blur": [9, 9] }, IN_EXPR(0.06, 0.32, false), 3);
            var T = t.property("ADBE Transform Group");
            T.property("ADBE Opacity").expression = EXIT_OP; T.property("ADBE Position").expression = DRIFT;
            t.motionBlur = true;
        }
        function pill(textLayer, name, col, padX, padY) {
            var r = textLayer.sourceRectAtTime(textLayer.inPoint + 0.5, false), p = textLayer.property("ADBE Transform Group").property("ADBE Position").value;
            var s = textLayer.containingComp.layers.addShape(); s.name = name;
            var g = s.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
            var rc = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
            var hgt = r.height + 2 * padY;
            rc.property("ADBE Vector Rect Size").setValue([r.width + 2 * padX, hgt]); rc.property("ADBE Vector Rect Roundness").setValue(Math.min(hgt / 2, 40));
            g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(col);
            s.property("ADBE Transform Group").property("ADBE Position").setValue([p[0] + r.left + r.width / 2, p[1] + r.top + r.height / 2]);
            s.inPoint = textLayer.inPoint; s.outPoint = textLayer.outPoint; s.moveAfter(textLayer);
            s.property("ADBE Transform Group").property("ADBE Scale").expression =
                "var t=time-inPoint;var p=Math.max(0,Math.min(t/0.26,1));var e=1-Math.pow(2,-10*p);if(p>=1)e=1;var o=outPoint-time;var c=(outPoint<thisComp.duration-0.05&&o<0.16)?Math.max(0,o)/0.16:1;[value[0]*e,value[1]*c]";
            s.property("ADBE Transform Group").property("ADBE Opacity").setValue(92);
            s.property("ADBE Transform Group").property("ADBE Position").expression =
                "var t=time-inPoint;var p=Math.max(0,Math.min(t/0.32,1));var e=1-Math.pow(2,-10*p);if(p>=1)e=1;value+[0,16*(1-e)-t*5]";
            return s;
        }

        // ---------- MG library (evaluated inside this closure so it sees the helpers above) ----------
        var mgf = new File(SCRIPTS + "mg_lib.jsx"); mgf.encoding = "UTF-8"; mgf.open("r"); var mgSrc = mgf.read(); mgf.close();
        eval(mgSrc);
        var clf = new File(SCRIPTS + "cl_lib.jsx");   // edit-chaserslab additions (captions, neon, transitions, grid MG)
        if (clf.exists) { clf.encoding = "UTF-8"; clf.open("r"); var clSrc = clf.read(); clf.close(); eval(clSrc); }
        // MG pills: approved look uses the heavy face for labels inside MG scenes
        var mg2D_base = mg2D;
        mg2D = function (c, s, kind, y, t0, t1, col, size, rv) {
            if (kind !== "label") return mg2D_base(c, s, kind, y, t0, t1, col, size, rv);
            var t = mkText(s, F.mgLabel, size || 48, C.w, W / 2, y, "T2_" + s, c);
            t.inPoint = t0; t.outPoint = t1; pill(t, "PILL_" + s, C.k, 24, 15); animate(t, "label", rv); return t;
        };

        // ---------- beats ----------
        for (var j = 0; j < EDL.beats.length; j++) {
            var B = EDL.beats[j]; step = "beat " + B.id; log("beat " + B.id + " " + B.mode);
            var nextMode = (j + 1 < EDL.beats.length) ? EDL.beats[j + 1].mode : "end";
            var outT = B.t1;   // full-frame states end on a cut; cards stay 0.34 s under the next entry
            if (!isFullMode(B.mode)) outT = Math.min(DUR, B.t1 + ((B.t1 < DUR) ? 0.34 : 0));
            if (B.mode === "card" || B.mode === "hook" || B.mode === "bleed") {
                var full = (B.mode !== "card"), cw = CARD.w, ch = CARD.h;
                if (full) { cw = W; ch = H; }
                if (B.mode === "hook") ch = CFG.hookBandH || 1300;
                var d = outT - B.t0 + 0.05;
                var cc = proj.items.addComp("CARD_" + B.id + "_" + B.media, cw, ch, 1, d, FPS); cc.parentFolder = fCards;
                var ml = coverLayer(cc, media(B.media), cw, ch, B, d); if (B.grade !== "none") grade(ml, B.grade || "film");   // "none": pre-graded media (Remotion MG renders)
                if (B.fit) {   // whole image visible: blurred, darkened cover copy behind + the image fitted to the width (v2)
                    setP(ml.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2"), "Blurriness", 45);
                    setP(ml.property("ADBE Effect Parade").addProperty("ADBE Brightness & Contrast 2"), "Brightness", -40);
                    var fi = media(B.media), FL2 = cc.layers.add(fi); FL2.audioEnabled = false; FL2.name = "FIT_" + B.media;
                    var fz = B.zoom || [100, 106], fs = cw / fi.width * 100, FT = FL2.property("ADBE Transform Group");
                    FT.property("ADBE Position").setValue([cw / 2, B.fitY || ch * 0.4]);
                    FT.property("ADBE Scale").setValueAtTime(0, [fs * fz[0] / 100, fs * fz[0] / 100]);
                    FT.property("ADBE Scale").setValueAtTime(d, [fs * fz[1] / 100, fs * fz[1] / 100]); easeAll(FT.property("ADBE Scale"), 33);
                    if (fi.mainSource instanceof FileSource && !fi.mainSource.isStill && fi.duration > 0) FL2.startTime = -(B.inp || 0);
                    FL2.outPoint = d; FL2.motionBlur = true; grade(FL2, B.grade || "film"); shadow(FL2, 150, 18, 50);
                }
                if (B.mode === "card" && !B.noShade) {   // soft dark gradient on the lower card for the hero word/number (v4: noShade for MG cards)
                    var sh = cc.layers.addSolid([0, 0, 0], "bottom_shade", cw, ch, 1, d);
                    var sm = sh.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), ss = new Shape();
                    ss.vertices = [[-50, ch * 0.62], [cw + 50, ch * 0.62], [cw + 50, ch + 50], [-50, ch + 50]]; ss.closed = true;
                    sm.property("ADBE Mask Shape").setValue(ss); sm.property("ADBE Mask Feather").setValue([0, 260]);
                    sh.property("ADBE Transform Group").property("ADBE Opacity").setValue(74);
                }
                if (B.blur) for (var bb = 0; bb < B.blur.length; bb++) {   // [x0,y0,x1,y1] in card px: hide burned-in captions
                    var ba = cc.layers.addSolid([1, 1, 1], "BLUR_box_" + bb, cw, ch, 1, d); ba.adjustmentLayer = true;
                    var bm = ba.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), bS = new Shape(), bx = B.blur[bb];
                    bS.vertices = [[bx[0], bx[1]], [bx[2], bx[1]], [bx[2], bx[3]], [bx[0], bx[3]]]; bS.closed = true;
                    bm.property("ADBE Mask Shape").setValue(bS); bm.property("ADBE Mask Feather").setValue([40, 40]);
                    setP(ba.property("ADBE Effect Parade").addProperty("ADBE Box Blur2"), "Blur Radius", B.blurR || 28);
                }
                if (B.mode === "bleed" && CFG.brollOverlay && EDL.media[CFG.brollOverlay.media] && (!CFG.brollOverlay.only || B.ovl)) {   // only: per-beat ovl (edit-chaserslab: archival only)   // texture over B-roll only (49ers v2: halftone, Overlay 70 %)
                    var bo = CFG.brollOverlay, oi = media(bo.media), OL = cc.layers.add(oi); OL.name = "BROLL_OVERLAY_" + bo.media; OL.audioEnabled = false;
                    var orot = 0, ow = oi.width, oh = oi.height;
                    if (oi.width > oi.height && ch > cw) { orot = 90; ow = oi.height; oh = oi.width; }   // landscape texture on a vertical frame
                    var osc = Math.max(cw / ow, ch / oh) * 100, OT = OL.property("ADBE Transform Group");
                    OT.property("ADBE Rotate Z").setValue(orot); OT.property("ADBE Scale").setValue([osc, osc]); OT.property("ADBE Position").setValue([cw / 2, ch / 2]);
                    OT.property("ADBE Opacity").setValue((bo.opacity === undefined) ? 70 : bo.opacity);
                    OL.blendingMode = (bo.mode === "softLight") ? BlendingMode.SOFT_LIGHT : BlendingMode.OVERLAY;
                    OL.inPoint = 0; OL.outPoint = d;
                }
                if (B.mode === "bleed" && !B.noShade) {   // lower shade so the lower-third text reads over full-frame footage
                    var bsh = cc.layers.addSolid([0, 0, 0], "bottom_shade", cw, ch, 1, d);
                    var bsm = bsh.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), bss = new Shape();
                    bss.vertices = [[-50, ch - 640], [cw + 50, ch - 640], [cw + 50, ch + 50], [-50, ch + 50]]; bss.closed = true;
                    bsm.property("ADBE Mask Shape").setValue(bss); bsm.property("ADBE Mask Feather").setValue([0, 320]);
                    bsh.property("ADBE Transform Group").property("ADBE Opacity").setValue(70);
                }
                var CL = main.layers.add(cc); CL.name = (full ? "FULL_" : "CARD_") + B.id; CL.startTime = B.t0; CL.inPoint = B.t0; CL.outPoint = outT;
                CL.motionBlur = true;
                if (B.mode === "hook") {
                    CL.property("ADBE Transform Group").property("ADBE Position").setValue([W / 2, ch / 2]);
                    var hm = CL.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), hsS = new Shape();
                    hsS.vertices = [[0, -50], [W, -50], [W, ch - 60], [0, ch - 60]]; hsS.closed = true;
                    hm.property("ADBE Mask Shape").setValue(hsS); hm.property("ADBE Mask Feather").setValue([0, 160]);
                }
                if (!full) {
                    CL.property("ADBE Transform Group").property("ADBE Position").setValue([CARD.x, CARD.y]);
                    maskRound(CL, CARD.w, CARD.h, CARD.r); shadow(CL, 130, 16, 46);
                    enterSoft(CL, B.t0, "card", prevFullAt(B.t0));
                    if (nextMode === "recap") { CL.outPoint = B.t1 + 0.32; fadeOut(CL, B.t1); }
                } else if (B.t0 > 0.05) enterSoft(CL, B.t0, "full", prevFullAt(B.t0));   // Oregon v1: hard cut after a full-frame beat (a fade showed the grid at every cut)
            } else if (B.mode === "pres") {
                var PL = main.layers.add(srcItem); PL.name = "PRES_full_" + B.id; PL.audioEnabled = false;
                PL.startTime = 0; PL.inPoint = B.t0; PL.outPoint = outT;
                var base = H / srcItem.height * 100, T = PL.property("ADBE Transform Group");
                // framing: anchor (source px) placed at presPos; defaults suit a landscape source. For a vertical source set
                // CFG.presAnchor/presPos so the frame is covered at pz[0] (top = presPos.y - anchor.y*scale <= 0, etc.)
                var pa = CFG.presAnchor || [HEAD[0], 420], pp = CFG.presPos || [W / 2, 700], pm = CFG.presMul || 1.13;
                T.property("ADBE Anchor Point").setValue(pa);
                T.property("ADBE Position").setValue(pp);
                var pz = B.pz || [100, 110], z0 = base * pz[0] / 100 * pm, z1 = base * pz[1] / 100 * pm;
                var Sc = T.property("ADBE Scale"), settle = (B.trans === "flash") ? 1.12 : null;
                var presScale = function (S) {   // edit-chaserslab: pzKeys (staircase) or the classic 2-key zoom
                    if (B.pzKeys && typeof clScaleKeys === "function") { clScaleKeys(S, B.pzKeys, base * pm, settle, B.t0); return; }
                    var s0 = settle || 1.03;
                    S.setValueAtTime(B.t0, [z0 * s0, z0 * s0]); S.setValueAtTime(B.t0 + 0.32, [z0 * 1.005, z0 * 1.005]); S.setValueAtTime(B.t1, [z1, z1]);
                    easeAll(S, 60);
                };
                presScale(Sc);
                PL.motionBlur = true;
                if (B.behind && lumaItem) {   // text behind head: texts above the presenter, then the presenter cutout in front
                    for (var bh = 0; bh < B.behind.length; bh++) { var BX = B.behind[bh];
                        if (BX.shape === "O" && typeof clNeonO === "function") { clNeonO(BX, outT); continue; }
                        if (BX.img) {   // V49 v2: real-photo cutout (PNG) rising from behind the presenter, presenter cutout stays in front
                            var bii = media(BX.img), bil = main.layers.add(bii); bil.name = "BEHIND_IMG_" + B.id + "_" + bh;
                            bil.inPoint = BX.t0; bil.outPoint = (BX.t1 === undefined) ? outT : BX.t1;
                            var bsc = (BX.h || 700) / bii.height * 100, BTi = bil.property("ADBE Transform Group");
                            BTi.property("ADBE Position").setValue([BX.x || W / 2, BX.y]);
                            BTi.property("ADBE Scale").setValue([bsc, bsc]); if (BX.rot) BTi.property("ADBE Rotate Z").setValue(BX.rot);
                            BTi.property("ADBE Position").expression = "var t=time-inPoint;var p=Math.max(0,Math.min(t/0.6,1));var e=1-Math.exp(-6*p)*Math.cos(7.5*p);if(p>=1)e=1;value+[0," + (BX.rise || 420) + "*(1-e)-t*4]";
                            BTi.property("ADBE Scale").expression = "var t=time-inPoint;var p=Math.max(0,Math.min(t/0.45,1));var k=0.9+0.1*(1-Math.pow(1-p,3));value*k*(1+0.03*Math.min(1,t/Math.max(0.5,outPoint-inPoint)))";
                            BTi.property("ADBE Opacity").expression = "var t=time-inPoint;var a=Math.min(100,100*t/0.15);var e=outPoint-time;var d=0.18;(outPoint<thisComp.duration-0.05&&e<d)?a*Math.pow(Math.max(0,e)/d,1.5):a";
                            if (BX.glow) { var bgl = bil.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
                                bgl.property("ADBE Drop Shadow-0001").setValue(C.o); bgl.property("ADBE Drop Shadow-0002").setValue(170);
                                bgl.property("ADBE Drop Shadow-0004").setValue(0); bgl.property("ADBE Drop Shadow-0005").setValue(BX.glow); }
                            if (BX.fadeBottom) {   // cropped cutout (straight bottom edge): feathered mask hides the edge
                                var fbw = bii.width, fbh = bii.height, fbm = bil.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), fbS = new Shape();
                                fbS.vertices = [[-50, -50], [fbw + 50, -50], [fbw + 50, fbh * (1 - BX.fadeBottom / 2)], [-50, fbh * (1 - BX.fadeBottom / 2)]]; fbS.closed = true;
                                fbm.property("ADBE Mask Shape").setValue(fbS); fbm.property("ADBE Mask Feather").setValue([0, fbh * BX.fadeBottom]);
                            }
                            shadow(bil, 120, 8, 40); bil.motionBlur = true; continue;
                        }
                        var btl = mkText(BX.text, F[BX.font || "kw"] || BX.font, BX.size || 260, C[BX.color || "o"], BX.x || W / 2, BX.y, "BEHIND_" + B.id + "_" + bh, main, BX.fitW || (W - 100));
                        btl.inPoint = BX.t0; btl.outPoint = (BX.t1 === undefined) ? outT : BX.t1; shadow(btl, 110, 6, 30);
                        animate(btl, BX.kind || "kinetic", BX); }
                    if (!presCutComp) {
                        presCutComp = proj.items.addComp("PRES_SRC_CUT", srcItem.width, srcItem.height, 1, DUR, FPS); presCutComp.parentFolder = fPre;
                        var pcS = presCutComp.layers.add(srcItem); pcS.audioEnabled = false; pcS.name = "SRC";
                        var pcM = presCutComp.layers.add(lumaItem); pcM.name = "MATTE_luma";
                        pcS.startTime = 0; pcM.startTime = 0;
                        try { pcS.setTrackMatte(pcM, TrackMatteType.LUMA); } catch (etm2) { pcM.moveBefore(pcS); pcS.trackMatteType = TrackMatteType.LUMA; }
                    }
                    var PC2 = main.layers.add(presCutComp); PC2.name = "PRES_full_cut_" + B.id; PC2.startTime = 0; PC2.inPoint = B.t0; PC2.outPoint = outT;
                    var T2 = PC2.property("ADBE Transform Group");
                    T2.property("ADBE Anchor Point").setValue(pa); T2.property("ADBE Position").setValue(pp);
                    var S2 = T2.property("ADBE Scale");
                    presScale(S2); PC2.motionBlur = true;
                }
                var gs = main.layers.addSolid([0, 0, 0], "PRES_shade_" + B.id, W, H, 1, DUR); gs.startTime = 0; gs.inPoint = B.t0; gs.outPoint = outT;
                var gm = gs.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), gS = new Shape();
                gS.vertices = [[-100, H - 590], [W + 100, H - 590], [W + 100, H + 100], [-100, H + 100]]; gS.closed = true;
                gm.property("ADBE Mask Shape").setValue(gS); gm.property("ADBE Mask Feather").setValue([0, 300]);
                gs.property("ADBE Transform Group").property("ADBE Opacity").setValue(68);
            } else if (B.mode === "mg") {
                if (!MG[B.scene]) throw new Error("no MG spec for scene " + B.scene);
                var MGc = (MG[B.scene].cl && typeof clScene === "function") ? clScene(B.scene, MG[B.scene], B.t1 - B.t0) : mgFromSpec(B.scene, MG[B.scene], B.t1 - B.t0);
                var ML = main.layers.add(MGc); ML.name = "MG_" + B.scene; ML.startTime = B.t0; ML.inPoint = B.t0; ML.outPoint = B.t1;
                log("MG " + B.scene + " built: " + MGc.name);
            }
            if (B.mode === "hook" && matteItem) {   // presenter cutout over the hook band (refs grammar)
                var HL = main.layers.add(matteItem); HL.name = "PRES_cutout_hook"; HL.startTime = 0; HL.inPoint = B.t0; HL.outPoint = B.t1;
                var hs = CFG.hookCutScale || 118, HT = HL.property("ADBE Transform Group");
                HT.property("ADBE Anchor Point").setValue([HEAD[0], 200]);
                HT.property("ADBE Position").setValue([W / 2, CFG.hookCutY || 1010]);
                HT.property("ADBE Scale").setValueAtTime(B.t0, [hs, hs]); HT.property("ADBE Scale").setValueAtTime(B.t1, [hs * 1.05, hs * 1.05]);
                easeAll(HT.property("ADBE Scale"), 33);
                try { setP(HL.property("ADBE Effect Parade").addProperty("ADBE Simple Choker"), "Choke Matte", 1.0); } catch (ec) { log("  no choker"); }
                shadow(HL, 110, 0, 40);
            }
        }

        // DrJ v2 (user 2026-11-10): the frame-break head must sit IN FRONT of the top card, never under it.
        // Breakouts were added before the beat loop, so every CARD_ layer stacked above them; lift them (texts/transitions come later, stay on top).
        var boL = [];
        for (var li2 = 1; li2 <= main.numLayers; li2++) { if (main.layer(li2).name.indexOf("PRES_breakout_") === 0) boL.push(main.layer(li2)); }
        for (var bi = 0; bi < boL.length; bi++) boL[bi].moveToBeginning();
        log("breakout above cards: " + boL.length);

        // ---------- text layers ----------
        for (var q = 0; q < EDL.texts.length; q++) {
            var X = EDL.texts[q], col = C[X.color || "w"], tl;
            step = "text " + X.id;
            if (X.kind === "neon" && typeof clNeon === "function") { clNeon(X); continue; }
            if (X.kind === "cl" && typeof clText === "function") { clText(main, X); continue; }   // v3 key lines (slam / track / blur / marker)
            if (X.kind === "row") {   // recap plate: number + Thai text, left-aligned in a dark plate
                var plate = main.layers.addShape(); plate.name = "P_" + X.id;
                var pg = plate.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
                var prc = pg.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
                prc.property("ADBE Vector Rect Size").setValue([W - 120, 170]); prc.property("ADBE Vector Rect Roundness").setValue(28);
                pg.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(C.k);
                plate.property("ADBE Transform Group").property("ADBE Position").setValue([W / 2, X.y - 50]);
                plate.inPoint = X.t0; plate.outPoint = X.t1; shadow(plate, 110, 10, 30);
                enterSoft(plate, X.t0, "card");
                var tn = mkText(X.num, F.num, 150, C.o, 0, X.y, "N_" + X.id);
                var tv = tn.property("ADBE Text Properties").property("ADBE Text Document"), vv = tv.value; vv.justification = ParagraphJustification.LEFT_JUSTIFY; tv.setValue(vv);
                tn.property("ADBE Transform Group").property("ADBE Position").setValue([100, X.y]);
                tn.inPoint = X.t0 + 0.08; tn.outPoint = X.t1; animate(tn, "num");
                var tt = mkText(X.text, F.thai, 80, C.w, 0, X.y - 12, "T_" + X.id);
                var tv2 = tt.property("ADBE Text Properties").property("ADBE Text Document"), vv2 = tv2.value; vv2.justification = ParagraphJustification.LEFT_JUSTIFY; tv2.setValue(vv2);
                var nr = tn.sourceRectAtTime(X.t0 + 1, false);
                tt.property("ADBE Transform Group").property("ADBE Position").setValue([100 + nr.left + nr.width + 36, X.y - 14]);
                tt.inPoint = X.t0 + 0.16; tt.outPoint = X.t1; animate(tt, "thai");
                continue;
            }
            if (X.kind === "tag") {   // small tag (e.g. "ภาพประกอบ AI"), bottom-right inside the B-roll card
                tl = mkText(X.text, F.label, 30, C.w, 0, X.y, X.id);
                var tdv = tl.property("ADBE Text Properties").property("ADBE Text Document"), tvv = tdv.value; tvv.justification = ParagraphJustification.RIGHT_JUSTIFY; tdv.setValue(tvv);
                tl.property("ADBE Transform Group").property("ADBE Position").setValue([CARD.x + CARD.w / 2 - 34, X.y]);
                tl.inPoint = X.t0; tl.outPoint = X.t1; pill(tl, "PILL_" + X.id, C.k, 14, 9); animate(tl, "label"); continue;
            }
            // no size given: label 50 px; everything else is set as large as fits the safe width (max 280 px)
            var size = X.size;
            if (!size) size = (X.kind === "label") ? 50 : 280;
            var tfont = F[X.font || X.kind] || F.thai;   // kinds without their own face (e.g. "kinetic") use X.font or Thai
            tl = mkText(X.count ? mcFmt(X.count.to, X.count) : X.text, tfont, size, (X.kind === "label") ? C.w : col, X.x || W / 2, X.y, X.id);   // count: laid out with the final value
            tl.inPoint = X.t0; tl.outPoint = X.t1;
            if (X.kind === "label") pill(tl, "PILL_" + X.id, C.k, 26, 16);
            else shadow(tl, (X.kind === "num") ? 120 : 140, 3, 26);
            animate(tl, X.kind, X);
            if (X.count) mcCount(tl, X.count);   // motion-craft counter
        }

        // ---------- edit-chaserslab: word-timed captions, then transitions on top (they glitch the captions too, as in R3) ----------
        if (EDL.caps && typeof clCaptions === "function") { step = "captions"; clCaptions(EDL.caps); }
        if (CFG.typeOverlay) {   // edit-chaserslab v2: all captions / kinetic type rendered in Remotion (ProRes 4444 with alpha)
            step = "type overlay"; var toI = imp(CFG.typeOverlay); var TO = main.layers.add(toI); TO.name = "TYPE_OVERLAY (Remotion)"; TO.startTime = 0; TO.audioEnabled = false;
            log("type overlay: " + toI.width + "x" + toI.height + " " + toI.duration.toFixed(2) + "s alpha=" + (toI.mainSource.hasAlpha ? "yes" : "NO"));
        }
        if (typeof clTransitions === "function") { step = "transitions"; clTransitions(EDL.beats); }

        // ---------- audio + order ----------
        step = "audio";
        var AU = main.layers.add(srcItem); AU.name = "SRC_AUDIO (original speech)"; AU.enabled = false; AU.audioEnabled = true; AU.moveToEnd();
        bg.moveToEnd(); sweepL.moveBefore(bg);

        var bad = 0;   // expression sweep over MAIN
        function sweep(g, owner) { for (var w = 1; w <= g.numProperties; w++) { var pr = g.property(w);
            if (pr.propertyType === PropertyType.PROPERTY) { if (pr.canSetExpression && pr.expression !== "" && pr.expressionError !== "") { bad++; log("EXPR ERR " + owner + ": " + pr.expressionError); } }
            else sweep(pr, owner); } }
        for (var x = 1; x <= main.numLayers; x++) sweep(main.layer(x), main.layer(x).name);
        // structural check: which comp does each MG layer use (guards against silent scene swaps)
        for (var y2 = 1; y2 <= main.numLayers; y2++) { var ly = main.layer(y2); if (/^MG_/.test(ly.name)) log("check " + ly.name + " -> " + ly.source.name); }
        log("layers: " + main.numLayers + ", expression errors: " + bad);
        // motion-craft: the MAIN sweep never looked inside MG scene comps; count their expression errors on a separate line
        var badMain = bad, nMgC = 0;
        for (var pi = 1; pi <= proj.numItems; pi++) { var pit = proj.item(pi);
            if (pit instanceof CompItem && /^MG_/.test(pit.name)) { nMgC++; for (var x3 = 1; x3 <= pit.numLayers; x3++) sweep(pit.layer(x3), pit.name + "/" + pit.layer(x3).name); } }
        log("mg comps: " + nMgC + ", mg expression errors: " + (bad - badMain));
        app.endUndoGroup();
        var pf = new Folder(P + "project"); if (!pf.exists) pf.create();   // DrJ 2026-11-10: a missing project/ folder made the save fail
        proj.save(new File(P + "project/" + CFG.saveAs));
        log("saved " + proj.file.fsName);
        if (CFG.quitWhenDone) { LOG.close(); LOG = null; app.quit(); return; }
        main.openInViewer();
    } catch (e) { log("ERR at [" + step + "]: " + e.toString() + " line " + e.line); try { app.endUndoGroup(); } catch (e2) {} }
    if (LOG) LOG.close();
})();

