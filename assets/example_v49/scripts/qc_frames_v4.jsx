(function(){ var L=new File(File($.fileName).parent.fsName+"/qc_log_v4.txt"); L.open("w");
var T=[41.0,41.8,71.2,97.3,98.6,32.4,33.6];
if (!app.project || !app.project.file || app.project.file.name.indexOf("V49_v4")<0) { app.open(new File("E:/Ai editing/editing/viking vs 49ers/V49_motion_v1/project/V49_v4.aep")); }
var c=null; for (var i=1;i<=app.project.numItems;i++){ var it=app.project.item(i); if (it instanceof CompItem && it.name==="MAIN_V49_9x16") c=it; }
var aud=false; for (var j=1;j<=c.numLayers;j++){ if (c.layer(j).name.indexOf("SRC_AUDIO")>=0) aud=true; } L.writeln("audio layer: "+aud+", layers "+c.numLayers); L.close(); L.open("a");
var F=new Folder("E:/Ai editing/editing/viking vs 49ers/V49_motion_v1/qc/ae4"); if(!F.exists) F.create();
for (var k=0;k<T.length;k++){ try { c.saveFrameToPng(T[k], new File(F.fsName+"/f_"+("0000"+Math.round(T[k]*10)).slice(-4)+".png")); L.writeln("ok "+T[k]); L.close(); L.open("a"); } catch(e){ L.writeln("ERR "+T[k]+" "+e.toString()); } }
L.writeln("DONE "+T.length); L.close(); })();

