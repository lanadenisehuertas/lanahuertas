"""Redraw the painted objects as pixel art in the real colours of what they are made of.

    python scripts/moon/props.py            (from the repository root)

The objects were first painted in soft purple and gold, all of them alike. Here each is brought down to a grid of
square pixels and every pixel is given one of a few flat inks: walnut for wood, brass for metal, paper for the
envelope, sealing wax for its seal, ginger for the cat. What is real inside them (the poster on the easel, the app on
the phone, the photo in the frame) is laid back in untouched. Reads art/<name>.webp, writes art/px/<name>.webp.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ART = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "public/samples/sleeping-moon/art"
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ART / "px"
hx = lambda s: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in s.split()], np.float32)
WALNUT = hx("1d120c 3a2316 5c3a22 875a34 b98652")
BRASS = hx("4a2f10 8a5f1e c8953a efcb78 fff0c0")
PAPER = hx("7d694c a99572 cfbe99 eadfc2 f8f2e0")
WAX = hx("3d0b0c 6e1414 a32420 d2543f")
GINGER = hx("4a1e0b 8f3f12 c9661f eb9a4a f7cc8f fff1d8")
LEAF = hx("1f2b18 3d5230 667d47 9aad6b")
LAV = hx("2c2152 51408c 8069c2 b5a2e6")
NAVY = hx("0d1424 1c2b47 33496e 5f7ba1")
B = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) / 16 + 1 / 32


def hsv(a):
    mx, mn = a.max(-1), a.min(-1)
    d = np.where(mx - mn == 0, 1, mx - mn)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, np.where(mx == 0, 0, (mx - mn) / np.where(mx == 0, 1, mx)), mx / 255


def ramp(l, inks, lo, hi):
    """a tone as one of the inks, ordered dither only in the turn between two of them"""
    h, w = l.shape
    t = np.clip((l - lo) / (hi - lo + 1e-6), 0, 1) * (len(inks) - 1)
    f = np.floor(t)
    th = np.tile(B, (h // 4 + 1, w // 4 + 1))[:h, :w]
    k = np.clip(f + (np.clip((t - f - 0.3) / 0.4, 0, 1) > th), 0, len(inks) - 1).astype(int)
    return inks[k]


def draw(name, cells, parts, keep=None):
    src = Image.open(ART / f"{name}.webp").convert("RGBA")
    W, H = src.size
    px = max(1, round(W / cells)); w, h = round(W / px), round(H / px)
    # colour weighed by its alpha, so the edge keeps the object's own colour
    pre = np.asarray(src, np.float32); al = pre[..., 3:] / 255
    small = np.asarray(Image.fromarray(np.dstack([pre[..., :3] * al, pre[..., 3]]).astype(np.uint8), "RGBA").resize((w, h), Image.BOX), np.float32)
    a = np.clip(small[..., :3] / np.maximum(small[..., 3:] / 255, 1e-3), 0, 255)
    solid = small[..., 3] > 120
    lum = a @ np.array([0.299, 0.587, 0.114], np.float32) / 255
    hh, s, v = hsv(a)
    yy, xx = np.mgrid[0:h, 0:w] / np.array([h, w]).reshape(2, 1, 1)
    out = np.zeros_like(a)
    for test, inks in parts:
        m = test(hh, s, v, lum, xx, yy) & solid
        if not m.any():
            continue
        lo, hi = np.percentile(lum[m], (4, 96))
        out[m] = ramp(lum, inks, lo, hi)[m]
    im = Image.fromarray(np.dstack([out, np.where(solid, 255, 0)]).astype(np.uint8), "RGBA").resize((w * px, h * px), Image.NEAREST)
    im = im.resize((W, H), Image.NEAREST)
    if keep:                                            # the real picture inside
        m = Image.fromarray((keep(*(np.mgrid[0:H, 0:W][::-1] / np.array([W, H]).reshape(2, 1, 1))) * 255).astype(np.uint8))
        im.paste(src, (0, 0), m)
    OUT.mkdir(parents=True, exist_ok=True)
    im.save(OUT / f"{name}.webp", lossless=True, method=6) if not keep else im.save(OUT / f"{name}.webp", quality=90, method=6)


rest = lambda h, s, v, l, x, y: np.ones_like(l, bool)
gold = lambda h, s, v, l, x, y: (h > 18) & (h < 62) & (s > 0.36) & (v > 0.5)
green = lambda h, s, v, l, x, y: (h > 38) & (h < 170) & (s > 0.16) & (v < 0.72)
pale = lambda h, s, v, l, x, y: (l > 0.66)

draw("c_films", 104, [(rest, NAVY), (gold, BRASS), (lambda h, s, v, l, x, y: x > 0.62, BRASS), (lambda h, s, v, l, x, y: (y < 0.3) , BRASS)])
draw("c_posters", 54, [(rest, WALNUT)], keep=lambda x, y: (x > 0.075) & (x < 0.925) & (y > 0.2) & (y < 0.735))
draw("c_products", 53, [(rest, WALNUT), (lambda h, s, v, l, x, y: y < 0.80, NAVY)], keep=lambda x, y: (x > 0.145) & (x < 0.86) & (y > 0.028) & (y < 0.792))
E = lambda x, y, cx, cy, rx, ry: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1
frame = [(rest, WALNUT), (gold, BRASS), (pale, BRASS), (lambda h, s, v, l, x, y: (h > 285) & (l > 0.5), BRASS)]
draw("c_about", 80, frame, keep=lambda x, y: E(x, y, 0.5, 0.505, 0.325, 0.345))
draw("mirror", 200, frame)
sealc = lambda cx, cy, r, ar: (lambda h, s, v, l, x, y: ((x - cx) ** 2 + ((y - cy) * ar) ** 2 < r * r) & ((l < 0.55) | (s > 0.35)))
low = lambda f: (lambda h, s, v, l, x, y: (y > 0.88) & f(h, s, v, l, x, y))
isviolet = lambda h, s, v, l, x, y: (h > 225) & (h < 320) & (s > 0.3)
draw("c_contact", 104, [(rest, PAPER), (sealc(0.5, 0.63, 0.15, 434 / 520), WAX), (lambda h, s, v, l, x, y: green(h, s, v, l, x, y) & (l < 0.6) & (x < 0.75), LEAF), (lambda h, s, v, l, x, y: isviolet(h, s, v, l, x, y) & (x > 0.55) & (y < 0.46) & (s > 0.36), LAV)])
sprig = [(low(rest), LAV), (low(green), LEAF), (low(lambda h, s, v, l, x, y: x < 0.42), LEAF)]
draw("env-front", 163, [(rest, PAPER)] + sprig)
draw("env-back", 163, [(rest, PAPER), (lambda h, s, v, l, x, y: ((x - 0.5) ** 2 + ((y - 0.088) * 1035 / 815) ** 2 < 0.013) & (y < 0.2), WAX)] + sprig)
draw("peanut", 83, [(rest, GINGER), (lambda h, s, v, l, x, y: isviolet(h, s, v, l, x, y) & (y > 0.27) & (y < 0.46) & (x < 0.8) & (s > 0.24), LAV)])
draw("holder", 200, [(rest, WALNUT), (gold, BRASS)])
draw("holder-back", 200, [(rest, WALNUT), (gold, BRASS)])
draw("pin", 24, [(rest, WALNUT[1:]), (lambda h, s, v, l, x, y: (y > 0.36) & (y < 0.6) & (s > 0.45), BRASS)])
# the seed packets: each printed on its own paper stock in the flower's own inks
STOCK = ["223a5e 3f618f 8fb0d0", "b9a98a d9ccad f3ebd6", "3b1a2c 6b2f49 a95a72", "c46a4a e09a72 f6d2ae", "9a6a1e c8953a e6bd6a", "1f3b34 3d6a5b 86ad93", "a9b7c4 cfd8dd eef1ee", "7d2f35 b5534d e39a82", "d8c7a4 ebdfc3 faf4e2", "28264f 4a4b86 8d92c4"]
FLOWER = ["6f8fe0 a9c0f2 eef3ff", "6b57b0 9a86d6 d6cbf3", "3a2468 6a4ab0 e8c24a", "c94f63 ee8f98 fde0d8", "e8e0cc fbf7ea ffffff", "c9566e ee94a0 fbd9d4", "4a3a9a 7765c8 c0b2ee", "e59aa8 f6c5c8 fff0ec", "b3261e dc4a32 f58a62", "3f56b8 6f8ae2 dbe4ff"]
for k in range(10):
    n = f"packets/p{k}"
    src = np.asarray(Image.open(ART / f"{n}.webp").convert("RGBA").resize((50, 104), Image.BOX), np.float32)
    bg = np.median(src[56:100, 4:46][src[56:100, 4:46][..., 3] > 200][:, :3], 0)
    far = np.linalg.norm(src[..., :3] - bg, axis=-1)
    def flower(h, s, v, l, x, y, far=far):
        return (y > 0.17) & (y < 0.66) & (x > 0.06) & (x < 0.94) & (far > 62)
    (OUT / "packets").mkdir(parents=True, exist_ok=True)
    draw(n, 50, [(rest, hx(STOCK[k])), (flower, hx(FLOWER[k])), (lambda h, s, v, l, x, y: green(h, s, v, l, x, y) & (y > 0.17) & (h > 30) & (h < 110) & (s > 0.3) & (l < 0.62), LEAF)])

# the box of packets on the door: the five in front, each in its own stock, standing in the walnut box
def slot(k):
    def test(h, s, v, l, x, y):
        cut = [0.174 + 0.09 * y, np.full_like(x, 0.36), np.full_like(x, 0.632), 0.825 - 0.14 * y]
        return (sum((x > c).astype(int) for c in cut) == k) & (y < 0.735 - 0.05 * np.exp(-((x - 0.49) / 0.16) ** 2))
    return test
draw("c_brands", 104, [(rest, WALNUT)] + [(slot(i), hx(s)) for i, s in enumerate(
    ["223a5e 3f618f 8fb0d0 eef3ff", "1f3b34 3d6a5b 86ad93 fbd9d4", "4a1526 8a2f3c c9566e fde0d8", "9a6a1e c8953a e6bd6a fff6da", "a99a78 cdbb93 e6d8b6 fbf6e6"])])
