"""Turn the Blender passes into the site's night line art, and stand the six things in it.

usage: python post.py [tall]      (reads ./out, writes ./out/far.webp, ./out/near.webp, ./out/room.png, ./out/<thing>-asleep.png, ./out/<thing>.png)
"""
import json
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
OUT = HERE / ("out-tall" if "tall" in sys.argv[1:] else "out")
ART = HERE.parents[1] / "public" / "samples" / "sleeping-moon" / "art"
CELL = 2                                            # one dither dot, in pixels of the 1920 x 1080 render


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


RAMP = np.stack([rgb(c) for c in ("04020d", "0a0720", "130f33", "221a4f", "382c73", "58479f", "8a72d4")])
INK, CREAM, SKYTOP, SKYLOW = rgb("c3adff"), rgb("ffe6b0"), rgb("03020c"), rgb("171040")


def bayer(n):
    m = np.array([[0]])
    while m.shape[0] < n:
        m = np.block([[4 * m, 4 * m + 2], [4 * m + 3, 4 * m + 1]])
    return (m + 0.5) / m.size


def threshold(h, w):
    b = np.kron(bayer(8), np.ones((CELL, CELL)))
    return np.tile(b, (h // b.shape[0] + 1, w // b.shape[1] + 1))[:h, :w]


def gray(name):
    return np.asarray(Image.open(OUT / name).convert("L"), np.float32) / 255


def paint(tone, lines, sky):
    """moonlit tone + engraved lines (+ the night, where sky is white) as the site's dithered violet."""
    h, w = tone.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    # moonlit surfaces: a ramp of seven violets, ordered-dithered between neighbours
    t = np.clip((tone - 0.035) / 0.72, 0, 1) ** 1.12 * (len(RAMP) - 1)
    low = np.floor(t).astype(int)
    frac = t - low
    soft = np.clip((frac - 0.2) / 0.6, 0, 1)        # flat tones stay flat; only the turns between them are dotted
    idx = np.clip(low + (soft > threshold(h, w)), 0, len(RAMP) - 1)
    img = RAMP[idx]

    if sky is not None:                             # the night in the window
        g = np.clip((yy - h * 0.12) / (h * 0.72), 0, 1)[..., None]
        night = SKYTOP * (1 - g) + SKYLOW * g
        random.seed(11)
        inside = np.argwhere(sky > 0.9)
        for _ in range(150):
            y, x = inside[random.randrange(len(inside))]
            s = 1 if random.random() < 0.9 else 2
            night[y - s + 1:y + s + 1, x - s + 1:x + s + 1] = INK * random.uniform(0.35, 1.0)
        img = img * (1 - sky[..., None]) + night * sky[..., None]

    # the engraving: brighter where the surface under it is lit
    lit = np.asarray(Image.fromarray((tone * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)),
                     np.float32) / 255
    a = np.clip(lines * (0.38 + 1.25 * lit), 0, 0.96)
    if sky is not None:
        a = np.where(sky > 0.5, lines * 0.8, a)
    img = img * (1 - a[..., None]) + INK * a[..., None]

    # the room falls away into the dark at its edges
    v = np.hypot((xx - w / 2) / (w * 0.62), (yy - h * 0.52) / (h * 0.7))
    img *= 1 - np.clip((v - 0.62) / 0.65, 0, 0.82)[..., None]
    return np.clip(img, 0, 255).astype(np.uint8)


def layer_rgba(tone_name, lines_name, alpha_extra=None):
    """one layer: its moonlit tone and engraved lines, with alpha from the render's own transparency (or a mask)"""
    rgba = np.asarray(Image.open(OUT / tone_name).convert("RGBA"), np.float32) / 255
    tone = rgba[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
    lines = gray(lines_name)
    alpha = np.maximum(rgba[..., 3], lines) if alpha_extra is None else alpha_extra
    return Image.fromarray(np.dstack([paint(tone, lines, None), (np.clip(alpha, 0, 1) * 255).astype(np.uint8)]), "RGBA")


def room():
    anchors = json.loads((OUT / "anchors.json").read_text())
    hole = gray("far-mask.png")
    ys, xs = np.nonzero(hole > 0.5)
    anchors["_hole"] = {"x0": int(xs.min()), "x1": int(xs.max()), "y0": int(ys.min()), "y1": int(ys.max())}
    (OUT / "anchors.json").write_text(json.dumps(anchors, indent=1))

    far = layer_rgba("far-tone.png", "far-lines.png", 1 - hole)         # the wall: open where the window is
    frame = layer_rgba("frame-tone.png", "frame-lines.png")
    near = layer_rgba("near-tone.png", "near-lines.png")
    for name, im in (("far", far), ("frame", frame), ("near", near)):
        im.save(OUT / f"{name}.png")
        im.save(OUT / f"{name}.webp", quality=88, alpha_quality=80, method=6)  # above 80 the alpha weighs three to six times as much and looks the same
        if OUT.name == "out-tall":                                   # the copy an upright phone is given (room-proto.js, FILE)
            im.resize((972, 1800), Image.LANCZOS).save(OUT / f"{name}-972.webp", quality=88, alpha_quality=80, method=6)

    whole = Image.new("RGBA", far.size, (4, 2, 13, 255))             # a flat preview: the night behind the glass
    for im in (far, frame, near):
        whole.alpha_composite(im)
    whole.convert("RGB").save(OUT / "room.png")
    return anchors


def things(anchors):
    low, high = rgb("251c57"), rgb("c3adff")
    for key, a in anchors.items():
        if key.startswith("_"):
            continue
        src = Image.open(ART / f"c_{key}.webp").convert("RGBA")
        w = round(a["w"])
        h = round(src.height * w / src.width)
        small = src.resize((w, h), Image.LANCZOS)
        small.save(OUT / f"{key}.png")
        arr = np.asarray(small, np.float32)
        lum = (arr[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)) / 255
        solid = lum[arr[..., 3] > 128]
        lo, hi = np.percentile(solid, 3), np.percentile(solid, 97)
        t = np.clip((lum - lo) / (hi - lo + 1e-6), 0, 1) * 3          # four steps of lilac
        step = np.floor(t) + ((t - np.floor(t)) > threshold(h, w))
        col = low + (high - low) * (np.clip(step, 0, 3) / 3)[..., None]
        alpha = np.where(arr[..., 3] > 128, 255, 0)
        Image.fromarray(np.dstack([col, alpha]).astype(np.uint8), "RGBA").save(OUT / f"{key}-asleep.png")


if __name__ == "__main__":
    things(room())
    print("POST_DONE")
