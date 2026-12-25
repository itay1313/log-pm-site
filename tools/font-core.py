#!/usr/bin/env python3
"""Cut the everyday characters out of the two Latin font files: tools/font-core.py (needs fonttools and brotli).

Every Hebrew page sets figures and punctuation, which live in the Latin files, so each page fetched 57 KB for a few dozen
characters. <family>-core.woff2 holds those, all weights and features kept; the browser fetches the full Latin file only
for a page that writes an accented letter or a rare sign (the unicode-ranges in src/styles/tokens.css split the two).
"""
from pathlib import Path
from fontTools import subset

FONTS = Path(__file__).resolve().parent.parent / 'wp-content/themes/log/assets/fonts'
CORE = 'U+0020-007E,U+00A0,U+00A9,U+00AB,U+00B0,U+00B2,U+00B7,U+00BB,U+00D7,U+2013,U+2014,U+2018-201A,U+201C-201E,U+2022,U+2026'
for family in ('rubik', 'assistant'):
    out = FONTS / f'{family}-core.woff2'
    subset.main([str(FONTS / f'{family}-latin.woff2'), f'--unicodes={CORE}', '--flavor=woff2', '--layout-features=*', '--notdef-outline', '--name-IDs=*', f'--output-file={out}'])
    print(out.name, out.stat().st_size // 1024, 'KB')
