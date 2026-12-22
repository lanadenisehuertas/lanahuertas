"""Draw the night behind each brand: one pixel scene per brand, in the brand's own two colours and one accent.

    python scripts/moon/worlds.py            (from the repository root)

Every scene is the same night seen from somewhere else: the same stars, and the same moon, one phase further on with
each brand. The scene is what the brand was for (a festival, a run by the sea wall, a hall of tables). Its subject
stands on the right, where a brand's screen is empty, and its floor runs under the holder; the left, where the words
are, stays sky. On a phone the words lie over the scene, so there it is drawn fainter, all but the moon, which stands
beside the brand's name. Flat inks and ordered dither only, never a blur, at one pixel to about four of the screen's, so a scene
is a few kilobytes and a few hundred kilobytes once decoded. Writes art/worlds/<slug>.png (wide) and -tall.png.
"""
import math
import random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "public/samples/sleeping-moon/art/worlds"
B = np.array([[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
              [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25], [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]]) / 64 + 1 / 128
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


class Scene:
    """a canvas of ink numbers: 0 the ground, 1 to 4 the ink growing stronger, 5 the accent, 6 its brightest light, 7 the moon"""

    def __init__(s, w, h, ground, ink, accent, seed):
        s.w, s.h, s.tall = w, h, h > w
        g, i, a, m = rgb(ground), rgb(ink), rgb(accent), rgb("#fff1c9")
        k = (.09, .19, .33, .56, .62) if h < w else (.06, .11, .17, .25, .27)
        s.inks = np.array([g, *(g + (i - g) * q for q in k[:4]), g + (a - g) * k[4], g + (m - g) * (.82 if h < w else .3), g + (m - g) * .82])
        s.im = Image.new("L", (w, h), 0)
        s.d = ImageDraw.Draw(s.im)
        s.r = random.Random(seed)
        s.Y, s.X = np.mgrid[0:h, 0:w]
        # the subject's middle and size, and the floor's edge
        s.cx, s.fy = (w * .5, int(h * .83)) if s.tall else (w * .885, int(h * .8))
        s.u = w / 100 if not s.tall else w / 46

    def tone(s, t, a, b, where=None):
        """lay ink b over ink a (or over what is there, a None) where t passes the dither"""
        px = np.array(s.im)
        on = np.clip(t, 0, 1) > B[s.Y % 8, s.X % 8]
        if where is not None:
            on &= where
        if a is not None:
            px[where if where is not None else slice(None)] = a
        px[on] = b
        s.im = Image.fromarray(px)
        s.d = ImageDraw.Draw(s.im)

    def sky(s, glow=.5, ink=1):
        """the night, a little lighter toward the floor"""
        s.tone((s.Y / s.fy) ** 3 * glow, 0, ink, s.Y < s.fy)

    def stars(s, n=70, top=.62):
        for _ in range(n if not s.tall else n // 2):
            x, y = s.r.randrange(s.w), s.r.randrange(int(s.h * top))
            s.d.point((x, y), s.r.choice([2, 2, 3, 3, 4]))

    def moon(s, phase, x=None, y=None, r=None):
        """the moon at a phase, 0 the thin new crescent to 1 full, its dark side just seen"""
        r = r or (9 if not s.tall else 6)
        x = x if x is not None else (s.w * .945 if not s.tall else s.w * .92)
        y = y if y is not None else (s.h * .2 if not s.tall else s.h * .55)
        dx, dy = (s.X - x) / r, (s.Y - y) / r
        disc = dx * dx + dy * dy <= 1
        lit = disc & (dx > np.sqrt(np.clip(1 - dy * dy, 0, 1)) * (1 - 2 * phase))
        px = np.array(s.im)
        px[disc] = 2
        px[lit] = 7
        s.im = Image.fromarray(px)
        s.d = ImageDraw.Draw(s.im)
        for a, b, q in ((-.3, -.25, .2), (.25, .3, .26), (.35, -.4, .13))[0 if r > 8 else 1:3 if r > 8 else 2]:   # its seas; a small moon has room for one
            s.tone(np.full((s.h, s.w), .4), None, 5, lit & ((dx - a) ** 2 + (dy - b) ** 2 < q * q))

    def floor(s, a=1, b=2, k=.5):
        s.d.rectangle((0, s.fy, s.w, s.h), fill=a)
        s.tone((1 - (s.Y - s.fy) / (s.h - s.fy)) * k, None, b, s.Y >= s.fy)

    def poly(s, pts, c):
        s.d.polygon([(round(x), round(y)) for x, y in pts], fill=c)

    def disc(s, x, y, r, c=None, o=None):
        s.d.ellipse((round(x - r), round(y - r), round(x + r), round(y + r)), fill=c, outline=o)

    def rect(s, x, y, w, h, c):
        x0, y0 = round(x), round(y)
        s.d.rectangle((x0, y0, max(x0, round(x + w) - 1), max(y0, round(y + h) - 1)), fill=c)

    def save(s, name):
        OUT.mkdir(parents=True, exist_ok=True)
        im = s.im.copy()
        im.putpalette(s.inks.round().astype(int).ravel().tolist())
        im.save(OUT / f"{name}.png", optimize=True, bits=4)


def revival(s, p):
    """a planet's edge, and light bent round it like the poster's chrome"""
    s.stars(120, .95)
    R = s.w * (.62 if not s.tall else 1.3)
    x, y = (s.w * .9, s.h * .72 + R) if not s.tall else (s.w * .6, s.h * .84 + R)
    d = np.hypot(s.X - x, s.Y - y)
    s.tone((d - R + 26) / 26 * .8, 1, 2, d <= R)
    s.tone(np.sin(s.X / 9 + np.sin(s.Y / 5) * 2) * .5, None, 3, (d <= R) & (d > R - 40) & ((s.Y + s.X // 7) % 5 < 2))
    s.tone(np.ones_like(d), None, 4, (d <= R) & (d > R - 1.6))
    s.tone(1 - (d - R) / 16, None, 2, d > R)
    for k, (q, c) in enumerate(((1.0, 3), (1.25, 4), (1.6, 2))):
        a, b = s.u * 30 * q, s.u * 7 * q
        X, Y = s.X - s.cx, s.Y - (s.h * (.44 if not s.tall else .74))
        t = -.5
        e = ((X * math.cos(t) + Y * math.sin(t)) / a) ** 2 + ((-X * math.sin(t) + Y * math.cos(t)) / b) ** 2
        s.tone(.5 + .5 * np.cos(np.arctan2(Y, X) + k), None, c, abs(e - 1) < .09 / q)
    s.moon(p)


def code(s, p):
    """a wireframe floor running to a portal of light"""
    s.sky(.7)
    s.stars(50)
    s.floor(0, 1, .9)
    for k in range(-26, 27):
        s.d.line((s.cx + k * 7, s.fy, s.cx + k * 46, s.h), fill=2)
    y, st = s.fy, 2.0
    while y < s.h:
        s.d.line((0, round(y), s.w, round(y)), fill=3 if y < s.fy + 3 else 2)
        y += st
        st *= 1.5
    a, b = s.u * 8.5, s.u * 14
    y = s.fy - b + 1
    e = ((s.X - s.cx) / a) ** 2 + ((s.Y - y) / b) ** 2
    up = s.Y <= s.fy
    s.tone((1.75 - e) * .5, None, 2, up & (e > 1))
    s.tone(e * .75, 0, 1, up & (e < 1))
    for q, c in ((1, 4), (.8, 3), (.6, 5), (.42, 3), (.26, 2)):
        s.tone(np.ones_like(e), None, c, up & (abs(np.sqrt(e) - q) < .028))
    for q in range(0, 360, 30):
        t = math.radians(q + 15)
        s.d.line((s.cx + a * .42 * math.cos(t), y + b * .42 * math.sin(t), s.cx + a * math.cos(t), y + b * math.sin(t)), fill=2)
    s.d.rectangle((0, s.fy, s.w, s.fy), fill=4)
    s.moon(p)


def neostalgia(s, p):
    """the city people used to think 2026 would be"""
    s.sky(.6)
    s.stars(60, .5)
    x, y = s.cx - s.u * 2, s.fy - s.u * 14
    d = np.hypot(s.X - x, s.Y - y)
    s.tone((1 - d / (s.u * 17)) * .7, None, 2, s.Y < s.fy)
    s.disc(x, y, s.u * 8, 5)
    for k in range(5):
        s.rect(x - s.u * 9, y + s.u * (1 + k * 1.6), s.u * 18, 1 + k // 2, 1)
    for q, w, h in ((-19, 3, 9), (-13, 4, 13), (10, 3, 15), (15, 4, 10), (-26, 5, 6)):   # far towers, a disc on a stem
        X = s.cx + q * s.u
        s.rect(X, s.fy - h * s.u, w * s.u * .3, h * s.u, 2)
        s.disc(X + w * s.u * .15, s.fy - h * s.u, w * s.u * .5, 2)
        s.rect(X - w * s.u * .5, s.fy - h * s.u, w * s.u * 1.3, 1, 4)
    for q, r in ((-7, 6), (6, 8), (-34, 6), (-52, 8), (-74, 7)):   # domes
        X = s.cx + q * s.u
        R = r * s.u * .8
        s.d.pieslice((X - R, s.fy - R, X + R, s.fy + R), 180, 360, fill=1, outline=3)
        for k in (.45, .75):
            s.d.arc((X - R * k, s.fy - R, X + R * k, s.fy + R), 180, 360, fill=2)
        s.rect(X - 1, s.fy - R - s.u * 2, 1, s.u * 2, 4)
    s.floor(1, 2, .5)
    for k, c in enumerate((4, 5, 3)):   # the road that lifts off the ground
        pts = [(t, s.fy + (s.h - s.fy) * .35 + k * 2 - math.exp(-((t - s.cx + s.u * 16) / (s.u * 16)) ** 2) * s.u * 6) for t in range(0, s.w + 4, 3)]
        s.d.line(pts, fill=c)
    x0, y0 = s.w * (.7 if not s.tall else .06), s.h * (.4 if not s.tall else .66)   # the rocket and its trail
    for k in range(int(s.u * 14)):
        if k % 5 < 3:
            s.d.point((x0 + k, y0 - k * .55 - (k / 9) ** 1.6), 4 if k > s.u * 7 else 3)
    k = s.u * 14
    x1, y1 = x0 + k, y0 - k * .55 - (k / 9) ** 1.6
    s.poly([(x1 + 6, y1 - 6), (x1 - 2, y1 - 2), (x1 + 1, y1 + 1)], 6)
    s.poly([(x1 - 2, y1 - 3), (x1 - 4, y1 + 2), (x1 + 2, y1 + 2)], 5)
    s.moon(p)


def tabitayo(s, p):
    """a hall of tables with one of them lit: yours"""
    s.tone((s.Y / s.fy) ** 2 * .45, 0, 1, s.Y < s.fy)
    if s.tall:
        s.fy = int(s.h * .74)
    s.floor(1, 2, .35)
    ww, wh, wy = s.u * 13, s.u * 25, s.fy - s.u * 29   # the tall window
    x = s.cx
    s.rect(x - ww / 2, wy + ww / 2, ww, wh - ww / 2, 0)
    s.d.pieslice((x - ww / 2, wy, x + ww / 2, wy + ww), 180, 360, fill=0)
    for _ in range(9):
        s.d.point((x + s.r.uniform(-.45, .45) * ww, wy + s.r.uniform(.25, .8) * wh), 3)
    s.moon(p, *(() if s.tall else (x + ww * .32, wy + wh * .36, s.u * 3)))
    s.d.arc((x - ww / 2 - 1, wy - 1, x + ww / 2 + 1, wy + ww + 1), 180, 360, fill=4)
    for k in (-1, 1):
        s.rect(x + k * ww / 2 - (k > 0) * 0, wy + ww / 2, 1, wh - ww / 2, 4)
        c = [(x + k * (ww / 2 + 1), wy - s.u), (x + k * (ww / 2 + s.u * 5), wy - s.u), (x + k * (ww / 2 + s.u * 4), s.fy), (x + k * (ww / 2 + s.u * 1.5), s.fy)]
        s.poly(c, 2)
        for q in (2, 3.2):
            s.d.line((x + k * (ww / 2 + s.u * q), wy, x + k * (ww / 2 + s.u * (q + .4)), s.fy), fill=3)
    s.d.line((x, wy, x, wy + wh), fill=3)
    s.d.line((x - ww / 2, wy + ww * .6, x + ww / 2, wy + ww * .6), fill=3)
    s.rect(x - ww / 2 - 2, wy + wh, ww + 5, 2, 4)
    for lx in np.linspace(.04, .96, 5 if not s.tall else 3):   # lights strung across
        X = lx * s.w
        s.d.line((X, 0, X, s.h * .05), fill=2)
    pts = [(t, s.h * .055 + 5 * abs(math.sin(t / s.w * math.pi * (4 if not s.tall else 2)))) for t in range(0, s.w, 2)]
    s.d.line(pts, fill=2)
    for t in range(4, s.w, 11):
        s.d.point((t, s.h * .055 + 6 + 5 * abs(math.sin(t / s.w * math.pi * (4 if not s.tall else 2)))), 5)
    rows = [(s.fy + (s.h - s.fy) * f, z) for f, z in ((.12, .55), (.42, .85), (.82, 1.25))]
    lit = None
    for j, (y, z) in enumerate(rows):
        gap = s.u * 15 * z
        for k in range(-9, 3):
            X = s.cx + (k + (j % 2) * .5) * gap
            if not -20 < X < s.w + 20:
                continue
            w, h = s.u * 4.6 * z, s.u * 1.5 * z
            for q in (-1.05, 1.05):
                s.rect(X + q * w - 1, y - h * 1.3, max(2, z * 3), h * 2.4, 2)
            me = j == 1 and k == (0 if s.tall else -1)
            s.d.rectangle((X - w * .8, y, X + w * .8, y + h * 2), fill=3 if me else 2)
            s.d.ellipse((X - w, y - h, X + w, y + h), fill=4 if me else 1, outline=6 if me else 3)
            s.rect(X, y - h - 1, 1, max(2, h), 6 if me else 5)
            if me:
                lit = X, y - h, w
    X, y, w = lit
    d = np.hypot(s.X - X, (s.Y - y) * 1.4)
    s.tone((1 - d / (w * 2.6)) * .5, None, 5, d < w * 2.6)


def stage(s, p, n=5):
    """the light over a crowd"""
    y0 = -4 if not s.tall else s.h * .6
    for k in range(n):
        x = s.cx + (k - (n - 1) / 2) * s.u * 6
        for q, c, t in ((s.u * 6, 1, 1), (s.u * 3, 2, .8)):
            m = Image.new("L", (s.w, s.h))
            X = x + (k - (n - 1) / 2) * s.u * 9 * (-1 if k % 2 else 1)
            ImageDraw.Draw(m).polygon([(x - 1, y0), (x + 1, y0), (X + q, s.fy + 6), (X - q, s.fy + 6)], fill=1)
            s.tone(np.full((s.h, s.w), t * .75), None, c, np.array(m) > 0)


def crowd(s, y, c, z, up=.16):
    x = -4
    while x < s.w + 8:
        r = s.r.uniform(2.6, 3.8) * z
        Y = y + s.r.uniform(-2, 2) * z
        s.disc(x, Y, r, c)
        s.d.ellipse((x - r * 2.1, Y + r * .8, x + r * 2.1, Y + r * 6), fill=c)
        if s.r.random() < up:   # an arm in the air
            k = s.r.choice([-1, 1])
            s.d.line((x + k * r * 1.6, Y + r * 2, x + k * r * 2, Y - r * 2.4), fill=c, width=max(1, round(z * 1.6)))
            s.disc(x + k * r * 2, Y - r * 2.6, max(1, z), c)
        x += r * s.r.uniform(2.6, 3.6)


def aces(s, p):
    """the stage: comic rays, beams and hands up"""
    s.stars(30, .5)
    x, y = s.cx, s.fy - s.u * 14
    a, d = np.arctan2(s.Y - y, s.X - x), np.hypot(s.X - x, s.Y - y)
    R = s.u * (17 + 5 * np.sign(np.sin(a * 11)))
    tri = s.u * (13 + 8 * abs(((a * 8 / math.pi) % 1) - .5) * 2)
    s.tone(np.full(d.shape, .85), None, 2, d < tri + s.u * 2.4)
    s.tone(np.ones(d.shape), None, 0, d < tri)
    dot = np.hypot(s.X % 6 - 2.5, s.Y % 6 - 2.5) < 2.9 * (d / (s.u * 18))
    s.tone(np.ones(d.shape), None, 3, (d < tri - 2) & dot)
    stage(s, p, 5)
    s.disc(x, y, s.u * 6, 0, 4)   # an ace of spades, for the name
    r = s.u * 2.1
    s.poly([(x, y - r * 2), (x - r * 1.9, y + r * .5), (x + r * 1.9, y + r * .5)], 5)
    s.disc(x - r * .95, y + r * .5, r * .95, 5)
    s.disc(x + r * .95, y + r * .5, r * .95, 5)
    s.poly([(x, y), (x - r * .8, y + r * 2.1), (x + r * .8, y + r * 2.1)], 5)
    s.rect(0, s.fy - 2, s.w, s.h, 1)
    s.rect(0, s.fy - 2, s.w, 1, 4)
    crowd(s, s.fy + 5, 2, 1)
    crowd(s, s.fy + (s.h - s.fy) * .55, 0, 1.6, .22)
    s.moon(p)


def bands(s, p):
    """a wall of amplifiers and a string of tape"""
    s.stars(40, .6)
    s.sky(.45)
    s.floor(1, 2, .35)
    def amp(x, y, w, h, n, c=1):
        s.rect(x, y - h, w, h, c)
        s.d.rectangle((x, y - h, x + w - 1, y - 1), outline=3)
        s.rect(x + 2, y - h + 2, w - 4, max(3, h * .13), 2)
        for k in range(3, int(w) - 3, 4):
            s.d.point((x + k, y - h + 2 + max(3, h * .13) // 2), 5)
        g = (h - h * .13 - 5) / n
        for k in range(n):
            cy, r = y - g * (k + .5) - 1, min(g, w) * .42
            s.disc(x + w / 2, cy, r, 0, 4)
            s.disc(x + w / 2, cy, r * .62, None, 2)
            s.disc(x + w / 2, cy, r * .28, 3)
    u = s.u
    for q, w, h, n in ((-11, 9, 15, 1), (1, 9, 24, 2), (-20, 7, 9, 1), (11.5, 9, 13, 1), (-60, 10, 11, 1), (-80, 9, 15, 1), (-46, 8, 8, 1)):
        amp(s.cx + q * u, s.fy + 2, w * u, h * u, n)
    amp(s.cx - 10 * u, s.fy + 2 - 15 * u, 7 * u, 8 * u, 1, 2)
    x, y = s.cx + u * 14, s.fy - u * 13   # the microphone
    s.d.line((s.cx - u * 14.5, s.fy + 2, s.cx - u * 14.5, s.fy - u * 17), fill=4)
    s.d.line((s.cx - u * 14.5, s.fy - u * 17, s.cx - u * 12.5, s.fy - u * 18.6), fill=4)
    s.disc(s.cx - u * 12, s.fy - u * 19.2, max(2, u * 1.3), 5)
    tw = [(t, s.fy + (s.h - s.fy) * .5 + 5 * math.sin(t / 13) + 3 * math.sin(t / 5.3)) for t in range(0, s.w + 3, 2)]
    s.d.line(tw, fill=3)
    s.d.line([(a, b + 2) for a, b in tw], fill=2)
    s.moon(p)


def run(s, p):
    """the lanes along the bay before four in the morning"""
    s.sky(.8)
    s.stars(70)
    y = s.fy - s.u * 3
    for x in range(-3, s.w, 7):   # the city across the water
        h = s.r.choice([2, 3, 4, 6, 8, 11]) * s.u * .7
        s.rect(x, y - h, 6, h + 1, 1)
        for _ in range(int(h / 3)):
            s.d.point((x + s.r.randrange(1, 5), y - s.r.uniform(1, h - 1)), s.r.choice([3, 5, 2]))
    s.rect(0, y, s.w, s.h, 1)
    s.tone(np.full((s.h, s.w), .3), None, 2, (s.Y >= y) & (s.Y < s.fy) & (s.Y % 2 == 0))
    vx, vy = s.cx - s.u * 4, s.fy - 1
    lanes = 7
    for k in range(lanes):   # lanes swing in from the left to the finish
        def edge(q, t):
            e = t ** 2.2
            return vx + (q - lanes / 2) * 1.2 * (1 - e) + ((q - lanes) * s.w * .2 + s.w * .52 - vx) * e, vy + (s.h + 6 - vy) * t
        T = [i / 24 for i in range(25)]
        s.poly([edge(k, t) for t in T] + [edge(k + 1, t) for t in reversed(T)], (2, 1)[k % 2] if k not in (2, 4) else (3, 5)[k // 4])
        s.d.line([edge(k, t) for t in T], fill=4)
    w, h = s.u * 15, s.u * 17   # the finish arch
    x = vx - w / 2
    for q in (0, w - 3):
        s.rect(x + q, s.fy - h, 3, h + 3, 4)
    s.rect(x - 1, s.fy - h - 1, w + 2, s.u * 3.6, 5)
    for i in range(int((w - 2) / 2)):
        for j in range(2):
            if (i + j) % 2:
                s.rect(x + 1 + i * 2, s.fy - h + s.u + j * 2 - 1, 2, 2, 0)
    for q in (-1, 1):   # pennants
        for k in range(4):
            X = vx + q * (w / 2 + s.u * (2.2 + k * 3))
            H = s.u * (9 - k)
            s.rect(X, s.fy - H, 1, H, 3)
            s.poly([(X + 1, s.fy - H), (X + s.u * 2, s.fy - H + s.u * .8), (X + 1, s.fy - H + s.u * 1.7)], 5 if k % 2 else 4)
    s.moon(p)


def pacsa(s, p):
    """Baguio's pines and ridges over a woven hem"""
    s.sky(.7)
    s.stars(70)
    hem = int(s.h * (.89 if not s.tall else .87))
    for k, (c, amp, base) in enumerate(((1, 26, .56), (2, 20, .66), (1, 14, .76))):
        off = s.r.uniform(0, 9)
        top = np.array([s.h * base - (0 if not s.tall else -s.h * .1) - amp * (.55 * math.sin(x / 41 + off) + .3 * math.sin(x / 17 + off * 2) + .15 * math.sin(x / 7)) - amp * .7 * (x / s.w) ** 2 for x in range(s.w)])
        s.tone(1 - (s.Y - top) / 34, c, c + 1, s.Y > top)
        s.tone(np.ones((s.h, s.w)), None, c + 2 if c < 2 else 3, abs(s.Y - top) < .6)
    for k in range(34 if not s.tall else 13):   # pines, tallest on the right
        t = s.r.random()
        x = s.w * (1 - t ** 1.5) if not s.tall else s.r.random() * s.w
        h = s.u * (5 + 9 * (x / s.w) ** 3 + s.r.uniform(0, 4))
        y = hem + 1
        s.rect(x, y - h, 1, h, 3)
        for j in range(int(h / 3)):
            w = (j + 1) * 3 / h * s.u * 2.3
            s.poly([(x, y - h + j * 3 - 2), (x - w, y - h + j * 3 + 2), (x + w, y - h + j * 3 + 2)], 0 if k % 3 else 2)
    s.rect(0, hem, s.w, s.h, 1)   # the weave
    P = ["....o....", "...oxo...", "..ox.xo..", ".ox.a.xo.", "ox.aaa.xo", ".ox.a.xo.", "..ox.xo..", "...oxo...", "....o...."]
    for y in range(9):
        for x in range(s.w):
            c = P[y][x % 9]
            if c != ".":
                s.d.point((x, hem + 4 + y), {"o": 4, "x": 3, "a": 5}[c])
    for y, c in ((0, 4), (2, 5), (14, 5), (16, 4)):
        s.rect(0, hem + y, s.w, 1, c)
    for y in range(hem + 18, s.h):
        for x in range(s.w):
            if (x + y) % 4 < 2:
                s.d.point((x, y), 2)
    s.moon(p)


def elysium(s, p):
    """columns above the clouds"""
    s.sky(.5)
    s.stars(100, .7)
    u, x, b = s.u, s.cx, s.fy + 2
    W, H = u * 19, u * 19
    for k in range(3):
        s.rect(x - W / 2 - k * 2 - 1, b - 6 + k * 2, W + k * 4 + 2, 2, 3 + (k == 0))
    top = b - 6 - H
    s.rect(x - W / 2, top - u * 1.6, W, u * 1.6, 3)
    s.rect(x - W / 2 - 1, top - u * 1.6, W + 2, 1, 4)
    s.poly([(x - W / 2 - 1, top - u * 1.7), (x + W / 2 + 1, top - u * 1.7), (x, top - u * 6)], 2)
    s.d.line([(x - W / 2 - 1, top - u * 1.7), (x, top - u * 6), (x + W / 2 + 1, top - u * 1.7)], fill=4)
    s.disc(x, top - u * 3, max(1, u * .8), 5)
    n, w = 5, u * 2.1
    for k in range(n):
        X = x - W / 2 + 1 + k * (W - w - 2) / (n - 1)
        s.rect(X, top, w, H, 2)
        s.rect(X, top, 1, H, 4)
        for q in range(3, int(w), 2):
            s.rect(X + q - 1, top + 2, 1, H - 2, 3)
        s.rect(X - 1, top, w + 2, 2, 4)
    for row, (y, c, z) in enumerate(((b + 2, 2, 1), (b + (s.h - b) * .4, 1, 1.4), (b + (s.h - b) * .8, 2, 1.8))):   # clouds
        X = -10
        blobs = []
        while X < s.w + 20:
            r = s.r.uniform(6, 13) * z * (.8 if s.tall else 1)
            blobs.append((X, y + s.r.uniform(-2, 4) + r * .5, r))
            X += r * 1.1
        for X, Y, r in blobs:
            s.disc(X, Y - 1, r, c + 2)
        for X, Y, r in blobs:
            s.disc(X, Y, r, c)
        s.rect(0, y + 9 * z, s.w, s.h, c)
    s.moon(p)


def week(s, p):
    """the festival: a wheel, tents and flags"""
    s.sky(.5)
    s.stars(60, .6)
    s.floor(1, 2, .5)
    x, R = s.cx, s.u * 13
    y = s.fy - R - s.u * 2.5
    for q in (-1, 1):
        s.d.line((x, y, x + q * s.u * 6.5, s.fy), fill=3, width=2)
    s.disc(x, y, R, None, 4)
    s.disc(x, y, R - 2, None, 2)
    s.disc(x, y, R * .55, None, 2)
    for k in range(12):
        t = math.radians(k * 30 + 9)
        X, Y = x + R * math.cos(t), y + R * math.sin(t)
        s.d.line((x, y, X, Y), fill=2)
        c = (5, 4, 6)[k % 3]
        s.rect(X - 2, Y, 5, 4, c)
        s.rect(X - 1, Y + 1, 3, 1, 0)
    s.disc(x, y, 2, 5)
    for q, w, h in ((-19, 9, 8), (-34, 12, 9), (-56, 10, 7), (-74, 13, 10), (12, 8, 6)):   # tents
        X, w, h = s.cx + q * s.u, w * s.u, h * s.u * .8
        n = 6
        for k in range(n):
            a, c = X - w / 2 + k * w / n, 3 if k % 2 else 1
            s.poly([(X, s.fy - h), (a, s.fy - h * .45), (a + w / n, s.fy - h * .45)], c)
            s.rect(a, s.fy - h * .45, w / n + 1, h * .45 + 2, c)
        s.poly([(X, s.fy - h - 5), (X + 5, s.fy - h - 3), (X, s.fy - h - 1)], 5)
    for row in range(2):   # bunting across the top
        f = lambda t: s.h * (.03 + row * .035) + 7 * abs(math.sin(t / s.w * math.pi * (3 + row) + row))
        s.d.line([(t, f(t)) for t in range(0, s.w, 2)], fill=2)
        for k, t in enumerate(range(3, s.w, 9)):
            s.poly([(t - 2, f(t) + 1), (t + 3, f(t) + 1), (t, f(t) + 6)], (3, 2, 5, 2)[k % 4])
    shapes = 26 if not s.tall else 10   # paper shapes on the ground
    for k in range(shapes):
        X, Y = s.r.randrange(s.w), s.r.uniform(s.fy + 6, s.h)
        (lambda: s.disc(X, Y, 2, None, 4), lambda: s.poly([(X, Y - 2), (X - 3, Y + 2), (X + 3, Y + 2)], 5), lambda: s.rect(X, Y, 5, 1, 3))[k % 3]()
    s.moon(p)


def pacfmc(s, p):
    """the bay at night through a capiz window"""
    s.sky(.8)
    s.stars(60, .6)
    y = s.fy - s.u * 4
    mx, my, mr = (s.w * .945, s.h * .21, 11) if not s.tall else (s.w * .92, s.h * .55, 6)
    s.rect(0, y, s.w, s.h, 1)
    s.tone(.25 + .5 * np.sin(s.Y * 1.7 + np.sin(s.X / 11 + s.Y) * 1.3), None, 2, s.Y >= y)
    spread = 4 + (s.Y - y) * .32   # the moon's road on the water
    s.tone((1 - abs(s.X - mx) / np.maximum(spread, 1)) * .8 * (np.sin(s.Y * 1.9 + s.X / 6) > -.2), None, 5, s.Y >= y)
    s.rect(0, y, s.w, 1, 3)
    s.moon(p, mx, my, mr)
    for q, z in ((-9, 1), (-24, .6), (-66, .7), (6.5, .45)):   # sails
        X, k = s.cx + q * s.u, s.u * z
        Y = y + 3 + 5 * z
        s.poly([(X, Y - k * 11), (X, Y - k * 1.2), (X + k * 5.5, Y - k * 1.2)], 4)
        s.poly([(X - 1, Y - k * 9), (X - 1, Y - k * 1.2), (X - k * 4, Y - k * 1.2)], 3)
        s.poly([(X - k * 5, Y - k * .8), (X + k * 6, Y - k * .8), (X + k * 4, Y + k), (X - k * 3.5, Y + k)], 5)
        s.tone(np.full((s.h, s.w), .4), None, 3, (abs(s.X - X) < k * 5) & (s.Y > Y + k) & (s.Y < Y + k * 5) & (s.Y % 2 == 0))
    c = 13 if not s.tall else 11   # capiz panes down the right edge (along the foot when upright)
    cells = [(s.w - c * (i + 1), j * c) for i in range(2) for j in range(s.h // c + 1)] if not s.tall else [(i * c, s.h - c * (j + 1)) for i in range(s.w // c + 1) for j in range(2)]
    for n, (X, Y) in enumerate(cells):
        if s.r.random() < .3 and math.hypot(X + c / 2 - mx, Y + c / 2 - my) > mr + c:
            s.rect(X, Y, c, c, 1)
            s.tone(np.full((s.h, s.w), s.r.choice([.25, .5, .75])), None, 2, (s.X >= X) & (s.X < X + c) & (s.Y >= Y) & (s.Y < Y + c))
            s.d.line((X + 3, Y + c - 4, X + c - 4, Y + 3), fill=3)
        s.d.rectangle((X, Y, X + c, Y + c), outline=3)


# slug: how it is drawn, its ground and ink (data.js), and its accent, a second colour of its own artwork
ALL = [("revival-x", revival, "#03060e", "#9785f1", "#5fb4ff"), ("into-the-code", code, "#070a25", "#b57cff", "#ff5fd2"),
       ("neostalgia", neostalgia, "#071f25", "#4fb3b0", "#f08a2c"), ("tabitayo", tabitayo, "#25070e", "#de7d9d", "#f0b45c"),
       ("rock-of-aces", aces, "#160e1d", "#ff5c9d", "#ffa51f"), ("battle-of-the-bands", bands, "#1d0e11", "#e27e90", "#efdc8f"),
       ("technorun", run, "#0c1420", "#2ba5e1", "#f2603d"), ("pacsa", pacsa, "#100e1d", "#f07c1f", "#2f9fd0"),
       ("elysium", elysium, "#160e1d", "#b689ec", "#f0a6e6"), ("techno-week", week, "#1d0e11", "#6e9af1", "#ff8a72"),
       ("pacfmc", pacfmc, "#0b1633", "#a9c4f5", "#f3b765")]
if __name__ == "__main__":
    for n, (slug, draw, g, i, a) in enumerate(ALL):
        for name, w, h in ((slug, 360, 225), (slug + "-tall", 130, 281)):
            s = Scene(w, h, g, i, a, 7 + n)
            draw(s, .06 + .94 * n / (len(ALL) - 1))
            s.save(name)
    print(sum(f.stat().st_size for f in OUT.glob("*.png")) // 1024, "KB in all")
