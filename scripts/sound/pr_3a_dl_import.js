(function(){ var R=[], p=app.project; if (p.path.indexOf("v49_sound") < 0) return "wrong project " + p.path;
var s=p.activeSequence; R.push("active " + (s ? s.name : "none"));
if (s && s.videoTracks.numTracks < 2) { app.enableQE(); qe.project.getActiveSequence().addTracks(1, 1, 0); R.push("added V2 -> vtracks " + s.videoTracks.numTracks); }
function fi(b,n){ for (var i=0;i<b.children.numItems;i++){ var c=b.children[i]; if (c.name==n || c.name.indexOf(n + "/")==0) return c; if (c.type==2){ var r=fi(c,n); if (r) return r; } } return null; }
var dl=fi(p.rootItem, "MAIN_V49_9x16");
if (!dl) { var b=p.rootItem.createBin("Dynamic Link"); R.push("importAEComps " + p.importAEComps((new File("E:/Ai editing/editing/viking vs 49ers/V49_motion_v1/project/V49_v4.aep")).fsName, ["MAIN_V49_9x16"], b)); dl=fi(p.rootItem, "MAIN_V49_9x16"); }
R.push("dl " + (dl ? dl.name : "MISSING")); return R.join(" | "); })();
