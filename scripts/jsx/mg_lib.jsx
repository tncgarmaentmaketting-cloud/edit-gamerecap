// mg_lib.jsx - data-driven editorial Motion Graphics scenes (evaluated INSIDE build_reel.jsx's closure: uses proj, W, H,
// FPS, C, F, fPre, media, mkText, animate, pill, shadow, easeAll, log).
// A scene spec (see references/mg-spec.md) becomes: 3D comp with one camera (dolly + drift, depth of field, rack focus)
// -> FX wrapper comp: chromatic aberration (R/G/B Shift Channels in ADD, radial scale offsets >= 100 %, burst at the cuts),
// Camera Lens Blur through a radial blur map, glow/halation, fractal film grain, vignette, exposure flash on the cut in.
// Times are scene-local seconds; the string "end" means the scene duration.
// ExtendScript traps (all hit on real jobs): no nested ternaries; re-acquire effects after adding more effects to the
// same layer; never multiply arrays by numbers.
// motion-craft (2026-11-17): mgT3D / mg2D / mgTag / behind texts pass their spec to animate() so texts can use `reveal`
// (engine: build_reel.jsx revealText; MIT sources listed in E:/Ai editing/.claude/skills/motion-craft/references/adoption.md).
var ZC = 2666.7;   // camera zoom: a layer at z=0 with the camera at z=-ZC appears 1:1
function mgFind(g, name) {
    for (var i = 1; i <= g.numProperties; i++) { var p = g.property(i); if (p.name === name) return p;
        if (p.propertyType !== PropertyType.PROPERTY) { var r = mgFind(p, name); if (r) return r; } }
    return null;
}
function mgSet(fx, name, v) { var p = mgFind(fx, name); if (!p) { log("  mg param n/a: " + name); return null; }
    try { p.setValue(v); } catch (e) { log("  mg set fail " + name + ": " + e.toString()); } return p; }
function tp(L, mn) { return L.property("ADBE Transform Group").property(mn); }
function mgKeys(prop, list, inf) {
    for (var i = 0; i < list.length; i++) prop.setValueAtTime(list[i][0], list[i][1]);
    for (var k = 1; k <= prop.numKeys; k++) {
        prop.setInterpolationTypeAtKey(k, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
        var spatial = prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL || prop.propertyValueType === PropertyValueType.TwoD_SPATIAL;
        var dims = 1, e = [];
        if (!spatial && (prop.value instanceof Array)) dims = prop.value.length;
        for (var d = 0; d < dims; d++) e.push(new KeyframeEase(0, inf || 70));
        prop.setTemporalEaseAtKey(k, e, e);
        if (spatial) { prop.setSpatialAutoBezierAtKey(k, false); prop.setSpatialContinuousAtKey(k, false); prop.setSpatialTangentsAtKey(k, [0, 0, 0], [0, 0, 0]); }
    }
}
function camZAt(K, t) {
    if (t <= K[0][0]) return K[0][2];
    for (var i = 1; i < K.length; i++) if (t <= K[i][0]) { var a = K[i - 1], b = K[i], u = (t - a[0]) / (b[0] - a[0]); return a[2] + (b[2] - a[2]) * u; }
    return K[K.length - 1][2];
}
function maxDist(K, z, t0, t1) { var m = 0; for (var t = t0; t <= t1 + 0.001; t += 0.1) m = Math.max(m, z - camZAt(K, t)); return m; }
function mgFade(L, t0, t1, fin, fout, top) {
    var O = tp(L, "ADBE Opacity"), k = [], v = (top === undefined) ? 100 : top;
    if (fin > 0) { k.push([t0, 0]); k.push([t0 + fin, v]); }
    if (fout > 0) { k.push([t1 - fout, v]); k.push([t1, 0]); }
    if (k.length) mgKeys(O, k, 50); else O.setValue(v);
}
function mgCamera(c, K, aperture) {
    var cam = c.layers.addCamera("CAM", [W / 2, H / 2]);
    var o = cam.property("ADBE Camera Options Group");
    o.property("ADBE Camera Zoom").setValue(ZC);
    o.property("ADBE Camera Depth of Field").setValue(1);
    o.property("ADBE Camera Aperture").setValue(aperture);
    o.property("ADBE Camera Blur Level").setValue(100);
    var pk = [], ak = [];
    for (var i = 0; i < K.length; i++) { var cy = (K[i][3] === undefined) ? H / 2 : K[i][3];
        pk.push([K[i][0], [K[i][1], cy, K[i][2]]]); ak.push([K[i][0], [K[i][1], cy, K[i][2] + ZC]]); }
    mgKeys(tp(cam, "ADBE Position"), pk, 55); mgKeys(tp(cam, "ADBE Anchor Point"), ak, 55);
    return cam;
}
// two-node camera v2: CAM = [{t, pos:[x,y,z], poi:[x,y,z], zoom, roll}] - position and point of interest keyed separately
// (orbit, truck, pedestal/crane, tilt/pan via the POI, dolly, dolly-zoom via zoom, slight roll). Bezier eased like mgKeys.
function mgCamera2(c, CAM, aperture, blur, T) {
    var cam = c.layers.addCamera("CAM", [W / 2, H / 2]);
    var o = cam.property("ADBE Camera Options Group");
    o.property("ADBE Camera Zoom").setValue(ZC);
    o.property("ADBE Camera Depth of Field").setValue(1);
    o.property("ADBE Camera Aperture").setValue(aperture);
    o.property("ADBE Camera Blur Level").setValue(blur || 100);
    var pk = [], ak = [], zk = [], rk = [], i;
    for (i = 0; i < CAM.length; i++) { var k = CAM[i], t = T(k.t);
        pk.push([t, k.pos]); ak.push([t, k.poi || [k.pos[0], k.pos[1], k.pos[2] + ZC]]);
        if (k.zoom !== undefined) zk.push([t, k.zoom]);
        if (k.roll !== undefined) rk.push([t, k.roll]); }
    mgKeys(tp(cam, "ADBE Position"), pk, 55); mgKeys(tp(cam, "ADBE Anchor Point"), ak, 55);
    if (zk.length) mgKeys(o.property("ADBE Camera Zoom"), zk, 55);
    if (rk.length) mgKeys(tp(cam, "ADBE Rotate Z"), rk, 55);
    return cam;
}
function mgFocus(cam, FL, hunt) {   // rack focus: list of [time, layerName | z]; 0.6 s transitions
    // hunt {amp, dur, hz, decay, delay, from}: after every focus key (time >= from; held defocused for delay s) the lens hunts - starts defocused by amp*distance, swings past, locks (damped cosine)
    var s = "var cp=transform.position;function v(x){if(typeof x=='string'){var L=thisComp.layer(x);return length(L.toWorld(L.anchorPoint),cp);}return x-cp[2];}var F=[";
    for (var i = 0; i < FL.length; i++) s += (i ? "," : "") + "[" + FL[i][0] + "," + (typeof FL[i][1] === "string" ? "'" + FL[i][1] + "'" : FL[i][1]) + "]";
    s += "];var r=v(F[0][1]);for(var i=1;i<F.length;i++){var k=linear(time,F[i][0],F[i][0]+0.6,0,1);r=r*(1-k)+v(F[i][1])*k;}" + (hunt ? "var hk=-99;for(var j=0;j<F.length;j++)if(F[j][0]<=time&&F[j][0]>=" + (hunt.from || 0) + ")hk=F[j][0];var u=time-hk-" + (hunt.delay || 0) + ";if(hk>-99&&u<" + (hunt.dur || 0.8) + "){u=Math.max(0,u);r+=r*" + (hunt.amp || 0.3) + "*Math.exp(-" + (hunt.decay || 4.5) + "*u)*Math.cos(2*Math.PI*" + (hunt.hz || 2.2) + "*u);}" : "") + "Math.max(100,r)";
    cam.property("ADBE Camera Options Group").property("ADBE Camera Focus Distance").expression = s;
}
// focus hunting made visible: 2D adjustment layer above the 3D world (below 2D text/marks/tags), Camera Lens Blur whose
// radius pulses with the same damped curve as the focus hunt: blurred -> sharp -> softer -> sharp after every focus key.
function mgHuntBlur(c, FL, hunt, dur) {
    var a = c.layers.addSolid([1, 1, 1], "FX_focus_hunt", W, H, 1, dur); a.adjustmentLayer = true;
    var lb = a.property("ADBE Effect Parade").addProperty("ADBE Camera Lens Blur");
    var rp = mgFind(lb, "Blur Radius"); if (!rp) { log("  focus hunt: no Blur Radius"); return; }
    var s = "var F=[";
    for (var i = 0; i < FL.length; i++) s += (i ? "," : "") + FL[i][0];
    s += "];var hk=-99;for(var j=0;j<F.length;j++)if(F[j]<=time&&F[j]>=" + (hunt.from || 0) + ")hk=F[j];var u=time-hk-" + (hunt.delay || 0) +
         ";var b=0;if(hk>-99&&u<" + (hunt.dur || 0.8) + "){u=Math.max(0,u);b=" + hunt.blur + "*Math.abs(Math.exp(-" + (hunt.decay || 4.5) + "*u)*Math.cos(2*Math.PI*" + (hunt.hz || 2.2) + "*u));}b";
    rp.expression = s;
}
function mgPlate(c, key, z, t0, t1, fin, fout, K, opts) {
    var it = media(key), L = c.layers.add(it); L.name = "PLATE_" + key; L.threeDLayer = true; L.audioEnabled = false;
    var s = Math.max(W / it.width, H / it.height) * maxDist(K, z, t0, t1) / ZC * ((opts && opts.cover) ? opts.cover : 1.18) * 100;
    tp(L, "ADBE Position").setValue([W / 2, H / 2, z]);
    mgKeys(tp(L, "ADBE Scale"), [[t0, [s, s, s]], [t1, [s * 1.05, s * 1.05, s * 1.05]]], 30);
    L.inPoint = t0; L.outPoint = t1; mgFade(L, t0, t1, fin, fout);
    if (opts && opts.strobe) {   // stroboscopic flicker: [hz, lowOpacityFactor]
        var sh = opts.strobe[0] || 10, lo = (opts.strobe[1] === undefined) ? 0.3 : opts.strobe[1];
        tp(L, "ADBE Opacity").expression = "value*((Math.floor(time*" + sh + ")%2)?1:" + lo + ")";
    }
    var E = L.property("ADBE Effect Parade");
    mgSet(E.addProperty("ADBE HUE SATURATION"), "Master Saturation", (opts && opts.sat !== undefined) ? opts.sat : -22);
    if (opts && opts.bw) mgSet(E.addProperty("ADBE Tint"), "Amount to Tint", 100);
    var bc = E.addProperty("ADBE Brightness & Contrast 2"); mgSet(bc, "Brightness", (opts && opts.bright !== undefined) ? opts.bright : -12); mgSet(bc, "Contrast", 8);
    return L;
}
var mgCutCache = {};
function mgCutComp(key, b) {   // image + paper edge (white silhouette grown by Minimax) in its own precomp
    var ck = key + "_" + b;
    if (mgCutCache[ck]) return mgCutCache[ck];
    var it = media(key), cw = it.width + 2 * b, ch = it.height + 2 * b;
    var cc = proj.items.addComp("CUTOUT_" + key, cw, ch, 1, 60, FPS); cc.parentFolder = fPre;
    if (b > 0) {   // Oregon v3: no cream fill under edge-0 pieces (it washed out the soft glow halo)
        var ed = cc.layers.add(it); ed.name = "paper_edge"; ed.outPoint = 60;
        mgSet(ed.property("ADBE Effect Parade").addProperty("ADBE Fill"), "Color", [0.95, 0.93, 0.88]);
        var mm = ed.property("ADBE Effect Parade").addProperty("ADBE Minimax"); mgSet(mm, "Radius", b * 0.75);
    }
    var im = cc.layers.add(it); im.name = "image"; im.outPoint = 60;
    mgCutCache[ck] = cc; return cc;
}
// posKeys: [[t,[x,y,z]],...]; distRef: camera distance at which the layer should read hApp px tall
function mgCut(c, key, name, posKeys, distRef, hApp, t0, t1, edge) {
    var cc = mgCutComp(key, (edge === undefined) ? 16 : edge), L = c.layers.add(cc); L.name = name; L.threeDLayer = true;
    var s = hApp / cc.height * distRef / ZC * 100;
    tp(L, "ADBE Scale").setValue([s, s, s]);
    if (posKeys.length > 1) mgKeys(tp(L, "ADBE Position"), posKeys, 72); else tp(L, "ADBE Position").setValue(posKeys[0][1]);
    L.inPoint = t0; L.outPoint = t1;
    var E = L.property("ADBE Effect Parade");
    mgSet(E.addProperty("ADBE Tint"), "Amount to Tint", 0);
    shadow(L, 150, 22, 50);
    return L;
}
function mgTint(L, list) { var p = mgFind(L.property("ADBE Effect Parade"), "Amount to Tint"); mgKeys(p, list, 60); }
function mgT3D(c, s, font, size, col, x, y, z, t0, t1, kind, fitW, distRef, rv) {   // rv: spec with optional motion-craft reveal
    var t = mkText(s, font, size, col, x, y, "T3_" + s, c, (fitW || 980) * distRef / ZC);
    t.threeDLayer = true; tp(t, "ADBE Position").setValue([x, y, z]);
    t.inPoint = t0; t.outPoint = t1; animate(t, kind, rv);
    return t;
}
function mg2D(c, s, kind, y, t0, t1, col, size, rv) {
    var font = F.thai;
    if (kind === "label") font = F.label;
    else if (kind === "num" || kind === "kw") font = F.kw;
    var t = mkText(s, font, size || ((kind === "label") ? 48 : 92), (kind === "label") ? C.w : (col || C.w), W / 2, y, "T2_" + s, c);
    t.inPoint = t0; t.outPoint = t1;
    if (kind === "label") pill(t, "PILL_" + s, C.k, 24, 15); else shadow(t, 160, 3, 26);
    animate(t, kind, rv);
    return t;
}
function mgShade(c, dur) {
    var s = c.layers.addSolid([0, 0, 0], "lower_shade", W, H, 1, dur);
    var m = s.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape();
    sh.vertices = [[-100, H - 620], [W + 100, H - 620], [W + 100, H + 100], [-100, H + 100]]; sh.closed = true;
    m.property("ADBE Mask Shape").setValue(sh); m.property("ADBE Mask Feather").setValue([0, 320]);
    tp(s, "ADBE Opacity").setValue(72);
    var s2 = c.layers.addSolid([0, 0, 0], "top_shade", W, H, 1, dur);
    var m2 = s2.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh2 = new Shape();
    sh2.vertices = [[-100, -100], [W + 100, -100], [W + 100, 380], [-100, 380]]; sh2.closed = true;
    m2.property("ADBE Mask Shape").setValue(sh2); m2.property("ADBE Mask Feather").setValue([0, 260]);
    tp(s2, "ADBE Opacity").setValue(55);
}
function mgPath(vg, pts, inT, outT, closed) {
    var p = vg.addProperty("ADBE Vector Shape - Group"), sh = new Shape(), z = [];
    for (var i = 0; i < pts.length; i++) z.push([0, 0]);
    sh.vertices = pts; sh.inTangents = inT || z; sh.outTangents = outT || z; sh.closed = !!closed;
    p.property("ADBE Vector Shape").setValue(sh);
}
function mgChalk(c, kind, x, y, z, sz, t0, t1, rot) {   // hand-drawn mark (X, O, A = curved arrow), drawn on with Trim Paths
    var L = c.layers.addShape(); L.name = "CHALK_" + kind; L.threeDLayer = true;
    var root = L.property("ADBE Root Vectors Group"), g = root.addProperty("ADBE Vector Group"), vg = g.property("ADBE Vectors Group");
    var h = sz / 2;
    if (kind === "O") vg.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([sz, sz]);
    else if (kind === "X") { mgPath(vg, [[-h, -h], [h, h]]); mgPath(vg, [[h, -h], [-h, h]]); }
    else {
        mgPath(vg, [[-sz, h * 0.6], [sz, -h * 0.5]], [[0, 0], [-sz * 0.6, -sz * 0.5]], [[sz * 0.6, -sz * 0.7], [0, 0]]);
        mgPath(vg, [[sz - 46, -h * 0.5 - 30], [sz, -h * 0.5], [sz - 50, -h * 0.5 + 26]]);
    }
    var st = vg.addProperty("ADBE Vector Graphic - Stroke");
    st.property("ADBE Vector Stroke Color").setValue(C.w); st.property("ADBE Vector Stroke Width").setValue(Math.max(7, sz * 0.06));
    st.property("ADBE Vector Stroke Line Cap").setValue(2); st.property("ADBE Vector Stroke Opacity").setValue(85);
    var tr = root.addProperty("ADBE Vector Filter - Trim");
    mgKeys(tr.property("ADBE Vector Trim End"), [[t0, 0], [t0 + 0.45, 100]], 70);
    tp(L, "ADBE Position").setValue([x, y, z]); tp(L, "ADBE Rotate Z").setValue(rot || 0);
    L.inPoint = t0; L.outPoint = t1; mgFade(L, t0, t1, 0, 0.35);
    return L;
}
function mgHeadline(c, s, size, col, y, dur, font) {   // thumbnail-safe hook text: fully visible from frame 0, slow drift only
    var t = mkText(s, font || F.kw, size, col, W / 2, y, "HEADLINE_" + s, c, 960);
    t.inPoint = 0; t.outPoint = dur; shadow(t, 200, 4, 30);
    tp(t, "ADBE Position").expression = "value+[0,-time*6]";
    tp(t, "ADBE Scale").expression = "var s=100+time*0.8;[s,s]";
    return t;
}
function mgFX(scene, name, dur, opts) {
    opts = opts || {};
    var fx = proj.items.addComp(name, W, H, 1, dur, FPS); fx.parentFolder = fPre;
    // CA: every channel scale must stay >= 100 % or the frame edges lose that channel (yellow/cyan strip)
    var ca = (opts.ca === undefined) ? 1 : opts.ca;
    var ch = [["R", [2, 10, 10], 0.9 * ca], ["G", [10, 3, 10], 0.45 * ca], ["B", [10, 10, 4], 0]];
    for (var i = 0; i < 3; i++) {
        var L = fx.layers.add(scene); L.name = "CA_" + ch[i][0];
        var sc = L.property("ADBE Effect Parade").addProperty("ADBE Shift Channels");
        mgSet(sc, "Take Red From", ch[i][1][0]); mgSet(sc, "Take Green From", ch[i][1][1]); mgSet(sc, "Take Blue From", ch[i][1][2]);
        L.blendingMode = BlendingMode.ADD;
        tp(L, "ADBE Scale").expression = "var b=" + (opts.noBurstIn ? "" : "Math.max(0,1-time/0.22)+") + (opts.noBurstOut ? "0" : "Math.max(0,1-(thisComp.duration-time)/0.22)") +
            ";var s=100+(" + ch[i][2] + ")*(1+3*b);[s,s]";
    }
    var map = null, adj = null;
    if (!opts.noLensFx) {   // opts.noLensFx: no blur map / glow / vignette / exposure flash (Wrist Coach v2)
    map = fx.layers.addSolid([0, 0, 0], "BLURMAP (radial)", W, H, 1, dur);
    var rp = map.property("ADBE Effect Parade").addProperty("ADBE Ramp");
    mgSet(rp, "Start of Ramp", [W / 2, H * 0.47]); mgSet(rp, "Start Color", [0, 0, 0]); mgSet(rp, "End of Ramp", [W / 2, H * 1.03]); mgSet(rp, "End Color", [1, 1, 1]); mgSet(rp, "Ramp Shape", 2);
    map.enabled = false;
    adj = fx.layers.addSolid([1, 1, 1], "FX_lens_glow_vignette_flash", W, H, 1, dur); adj.adjustmentLayer = true;
    var E = adj.property("ADBE Effect Parade");
    mgSet(E.addProperty("ADBE Camera Lens Blur"), "Blur Radius", (opts.blurMap === undefined) ? 12 : opts.blurMap);
    var gl = E.addProperty("ADBE Glo2"); mgSet(gl, "Glow Threshold", 72); mgSet(gl, "Glow Radius", 48); mgSet(gl, "Glow Intensity", 0.3);
    try { mgSet(E.addProperty("CC Vignette"), "Amount", 45); } catch (ev) { log("  no CC Vignette"); }
    var ex = E.addProperty("ADBE Exposure2"); var exP = mgFind(ex, "Exposure"); if (exP && !opts.noFlash) mgKeys(exP, [[0, 1.3], [0.16, 0]], 60);
    }
    if (EDL.media.GRUNGE && opts.grunge !== 0) {   // scanned grunge texture (Overlay), re-dealt every 2 frames like film dirt
        var gi = media("GRUNGE"), gt = fx.layers.add(gi); gt.name = "GRUNGE_texture"; gt.inPoint = 0; gt.outPoint = dur;
        var grot = 0, gw = gi.width, gh = gi.height;
        if (gi.width > gi.height) { grot = 90; gw = gi.height; gh = gi.width; }   // landscape scan on a vertical frame
        var gsc = Math.max(W / gw, H / gh) * 110;
        tp(gt, "ADBE Rotate Z").setValue(grot); tp(gt, "ADBE Scale").setValue([gsc, gsc]); tp(gt, "ADBE Position").setValue([W / 2, H / 2]);
        tp(gt, "ADBE Position").expression = "posterizeTime(12);seedRandom(index,false);value+[random(-40,40),random(-40,40)]";
        tp(gt, "ADBE Scale").expression = "posterizeTime(12);seedRandom(index+11,false);var a=(random()<0.5)?-1:1;var b=(random()<0.5)?-1:1;[value[0]*a,value[1]*b]";
        gt.blendingMode = BlendingMode.OVERLAY; tp(gt, "ADBE Opacity").setValue((opts.grunge === undefined) ? 40 : opts.grunge);
    } else {
        var gr = fx.layers.addSolid([0.5, 0.5, 0.5], "FILM_GRAIN", W, H, 1, dur);
        var fn = gr.property("ADBE Effect Parade").addProperty("ADBE Fractal Noise");
        mgSet(fn, "Contrast", 170); mgSet(fn, "Complexity", 1); mgSet(fn, "Scale", 20);
        var ev2 = mgFind(fn, "Evolution"); if (ev2) ev2.expression = "time*4000";
        gr.blendingMode = BlendingMode.OVERLAY; tp(gr, "ADBE Opacity").setValue((opts.grain === undefined) ? 8 : opts.grain);
    }
    // blur-map layer reference last; re-acquire the effect (adding Glow etc. invalidated the earlier reference)
    var lay = adj ? mgFind(adj.property("ADBE Effect Parade").property("ADBE Camera Lens Blur"), "Layer") : null;
    if (!adj) log("  " + name + ": lens/glow/vignette/flash off"); else if (lay) { try { lay.setValue(map.index); } catch (eL) { log("  blur map layer set fail: " + eL.toString()); } } else log("  blur map param n/a");
    return fx;
}

// ---------------- collage: pieces, hand-drawn marks, torn-paper wipes, highlight tags ----------------
// piece: paper-edged cutout on a 3D plane; stop-motion entry (12 fps), then "boil" (8 fps jitter); optional tape + strobe.
// u = {media, name, x, y, z, w|h (px as seen at its entry), t0, t1, enter: drop|slide|fan|pop|none, from:[dx,dy], dur,
//      rot, exit: "slide", exitTo:[dx,dy], tape:[[fx,fy,rot,k],...] (fx/fy -1..1 on the piece), sat, bw, strobe:[hz,low,start],
//      bob: px of slow float, edge: paper edge px (0 = none), shadow: false}
function mgPiece(c, u, K, T) {
    var t0 = T(u.t0), t1 = T(u.t1), du = u.dur || 0.42;
    var edg = 14;
    if (u.fg || u.print) edg = 0;
    if (u.edge !== undefined) edg = u.edge;
    var cc = mgCutComp(u.media, edg), L = c.layers.add(cc);
    L.name = u.name || ("PIECE_" + u.media); L.threeDLayer = true; L.inPoint = t0; L.outPoint = t1;
    var d = u.z - camZAt(K, t0), s;
    if (u.w) s = u.w / cc.width * d / ZC * 100; else s = (u.h || 600) / cc.height * d / ZC * 100;
    var p = [u.x, u.y, u.z], en = u.enter || "drop", rot = u.rot || 0, a = [p[0], p[1], p[2]];
    if (en === "drop") { var df = u.from || [0, -60]; a = [p[0] + df[0], p[1] + df[1], p[2] - 900]; }
    if (en === "slide" || en === "fan") { var sf = u.from || [1300, 0]; a = [p[0] + sf[0], p[1] + sf[1], p[2]]; }
    var PK = [];
    if (en === "drop" || en === "slide" || en === "fan") { PK.push([t0, a]); PK.push([t0 + du, p]); }
    if (u.exit === "slide") { var xo = u.exitTo || [-1400, 0];
        PK.push([t1 - 0.4, p]);
        PK.push([t1, [p[0] + xo[0], p[1] + xo[1], p[2]]]); }
    if (PK.length) mgKeys(tp(L, "ADBE Position"), PK, 80); else tp(L, "ADBE Position").setValue(p);
    if (en === "pop") mgKeys(tp(L, "ADBE Scale"), [[t0, [0, 0, 0]], [t0 + du * 0.7, [s * 1.08, s * 1.08, s * 1.08]], [t0 + du, [s, s, s]]], 70);
    else tp(L, "ADBE Scale").setValue([s, s, s]);
    var r0 = rot + 7;
    if (en === "fan") r0 = rot - 24;
    if (en === "none") tp(L, "ADBE Rotate Z").setValue(rot);
    else mgKeys(tp(L, "ADBE Rotate Z"), [[t0, r0], [t0 + du * 0.8, rot - 1.5], [t0 + du + 0.12, rot]], 70);
    var fl = u.bob ? "+[0," + u.bob + "*Math.sin(time*1.2+index),0]" : "";
    tp(L, "ADBE Position").expression = "var t=time-inPoint;posterizeTime((t<" + (du + 0.1) + ")?12:8);seedRandom(index,false);value+[random(-1.6,1.6),random(-1.6,1.6),0]" + fl;
    tp(L, "ADBE Rotate Z").expression = "posterizeTime(8);seedRandom(index+5,false);value+random(-0.7,0.7)";
    if (u.strobe) tp(L, "ADBE Opacity").expression = "(time<" + (u.strobe[2] || 0) + ")?value:value*((Math.floor(time*" + u.strobe[0] + ")%2)?1:" + u.strobe[1] + ")";
    var E = L.property("ADBE Effect Parade");
    var sat = -25;
    if (u.sat !== undefined) sat = u.sat;
    mgSet(E.addProperty("ADBE HUE SATURATION"), "Master Saturation", sat);
    if (u.bw) mgSet(L.property("ADBE Effect Parade").addProperty("ADBE Tint"), "Amount to Tint", 100);
    if (u.print) shadow(L, 190, 26, 60);
    else if (u.shadow !== false && !u.fg) shadow(L, 150, 18, 40);
    if (u.fg) mgSet(L.property("ADBE Effect Parade").addProperty("ADBE Brightness & Contrast 2"), "Brightness", (u.dim === undefined) ? -35 : u.dim);
    if (u.fg) mgSet(L.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2"), "Blurriness", (u.blur === undefined) ? 28 : u.blur);   // extra lens softness on top of camera DOF
    if (u.tiltX) tp(L, "ADBE Rotate X").setValue(u.tiltX);
    if (u.tiltY) tp(L, "ADBE Rotate Y").setValue(u.tiltY);
    var TP = u.tape || [];
    for (var q = 0; q < TP.length; q++) { var tq = TP[q], tk = "COL_tape" + (tq[3] || 0), tcc = mgCutComp(tk, 0), TL = c.layers.add(tcc);
        TL.name = L.name + "_tape" + q; TL.threeDLayer = true; TL.parent = L;
        tp(TL, "ADBE Position").setValue([cc.width * (0.5 + tq[0] / 2), cc.height * (0.5 + tq[1] / 2), -3]);
        var ts = 0.34 * Math.max(cc.width, cc.height) / Math.max(tcc.width, tcc.height) * 100;
        tp(TL, "ADBE Scale").setValue([ts, ts, ts]); tp(TL, "ADBE Rotate Z").setValue(tq[2] || 0);
        tp(TL, "ADBE Opacity").setValue(90); TL.inPoint = t0 + du; TL.outPoint = t1; }
    return L;
}
function mgSmooth(pts) {   // Catmull-Rom tangents for a hand-drawn stroke
    var n = pts.length, inT = [], outT = [];
    for (var i = 0; i < n; i++) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        var tx = (b[0] - a[0]) / 6, ty = (b[1] - a[1]) / 6; inT.push([-tx, -ty]); outT.push([tx, ty]); }
    return [inT, outT];
}
function mgStrokeGroup(root, paths, smooth, col, width, t0, dur, name, boil) {
    var g = root.addProperty("ADBE Vector Group"); g.name = name; var vg = g.property("ADBE Vectors Group");
    for (var i = 0; i < paths.length; i++) { if (smooth) { var sm = mgSmooth(paths[i]); mgPath(vg, paths[i], sm[0], sm[1], false); } else mgPath(vg, paths[i]); }
    if (boil) { var wg = vg.addProperty("ADBE Vector Filter - Roughen");   // Wiggle Paths (Wiggler = Wiggle Transform)
        mgSet(wg, "Size", boil); mgSet(wg, "Detail", 2); mgSet(wg, "Wiggles/Second", 6); mgSet(wg, "Points", 2); }
    var tr = vg.addProperty("ADBE Vector Filter - Trim");
    mgKeys(tr.property("ADBE Vector Trim End"), [[t0, 0], [t0 + dur, 100]], 70);
    var st = vg.addProperty("ADBE Vector Graphic - Stroke");
    st.property("ADBE Vector Stroke Color").setValue(col); st.property("ADBE Vector Stroke Width").setValue(width);
    st.property("ADBE Vector Stroke Line Cap").setValue(2); st.property("ADBE Vector Stroke Line Join").setValue(2);
    return g;
}
// mark: hand-drawn stroke drawn on with Trim Paths, wobbling (Wiggle Paths). kinds: circle (~1.12 turns), arrow, line, neq, x.
// m = {kind, name, x, y, z (3D if set), rot, size|rx|ry, from:[x,y], to:[x,y], bend, pts:[[x,y]..], color (default "r"),
//      width, t0, t1, draw, boil, parent: layer name (coords then in the parent's space), at:[x,y],
//      track: {file (job-relative json from track_head.py), layer (footage layer in this comp)}, pad:[px,py], offset:[dx,dy]}
function mgMark(c, m, T) {
    var L = c.layers.addShape(); L.name = "MARK_" + m.kind + (m.name ? "_" + m.name : "");
    var root = L.property("ADBE Root Vectors Group"), col = mgColor(m.color || "r"), wd = m.width || 12;
    var t0 = T(m.t0), t1 = T((m.t1 === undefined) ? "end" : m.t1), dr = m.draw || 0.45, bo = (m.boil === undefined) ? 2.5 : m.boil;
    var rx = m.rx || m.size || 150, ry = m.ry || m.size || 150, TR = null, i;
    if (m.track) {
        var jf = new File(P + m.track.file); jf.encoding = "UTF-8"; jf.open("r"); TR = eval("(" + jf.read() + ")"); jf.close();
        var sx = 0, sy = 0; for (i = 0; i < TR.keys.length; i++) { sx += TR.keys[i][3]; sy += TR.keys[i][4]; }
        var pad = m.pad || [1.3, 1.15]; rx = sx / TR.keys.length * pad[0]; ry = sy / TR.keys.length * pad[1];
    }
    if (m.kind === "circle") {
        var pts = [], N = 18;
        for (i = 0; i <= N; i++) { var an = -2.4 + i / N * Math.PI * 2 * 1.12, k = 1 + 0.05 * Math.sin(i * 1.9) + 0.07 * i / N;
            pts.push([Math.cos(an) * rx * k, Math.sin(an) * ry * k]); }
        mgStrokeGroup(root, [pts], true, col, wd, t0, dr, "loop", bo);
    } else if (m.kind === "arrow") {
        var f = m.from, tt = m.to, dx = tt[0] - f[0], dy = tt[1] - f[1], len = Math.sqrt(dx * dx + dy * dy), bend = (m.bend === undefined) ? 0.22 : m.bend;
        var mid = [(f[0] + tt[0]) / 2 - dy * bend, (f[1] + tt[1]) / 2 + dx * bend];
        mgStrokeGroup(root, [[f, mid, tt]], true, col, wd, t0, dr, "shaft", bo);
        var ux = tt[0] - mid[0], uy = tt[1] - mid[1], ul = Math.sqrt(ux * ux + uy * uy); ux /= ul; uy /= ul;
        var hl = Math.min(m.head || len * 0.3, 90), ca = Math.cos(0.5), sa = Math.sin(0.5);
        var h1 = [tt[0] - hl * (ux * ca - uy * sa), tt[1] - hl * (uy * ca + ux * sa)], h2 = [tt[0] - hl * (ux * ca + uy * sa), tt[1] - hl * (uy * ca - ux * sa)];
        mgStrokeGroup(root, [[h1, tt, h2]], false, col, wd, t0 + dr, 0.16, "head", bo);
    } else if (m.kind === "string") {   // evidence-board string: from -> to with a slight sag, drawn on
        var sf2 = m.from, st2 = m.to, sag = (m.sag === undefined) ? 40 : m.sag;
        mgStrokeGroup(root, [[sf2, [(sf2[0] + st2[0]) / 2, (sf2[1] + st2[1]) / 2 + sag], st2]], true, col, wd, t0, dr, "string", 0);
    } else if (m.kind === "line") {
        mgStrokeGroup(root, [m.pts], true, col, wd, t0, dr, "line", bo);
    } else if (m.kind === "neq") {
        var z = m.size || 200;
        mgStrokeGroup(root, [[[-z * 0.5, -z * 0.2], [z * 0.5, -z * 0.24]]], false, col, wd, t0, dr * 0.4, "bar1", bo);
        mgStrokeGroup(root, [[[-z * 0.5, z * 0.22], [z * 0.5, z * 0.19]]], false, col, wd, t0 + dr * 0.4, dr * 0.4, "bar2", bo);
        mgStrokeGroup(root, [[[z * 0.24, -z * 0.6], [-z * 0.22, z * 0.6]]], false, col, wd, t0 + dr * 0.8, dr * 0.5, "slash", bo);
    } else {
        var h = (m.size || 200) / 2;
        mgStrokeGroup(root, [[[-h, -h], [h, h]]], false, col, wd, t0, dr * 0.5, "x1", bo);
        mgStrokeGroup(root, [[[h, -h], [-h, h]]], false, col, wd, t0 + dr * 0.5, dr * 0.5, "x2", bo);
    }
    L.inPoint = t0; L.outPoint = t1;
    if (m.parent) {
        L.parent = c.layer(m.parent); tp(L, "ADBE Position").setValue(m.at || [0, 0]); tp(L, "ADBE Scale").setValue([100, 100]);
    } else if (TR) {
        var off = m.offset || [0, 0], P2 = tp(L, "ADBE Position");
        for (i = 0; i < TR.keys.length; i++) P2.setValueAtTime(TR.keys[i][0], [TR.keys[i][1] + off[0], TR.keys[i][2] + off[1]]);
        P2.expression = "thisComp.layer('" + m.track.layer + "').toComp(value)";
        tp(L, "ADBE Scale").expression = "var s=thisComp.layer('" + m.track.layer + "').transform.scale;[s[0],s[1]]";
    } else if (m.z !== undefined) { L.threeDLayer = true; tp(L, "ADBE Position").setValue([m.x, m.y, m.z]); }
    else tp(L, "ADBE Position").setValue([(m.x === undefined) ? W / 2 : m.x, (m.y === undefined) ? H / 2 : m.y]);
    if (m.rot) tp(L, "ADBE Rotate Z").setValue(m.rot);
    return L;
}
// torn-paper wipe: rows of torn strips sweep across (alternating directions) and fully cover the frame at time t
function mgWipe(c, t, n) {
    var keys = ["COL_torn0", "COL_torn1", "COL_torn2"], rows = 6, sp = H / (rows - 1);
    for (var r = 0; r < rows; r++) {
        var L = c.layers.add(media(keys[(r + n) % 3])); L.name = "WIPE_" + n + "_" + r; L.audioEnabled = false;
        var sc = 440 / L.source.height * 100, fx = 1, dir = 1;
        if (r % 2) { fx = -1; dir = -1; }
        tp(L, "ADBE Scale").setValue([sc * fx, sc]);
        tp(L, "ADBE Rotate Z").setValue(((r * 37) % 5) - 2);
        var tc = t + (r - 2.5) * 0.018, P0 = tp(L, "ADBE Position");
        P0.setValueAtTime(tc - 0.26, [W / 2 + dir * 1250, r * sp]); P0.setValueAtTime(tc + 0.26, [W / 2 - dir * 1250, r * sp]);
        L.inPoint = tc - 0.27; L.outPoint = tc + 0.27; L.motionBlur = true;
        shadow(L, 140, 10, 30);
    }
}
function mgTag(c, g, T) {   // highlight tag: dark text on an orange pill (names, places, numbers)
    var t = mkText(g.text, mgFont(g.font || "kw"), g.size || 56, mgColor(g.fg || "k"), (g.x === undefined) ? W / 2 : g.x, g.y, "TAG_" + g.text, c);
    t.inPoint = T(g.t0); t.outPoint = T(g.t1);
    pill(t, "PILL_TAG_" + g.text, mgColor(g.bg || "o"), g.padX || 26, g.padY || 14); animate(t, "label", g);
    return t;
}

// ---------------- motion-craft (2026-11-17): counters, charts, maps (2D overlays, comp px) ----------------
// Adapted (MIT) from iart-ai/data-animation-skills@6570c0c (skills/chart-animation/references/data-pipeline.md, bar-chart-race.md),
// iart-ai/explainer-video-skills@3c13a1b (skills/diagram-animation/references/diagram-and-chart-recipes.md) and
// iart-ai/map-animation-skills@c8ef846 (skills/map-animation/references/vector-maps.md). Every on-screen value comes from the spec.
// Uses build_reel helpers: MG_EASE, ezKeys, ezFx, ezDist, mcFmt, mcFmtExpr, mcCount, mcAlign. ES3: no Array.indexOf.
function mcEaseFn(name, p) {   // JSX-side twin of MG_EASE.curves[name].fx (used to time dots along a drawn line)
    if (p >= 1) return 1;
    if (name === "linear") return p;
    if (name === "cubicOut") return 1 - Math.pow(1 - p, 3);
    if (name === "quintOut") return 1 - Math.pow(1 - p, 5);
    if (name === "quartIn") return p * p * p * p;
    if (name === "inOutCubic") { if (p < 0.5) return 4 * p * p * p; return 1 - Math.pow(-2 * p + 2, 3) / 2; }
    if (name === "smooth") return p * p * p * (p * (6 * p - 15) + 10);
    return 1 - Math.pow(2, -10 * p);
}
function mcEaseInv(name, f) { var lo = 0, hi = 1; for (var i = 0; i < 24; i++) { var m = (lo + hi) / 2; if (mcEaseFn(name, m) < f) lo = m; else hi = m; } return (lo + hi) / 2; }
function mcJust(t, a) { var TD = t.property("ADBE Text Properties").property("ADBE Text Document"), v = TD.value;
    v.justification = (a === "left") ? ParagraphJustification.LEFT_JUSTIFY : ParagraphJustification.RIGHT_JUSTIFY; TD.setValue(v); }
function mcFadeKeys(L, list, top) { var O = tp(L, "ADBE Opacity"), k = [], i; for (i = 0; i < list.length; i++) k.push([list[i][0], list[i][1] * top / 100]); ezKeys(O, k, "cubicOut"); }
function mcInOut(L, tin, din, t1, fout, top) {   // fade in over din at tin, out over fout before t1 (fout 0 = hold)
    var k = [[tin, 0], [tin + din, 100]];
    if (fout > 0 && t1 - fout > tin + din + 0.01) { k.push([t1 - fout, 100]); k.push([t1, 0]); }
    mcFadeKeys(L, k, (top === undefined) ? 100 : top);
}
function mcShape(c, name, t0, t1) { var L = c.layers.addShape(); L.name = name; tp(L, "ADBE Position").setValue([0, 0]); L.inPoint = t0; L.outPoint = t1; return L; }
function mcGroup(L, name) { var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = name; return g.property("ADBE Vectors Group"); }
function mcStroke(vg, col, w, op) { var st = vg.addProperty("ADBE Vector Graphic - Stroke"); st.property("ADBE Vector Stroke Color").setValue(col);
    st.property("ADBE Vector Stroke Width").setValue(w); st.property("ADBE Vector Stroke Line Cap").setValue(2); st.property("ADBE Vector Stroke Line Join").setValue(2);
    if (op !== undefined) st.property("ADBE Vector Stroke Opacity").setValue(op); return st; }
function mcFill(vg, col) { vg.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(col); }

// counter: { to, from, t0, t1, dur, ease, dec, sep, prefix, suffix, step, align, delay, x, y, z, size, font, color, kind, fitW, distRef, name, reveal }
function mgCounter(c, o, T) {
    var t0 = T(o.t0), t1 = T((o.t1 === undefined) ? "end" : o.t1), fin = mcFmt(o.to, o), x = (o.x === undefined) ? W / 2 : o.x, t;
    var font = mgFont(o.font || "num"), col = mgColor(o.color || "o"), size = o.size || 220;
    if (o.z !== undefined) t = mgT3D(c, fin, font, size, col, x, o.y, o.z, t0, t1, o.kind || "num", o.fitW || 900, o.distRef || (o.z + ZC), o);
    else { t = mkText(fin, font, size, col, x, o.y, "COUNT", c, o.fitW || 900); t.inPoint = t0; t.outPoint = t1; shadow(t, 140, 3, 26); animate(t, o.kind || "num", o); }
    t.name = "COUNT_" + (o.name || fin);
    mcCount(t, o);
    return t;
}

// chart: { type: "bar"|"barRace"|"line", box: [x, y, w, h], t0, t1, labels, values | frames: [{t, values}], max, min, highlight,
//          colors, grow, stagger, ease, dec, sep, prefix, suffix, unit, labelW, labelSize, valueSize, labelFont, valueFont,
//          axis, periods (barRace), draw, width, dot, valueLabels (line), fout, src }
function mgChart(c, ch, T, ci) {
    var t0 = T(ch.t0), t1 = T((ch.t1 === undefined) ? "end" : ch.t1), b = ch.box || [64, 560, 876, 760];
    var bx = b[0], by = b[1], bw = b[2], bh = b[3], pre = "CH" + ci + "_", i, k, L, vg;
    var fo = (ch.fout === undefined) ? 0.25 : ch.fout, st = (ch.stagger === undefined) ? MG_EASE.stagger.items : ch.stagger;
    var fmt = { dec: ch.dec || 0, sep: ch.sep, prefix: ch.prefix || "", suffix: (ch.suffix !== undefined) ? ch.suffix : (ch.unit ? " " + ch.unit : "") };
    var n = ch.labels.length, ls = ch.labelSize, vs, txt;
    function colOf(q) { if (ch.colors && ch.colors[q]) return mgColor(ch.colors[q]); return (ch.highlight === q) ? C.o : C.w; }
    function dimOf(q) { return (ch.highlight !== undefined && ch.highlight !== q) ? 60 : 100; }
    function lineSeg(name, pts, tin, col, w, op) {   // thin axis/baseline drawn on
        var A = mcShape(c, name, tin, t1), av = mcGroup(A, "axis"); mgPath(av, pts);
        var tr = av.addProperty("ADBE Vector Filter - Trim"); ezKeys(tr.property("ADBE Vector Trim End"), [[tin, 0], [tin + 0.4, 100]], "cubicOut");
        mcStroke(av, col, w, op); if (fo > 0) mcInOut(A, tin, 0.01, t1, fo); return A;
    }
    if (ch.type === "line") {
        var v = ch.values, mn = (ch.min === undefined) ? 0 : ch.min, mxl = ch.max, pad = (ch.pad === undefined) ? 40 : ch.pad, pts = [], cum = [0], tot = 0;
        if (mxl === undefined) { mxl = v[0]; for (i = 1; i < n; i++) mxl = Math.max(mxl, v[i]); }
        for (i = 0; i < n; i++) pts.push([bx + pad + (bw - 2 * pad) * ((n > 1) ? i / (n - 1) : 0.5), by + bh - (v[i] - mn) / Math.max(mxl - mn, 1e-9) * bh]);
        for (i = 1; i < n; i++) { tot += Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2)); cum.push(tot); }
        if (ch.axis !== false) lineSeg(pre + "AXIS", [[bx, by + bh], [bx + bw, by + bh]], t0, C.w, 3, 45);
        var draw = ch.draw || MG_EASE.dur.line, le = ch.ease || "cubicOut";
        L = mcShape(c, pre + "LINE", t0, t1); vg = mcGroup(L, "line"); mgPath(vg, pts);
        var trl = vg.addProperty("ADBE Vector Filter - Trim"); ezKeys(trl.property("ADBE Vector Trim End"), [[t0, 0], [t0 + draw, 100]], le);
        mcStroke(vg, mgColor(ch.color || "o"), ch.width || 8); if (fo > 0) mcInOut(L, t0, 0.01, t1, fo);
        ls = ls || 40; vs = ch.valueSize || 46;
        for (i = 0; i < n; i++) {
            var ti = t0 + draw * mcEaseInv(le, (tot > 0) ? cum[i] / tot : 0);   // the dot appears when the drawn line reaches it
            var D = mcShape(c, pre + "DOT_" + i, ti, t1), dv = mcGroup(D, "dot");
            dv.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([ch.dot || 22, ch.dot || 22]);
            mcFill(dv, (ch.highlight === i) ? C.o : C.w);
            tp(D, "ADBE Position").setValue(pts[i]); tp(D, "ADBE Anchor Point").setValue([0, 0]);
            ezKeys(tp(D, "ADBE Scale"), [[ti, [0, 0]], [ti + 0.22, [100, 100]]], "cubicOut"); if (fo > 0) mcInOut(D, ti, 0.01, t1, fo);
            if (ch.valueLabels !== false) { txt = mkText(mcFmt(v[i], fmt), mgFont(ch.valueFont || "num"), vs, (ch.highlight === i) ? C.o : C.w, pts[i][0], pts[i][1] - 34, pre + "VALUE_" + i, c, 300);
                txt.inPoint = ti; txt.outPoint = t1; shadow(txt, 120, 3, 20); mcInOut(txt, ti, 0.2, t1, fo); }
            if (ch.labels[i] !== "") { txt = mkText(ch.labels[i], mgFont(ch.labelFont || "label"), ls, C.w, pts[i][0], by + bh + ls + 18, pre + "LABEL_" + i, c, 300);
                txt.inPoint = t0 + st * i; txt.outPoint = t1; mcInOut(txt, t0 + st * i, 0.3, t1, fo, 85); }
        }
        return;
    }
    // bar / barRace: horizontal bars (labels left, value at the bar end). A bar chart = a race with one frame.
    var race = (ch.type === "barRace"), FR = race ? ch.frames : [{ t: ch.t0, values: ch.values }], mx = ch.max;
    if (mx === undefined) { mx = 0; for (k = 0; k < FR.length; k++) for (i = 0; i < n; i++) mx = Math.max(mx, FR[k].values[i]); }
    var lw = bw * ((ch.labelW === undefined) ? 0.34 : ch.labelW), len = bw - lw - bw * 0.2, rowH = bh / n;
    var barH = Math.min(rowH * 0.56, ch.barH || 84), grow = ch.grow || MG_EASE.dur.bar;
    ls = ls || Math.round(Math.min(60, rowH * 0.42)); vs = ch.valueSize || ls;
    function ranks(vals) { var idx = [], r = [], q; for (q = 0; q < n; q++) idx.push(q);
        idx.sort(function (a, z) { if (vals[z] !== vals[a]) return vals[z] - vals[a]; return a - z; });
        for (q = 0; q < n; q++) r[idx[q]] = q; return r; }
    function rowY(r) { return by + rowH * (r + 0.5); }
    if (ch.axis !== false) lineSeg(pre + "AXIS", [[bx + lw - 6, by], [bx + lw - 6, by + bh]], t0, C.w, 3, 45);
    var R0 = race ? ranks(FR[0].values) : null;
    for (i = 0; i < n; i++) {
        var ts = race ? t0 : t0 + st * i, y0 = rowY(race ? R0[i] : i), SK = [[ts, [0, 100]]], PK = [[ts, [bx + lw, y0]]], last = ts;
        for (k = 0; k < FR.length; k++) {
            var tk = (k === 0) ? Math.max(T(FR[k].t), ts + grow) : T(FR[k].t);
            if (tk <= last + 0.001) continue;
            if (race && k > 0 && tk - (ch.move || 0.6) > last + 0.05) {   // hold the previous frame, then overtake in `move` s (readable ranks)
                var hv = SK[SK.length - 1][1], hp = PK[PK.length - 1][1];
                SK.push([tk - (ch.move || 0.6), [hv[0], hv[1]]]); PK.push([tk - (ch.move || 0.6), [hp[0], hp[1]]]); }
            SK.push([tk, [100 * FR[k].values[i] / mx, 100]]); PK.push([tk, [bx + lw, rowY(race ? ranks(FR[k].values)[i] : i)]]); last = tk;
        }
        L = mcShape(c, pre + "BAR_" + i, ts, t1); vg = mcGroup(L, "bar");
        var rc = vg.addProperty("ADBE Vector Shape - Rect"); rc.property("ADBE Vector Rect Size").setValue([len, barH]);
        rc.property("ADBE Vector Rect Position").setValue([len / 2, 0]); rc.property("ADBE Vector Rect Roundness").setValue(Math.round(barH * 0.16));
        mcFill(vg, colOf(i));
        ezKeys(tp(L, "ADBE Scale"), SK, race ? (ch.ease || "inOutCubic") : (ch.ease || "quintOut"));
        if (race) ezKeys(tp(L, "ADBE Position"), PK, ch.ease || "inOutCubic"); else tp(L, "ADBE Position").setValue(PK[0][1]);
        if (fo > 0) mcInOut(L, ts, 0.01, t1, fo, dimOf(i)); else tp(L, "ADBE Opacity").setValue(dimOf(i));
        var bref = "thisComp.layer(\"" + L.name + "\")";
        txt = mkText(ch.labels[i], mgFont(ch.labelFont || "thai"), ls, C.w, bx, y0 + ls * 0.34, pre + "LABEL_" + i, c, lw - 24); mcJust(txt, "left");
        tp(txt, "ADBE Position").setValue([bx, y0 + ls * 0.34]);
        if (race) tp(txt, "ADBE Position").expression = "[value[0]," + bref + ".transform.position[1]+" + Math.round(ls * 0.34) + "]";
        txt.inPoint = ts; txt.outPoint = t1; shadow(txt, 110, 3, 20); mcInOut(txt, ts, 0.3, t1, fo, dimOf(i));
        txt = mkText(mcFmt(mx, fmt), mgFont(ch.valueFont || "num"), vs, colOf(i), bx + lw, y0, pre + "VALUE_" + i, c, bw * 0.4); mcJust(txt, "left");
        txt.property("ADBE Text Properties").property("ADBE Text Document").expression = "var v=" + bref + ".transform.scale[0]/100*" + mx + ";" + mcFmtExpr(fmt);
        tp(txt, "ADBE Position").expression = "var b=" + bref + ";var p=b.transform.position;[p[0]+" + len + "*b.transform.scale[0]/100+" + (ch.valuePad || 16) + ",p[1]+" + Math.round(vs * 0.34) + "]";
        txt.inPoint = ts; txt.outPoint = t1; shadow(txt, 110, 3, 20); mcInOut(txt, ts, 0.2, t1, fo, dimOf(i));
    }
    if (race && ch.periods) {   // big period label (e.g. the season) switching with the data frames
        var PT = [], PS = [];
        for (k = 0; k < FR.length; k++) { PT.push(T(FR[k].t)); PS.push("\"" + mcEsc(ch.periods[k]) + "\""); }
        txt = mkText(ch.periods[FR.length - 1], mgFont(ch.periodFont || "num"), ch.periodSize || 130, C.o, bx + bw, by + bh + (ch.periodSize || 130) + 20, pre + "PERIOD", c, bw * 0.6);
        mcJust(txt, "right"); tp(txt, "ADBE Position").setValue([bx + bw, by + bh + (ch.periodSize || 130) + 20]);
        txt.property("ADBE Text Properties").property("ADBE Text Document").expression = "var T=[" + PT.join(",") + "];var P=[" + PS.join(",") + "];var j=0;for(var q=0;q<T.length;q++)if(time>=T[q])j=q;P[j]";
        txt.inPoint = t0; txt.outPoint = t1; shadow(txt, 120, 3, 26); mcInOut(txt, t0, 0.3, t1, fo);
    }
}

// map: { geo: "<job-relative or absolute>.json from scripts/geojson_to_mg.py", t0, t1, draw, fill, fillOpacity, stroke, strokeW, fout,
//        highlight: [{ ids: [...] | id, color, t0, dur }], pins: [{ lon, lat, label, t0, color, dy, size }],
//        routes: [{ from: [lon, lat], to: [lon, lat], bend, t0, dur, ease, color, width }], labels: [{ text, lon, lat, t0 }], stutter }
function mgMap(c, M, T, mi) {
    var gp = M.geo, gf = new File((/^[A-Za-z]:|^\//.test(gp)) ? gp : P + gp);
    if (!gf.exists) throw new Error("map geo file not found: " + gf.fsName);
    gf.encoding = "UTF-8"; gf.open("r"); var G = eval("(" + gf.read() + ")"); gf.close();
    var t0 = T(M.t0), t1 = T((M.t1 === undefined) ? "end" : M.t1), draw = M.draw || 0.8, fo = (M.fout === undefined) ? 0.25 : M.fout;
    var pre = "MAP" + mi + "_", PJ = G.proj, i, j, L, vg, a, r;
    var stut = M.stutter ? "posterizeTime(" + M.stutter + ");value" : "";
    function prj(lon, lat) { var fx, fy;
        if (PJ.type === "equirect") { fx = lon * Math.cos(PJ.lat0 * Math.PI / 180) / 360; fy = -lat / 360; }
        else { fx = (lon + 180) / 360; fy = 0.5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI); }
        return [PJ.ox + PJ.k * fx, PJ.oy + PJ.k * fy]; }
    function feats(ids) { var o = []; for (a = 0; a < G.features.length; a++) { if (!ids) { o.push(G.features[a]); continue; }
        for (r = 0; r < ids.length; r++) if (String(G.features[a].id) === String(ids[r])) o.push(G.features[a]); } return o; }
    function paths(vgx, fs) { var nv = 0; for (var q = 0; q < fs.length; q++) for (var s = 0; s < fs[q].rings.length; s++) { mgPath(vgx, fs[q].rings[s], null, null, true); nv += fs[q].rings[s].length; } return nv; }
    var all = feats(null);
    L = mcShape(c, pre + "FILL", t0, t1); vg = mcGroup(L, "land"); var nv = paths(vg, all); mcFill(vg, mgColor(M.fill || "k"));
    mcInOut(L, t0, draw, t1, fo, (M.fillOpacity === undefined) ? 92 : M.fillOpacity);
    L = mcShape(c, pre + "LINES", t0, t1); vg = mcGroup(L, "borders"); paths(vg, all);
    var tr = vg.addProperty("ADBE Vector Filter - Trim"); ezKeys(tr.property("ADBE Vector Trim End"), [[t0, 0], [t0 + draw, 100]], "cubicOut");
    mcStroke(vg, mgColor(M.stroke || "w"), M.strokeW || 2); if (fo > 0) mcInOut(L, t0, 0.01, t1, fo, 60); else tp(L, "ADBE Opacity").setValue(60);
    log("  " + pre + "features " + all.length + ", vertices " + nv);
    var HL = M.highlight || [];
    for (i = 0; i < HL.length; i++) { var h = HL[i], ht = T(h.t0), hd = h.dur || 0.4, hf = feats(h.ids || [h.id]);
        if (!hf.length) { log("  map highlight: no feature " + (h.ids || h.id)); continue; }
        L = mcShape(c, pre + "HIGHLIGHT_" + i, ht, t1); vg = mcGroup(L, "region"); paths(vg, hf); mcFill(vg, mgColor(h.color || "o")); mcStroke(vg, C.w, 3);
        mcInOut(L, ht, hd, t1, fo); }
    var RT = M.routes || [];
    for (i = 0; i < RT.length; i++) { var R = RT[i], f = prj(R.from[0], R.from[1]), e = prj(R.to[0], R.to[1]), rt = T(R.t0);
        var dx = e[0] - f[0], dy = e[1] - f[1], ln = Math.sqrt(dx * dx + dy * dy), bd = (R.bend === undefined) ? 0.2 : R.bend;
        var mid = [(f[0] + e[0]) / 2 - dy * bd, (f[1] + e[1]) / 2 + dx * bd], rd = R.dur || Math.min(1.6, Math.max(0.5, ezDist(ln) * 1.4));
        L = mcShape(c, pre + "ROUTE_" + i, rt, t1); vg = mcGroup(L, "route"); var sm = mgSmooth([f, mid, e]); mgPath(vg, [f, mid, e], sm[0], sm[1], false);
        var rtr = vg.addProperty("ADBE Vector Filter - Trim"), rte = rtr.property("ADBE Vector Trim End"); ezKeys(rte, [[rt, 0], [rt + rd, 100]], R.ease || "inOutCubic");
        if (stut) rte.expression = stut;
        mcStroke(vg, mgColor(R.color || "o"), R.width || 8); if (fo > 0) mcInOut(L, rt, 0.01, t1, fo); }
    var PN = M.pins || [];
    for (i = 0; i < PN.length; i++) { var p = PN[i], xy = prj(p.lon, p.lat), pt = T(p.t0), ps = p.size || 26;
        L = mcShape(c, pre + "PIN_" + i, pt, t1); vg = mcGroup(L, "pin");
        vg.addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([ps, ps]); mcFill(vg, mgColor(p.color || "w")); mcStroke(vg, mgColor(p.ring || "k"), 5);   // white pin: reads on an orange highlight too
        var pp = tp(L, "ADBE Position"); ezKeys(pp, [[pt, [xy[0], xy[1] - 40]], [pt + MG_EASE.dur.pin, xy]], "quintOut"); if (stut) pp.expression = stut;
        mcInOut(L, pt, 0.15, t1, fo);
        if (p.label) mgTag(c, { text: p.label, x: xy[0] + (p.dx || 0), y: xy[1] - (p.dy || 64), t0: pt + 0.15, t1: t1, size: p.labelSize || 44, font: p.font || "kw", bg: p.bg || "k", fg: p.fg || "w" }, T); }
    var LB = M.labels || [];
    for (i = 0; i < LB.length; i++) { var lb = LB[i], lxy = prj(lb.lon, lb.lat);
        mgTag(c, { text: lb.text, x: lxy[0], y: lxy[1], t0: T(lb.t0), t1: t1, size: lb.size || 40, bg: lb.bg || "k", fg: lb.fg || "w", font: lb.font || "label" }, T); }
}

// ---------------- spec -> scene ----------------
function mgColor(k) { if (k instanceof Array) return k; return C[k || "w"] || C.w; }
function mgFont(k) { if (!k) return F.kw; return F[k] || k; }
function mgFromSpec(id, S, dur) {
    function T(t) { return (t === "end") ? dur : t; }
    function TK(list) { var o = []; for (var i = 0; i < list.length; i++) o.push([T(list[i][0]), list[i][1]]); return o; }
    var c = proj.items.addComp("MG_" + id + "_scene", W, H, 1, dur, FPS); c.parentFolder = fPre;
    var K = [], i;
    // ---- text behind head over real footage (2D stack, created first so it sits at the bottom) ----
    if (S.bgVideo) {
        var bv = S.bgVideo, vitem = media(bv.media);
        var vx = function (L) {   // identical framing for the footage, its matte and its cutout
            if (bv.stretch) L.stretch = bv.stretch;   // optional slow-down (%), e.g. 115 = 87 % speed (Mascot v2 hook)
            L.startTime = -(bv.inp || 0) * (bv.stretch || 100) / 100; L.inPoint = 0; L.outPoint = dur; L.audioEnabled = false;
            var Tt = L.property("ADBE Transform Group"), an = bv.anchor || [0.5, 0.5];
            Tt.property("ADBE Anchor Point").setValue([vitem.width * an[0], vitem.height * an[1]]);
            Tt.property("ADBE Position").setValue(bv.pos || [W / 2, H / 2]);
            var sc = bv.scale || [160, 168];
            mgKeys(Tt.property("ADBE Scale"), [[0, [sc[0], sc[0]]], [dur, [sc[1], sc[1]]]], 30);
        };
        var bgL = c.layers.add(vitem); bgL.name = "BG_VIDEO_" + bv.media; vx(bgL);
        var gradeV = function (L) { var E = L.property("ADBE Effect Parade");
            mgSet(E.addProperty("ADBE HUE SATURATION"), "Master Saturation", (bv.sat === undefined) ? -18 : bv.sat);
            mgSet(E.addProperty("ADBE Brightness & Contrast 2"), "Brightness", (bv.bright === undefined) ? -6 : bv.bright); };
        gradeV(bgL);
        if (bv.blur) { var gbE = bgL.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2"); mgSet(gbE, "Blurriness", bv.blur); mgSet(gbE, "Repeat Edge Pixels", 1); }   // optional soft background only (Mascot v2 hook)
        var BH = S.behind || [];
        for (i = 0; i < BH.length; i++) { var bt = BH[i];
            var btl = mkText(bt.text, mgFont(bt.font), bt.size || 260, mgColor(bt.color || "o"), bt.x || W / 2, bt.y, "BEHIND_" + i, c, bt.fitW || (W - 100));
            btl.inPoint = T(bt.t0); btl.outPoint = T(bt.t1); shadow(btl, 110, 6, 30); animate(btl, bt.kind || "thai", bt); }
        if (S.subject && S.subject.matte) {
            var mL = c.layers.add(media(S.subject.matte)); mL.name = "SUBJECT_MATTE"; vx(mL);
            var sL = c.layers.add(vitem); sL.name = "SUBJECT_" + bv.media; vx(sL); gradeV(sL);
            try { sL.setTrackMatte(mL, TrackMatteType.LUMA); } catch (etm) { mL.moveBefore(sL); sL.trackMatteType = TrackMatteType.LUMA; }
            if (S.subject.mask) {   // garbage mask in footage px fractions [x0,y0,x1,y1]: only this part of the subject is in front
                var gm = S.subject.mask, gw = vitem.width, gh = vitem.height, gs = new Shape();
                gs.vertices = [[gm[0] * gw, gm[1] * gh], [gm[2] * gw, gm[1] * gh], [gm[2] * gw, gm[3] * gh], [gm[0] * gw, gm[3] * gh]]; gs.closed = true;
                var gmk = sL.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); gmk.property("ADBE Mask Shape").setValue(gs); gmk.property("ADBE Mask Feather").setValue([30, 30]);
            }
        }
    }
    if (S.cam) { for (i = 0; i < S.cam.length; i++) K.push([T(S.cam[i].t), S.cam[i].pos[0], S.cam[i].pos[2], S.cam[i].pos[1]]); }
    else for (i = 0; i < S.camera.length; i++) K.push([T(S.camera[i][0]), S.camera[i][1], S.camera[i][2], S.camera[i][3]]);
    var P = S.plates || [];
    for (i = 0; i < P.length; i++) mgPlate(c, P[i].media, P[i].z, T(P[i].t0), T(P[i].t1), P[i].fin || 0, P[i].fout || 0, K, P[i]);
    var X3 = S.text3d || [];
    for (i = 0; i < X3.length; i++) { var x = X3[i];
        var t3 = mgT3D(c, x.text, mgFont(x.font), x.size, mgColor(x.color), x.x, x.y, x.z, T(x.t0), T(x.t1), x.kind || "kw", x.fitW || 980, x.distRef, x);
        if (x.rot !== undefined) tp(t3, "ADBE Rotate Z").setValue(x.rot); }
    var G = S.ghosts || [];
    for (i = 0; i < G.length; i++) { var g = G[i];
        for (var r = 0; r < g.ys.length; r++) {
            var gt = mkText(g.text, mgFont(g.font), g.size || 220, mgColor(g.color), W / 2, g.ys[r], "GHOST_" + g.text + "_" + r, c, 2400);
            gt.threeDLayer = true; tp(gt, "ADBE Position").setValue([W / 2, g.ys[r], g.zs[r]]);
            tp(gt, "ADBE Position").expression = "value+[" + ((r % 2) ? 1 : -1) + "*(time-inPoint)*" + (g.speed || 45) + ",0,0]";
            gt.inPoint = T(g.t0) + (g.stagger || 0.1) * r; gt.outPoint = T(g.t1);
            mgFade(gt, gt.inPoint, gt.outPoint, (g.fin === undefined) ? 0.4 : g.fin, g.fout || 0, g.opacity || 16);
        } }
    var CH = S.chalk || [];
    for (i = 0; i < CH.length; i++) mgChalk(c, CH[i].kind, CH[i].x, CH[i].y, CH[i].z, CH[i].size, T(CH[i].t0), T(CH[i].t1), CH[i].rot || 0);
    if (S.chalkField) { var cf = S.chalkField, kinds = cf.kinds || ["X", "O", "A"], zs = cf.zs || [1900, 1500, 1100, 700, 300];
        for (var j = 0; j < cf.count; j++) {
            var cx = 150 + ((j * 397) % (W - 300)), cy = 300 + ((j * 563) % (H - 520));
            mgChalk(c, kinds[j % kinds.length], cx, cy, zs[j % zs.length], 120 + (j % 4) * 40, T(cf.t0) + (cf.step || 0.22) * j, T(cf.t1), (j * 23) % 40 - 20);
        } }
    var CU = S.cutouts || [];
    for (i = 0; i < CU.length; i++) { var u = CU[i];
        var L = mgCut(c, u.media, u.name, TK(u.keys), u.distRef, u.h, T(u.t0), T(u.t1), u.edge);
        if (u.rotZ !== undefined) tp(L, "ADBE Rotate Z").setValue(u.rotZ);
        if (u.rotKeys) mgKeys(tp(L, "ADBE Rotate Z"), TK(u.rotKeys), 60);
        if (u.rotExpr) tp(L, "ADBE Rotate Z").expression = u.rotExpr;
        if (u.tint) mgTint(L, TK(u.tint));
        if (u.fade) mgFade(L, T(u.t0), T(u.t1), u.fade[0], u.fade[1]);
        if (u.scaleIn) { var s0 = tp(L, "ADBE Scale").value, f = u.scaleIn[2], sF = [s0[0] * f, s0[1] * f, s0[2] * f];
            mgKeys(tp(L, "ADBE Scale"), [[T(u.scaleIn[0]), sF], [T(u.scaleIn[1]), s0]], 80); }
        if (u.sat !== undefined) mgSet(L.property("ADBE Effect Parade").addProperty("ADBE HUE SATURATION"), "Master Saturation", u.sat);
    }
    var PCS = S.pieces || [];
    for (i = 0; i < PCS.length; i++) mgPiece(c, PCS[i], K, T);
    var cam;
    if (S.cam) cam = mgCamera2(c, S.cam, S.aperture || 120, S.blurLevel, T); else cam = mgCamera(c, K, S.aperture || 120);
    if (S.focus) mgFocus(cam, TK(S.focus), S.focusHunt);
    if (S.focus && S.focusHunt && S.focusHunt.blur) mgHuntBlur(c, TK(S.focus), S.focusHunt, dur);   // visible focus hunting (camera DOF alone is too soft)
    // ---- 2D overlays (always on top of the 3D world) ----
    if (S.shade !== false) mgShade(c, dur);
    var MPS = S.maps || [];   // motion-craft: vector maps under the marks/tags
    for (i = 0; i < MPS.length; i++) mgMap(c, MPS[i], T, i);
    var MK = S.marks || [];
    for (i = 0; i < MK.length; i++) mgMark(c, MK[i], T);
    var WP = S.wipes || [];
    if (WP.length) c.motionBlur = true;
    for (i = 0; i < WP.length; i++) mgWipe(c, T(WP[i]), i);
    var TG = S.tags || [];
    for (i = 0; i < TG.length; i++) mgTag(c, TG[i], T);
    var CHS = S.charts || [];   // motion-craft: charts + counters
    for (i = 0; i < CHS.length; i++) mgChart(c, CHS[i], T, i);
    var CNS = S.counters || [];
    for (i = 0; i < CNS.length; i++) mgCounter(c, CNS[i], T);
    var DV = S.dividers || [];
    for (i = 0; i < DV.length; i++) { var dvs = DV[i], dv = c.layers.addShape(); dv.name = "divider_" + i;
        var dvg = dv.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group");
        mgPath(dvg, [[0, -(dvs.len || 1080) / 2], [0, (dvs.len || 1080) / 2]]);
        var dst = dvg.addProperty("ADBE Vector Graphic - Stroke"); dst.property("ADBE Vector Stroke Color").setValue(mgColor(dvs.color || "o")); dst.property("ADBE Vector Stroke Width").setValue(dvs.width || 5);
        var dtr = dv.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Trim");
        mgKeys(dtr.property("ADBE Vector Trim End"), [[T(dvs.t0), 0], [T(dvs.t0) + 0.5, 100]], 70);
        tp(dv, "ADBE Position").setValue([dvs.x || W / 2, dvs.y || H * 0.48]); dv.inPoint = T(dvs.t0); dv.outPoint = T(dvs.t1); mgFade(dv, T(dvs.t0), T(dvs.t1), 0, 0.3); }
    var HL = S.headlines || [];
    for (i = 0; i < HL.length; i++) mgHeadline(c, HL[i].text, HL[i].size || 120, mgColor(HL[i].color), HL[i].y, dur, HL[i].font ? mgFont(HL[i].font) : null);
    var LN = S.lines || [];
    for (i = 0; i < LN.length; i++) mg2D(c, LN[i].text, LN[i].kind || "thai", LN[i].y, T(LN[i].t0), T(LN[i].t1), LN[i].color ? mgColor(LN[i].color) : null, LN[i].size, LN[i]);
    return mgFX(c, "MG_" + id + "_FX", dur, S.fx || {});
}
