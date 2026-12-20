#!/usr/bin/env python3
"""Builds src/main/resources/assets/fluxdlc/font/icons.ttf: a tiny subset of the Lucide icon font (ISC license).

    npm pack lucide-static && tar xzf lucide-static-*.tgz
    pip install fonttools
    python3 tools/subset_icons.py package/font/lucide.ttf

Add the codepoint of any new icon to ICONS (names/codepoints are in package/font/info.json).
"""
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ICONS = {
    "user": 0xE19F, "user-round": 0xE468, "users": 0xE1A4, "users-round": 0xE46E, "globe": 0xE0E8,
    "earth": 0xE1F3, "settings": 0xE154, "settings-2": 0xE245, "power": 0xE140, "log-out": 0xE10E,
    "snowflake": 0xE165, "gift": 0xE0E1, "tree-pine": 0xE2F4, "trees": 0xE2F5, "sparkles": 0xE412,
    "sparkle": 0xE47E, "chevron-right": 0xE06F, "arrow-right": 0xE049, "languages": 0xE0FE,
    "accessibility": 0xE297, "star": 0xE176, "clock": 0xE087, "gamepad-2": 0xE0DF, "monitor": 0xE11D,
    "info": 0xE0F9, "x": 0xE1B2, "candy-cane": 0xE4BA, "bell": 0xE059, "music": 0xE122, "heart": 0xE0F2,
    "wifi": 0xE1AE, "server": 0xE153, "crown": 0xE1D6, "zap": 0xE1B4, "layers": 0xE529,
    "calendar": 0xE063, "timer": 0xE1E0, "hourglass": 0xE296, "circle-user-round": 0xE462,
}

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "main", "resources", "assets", "fluxdlc", "font", "icons.ttf")


def main(src):
    font = TTFont(src)
    for table in ("GSUB", "GPOS", "GDEF"):  # ligature tables break subsetting and are not needed
        if table in font:
            del font[table]
    opts = subset.Options()
    opts.hinting = False
    opts.layout_features = []
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=list(ICONS.values()))
    sub.subset(font)
    font.save(OUT)
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes, {len(ICONS)} icons)")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "lucide.ttf")
