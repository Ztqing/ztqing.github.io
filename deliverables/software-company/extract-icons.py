#!/usr/bin/env python3
"""Regenerate _data/icons.yml from the Font Awesome / academicons fonts.

Requires fonttools:
    pip install fonttools

Run from the repository root:
    python3 deliverables/software-company/extract-icons.py > _data/icons.yml

The script reads the glyph outlines straight out of the .ttf files, so the
resulting SVG paths are geometrically identical to the original icons. It is
kept for reference: the generated _data/icons.yml is the file the site uses.
"""
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.misc.transform import Transform

ICONS = [
    ("map-marker",     0xF3C5, "assets/fonts/fa-solid-900.ttf"),
    ("envelope",       0xF0E0, "assets/fonts/fa-solid-900.ttf"),
    ("graduation-cap", 0xF19D, "assets/fonts/fa-solid-900.ttf"),
    ("link",           0xF0C1, "assets/fonts/fa-solid-900.ttf"),
    ("key",            0xF084, "assets/fonts/fa-solid-900.ttf"),
    ("github",         0xF09B, "assets/fonts/fa-brands-400.ttf"),
    ("researchgate",   0xF092, "assets/fonts/fa-brands-400.ttf"),
    ("dblp",           0xE818, "assets/fonts/academicons.ttf"),
    ("orcid",          0xE840, "assets/fonts/academicons.ttf"),
    ("pubmed",         0xE852, "assets/fonts/academicons.ttf"),
    ("impactstory",    0xE832, "assets/fonts/academicons.ttf"),
]
base = "/Users/zhutongqing/WorkBuddy/Worktrees/ztqing.github.io/main-35e1a155/"
fonts, res = {}, []
for name, cp, path in ICONS:
    if path not in fonts:
        fonts[path] = TTFont(base + path)
    t = fonts[path]
    gs, upm = t.getGlyphSet(), t["head"].unitsPerEm
    gname = t.getBestCmap()[cp]
    glyph = gs[gname]
    bp = BoundsPen(gs); glyph.draw(bp)
    xmin, ymin, xmax, ymax = bp.bounds
    # 1) 翻转 y 到 SVG 方向  2) 平移使 bbox 左下角为原点
    tr = Transform().translate(0, ymax).scale(1, -1).translate(-xmin, 0)
    pen = SVGPathPen(gs)
    glyph.draw(TransformPen(pen, tr))
    w, h = round(xmax - xmin), round(ymax - ymin)
    res.append((name, w, h, pen.getCommands()))

for name, w, h, d in res:
    print("### %s  viewBox=\"0 0 %d %d\"  ratio=%.3f" % (name, w, h, w / h))
    print(d)
    print()
