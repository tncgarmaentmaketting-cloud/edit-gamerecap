"""Measure text extents with the real font file (PIL), relative to the AE text anchor.

Usage: python measure_text.py "<font file path>" <size_px> "<text>" [<text> ...]
Prints x0/x1 (relative to centre) and top/bottom (relative to baseline) as AE draws a
center-justified layer. Use it to size bars, to place a 'left' unit next to a right-justified
numeral (centre = left_edge + width/2), and to check line width fits the comp.
"""
import sys

from PIL import ImageFont

font, size = sys.argv[1], int(sys.argv[2])
f = ImageFont.truetype(font, size)
for t in sys.argv[3:]:
    b = f.getbbox(t, anchor="ms")
    print(f"{t!r}: w={b[2] - b[0]} x0={b[0]} x1={b[2]} top={b[1]} bottom={b[3]}")
