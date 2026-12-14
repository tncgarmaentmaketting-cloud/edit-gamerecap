(function(){ var R=[], p=app.project, s=p.activeSequence; if (!s || s.name != "V49_v4_SOUND") return "active seq " + (s ? s.name : "none");
function fi(b,n){ for (var i=0;i<b.children.numItems;i++){ var c=b.children[i]; if (c.name==n || c.name.indexOf(n + "/")==0) return c; if (c.type==2){ var r=fi(c,n); if (r) return r; } } return null; }
var dl=fi(p.rootItem, "MAIN_V49_9x16"); R.push("dl " + (dl ? dl.name : "MISSING"));
var a1Before=s.audioTracks[0].clips.numItems, a1Name=a1Before ? s.audioTracks[0].clips[0].name : "";
var v2=s.videoTracks[1];
if (dl && v2.clips.numItems == 0) { v2.overwriteClip(dl, 0); R.push("DL on V2"); }
for (var t=0;t<s.audioTracks.numTracks;t++){ var tr=s.audioTracks[t]; for (var c=tr.clips.numItems-1;c>=0;c--){ var cl=tr.clips[c]; if (cl.name.indexOf("MAIN_V49")>=0){ cl.remove(false,false); R.push("removed DL audio A"+(t+1)); } } }
var n=0; for (var t2=0;t2<s.audioTracks.numTracks;t2++) n+=s.audioTracks[t2].clips.numItems;
R.push("A1 " + s.audioTracks[0].clips.numItems + " " + (s.audioTracks[0].clips.numItems ? s.audioTracks[0].clips[0].name : "-") + " (before " + a1Before + " " + a1Name + ")");
R.push("V1 " + s.videoTracks[0].clips.numItems + " V2 " + v2.clips.numItems + (v2.clips.numItems ? (" " + v2.clips[0].name + " " + v2.clips[0].start.seconds.toFixed(3) + "-" + v2.clips[0].end.seconds.toFixed(3)) : "") + " | audio clips " + n);
s.setPlayerPosition("0"); p.save(); R.push("saved"); return R.join(" | "); })();
