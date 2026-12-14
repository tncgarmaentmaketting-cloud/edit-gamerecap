(function(){ var R=[]; try{ R.push("projects "+app.projects.numProjects); }catch(e){ R.push("np err "+e); } try{ R.push("path "+(app.project?app.project.path:"none")); }catch(e){ R.push("path err "+e); }
try{ var s=app.project.activeSequence; R.push("active "+(s?s.name:"none")); }catch(e){ R.push("seq err "+e); } R.push("ver "+app.version); return R.join(" | "); })();
