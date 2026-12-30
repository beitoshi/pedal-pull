"""Turns letters and names into outlines for js/lettering.js; run by scripts/lettering.mjs."""
import json, os, sys
import uharfbuzz as hb
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.qu2cu import quadratic_to_curves
from fontTools.ttLib import TTFont

want, folder, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
fonts = {}


def load(name):
    if name not in fonts:
        f = os.path.join(folder, name + ".ttf")
        t = TTFont(f)
        gs = t.getGlyphSet()
        b = BoundsPen(gs)
        gs[t.getBestCmap()[ord("H")]].draw(b)
        fonts[name] = (t, gs, b.bounds[3], hb.Font(hb.Face(hb.Blob.from_file_path(f))))
    return fonts[name]


def outline(parts, k, x0=0):
    """parts: [(commands, dx, dy)]; one path in whole numbers, every step after the first relative"""
    d, cx, cy, sx, sy, first = [], 0, 0, 0, 0, True
    q = lambda p, dx, dy: (round((p[0] + dx) * k - x0), round(-(p[1] + dy) * k))
    num = lambda *v: "".join((str(n) if n < 0 or i == 0 else " " + str(n)) for i, n in enumerate(v))
    for val, dx, dy in parts:
        for op, a in val:
            if op == "moveTo":
                x, y = q(a[0], dx, dy)
                d.append("m" + num(x - cx, y - cy))
                cx, cy = sx, sy = x, y
            elif op == "lineTo":
                x, y = q(a[0], dx, dy)
                if x == cx and y == cy:
                    continue
                d.append("h%d" % (x - cx) if y == cy else "v%d" % (y - cy) if x == cx else "l" + num(x - cx, y - cy))
                cx, cy = x, y
            elif op in ("qCurveTo", "curveTo"):
                segs = decomposeQuadraticSegment(a) if op == "qCurveTo" else [a]
                for s in segs:
                    pts = [q(p, dx, dy) for p in s]
                    if all(p == (cx, cy) for p in pts):
                        continue
                    d.append(("q" if len(pts) == 2 else "c") + num(*[v for p in pts for v in (p[0] - cx, p[1] - cy)]))
                    cx, cy = pts[-1]
            else:
                d.append("z")
                cx, cy = sx, sy
    return "".join(d)


def commands(gs, name, tol):
    p = DecomposingRecordingPen(gs)
    gs[name].draw(p)
    v = []
    for op, a in p.value:
        # a curve with no fixed point starts between its last and first guide points
        if op == "qCurveTo" and a[-1] is None:
            pts = list(a[:-1])
            s = ((pts[-1][0] + pts[0][0]) / 2, (pts[-1][1] + pts[0][1]) / 2)
            v += [("moveTo", (s,)), ("qCurveTo", tuple(pts) + (s,))]
        else:
            v.append((op, a))
    return smooth(v, tol)


def smooth(v, tol):
    """runs of short curves joined into fewer, longer ones, never further off than tol"""
    out, run, at = [], [], None
    def flush():
        if run:
            for c in quadratic_to_curves(run, max_err=tol, all_cubic=True):
                for i in range(0, len(c) - 1, 3):
                    out.append(("curveTo", tuple(c[i + 1 : i + 4])))
            run.clear()
    for op, a in v:
        if op == "qCurveTo":
            for s in decomposeQuadraticSegment(a):
                run.append((at, s[0], s[1]))
                at = s[1]
        else:
            flush()
            out.append((op, a))
            if a:
                at = a[-1]
    flush()
    return out


G, W = {}, {}
for key in want:
    kind, font, text = key.split("|", 2)
    t, gs, cap, hf = load(font)
    if kind == "T":
        g = t.getBestCmap().get(ord(text))
        if not g:
            print("no", text, "in", font)
            continue
        k = 100 / cap
        G.setdefault(font, {})[text] = [round(gs[g].width * k), outline([(commands(gs, g, 0.9 / k), 0, 0)], k)]
    else:
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(hf, buf)
        order, x, parts, lo, hi = t.getGlyphOrder(), 0, [], 1e9, -1e9
        for i, p in zip(buf.glyph_infos, buf.glyph_positions):
            g = order[i.codepoint]
            if i.codepoint == 0:
                print("no letter of", text, "in", font)
            b = BoundsPen(gs)
            gs[g].draw(b)
            if b.bounds:
                lo, hi = min(lo, x + p.x_offset + b.bounds[0]), max(hi, x + p.x_offset + b.bounds[2])
                parts.append((commands(gs, g, 0.7 * cap / 200), x + p.x_offset, p.y_offset))
            x += p.x_advance
        k = 200 / cap
        W[font + "|" + text] = [round((hi - lo) * k), outline(parts, k, lo * k).replace("m", "M", 1)]

names = sorted({f.rsplit("-", 1)[0] for f in list(G) + [w.split("|")[0] for w in W]})
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
with open(out, "w") as f:
    f.write(
        "/* Letters and names as outlines, for the pedal drawings. Made by scripts/lettering.mjs; don't edit by hand.\n"
        "   Drawn from open fonts (SIL Open Font License), served by Fontsource:\n   "
    )
    line = ""
    for i, x in enumerate(names):
        add = x + (", " if i < len(names) - 1 else "")
        if len(line) + len(add) > 112:
            f.write(line.rstrip() + "\n   ")
            line = ""
        line += add
    f.write(line + ". */\n// single letters by font: how wide, then the outline, for a capital 100 high\nexport const GLYPHS = {\n")
    f.write(",\n".join("  %s: {\n%s\n  }" % (js(a), ",\n".join("    %s: %s" % (js(c), js(v)) for c, v in sorted(g.items()))) for a, g in sorted(G.items())))
    f.write("\n};\n// whole names as font|name: how wide, then the outline, for a capital 200 high\nexport const WORDS = {\n")
    f.write(",\n".join("  %s: %s" % (js(a), js(v)) for a, v in sorted(W.items())))
    f.write("\n};\n")
print(os.path.getsize(out), "bytes")
