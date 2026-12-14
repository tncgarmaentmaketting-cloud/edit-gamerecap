"""List PostScript / family / style names of installed fonts matching a pattern (needs fontTools).

Usage: python font_names.py "DB Helvethaica*"
Searches the per-user font folder and C:\\Windows\\Fonts. AE needs the PostScript name.
"""
import glob
import os
import sys

from fontTools.ttLib import TTFont

pat = sys.argv[1] if len(sys.argv) > 1 else "*"
dirs = [os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\Windows\Fonts"), r"C:\Windows\Fonts"]
for d in dirs:
    for p in sorted(glob.glob(os.path.join(d, pat + ".tt*")) + glob.glob(os.path.join(d, pat + ".otf"))):
        try:
            n = TTFont(p, lazy=True)["name"]
            print(f"{os.path.basename(p)} | {n.getDebugName(6)} | {n.getDebugName(1)} | {n.getDebugName(2)}")
        except Exception as e:  # noqa: BLE001
            print(f"{os.path.basename(p)} | ERR {e}")
