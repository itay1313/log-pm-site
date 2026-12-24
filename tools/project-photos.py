#!/usr/bin/env python3
"""The photographs that stand in for projects without one: tools/project-photos.py <folder of originals> [only names…]

Originals are <Pexels id>.jpg at 1920 px (ids, places and photographers: assets/img/standin/SOURCES.md). Every frame is
cut to the tile's 4:3 and brought to one evening, so nineteen photographs by ten people read as one series on the night page: one
middle tone, one black that lands on the night, colours leaning to the brand's navy and amber and never past them. The
picture stays a photograph: this moves its light and colour, nothing in it is added, removed or redrawn.
Writes <name>.webp (800 x 600, the tile) and <name>-wide.webp (1440 x 1080, the featured tile and the project's opening).
Run with python3 -I: the originals come from outside.
"""
import io, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageCms, ImageFilter, ImageOps

OUT = Path(__file__).resolve().parent.parent / 'wp-content/themes/log/assets/img/standin/projects'
# name: original, centre x, centre y, width as a share of the original
FRAMES = {
    # Frames keep clear of contractors' and developers' signs: their name on a LOG tile would say something untrue.
    'quarter': (9737117, .5, .5, 1), 'courts': (9737117, .27, .36, .52),
    'houses': (4192246, .5, .5, .85), 'blocks': (4192245, .25, .72, .5),
    'circle': (17767300, .45, .45, .75), 'slope': (17767300, .70, .28, .5),
    'roofs': (27132500, .36, .40, .6), 'school': (27132500, .68, .62, .6),
    'gold': (17291321, .72, .60, .6), 'old-north': (17291321, .25, .72, .5),
    'tower': (17291332, .5, .5, .72), 'pair': (17291332, .16, .70, .5),
    'ayalon': (14971894, .59, .56, .82), 'offices': (14971894, .75, .60, .5),
    'slabs': (14971895, .21, .56, .42), 'cranes': (14971895, .80, .435, .5),
    'site': (17291326, .25, .62, .5), 'terraces': (17291327, .5, .5, .75),
    'balconies': (18844906, .35, .30, .8), 'facade': (1530355, .36, .62, .5),
    'haifa-1': (17291340, .60, .30, .55), 'haifa-2': (34793422, .65, .75, .6),
    'netanya': (19400722, .80, .45, .6), 'ashkelon': (12915535, .30, .30, .75),
    'ashdod-1': (12719834, .40, .25, .74), 'ashdod-2': (12719775, .60, .25, .75),
}
PULL = .55         # how far colour moves to the two hues: past .7 the picture looks tinted
N = 33             # the lookup's side
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]], np.float32)
M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]], np.float32)


def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def enc(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
def oklab(rgb): return np.cbrt(lin(rgb) @ M1.T) @ M2.T
def srgb(lab): return enc(((lab @ np.linalg.inv(M2).T) ** 3) @ np.linalg.inv(M1).T)


def load(path):
    im = ImageOps.exif_transpose(Image.open(path))
    profile = im.info.get('icc_profile')
    im = im.convert('RGB')
    if profile:
        im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(profile)), ImageCms.createProfile('sRGB'), outputMode='RGB')
    return im


def cut(im, cx, cy, share):
    w, h = im.size
    cw = min(w * share, h * 4 / 3)
    ch = cw * 3 / 4
    x, y = min(max(cx * w - cw / 2, 0), w - cw), min(max(cy * h - ch / 2, 0), h - ch)
    return im.crop(tuple(round(v) for v in (x, y, x + cw, y + ch)))


def evening(im):
    """One lookup per picture: its own light brought to the series, then the shared colour."""
    light = oklab(np.asarray(im.resize((160, 120)), np.float32).reshape(-1, 3) / 255)[:, 0]
    lo, mid, hi = np.percentile(light, (2, 50, 98))
    g = np.linspace(0, 1, N, dtype=np.float32)
    b, gr, r = np.meshgrid(g, g, g, indexing='ij')  # red runs fastest
    l, a, bb = oklab(np.stack([r, gr, b], -1).reshape(-1, 3)).T
    c, h = np.hypot(a, bb), np.degrees(np.arctan2(bb, a)) % 360
    near = lambda hue, w: np.exp(-(((h - hue + 180) % 360 - 180) / w) ** 2)
    turn = lambda hue: (hue - h + 180) % 360 - 180
    amber, navy = near(66, 34), near(250, 46)
    keep = (1 - PULL) + PULL * np.clip(.12 + .75 * amber + .6 * navy, 0, .95)
    hue = np.radians(h + np.where(amber > navy, turn(66) * .7, turn(248) * .6) * PULL)
    c = c * keep * (1 - .5 * near(185, 42))  # teal skies and lawns: the one colour that breaks the series
    c = .13 * np.tanh(c / .13)
    # Light: half the way to one full range, a middle tone at .45, highlights that roll off, black on the night.
    x = np.clip((l - lo * .55) / ((hi + (1 - hi) * .45) - lo * .55), 0, 1)
    m = np.clip((mid - lo * .55) / ((hi + (1 - hi) * .45) - lo * .55), .05, .95)
    y = x ** np.clip(np.log(.44) / np.log(m), .78, 1.5)
    y = .125 + .80 * y
    y = np.where(y > .80, .80 + .10 * np.tanh((y - .80) / .10), y)
    shade = np.clip(1 - y / .6, 0, 1) * .03
    a = c * np.cos(hue) + shade * np.cos(np.radians(248))
    bb = c * np.sin(hue) + shade * np.sin(np.radians(248))
    table = np.clip(srgb(np.stack([y, a, bb], -1)), 0, 1).astype(np.float32)
    return im.filter(ImageFilter.Color3DLUT(N, table.ravel().tolist()))


def main(src, only):
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for name, (pid, cx, cy, share) in FRAMES.items():
        if only and name not in only:
            continue
        wide = evening(cut(load(Path(src) / f'{pid}.jpg'), cx, cy, share).resize((1440, 1080), Image.LANCZOS))
        for im, file, q in ((wide.resize((800, 600), Image.LANCZOS), f'{name}.webp', 70), (wide, f'{name}-wide.webp', 56)):
            im.save(OUT / file, 'WEBP', quality=q, method=6)
            total += (OUT / file).stat().st_size
    print(f'{total / 1e6:.1f} MB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
