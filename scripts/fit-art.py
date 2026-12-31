"""Measures where each pedal drawing sits in its 200 by 200 box and prints the FIT table for js/pedal-art.js.

Dev only. Needs Python 3 with cairosvg and Pillow, and a JSON list of {id, svg} made from art() in js/pedal-art.js
(pedals drawn whole, with xmlns on the <svg>). Usage: python3 scripts/fit-art.py allart.json
"""
import io, json, sys
import cairosvg
from PIL import Image

def bbox(svg):
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=200, output_height=200)
    return Image.open(io.BytesIO(png)).split()[-1].point(lambda v: 255 if v > 40 else 0).getbbox()

out = {}
for a in json.load(open(sys.argv[1])):
    s = a["svg"]
    i = s.find("</defs>")
    j = s.find("<ellipse", i)  # the floor shadow, offset to the right, comes first
    k = s.find("/>", j) + 2
    body, whole = bbox(s[:j] + s[k:]), bbox(s)
    dx = round((body[0] + body[2]) / 2 - 100)  # centre the pedal itself across
    dy = round((body[1] + whole[3]) / 2 - 100)  # and the pedal with its shadow up and down
    if abs(dx) >= 2 or abs(dy) >= 2:
        out[a["id"]] = [dx, dy]
print(",".join(f'{k if k.isidentifier() else json.dumps(k)}:[{v[0]},{v[1]}]' for k, v in out.items()))
