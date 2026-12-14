// cl_lib.jsx - edit-chaserslab additions (Oregon Jersey v1, 2026-11-07). Evaluated INSIDE build_reel.jsx's closure after
// mg_lib.jsx, so it sees: proj, main, W, H, FPS, DUR, C, F, CFG, EDL, mkText, setP, easeAll, shadow, media, log, fPre.
// Adds (edit-kit §9): word-timed captions + hero box, neon text, neon "O" behind the head, glitch / flash transitions,
// grid MG scenes (shape icons, growing circles, B&W cutouts with blur-in, highlight cycling, slam / tracking type).
// ES3 only (ExtendScript): var, function, no Array.map.

var CL = CFG.cl || {};
var ACC = C.y || C.o;                                  // accent (Oregon yellow)
var DARK = C.g || [0.04, 0.16, 0.11];                  // dark green tint
var BLACK = [0.02, 0.02, 0.02];

function clNum(a) { return "[" + a.join(",") + "]"; }
function clShape(comp, name) { var L = comp.layers.addShape(); L.name = name; return L; }
function clGroup(parent, name) {
    var g = parent.property("ADBE Root Vectors Group") ? parent.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group")
                                                      : parent.property("ADBE Vectors Group").addProperty("ADBE Vector Group");
    if (name) g.name = name; return g;
}
function clPath(g, pts, closed) {
    var p = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group"), s = new Shape();
    s.vertices = pts; s.closed = closed; p.property("ADBE Vector Shape").setValue(s); return p;
}
function clEllipse(g, w, h) { var e = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse"); e.property("ADBE Vector Ellipse Size").setValue([w, h]); return e; }
function clRect(g, w, h, r) { var e = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect"); e.property("ADBE Vector Rect Size").setValue([w, h]); e.property("ADBE Vector Rect Roundness").setValue(r || 0); return e; }
function clFill(g, col) { var f = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill"); f.property("ADBE Vector Fill Color").setValue(col); return f; }
function clStroke(g, col, w) {
    var s = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
    s.property("ADBE Vector Stroke Color").setValue(col); s.property("ADBE Vector Stroke Width").setValue(w);
    try { s.property("ADBE Vector Stroke Line Join").setValue(2); s.property("ADBE Vector Stroke Line Cap").setValue(2); } catch (e) {}
    return s;
}
function clGlow(layer, col, radius, intensity, thr) {   // neon bloom: glow tinted with the accent
    var g = layer.property("ADBE Effect Parade").addProperty("ADBE Glo2");
    setP(g, "Glow Threshold", (thr === undefined) ? 35 : thr); setP(g, "Glow Radius", radius); setP(g, "Glow Intensity", intensity);
    setP(g, "Glow Colors", 2); setP(g, "Color A", col); setP(g, "Color B", [col[0] * 0.7, col[1] * 0.6, col[2] * 0.3]);
    return g;
}
function clTimes(L, t0, t1) { L.startTime = 0; L.inPoint = Math.max(0, t0); L.outPoint = t1; }
// damped overshoot pop (scale) and expo-out helpers as expression snippets
var POP = "var t=time-inPoint-D;var p=Math.min(1,Math.max(0,t/0.36));var s=(t<0)?0:((p>=1)?1:1-Math.exp(-6*p)*Math.cos(9*p));value*s";
var FLICK_OUT = "var e=outPoint-time;(outPoint<thisComp.duration-0.05&&e<0.2)?((Math.floor(time*30)%2==0)?100:12):100";

// ---------------------------------------------------------------- captions (edit-kit §3, R7/R3)
// G = {id,t0,t1,y,text,ct:[per-char time],hero:[a,b]|null,heroT}
function clMeasure(s, font, size) {
    if (!s) return 0;
    var t = mkText(s, font, size, [1, 1, 1], W / 2, -500, "_measure", main, 99999);
    var r = t.sourceRectAtTime(0, false).width; t.remove(); return r;
}
function clCaption(G) {
    var font = F.cap || F.thai, size = CL.capSize || 78, maxW = W - 120;
    var full = clMeasure(G.text, font, size);
    if (full > maxW) { size = Math.floor(size * maxW / full); full = clMeasure(G.text, font, size); }
    var t = mkText(G.text, font, size, C.w, W / 2, G.y, "CAP_" + G.id, main, maxW + 40);
    clTimes(t, G.t0, G.t1);
    var A = t.property("ADBE Text Properties").property("ADBE Text Animators");
    // BUILD: every character waits for its word time, then 3 f blur-in + 18 px rise
    var a1 = A.addProperty("ADBE Text Animator"); a1.name = "BUILD";
    var P1 = a1.property("ADBE Text Animator Properties");
    P1.addProperty("ADBE Text Opacity"); P1.addProperty("ADBE Text Blur"); P1.addProperty("ADBE Text Position 3D");
    P1.property("ADBE Text Opacity").setValue(0); P1.property("ADBE Text Blur").setValue([16, 16]); P1.property("ADBE Text Position 3D").setValue([0, 18, 0]);
    a1.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
    var s1 = a1.property("ADBE Text Selectors").property(1); s1.property("ADBE Text Range Type2").setValue(1);   // characters
    s1.property("ADBE Text Expressible Amount").expression = "var T=" + clNum(G.ct) + ";var i=Math.min(textIndex-1,T.length-1);" +
        "var p=Math.max(0,Math.min((time-T[i])/0.1,1));var e=1-Math.pow(1-p,3);var a=100*(1-e);[a,a,a]";
    if (G.hero) {   // hero word: dark fill + accent box wiping in from the left (10-20 f, linear)
        var a2 = A.addProperty("ADBE Text Animator"); a2.name = "HERO";
        a2.property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color");
        a2.property("ADBE Text Animator Properties").property("ADBE Text Fill Color").setValue(DARK);
        a2.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
        var s2 = a2.property("ADBE Text Selectors").property(1); s2.property("ADBE Text Range Type2").setValue(1);
        s2.property("ADBE Text Expressible Amount").expression = "var i=textIndex-1;var on=(i>=" + G.hero[0] + "&&i<" + G.hero[1] + "&&time>=" + G.heroT + ")?100:0;[on,on,on]";
        var hc = G.heroCp || G.hero;   // hero as code-point range for measuring (G.hero = AE character/cluster range for the fill)
        var x0 = W / 2 - full / 2 + clMeasure(G.text.substring(0, hc[0]), font, size);
        var hw = clMeasure(G.text.substring(hc[0], hc[1]), font, size);
        var r = t.sourceRectAtTime(G.t1 - 0.01, false), pad = 14;
        var bx = clShape(main, "CAPBOX_" + G.id), bg = clGroup(bx);
        clRect(bg, hw + 2 * pad, r.height + 18, 10); clFill(bg, ACC);
        bg.property("ADBE Vector Transform Group").property("ADBE Vector Position").setValue([(hw + 2 * pad) / 2, 0]);
        bx.property("ADBE Transform Group").property("ADBE Position").setValue([x0 - pad, G.y + r.top + r.height / 2]);
        var dur = Math.max(0.33, Math.min(0.66, hw / 450));
        bx.property("ADBE Transform Group").property("ADBE Scale").expression =
            "var p=Math.max(0,Math.min((time-" + G.heroT + ")/" + dur.toFixed(2) + ",1));[100*p,100]";
        clTimes(bx, G.heroT, G.t1); bx.moveAfter(t);
    }
    shadow(t, 140, 3, 18);
    return t;
}
function clCaptions(caps) { for (var i = 0; i < caps.length; i++) { if (i % 10 === 0) log("caption " + caps[i].id); clCaption(caps[i]); } log("captions: " + caps.length); }

// ---------------------------------------------------------------- neon text (R3): bloom write-on + flicker out
function clNeon(X, comp) {
    var c = comp || main, font = F[X.font] || F.neonB || F.kw;
    var t = mkText(X.text, font, X.size || 150, CL.neonCore || [1, 0.98, 0.82], X.x || W / 2, X.y, X.id, c, W - 120);
    clTimes(t, X.t0, X.t1);
    var A = t.property("ADBE Text Properties").property("ADBE Text Animators");
    var a = A.addProperty("ADBE Text Animator"); a.name = "NEON_IN";
    var P = a.property("ADBE Text Animator Properties");
    P.addProperty("ADBE Text Opacity"); P.addProperty("ADBE Text Blur"); P.addProperty("ADBE Text Scale 3D");
    P.property("ADBE Text Opacity").setValue(0); P.property("ADBE Text Blur").setValue([45, 45]); P.property("ADBE Text Scale 3D").setValue([135, 135, 100]);
    a.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
    var s = a.property("ADBE Text Selectors").property(1); s.property("ADBE Text Range Type2").setValue(1);
    s.property("ADBE Text Expressible Amount").expression =
        "var t=time-inPoint-0.025*(textIndex-1);var p=Math.max(0,Math.min(t/0.2,1));var e=1-Math.pow(1-p,3);var a=100*(1-e);[a,a,a]";
    t.property("ADBE Transform Group").property("ADBE Opacity").expression = FLICK_OUT;
    clGlow(t, ACC, 30, 2.2, 30); clGlow(t, ACC, 110, 0.9, 20);
    return t;
}

// ---------------------------------------------------------------- neon "O" behind the head (R3 neon logo): ring write-on + glow
function clNeonO(BX, t1, comp) {
    var L = clShape(comp || main, "NEON_O"), g = clGroup(L);
    clEllipse(g, BX.w || 420, BX.h || 500);
    var st = clStroke(g, ACC, BX.stroke || 46);
    var tr = g.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Trim");
    tr.property("ADBE Vector Trim End").expression = "var p=Math.max(0,Math.min((time-inPoint)/0.5,1));100*(1-Math.pow(1-p,2))";
    tr.property("ADBE Vector Trim Offset").setValue(-90);
    L.property("ADBE Transform Group").property("ADBE Position").setValue([BX.x || W / 2, BX.y]);
    L.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(BX.rot || -8);
    L.property("ADBE Transform Group").property("ADBE Opacity").expression = FLICK_OUT;
    clTimes(L, BX.t0, (BX.t1 === undefined) ? t1 : BX.t1);
    clGlow(L, ACC, 40, 2.0, 25); clGlow(L, ACC, 140, 1.0, 15);
    return L;
}

// ---------------------------------------------------------------- transitions (R3): glitch 9-11 f, accent/white flash 7 f
function clGlitch(T) {
    var a = main.layers.addSolid([1, 1, 1], "FX_glitch_" + T.toFixed(2), W, H, 1, DUR); a.adjustmentLayer = true; clTimes(a, T - 0.1, T + 0.27);
    var E = a.property("ADBE Effect Parade"), td = E.addProperty("ADBE Turbulent Displace");
    setP(td, "Size", 26); setP(td, "Complexity", 1.2);
    try { td.property("Amount").expression = "var d=time-" + T + ";var k=(d<0)?Math.max(0,1+d/0.1):Math.max(0,1-d/0.27);posterizeTime(15);seedRandom(7,false);k*random(40,110)"; } catch (e1) { log("  glitch amount n/a"); }
    try { td.property("Evolution").expression = "posterizeTime(15);seedRandom(9,false);random(0,3600)"; } catch (e2) {}
    var of = E.addProperty("ADBE Offset");
    try { of.property("Shift Center To").expression = "var d=Math.abs(time-" + T + ");posterizeTime(15);seedRandom(5,false);value+[(d<0.12)?random(-110,110):0,(d<0.06)?random(-30,30):0]"; } catch (e3) { log("  glitch offset n/a"); }
}
function clFlash(T) {   // 2 f accent build, 2 f white, 3 f accent fade over the new shot
    var f = 1 / FPS;
    var ac = main.layers.addSolid(ACC, "FX_flash_acc_" + T.toFixed(2), W, H, 1, DUR); clTimes(ac, T - 2 * f, T + 7 * f); ac.blendingMode = BlendingMode.ADD;
    ac.property("ADBE Transform Group").property("ADBE Opacity").expression = "var n=Math.round((time-" + T + ")*" + FPS + ");[45,80,0,0,70,45,20,8][Math.max(0,Math.min(7,n+2))]";
    var wh = main.layers.addSolid([1, 1, 1], "FX_flash_w_" + T.toFixed(2), W, H, 1, DUR); clTimes(wh, T, T + 3 * f);
    wh.property("ADBE Transform Group").property("ADBE Opacity").expression = "var n=Math.round((time-" + T + ")*" + FPS + ");[100,85,30][Math.max(0,Math.min(2,n))]";
}
function clTransitions(beats) {
    var n = 0;
    for (var i = 0; i < beats.length; i++) { var B = beats[i]; if (!B.trans || B.t0 < 0.05) continue;
        if (B.trans === "glitch") clGlitch(B.t0); else if (B.trans === "flash") clFlash(B.t0); n++; }
    log("transitions: " + n);
}

// ---------------------------------------------------------------- presenter zoom keys (R3 staircase push-ins)
function clScaleKeys(S, keys, mul, settle, t0) {   // keys [[programme t, %],...]; settle = start factor on a cut-in (e.g. 1.12)
    for (var k = 0; k < keys.length; k++) S.setValueAtTime(keys[k][0], [mul * keys[k][1] / 100, mul * keys[k][1] / 100]);
    if (settle) { var v0 = mul * keys[0][1] / 100; S.setValueAtTime(t0, [v0 * settle, v0 * settle]); S.setValueAtTime(t0 + 0.33, [v0, v0]); }
    var dims = (S.value instanceof Array) ? S.value.length : 1;
    for (var q = 1; q <= S.numKeys; q++) {
        S.setInterpolationTypeAtKey(q, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
        var ei = [], eo = [];
        for (var d = 0; d < dims; d++) { ei.push(new KeyframeEase(0, 85)); eo.push(new KeyframeEase(0, 20)); }
        S.setTemporalEaseAtKey(q, ei, eo);   // leaves a key fast, glides into the next one (expo-ish push)
    }
}

// ---------------------------------------------------------------- icons (flat shape layers, unit 100 px box)
var CL_ICON = {
    jersey: [[[-30, -45], [-12, -45], [-6, -37], [6, -37], [12, -45], [30, -45], [50, -24], [38, -9], [30, -17], [30, 46], [-30, 46], [-30, -17], [-38, -9], [-50, -24]]],
    pants: [[[-30, -46], [30, -46], [35, 46], [9, 46], [0, -4], [-9, 46], [-35, 46]]],
    helmet: [[[-44, 12], [-46, -10], [-36, -34], [-12, -46], [14, -44], [34, -32], [45, -10], [43, 8], [30, 12], [28, 30], [10, 30], [8, 15], [-30, 15]]]
};
function clIcon(comp, I) {   // I = {kind,x,y,size,color,t0,t1,delay,name}
    var L = clShape(comp, I.name || ("ICON_" + I.kind)), g = clGroup(L, "body");
    var paths = CL_ICON[I.kind];
    for (var p = 0; p < paths.length; p++) clPath(g, paths[p], true);
    clFill(g, I.color); clStroke(g, I.outline || [0.97, 0.97, 0.95], 3.5);
    if (I.kind === "helmet") {   // facemask + stripe
        var m = clGroup(L, "mask");
        clPath(m, [[30, 12], [54, 12], [54, 30], [28, 30]], false); clPath(m, [[40, 12], [40, 30]], false);
        clStroke(m, I.outline || [0.97, 0.97, 0.95], 4.5);
        var s = clGroup(L, "stripe"); clPath(s, [[-12, -46], [-2, -46], [-30, 14], [-38, 14]], true); clFill(s, I.stripe || ACC);
        s.moveTo(2);
    }
    if (I.kind === "jersey") { var nb = clGroup(L, "num"); clRect(nb, 22, 26, 3); clStroke(nb, I.outline || [0.97, 0.97, 0.95], 3); }
    var T = L.property("ADBE Transform Group");
    T.property("ADBE Position").setValue([I.x, I.y]); T.property("ADBE Scale").setValue([I.size, I.size]);
    T.property("ADBE Scale").expression = POP.replace("D", (I.delay || 0).toFixed(3));
    shadow(L, 120, 10, 30);
    clTimes(L, I.t0, I.t1);
    return L;
}

// ---------------------------------------------------------------- scene background: black + scrolling grid + accent floor (R1/R2)
function clGridBg(comp, dur) {
    var b = comp.layers.addSolid(BLACK, "BG_black", W, H, 1, dur);
    var G = clShape(comp, "BG_grid_lines"), cell = CL.cell || 90;
    var gv = clGroup(G, "v"); clPath(gv, [[-W / 2 - cell, -H / 2 - cell], [-W / 2 - cell, H / 2 + cell]], false); clStroke(gv, [1, 1, 1], 2);
    var rv = gv.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater");
    rv.property("ADBE Vector Repeater Copies").setValue(Math.ceil(W / cell) + 3);
    rv.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([cell, 0]);
    var gh = clGroup(G, "h"); clPath(gh, [[-W / 2 - cell, -H / 2 - cell], [W / 2 + cell, -H / 2 - cell]], false); clStroke(gh, [1, 1, 1], 2);
    var rh = gh.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater");
    rh.property("ADBE Vector Repeater Copies").setValue(Math.ceil(H / cell) + 3);
    rh.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0, cell]);
    G.property("ADBE Transform Group").property("ADBE Position").setValue([W / 2, H / 2]);
    G.property("ADBE Transform Group").property("ADBE Position").expression = "value+[0,(time*" + (CL.gridSpeed || 60) + ")%" + cell + "]";
    G.property("ADBE Transform Group").property("ADBE Opacity").setValue(9);
    var fl = comp.layers.addSolid(BLACK, "BG_floor", W, H, 1, dur);
    var r = fl.property("ADBE Effect Parade").addProperty("ADBE Ramp");
    setP(r, "Start of Ramp", [W / 2, H]); setP(r, "Start Color", [ACC[0] * 0.5, ACC[1] * 0.42, ACC[2] * 0.12]);
    setP(r, "End of Ramp", [W / 2, H * 0.5]); setP(r, "End Color", [0, 0, 0]);
    fl.blendingMode = BlendingMode.ADD;
    return b;
}

// ---------------------------------------------------------------- scene pieces
function clPhoto(comp, P) {   // {media,x,y,h,t0,t1,bw,blurIn,name}
    var it = media(P.media), L = comp.layers.add(it); L.name = P.name || ("PHOTO_" + P.media);
    var sc = P.h / it.height * 100, T = L.property("ADBE Transform Group");
    T.property("ADBE Position").setValue([P.x, P.y]);
    T.property("ADBE Scale").setValueAtTime(P.t0, [sc * 1.07, sc * 1.07]); T.property("ADBE Scale").setValueAtTime(P.t1, [sc, sc]); easeAll(T.property("ADBE Scale"), 70);
    var E = L.property("ADBE Effect Parade");
    if (P.bw) { setP(E.addProperty("ADBE Tint"), "Amount to Tint", 100); var bc = E.addProperty("ADBE Brightness & Contrast 2"); setP(bc, "Contrast", 18); }
    if (P.blurIn) { var gb = E.addProperty("ADBE Gaussian Blur 2"); setP(gb, "Repeat Edge Pixels", 0);
        gb.property("Blurriness").setValueAtTime(P.t0, 60); gb.property("Blurriness").setValueAtTime(P.t0 + P.blurIn, 0); easeAll(gb.property("Blurriness"), 80); }
    shadow(L, 140, 0, 60);
    clTimes(L, P.t0, P.t1);
    return L;
}
function clCircles(comp, R) {   // {x,y,r0,r1,t0,t1,color,width,op,fill}
    var L = clShape(comp, R.name || "CIRCLE"), g = clGroup(L);
    var e = clEllipse(g, 2 * R.r0, 2 * R.r0);
    e.property("ADBE Vector Ellipse Size").expression = "var p=Math.max(0,Math.min((time-" + R.t0 + ")/" + (R.t1 - R.t0) + ",1));var r=" + R.r0 + "+(" + (R.r1 - R.r0) + ")*p;[2*r,2*r]";
    if (R.fill) { clFill(g, R.fill); var gb = L.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2"); setP(gb, "Blurriness", R.blur || 90); }
    else clStroke(g, R.color || ACC, R.width || 6);
    L.property("ADBE Transform Group").property("ADBE Position").setValue([R.x, R.y]);
    L.property("ADBE Transform Group").property("ADBE Opacity").setValue((R.op === undefined) ? 100 : R.op);
    clTimes(L, R.t0, R.t1);
    return L;
}
function clHighlight(comp, Hh) {   // box jumping between rows (posterized random) - "everything pairs with everything"
    var L = clShape(comp, Hh.name || "HILITE"), g = clGroup(L);
    clRect(g, Hh.w, Hh.h, 18); clStroke(g, ACC, 7);
    L.property("ADBE Transform Group").property("ADBE Position").expression =
        "posterizeTime(" + (Hh.hz || 6) + ");seedRandom(" + (Hh.seed || 1) + ",false);var ys=" + clNum(Hh.ys) + ";[" + Hh.x + ",ys[Math.floor(random(ys.length))]]";
    clGlow(L, ACC, 25, 1.2, 30);
    clTimes(L, Hh.t0, Hh.t1);
    return L;
}
function clText(comp, X) {   // {text,font,size,color,x,y,t0,t1,anim: slam|track|blur|neon}
    if (X.anim === "neon") return clNeon(X, comp);
    var col = (X.color instanceof Array) ? X.color : (X.color === "acc" ? ACC : (C[X.color || "w"] || C.w));
    var t = mkText(X.text, F[X.font || "kw"] || X.font, X.size || 120, col, X.x || W / 2, X.y, X.name || ("T_" + X.text), comp, X.anim === "marker" ? Math.min(X.maxW || 800, 800) : (X.maxW || (W - 120)));
    clTimes(t, X.t0, X.t1);
    var T = t.property("ADBE Transform Group");
    var r0 = t.sourceRectAtTime(X.t0 + 0.01, false);   // AND1 v3: measure before any animator moves / blurs the glyphs
    if (X.anim === "marker") {   // AND1 v3: box wipes in, the dark text is revealed by the same wipe so it never sits outside the box
        var p0 = T.property("ADBE Position").value, pad = 30, bw = r0.width + 2 * pad, bh = r0.height + 34;
        var bx = clShape(comp, "MARKER_" + (X.id || X.text)), bg = clGroup(bx);
        clRect(bg, bw, bh, 12); clFill(bg, ACC);
        bg.property("ADBE Vector Transform Group").property("ADBE Vector Position").setValue([bw / 2, 0]);
        bx.property("ADBE Transform Group").property("ADBE Position").setValue([p0[0] + r0.left - pad, p0[1] + r0.top + r0.height / 2]);
        bx.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(-1.0);
        var EZ = "var p=Math.max(0,Math.min((time-inPoint)/0.32,1));var e=1-Math.pow(1-p,3);";
        bx.property("ADBE Transform Group").property("ADBE Scale").expression = EZ + "[100*e,100]";
        clTimes(bx, X.t0, X.t1); bx.moveAfter(t);
        var d = t.property("ADBE Text Properties").property("ADBE Text Document"), v = d.value; v.fillColor = DARK; d.setValue(v);
        // reveal mask in the text layer's own space, its right edge riding the box's right edge (same easing)
        var mk = t.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), l0 = r0.left - pad, t0 = r0.top - 60, b0 = r0.top + r0.height + 60;
        mk.property("ADBE Mask Shape").expression = EZ + "var x=" + l0 + "+" + bw + "*e;createPath([[" + l0 + "," + t0 + "],[x," + t0 + "],[x," + b0 + "],[" + l0 + "," + b0 + "]],[],[],true)";
        clGlow(bx, ACC, 30, 0.8, 50);
        return t;
    }
    if (X.anim === "slam") {
        T.property("ADBE Scale").expression = "var t=time-inPoint;var p=Math.max(0,Math.min(t/0.22,1));var e=1-Math.pow(1-p,4);value*(1.7-0.7*e)";
        T.property("ADBE Opacity").expression = "var t=time-inPoint;Math.min(100,t/0.05*100)";
    } else if (X.anim === "track") {
        var A = t.property("ADBE Text Properties").property("ADBE Text Animators"), a = A.addProperty("ADBE Text Animator"); a.name = "TRACK";
        a.property("ADBE Text Animator Properties").addProperty("ADBE Text Tracking Amount");
        a.property("ADBE Text Animator Properties").property("ADBE Text Tracking Amount").setValue(260);
        a.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity"); a.property("ADBE Text Animator Properties").property("ADBE Text Opacity").setValue(0);
        a.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
        a.property("ADBE Text Selectors").property(1).property("ADBE Text Expressible Amount").expression =
            "var p=Math.max(0,Math.min((time-inPoint)/0.42,1));var e=1-Math.pow(1-p,4);var a=100*(1-e);[a,a,a]";
    } else {   // blur rise
        var A2 = t.property("ADBE Text Properties").property("ADBE Text Animators"), b = A2.addProperty("ADBE Text Animator"); b.name = "IN";
        var P = b.property("ADBE Text Animator Properties"); P.addProperty("ADBE Text Opacity"); P.addProperty("ADBE Text Blur"); P.addProperty("ADBE Text Position 3D");
        P.property("ADBE Text Opacity").setValue(0); P.property("ADBE Text Blur").setValue([20, 20]); P.property("ADBE Text Position 3D").setValue([0, 30, 0]);
        b.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
        b.property("ADBE Text Selectors").property(1).property("ADBE Text Range Type2").setValue(1);
        b.property("ADBE Text Selectors").property(1).property("ADBE Text Expressible Amount").expression =
            "var t=time-inPoint-0.02*(textIndex-1);var p=Math.max(0,Math.min(t/0.2,1));var e=1-Math.pow(1-p,3);var a=100*(1-e);[a,a,a]";
    }
    if (X.glow) clGlow(t, ACC, 35, 1.4, 40);
    shadow(t, 130, 4, 24);
    return t;
}

// ---------------------------------------------------------------- MG scene builder (mode "mg" with MG[id].cl = true)
function clScene(id, S, dur) {
    var c = proj.items.addComp("MG_" + id + "_CL", W, H, 1, dur, FPS); c.parentFolder = fPre;
    clGridBg(c, dur);
    var k;
    if (S.circles) for (k = 0; k < S.circles.length; k++) clCircles(c, S.circles[k]);
    if (S.photos) for (k = 0; k < S.photos.length; k++) clPhoto(c, S.photos[k]);
    if (S.icons) for (k = 0; k < S.icons.length; k++) clIcon(c, S.icons[k]);
    if (S.highlights) for (k = 0; k < S.highlights.length; k++) clHighlight(c, S.highlights[k]);
    if (S.texts) for (k = 0; k < S.texts.length; k++) clText(c, S.texts[k]);
    return c;
}
log("cl_lib loaded");
