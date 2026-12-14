(function(){ var p=app.project, s=p.activeSequence, cl=s.audioTracks[0].clips[0], R=[];
for (var k=0;k<cl.components.numItems;k++){ var cp=cl.components[k], props=[]; for (var q=0;q<cp.properties.numItems;q++){ var v=""; try{ v=cp.properties[q].getValue(); }catch(e){ v="?"; } props.push(cp.properties[q].displayName+"="+v); } R.push(cp.displayName+"{"+props.join(";")+"}"); }
R.push("mute "+s.audioTracks[0].isMuted()); s.setPlayerPosition("0"); p.save(); R.push("saved "+p.path); return cl.name+" | "+R.join(" | "); })();
