(function(){ var R=[]; var P="E:/Ai editing/editing/viking vs 49ers/V49_motion_v1/sound/v49_sound.prproj"; var f=new File(P);
if (!app.project || app.project.path.indexOf("v49_sound") < 0) {
  if (!f.exists) { R.push("newProject " + app.newProject(f.fsName)); R.push("exists " + (new File(P)).exists); }
  try { R.push("path now " + app.project.path); } catch(e) { R.push("path err " + e); }
  if ((new File(P)).exists && (!app.project || app.project.path.indexOf("v49_sound") < 0)) { R.push("open " + app.openDocument((new File(P)).fsName)); }
}
R.push("projects " + app.projects.numProjects); try { R.push("project " + app.project.path); } catch(e) { R.push("err " + e); }
return R.join(" | "); })();
