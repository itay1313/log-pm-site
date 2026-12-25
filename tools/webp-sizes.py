#!/usr/bin/env python3
"""Cut the theme's own stock photographs to the sizes a page asks for: tools/webp-sizes.py <original.jpg> <width>[=<name>]…

A phone shows most of them at 120 to 400 px, and the browser picks the file by the srcset (inc/helpers.php, log_stock_img()).
Writes <name>.webp beside the original; without a name the file is <original>-<width>.webp. Only size and format change.
Example: tools/webp-sizes.py about-team.jpg 800 1400 2000
"""
import sys
from pathlib import Path
from PIL import Image, ImageOps

src = Path(sys.argv[1])
im = ImageOps.exif_transpose(Image.open(src))
icc = im.info.get('icc_profile')
im = im.convert('RGB')
for want in sys.argv[2:]:
    width, _, name = want.partition('=')
    w = min(int(width), im.width)
    out = src.with_name(f'{name or f"{src.stem}-{width}"}.webp')
    small = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    small.save(out, 'WEBP', quality=80, method=6, icc_profile=icc)
    print(out.name, small.size, out.stat().st_size // 1024, 'KB')
