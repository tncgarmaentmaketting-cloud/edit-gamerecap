(function(){ var L=new File(File($.fileName).parent.fsName+"/open_log.txt"); L.open("w");
for (var i=1;i<=app.project.numItems;i++){ var it=app.project.item(i); if (it instanceof CompItem && it.name==="MAIN_V49_9x16"){ it.openInViewer(); it.time=0; } }
L.writeln("DONE "+app.project.file.fsName); L.close(); })();
