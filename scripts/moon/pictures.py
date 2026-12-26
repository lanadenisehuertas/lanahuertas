"""The pictures' tiny previews, and the lighter copies that are not srcset copies of the brands' work (variants.py).

    python scripts/moon/pictures.py          (from the repository root; then node scripts/moon/build.mjs)

Run it after adding or changing a picture, or after works.html or psyclick.html has been edited or merged: it can be run again at any
time, and writes only what is missing or older than its original (--force writes everything again). It needs Pillow 11.3
or later (AVIF) and node.

1. The intro room's three tall pictures for phones, 972 of their 1296 columns: art/room/<name>-972.webp. Written only when
   missing: art is cached for a week, so a room drawn anew needs new names for these as well.
2. The Full portfolio's pages at 1280 wide, and both sizes as AVIF beside the WebP: works/<date>/<name>-md.webp,
   <name>-md.avif and <name>.avif. A phone at three times density needs 1170 px and was given 1920. AVIF came out
   about a fifth smaller than WebP at the same closeness to the original, and took as long to decode.
3. works.html: every page's <img> gets those copies, and its preview behind it. psyclick.html: its pictures' previews.
4. pics.js: the preview of every opaque picture the rooms show, for SM.dress (moon.js). A preview is the picture cut down
   to four by four colours, 48 bytes, which the browser stretches back into a soft blur of it.
5. The products' backdrops at 480 wide (they are only ever drawn small, on a canvas)."""
import argparse, base64, glob, io, json, os, re, struct, subprocess, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.normpath(os.path.join(HERE, "..", "..", "public"))
SITE = os.path.join(PUBLIC, "samples", "sleeping-moon")
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--force", action="store_true")
FORCE = ap.parse_args().force
N = 4   # a preview's columns and rows


def stale(dst, src):
    return FORCE or not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src)


def opened(path):
    with Image.open(path) as im:
        im.load()
        alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
        return im.convert("RGBA" if alpha else "RGB")


def narrower(im, w):
    return im if w >= im.width else im.resize((w, max(1, round(im.height * w / im.width))), Image.LANCZOS)


def write(im, dst, src, **kw):
    im.save(dst + ".part", **kw)   # then renamed, so a run cut short never leaves half a picture behind
    os.replace(dst + ".part", dst)
    print(f"{os.path.relpath(src, PUBLIC)} {os.path.getsize(src) // 1024} KiB -> {os.path.basename(dst)} {os.path.getsize(dst) // 1024} KiB")


def preview(path):
    """the picture as 4 x 4 colours, bottom row first and blue before red, as a bitmap file keeps them: base64, without
    the file's header, which is the same for all of them (HEADER)"""
    im = opened(path)
    if im.mode == "RGBA" and im.getextrema()[3][0] < 250:
        return None   # something behind a see-through picture would show for good
    im = im.convert("RGB").resize((N, N), Image.BOX)
    rows = [im.crop((0, y, N, y + 1)).tobytes("raw", "BGR") for y in reversed(range(N))]
    return base64.b64encode(b"".join(rows)).decode()


HEADER = base64.b64encode(struct.pack("<2sIHHI", b"BM", 54 + 3 * N * N, 0, 0, 54)
                          + struct.pack("<IiiHHIIiiII", 40, N, N, 1, 24, 0, 3 * N * N, 0, 0, 0, 0)).decode()


def backed(img, path):
    """an <img> tag with its picture's preview behind it"""
    img = re.sub(r'\sstyle="[^"]*"', "", img)
    return img.replace("<img ", f"<img style=\"background: url('data:image/bmp;base64,{HEADER}{preview(path)}') 0 0 / 100% 100%\" ")


def case_study():
    page = os.path.join(SITE, "psyclick.html")
    with open(page, encoding="utf-8", newline="") as f:
        html = f.read()
    new = re.sub(r'<img\b[^>]*?\ssrc="(/work/psyclick/[^"]+)"[^>]*>', lambda m: backed(m[0], os.path.join(PUBLIC, m[1].lstrip("/"))), html)
    if new != html:
        with open(page, "w", encoding="utf-8", newline="") as f:
            f.write(new)
        print("psyclick.html rewritten")


def room():
    for n in ("far-tall-rug-line", "near-tall-line", "frame-tall-line"):
        src, dst = (os.path.join(SITE, "art", "room", f) for f in (f"{n}.webp", f"{n}-972.webp"))
        if FORCE or not os.path.exists(dst):
            write(narrower(opened(src), 972), dst, src, format="WEBP", quality=75, method=6)


def works():
    page = os.path.join(SITE, "works.html")
    with open(page, encoding="utf-8", newline="") as f:
        html = f.read()

    def one(m):
        img = m.group("img")
        src = re.search(r'\ssrc="([^"]+)\.webp"', img).group(1)
        path = os.path.join(PUBLIC, src.lstrip("/"))
        big, md = path + ".webp", path + "-md"
        im = None
        for dst, w, kw in ((md + ".webp", 1280, dict(format="WEBP", quality=80, method=6)),
                           (md + ".avif", 1280, dict(format="AVIF", quality=62, speed=4)),
                           (path + ".avif", 1920, dict(format="AVIF", quality=62, speed=4))):
            if stale(dst, big):
                im = im or opened(big)
                write(narrower(im, w), dst, big, **kw)
        # the widest phones need a few px more than 1280 for the whole page, and would take the 1920 for them
        sizes = "(max-width: 440px) 96vw, " + re.search(r'\ssizes="(?:\(max-width: 440px\) 96vw, )?([^"]*)"', img).group(1)
        img = re.sub(r'\ssizes="[^"]*"', f' sizes="{sizes}"', img)
        img = re.sub(r'\ssrcset="[^"]*"', f' srcset="{src}-sm.webp 960w, {src}-md.webp 1280w, {src}.webp 1920w"', img)
        img = backed(img, big)
        return f'<picture><source type="image/avif" srcset="{src}-md.avif 1280w, {src}.avif 1920w" sizes="{sizes}">{img}</picture>'

    new = re.sub(r'(?:<picture><source [^>]*>)?(?P<img><img [^>]*src="/works/[^>]*>)(?:</picture>)?', one, html)
    if new != html:
        with open(page, "w", encoding="utf-8", newline="") as f:
            f.write(new)
        print("works.html rewritten")


def rooms():
    with open(os.path.join(SITE, "data.js"), encoding="utf-8") as f:
        code = f.read()
    data = json.loads(subprocess.run(["node", "-e", "let s='';process.stdin.on('data',(d)=>s+=d).on('end',()=>{process.stdout.write(JSON.stringify(new Function(s+';return DATA')()))})"],
                                     input=code, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
    paths = []
    for b in data["brands"]:
        paths += [i[0] for i in b["imgs"]]
    for p in data["posters"] + data["films"]:
        paths.append(p["img"][0])
    for p in data["products"]:
        paths += [s[0] for s in p.get("shots", [])]
        back = p.get("backdrop")
        if back:
            src = os.path.join(PUBLIC, back.lstrip("/"))
            dst = os.path.join(SITE, "art", "w", back.lstrip("/")[:-5] + "-480.webp")
            if not os.path.exists(dst):
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                write(narrower(opened(src), 480), dst, src, format="WEBP", quality=82, method=6)
    paths += ["/work/lana-portrait.webp"] + ["loops/" + os.path.basename(f) for f in sorted(glob.glob(os.path.join(SITE, "loops", "*-poster.webp")))]
    out = {}
    for p in dict.fromkeys(paths):
        full = os.path.join(PUBLIC, p.lstrip("/")) if p.startswith("/") else os.path.join(SITE, p)
        if not os.path.exists(full):
            sys.exit(f"data.js names {p}, which is not there")
        v = preview(full)
        if v:
            out[re.sub(r"^/work/|\.webp$", "", p)] = v
    text = ("/* Written by scripts/moon/pictures.py: each picture's preview, four by four colours, shown behind it until it is here\n"
            "   (SM.dress, moon.js). The names are the pictures' own, without /work/ and .webp. */\n"
            f'const PICS = {{\n "": "{HEADER}",\n' + ",\n".join(f' {json.dumps(k)}: "{v}"' for k, v in out.items()) + "\n};\n")
    dst = os.path.join(SITE, "pics.js")
    if not os.path.exists(dst) or open(dst, encoding="utf-8").read() != text:
        with open(dst, "w", encoding="utf-8", newline="\n") as f:
            f.write(text)
        print(f"pics.js: {len(out)} previews, {len(text) // 1024} KiB")


room()
works()
case_study()
rooms()
