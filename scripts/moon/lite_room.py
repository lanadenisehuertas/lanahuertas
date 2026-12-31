"""The intro room's pictures for the lighter page (lite.css, room-proto.js: buildLite).

    python scripts/moon/lite_room.py          (from the repository root; then node scripts/moon/build.mjs)

The 3D room hangs three see-through renders as large as the screen, one behind the other, and an old phone cannot put
them together in time. Seen from the opening view the three lie exactly over one another, pixel for pixel, so here the
wall, the window and its stars become one solid picture (lite-<set>.webp), and only what has to stand in front of
something else is cut out, no larger than it is: the window's bars, which the moon rises behind (-bars), and the
furniture on the left and on the right, which is nearer the eye (-l, -r). LITE in room-proto.js holds the same boxes.

glow.webp is the light that blooms where a thing arrives, the same as the 3D room's (.rm-bloom, room-proto.css): drawn as
a gradient, its first showing held a weak phone up for four tenths of a second in the middle of the scroll.

Art is cached for a week, so a room drawn anew needs new names."""
import os
import numpy as np
from PIL import Image, ImageChops, ImageDraw

ROOM = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "samples", "sleeping-moon", "art", "room"))
# set: the renders' suffix, the share of their size that is kept, and the boxes (left, top, right, bottom) in their pixels
SETS = {
    "tall": ("-tall", 0.75, {"bars": (504, 952, 792, 1472), "l": (178, 1380, 508, 1768), "r": (758, 1316, 1118, 1756)}, 53),
    "wide": ("", 0.625, {"bars": (1104, 336, 1424, 912), "l": (624, 796, 960, 1172), "r": (1452, 726, 1908, 1164)}, 0),
}


def stars(im, box):
    """the window's night, from the same fixed seed as the 3D room's (windowNight, room-proto.js), at its light's mean"""
    x0, y0, x1, y1 = box
    seed = [3]

    def rnd():
        seed[0] = seed[0] * 16807 % 2147483647
        return (seed[0] - 1) / 2147483646

    k = 4   # drawn four times as large, then brought down, so the smallest stay round
    sheet = Image.new("RGB", ((x1 - x0) * k, (y1 - y0) * k))
    pen = ImageDraw.Draw(sheet)
    for i in range(26):
        x, y, d = (0.08 + rnd() * 0.84) * sheet.width, (0.04 + rnd() * 0.80) * sheet.height, (2.5 + rnd() * 3) * 0.5
        ink = (255, 241, 201) if rnd() < 0.2 else (222, 212, 250)
        rnd(), rnd()
        r = d * k / 2
        pen.ellipse((x - r, y - r, x + r, y + r), fill=ink)
    im.paste(sheet.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))


def save(im, name, **kw):
    path = os.path.join(ROOM, name)
    im.save(path, method=6, **kw)
    print(name, im.size, os.path.getsize(path) // 1024, "KiB")


y, x = np.mgrid[0:96, 0:96]
far_out = np.hypot(x - 47.5, y - 47.5) / 48
stops = [0, 0.45, 1]
alpha = np.interp(far_out, stops, [0.85, 0.32, 0])
# (a gradient runs between its colours as they are once their alpha is counted in)
ink = [np.interp(far_out, stops, [a * 0.85, b * 0.32, 0]) / np.maximum(alpha, 1e-6) for a, b in ((255, 185), (241, 162), (201, 255))]
save(Image.fromarray(np.dstack([*ink, alpha * 255]).round().clip(0, 255).astype("uint8"), "RGBA"), "glow.webp", quality=90, alpha_quality=100)

for name, (suffix, share, boxes, foot) in SETS.items():
    far, frame, near = (Image.open(os.path.join(ROOM, f"{n}{suffix}{r}-line.webp")).convert("RGBA") for n, r in (("far", "-rug"), ("frame", ""), ("near", "")))
    small = lambda im: im.resize((round(im.width * share), round(im.height * share)), Image.LANCZOS)

    room = Image.new("RGB", far.size)
    stars(room, boxes["bars"])
    room = room.convert("RGBA")
    room.alpha_composite(far)
    room.alpha_composite(frame)
    room = np.asarray(room.convert("RGB")).astype(float)
    if foot:   # the floor's own end, on the tallest phones, runs out into the night
        room[-foot:] *= np.linspace(1, 0, foot)[:, None, None]
    save(small(Image.fromarray(room.round().astype("uint8"))), f"lite-{name}.webp", quality=82)

    # the bars, only where there is glass behind them: the wall round the arch stays with the room, and dims with it
    glass = ImageChops.invert(far.getchannel("A"))
    bars = frame.copy()
    bars.putalpha(ImageChops.multiply(frame.getchannel("A"), glass))
    save(small(bars.crop(boxes["bars"])), f"lite-{name}-bars.webp", quality=82, alpha_quality=90)
    for side in "lr":
        save(small(near.crop(boxes[side])), f"lite-{name}-{side}.webp", quality=82, alpha_quality=90)
