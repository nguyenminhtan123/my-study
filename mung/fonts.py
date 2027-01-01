"""The lettering of the special covers (src/occasions.ts, `kind`): only the letters they use, 3-6 KB a font instead of 50.
Run after changing the words of such a cover: python3 fonts.py (needs: pip install fonttools brotli, npm install)."""
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

here = Path(__file__).parent
out = here / "src/fonts"
out.mkdir(exist_ok=True)
looks = re.findall(r'kind: "(\w+)", title: "([^"]*)", sub: "([^"]*)"', (here / "src/occasions.ts").read_text())
words = {k: (t.replace("\\n", ""), s) for k, t, s in looks}
# the occasions' names, large on the games' first screen
titles = "".join(re.findall(r'^    title: "([^"]*)"', (here / "src/occasions.ts").read_text(), re.M))
FONTS = {
    "Lobster": ("lobster", 400, words["goat"][0] + titles),
    "Pattaya": ("pattaya", 400, "".join(words["tray"])),
    "Yeseva One": ("yeseva-one", 400, words["foil"][0]),
    "Playfair Display": ("playfair-display", 600, words["goat"][1] + words["foil"][1]),
}
css = ["/* made by fonts.py */"]
for family, (name, weight, text) in FONTS.items():
    left = {ord(c) for c in text}
    for part in ("latin", "vietnamese"):
        font = TTFont(here / f"node_modules/@fontsource/{name}/files/{name}-{part}-{weight}-normal.woff2")
        have = left & set(font.getBestCmap())
        left -= have
        if not have:
            continue
        o = subset.Options(flavor="woff2", layout_features=["*"])
        s = subset.Subsetter(o)
        s.populate(unicodes=have)
        s.subset(font)
        subset.save_font(font, out / f"{name}-{part}.woff2", o)
        ranges = ", ".join(f"U+{c:04X}" for c in sorted(have))
        css.append(
            f'@font-face {{\n  font-family: "{family}";\n  font-weight: {weight};\n  font-display: swap;\n'
            f'  src: url("./{name}-{part}.woff2") format("woff2");\n  unicode-range: {ranges};\n}}'
        )
    assert not left, (family, [chr(c) for c in left])
(out / "fonts.css").write_text("\n".join(css) + "\n")
