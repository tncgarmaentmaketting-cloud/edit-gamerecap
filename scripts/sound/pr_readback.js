(function(){ var s=app.project.activeSequence, out=[], NL=String.fromCharCode(10);
for (var t=0;t<s.audioTracks.numTracks;t++){ var tr=s.audioTracks[t]; for (var c=0;c<tr.clips.numItems;c++){ var cl=tr.clips[c], lv="";
  try { for (var k=0;k<cl.components.numItems;k++){ var cp=cl.components[k]; if (cp.displayName=="Volume"){ for (var q=0;q<cp.properties.numItems;q++){ if (cp.properties[q].displayName=="Level") lv=cp.properties[q].getValue(); } } } } catch(e){ lv="err"; }
  out.push((t+1)+","+cl.start.seconds.toFixed(4)+","+cl.end.seconds.toFixed(4)+","+cl.inPoint.seconds.toFixed(4)+","+lv+","+cl.name.replace(/,/g," ")); } }
for (var v=0;v<s.videoTracks.numTracks;v++){ var vt=s.videoTracks[v]; for (var c2=0;c2<vt.clips.numItems;c2++){ var vc=vt.clips[c2]; out.push("V"+(v+1)+","+vc.start.seconds.toFixed(4)+","+vc.end.seconds.toFixed(4)+","+vc.inPoint.seconds.toFixed(4)+",,"+vc.name.replace(/,/g," ")); } }
var f=new File("E:/Ai editing/editing/viking vs 49ers/V49_motion_v1/sound/qc/pr_readback.csv"); f.encoding="UTF-8"; f.open("w"); f.write(out.join(NL)); f.close();
s.setPlayerPosition("0"); return "rows "+out.length+" seq "+s.name; })();
