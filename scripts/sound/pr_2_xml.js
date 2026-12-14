(function(){ var proj=app.project; if (proj.path.indexOf("v49_sound") < 0) return "wrong project " + proj.path;
var X=(new File("E:/Ai editing/editing/viking vs 49ers/V49_motion_v1/sound/V49_v4_SOUND.xml")).fsName;
function fs(n){ for (var i=0;i<proj.sequences.numSequences;i++){ if (proj.sequences[i].name==n) return proj.sequences[i]; } return null; }
var R=[]; if (!fs("V49_v4_SOUND")) { R.push("import " + proj.importFiles([X], true, proj.rootItem, false)); }
var s=fs("V49_v4_SOUND"); if (!s) return R.join(" | ") + " | NO SEQUENCE";
proj.openSequence(s.sequenceID);
var n=0; for (var t=0;t<s.audioTracks.numTracks;t++) n+=s.audioTracks[t].clips.numItems;
R.push("seq " + s.name + " v " + s.videoTracks.numTracks + " a " + s.audioTracks.numTracks + " audio clips " + n + " V1 " + s.videoTracks[0].clips.numItems + " fb " + s.frameSizeHorizontal + "x" + s.frameSizeVertical);
proj.save(); R.push("saved"); return R.join(" | "); })();
