"""Run ExtendScript in the open Premiere Pro, sent from the open After Effects through BridgeTalk.
Used because the Higgsfield bridge's pr_* tools weren't in this session (2026-11-07).
Usage: python pr_eval.py <file with a Premiere JS body that ends in an expression>   -> prints the result.
If Premiere shows "File Import Failure", the dialog is closed and IMPORT_FAILURE is printed.
"""
import os, subprocess, sys, time, uuid, json

HERE = os.path.dirname(os.path.abspath(__file__))
TMP = os.path.join(HERE, "qc", "pr_eval")
os.makedirs(TMP, exist_ok=True)
AFX = r"C:\Program Files\Adobe\Adobe After Effects 2027\Support Files\AfterFX.com"

CLOSE_PS = r'''
Add-Type @"
using System; using System.Text; using System.Runtime.InteropServices;
public class WX { public delegate bool P(IntPtr h, IntPtr l);
[DllImport("user32.dll")] public static extern bool EnumWindows(P f, IntPtr l);
[DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
[DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
public static int C(string t){ int n=0; EnumWindows((h,l)=>{ var s=new StringBuilder(256); GetWindowText(h,s,256); if(s.ToString()==t){ PostMessage(h,0x10,IntPtr.Zero,IntPtr.Zero); n++; } return true; }, IntPtr.Zero); return n; } }
"@
[WX]::C("File Import Failure")
'''


def run(body, timeout=90):
    tag = uuid.uuid4().hex[:8]
    log = os.path.join(TMP, "log_%s.txt" % tag).replace("\\", "/")
    jsx = os.path.join(TMP, "eval_%s.jsx" % tag)
    open(jsx, "w", encoding="utf8").write(
        "(function(){var f=new File(%s);function w(s){f.encoding='UTF-8';f.open('w');f.write(s);f.close();}\n"
        "var bt=new BridgeTalk();bt.target=BridgeTalk.getSpecifier('premierepro');bt.body=%s;\n"
        "bt.onResult=function(r){w('OK '+r.body);};bt.onError=function(e){w('ERR '+e.body);};bt.onTimeout=function(){w('ERR timeout');};\n"
        "bt.send(%d);})();" % (json.dumps(log), json.dumps(body), timeout))
    subprocess.run([AFX, "-r", jsx], capture_output=True)
    t0 = time.time()
    while time.time() - t0 < timeout + 15:
        if os.path.exists(log):
            return open(log, encoding="utf8").read()
        n = subprocess.run(["powershell", "-NoProfile", "-Command", CLOSE_PS], capture_output=True, text=True).stdout.strip()
        if n and n != "0":
            time.sleep(2)
            return "IMPORT_FAILURE (dialog closed)" + (" " + open(log, encoding="utf8").read() if os.path.exists(log) else "")
        time.sleep(2)
    return "TIMEOUT"


if __name__ == "__main__":
    print(run(open(sys.argv[1], encoding="utf8").read()))
