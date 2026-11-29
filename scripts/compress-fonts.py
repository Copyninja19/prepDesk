"""Optional asset maintenance; normal build/preview needs only Node.

Requires fonttools[woff] in the developer environment. Original TTF files and
their licenses remain alongside the generated, self-hosted WOFF2 assets.
"""
from pathlib import Path
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent / "web"
for name in ("Geist", "InstrumentSerif-Regular"):
    original = root / f"{name}.ttf"
    output = root / f"{name}.woff2"
    font = TTFont(original, recalcTimestamp=False)
    mapping = font.getBestCmap()
    glyphs = font.getGlyphOrder()
    axes = [(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in font["fvar"].axes] if "fvar" in font else []
    font.flavor = "woff2"
    font.save(output)
    restored = TTFont(output)
    assert restored.getBestCmap() == mapping, "Unicode coverage changed"
    assert restored.getGlyphOrder() == glyphs, "Glyph order changed"
    assert ([(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in restored["fvar"].axes] if "fvar" in restored else []) == axes
    print(f"{name}: {original.stat().st_size} -> {output.stat().st_size} bytes; cmap, glyphs and axes preserved")
