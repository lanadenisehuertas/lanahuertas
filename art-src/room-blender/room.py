"""The intro room as a real 3D night study, rendered for a line-art finish.

Run inside Blender (through the MCP bridge or `blender -b -P room.py`). It builds its own scene, then writes three
passes and the screen positions of the six things to ./out:

    tone.png     moonlit grayscale shading (post.py maps it to the lilac palette and dithers it)
    lines.png    the engraved edges, white on black
    sky.png      white where the window looks out on the night
    anchors.json where each of the six things stands on screen

Units: 1 Blender unit = 100 units of room-proto.js. X right, Y away from the eye, Z up, floor at Z 0.
"""
import json
import math
import os
import random

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

try:
    HERE = os.path.dirname(os.path.abspath(__file__))
except NameError:
    HERE = os.environ.get("ROOM_DIR", os.getcwd())
# VARIANT "wide" (desktop, 1920 x 1080) or "tall" (phones, 1080 x 1920): set by send.mjs
VARIANT = globals().get("VARIANT", "wide")
TALL = VARIANT == "tall"
OUT = os.path.join(HERE, "out-tall" if TALL else "out")
os.makedirs(OUT, exist_ok=True)
BASE = (1080, 1920) if TALL else (1920, 1080)       # the frame the room is composed for
# rendered with a margin round it at the same scale, so the room still fills a screen of another shape (the page fits
# the frame inside the screen, and the margin covers the rest)
RES = (1296, 2400) if TALL else (2560, 1440)
random.seed(7)

# ------------------------------------------------------------------ a scene of its own, so nothing open is touched
old = bpy.data.scenes.get("Room")
if old:
    for o in list(old.collection.all_objects):
        bpy.data.objects.remove(o, do_unlink=True)
    scene = old
else:
    scene = bpy.data.scenes.new("Room")
bpy.context.window_manager.windows and setattr(bpy.context.window_manager.windows[0], "scene", scene)
coll = scene.collection


def material(name, value, emit=False):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    if emit:
        sh = nt.nodes.new("ShaderNodeEmission")
        sh.inputs["Color"].default_value = (value, value, value, 1)
    else:
        sh = nt.nodes.new("ShaderNodeBsdfDiffuse")
        sh.inputs["Color"].default_value = (value, value, value, 1)
    nt.links.new(sh.outputs[0], out.inputs["Surface"])
    return m


WALL = material("wall", 0.13)
SIDE = material("side", 0.09)
FLOOR = material("floor", 0.16)
TRIM = material("trim", 0.30)
STONE = material("stone", 0.42)
WOOD = material("wood", 0.34)
CLOTH = material("cloth", 0.22)
RUG = material("rug", 0.07)
THREAD = material("thread", 0.55)
SKY = material("sky", 0.0, emit=True)
FLAME = material("flame", 1.0, emit=True)


def obj(name, mesh, mat):
    o = bpy.data.objects.new(name, mesh)
    if mat:
        mesh.materials.clear()
        mesh.materials.append(mat)
    coll.objects.link(o)
    return o


def box(name, x, y, z, sx, sy, sz, mat, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges, offset=bevel, segments=2, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = obj(name, me, mat)
    o.location = (x, y, z)
    return o


def lathe(name, x, y, z, profile, mat, steps=48):
    """profile: [(radius, height)] from the bottom up, turned about the vertical."""
    bm = bmesh.new()
    rings = []
    for r, h in profile:
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), h))
                      for a in (2 * math.pi * i / steps for i in range(steps))])
    for a, b in zip(rings, rings[1:]):
        for i in range(steps):
            j = (i + 1) % steps
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = obj(name, me, mat)
    o.location = (x, y, z)
    return o


def tube(name, pts, mat, radius=0.05, radii=None, closed=False, smooth=True, res=3):
    """A swept tube through pts, turned into a mesh so that its edges are drawn."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    sp = cu.splines.new("BEZIER" if smooth else "POLY")
    if smooth:
        sp.bezier_points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            bp = sp.bezier_points[i]
            bp.co = p
            bp.handle_left_type = bp.handle_right_type = "AUTO"
            bp.radius = radii[i] if radii else 1.0
    else:
        sp.points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            sp.points[i].co = (*p, 1)
            sp.points[i].radius = radii[i] if radii else 1.0
    sp.use_cyclic_u = closed
    tmp = bpy.data.objects.new(name + "_c", cu)
    coll.objects.link(tmp)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp, do_unlink=True)
    return obj(name, me, mat)


def prism(name, outline, y0, y1, mat):
    """outline: [(x, z)] counter-clockwise, extruded from y0 to y1."""
    bm = bmesh.new()
    a = [bm.verts.new((x, y0, z)) for x, z in outline]
    b = [bm.verts.new((x, y1, z)) for x, z in outline]
    n = len(outline)
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((a[j], a[i], b[i], b[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return obj(name, me, mat)


def arch(w, z0, zs, n=24, cx=0.0):
    """A pointed (equilateral) arch: sill at z0, springing at zs. Returns [(x, z)] from bottom left, over, to
    bottom right."""
    h = w / 2
    pts = [(cx - h, z0), (cx - h, zs)]
    for i in range(1, n + 1):                      # left arc, centred on the right springing point
        a = math.pi - (math.pi / 3) * i / n
        pts.append((cx + h + w * math.cos(a), zs + w * math.sin(a)))
    for i in range(1, n + 1):                      # right arc, centred on the left springing point
        a = math.pi / 3 - (math.pi / 3) * i / n
        pts.append((cx - h + w * math.cos(a), zs + w * math.sin(a)))
    pts.append((cx + h, z0))
    return pts


# ------------------------------------------------------------------ the shell: floor, walls, ceiling
HALF, BACK, FRONT, TOP = (5.0 if TALL else 7.0), 10.0, (-16.0 if TALL else -8.0), 9.6
DK = 0.72 if TALL else 1.0                          # how long the desk is, against the wide room's
WIN_W, SILL, SPRING = 3.4, 1.32, 4.55

box("subfloor", 0, 1, -0.2, 2 * HALF, BACK - FRONT, 0.2, SIDE)
x = -HALF
while x < HALF - 0.01:                              # boards run to the window and lead the eye there
    w = min(0.78, HALF - x)
    y = FRONT
    while y < BACK:
        ln = random.uniform(4.5, 9.0)
        ln = min(ln, BACK - y)
        box("board", x + w / 2, y + ln / 2, -0.05, w - 0.025, ln - 0.025, 0.1, FLOOR)
        y += ln
    x += w

wall = box("back", 0, BACK + 0.35, TOP / 2, 2 * HALF, 0.7, TOP, WALL)
hole = prism("hole", arch(WIN_W, SILL, SPRING), BACK - 0.2, BACK + 0.9, WALL)
mod = wall.modifiers.new("open", "BOOLEAN")
mod.object, mod.operation, mod.solver = hole, "DIFFERENCE", "EXACT"
hole.hide_render = hole.hide_viewport = True
for s in (-1, 1):
    box("side", s * (HALF + 0.1), (BACK + FRONT) / 2, TOP / 2, 0.2, BACK - FRONT, TOP, SIDE)

# ------------------------------------------------------------------ the window: stone reveal, tracery, sill
frame_from = set(coll.objects)                      # the window frame and its curtains are a layer of their own
FY = BACK + 0.42


def moulding(outline, y, r, mat=STONE):
    tube("moulding", [(px, y, pz) for px, pz in outline], mat, radius=r, smooth=False)


moulding(arch(WIN_W + 0.34, SILL, SPRING), BACK - 0.03, 0.085)
moulding(arch(WIN_W + 0.74, SILL, SPRING), BACK - 0.02, 0.035)
moulding(arch(WIN_W - 0.06, SILL, SPRING), FY, 0.08)
for cx in (-WIN_W / 4, WIN_W / 4):                  # two lancets
    moulding(arch(WIN_W / 2, SILL, SPRING - 0.15, cx=cx), FY, 0.05)
for r in (0.56, 0.40):                              # the eye of the tracery
    tube("rose", [(r * math.cos(t), FY, 6.38 + r * math.sin(t)) for t in
                  (2 * math.pi * i / 48 for i in range(48))], STONE, radius=0.04, smooth=False, closed=True)
for k in range(4):                                  # a quatrefoil inside it
    a = math.pi / 2 * k
    c = (0.19 * math.cos(a), 6.38 + 0.19 * math.sin(a))
    tube("foil", [(c[0] + 0.19 * math.cos(t), FY, c[1] + 0.19 * math.sin(t)) for t in
                  (2 * math.pi * i / 32 for i in range(32))], STONE, radius=0.022, smooth=False, closed=True)
tube("transom", [(-WIN_W / 2, FY, 2.55), (WIN_W / 2, FY, 2.55)], STONE, radius=0.04, smooth=False)
box("sill", 0, BACK - 0.12, SILL - 0.09, WIN_W + 1.0, 0.86, 0.18, STONE, bevel=0.04)
box("sill2", 0, BACK - 0.04, SILL - 0.28, WIN_W + 0.7, 0.5, 0.16, TRIM, bevel=0.03)
for s in (-1, 1):                                   # corbels
    tube("corbel", [(s * 1.75, BACK - 0.05, SILL - 0.36), (s * 1.75, BACK - 0.34, SILL - 0.46),
                    (s * 1.75, BACK - 0.04, SILL - 0.86)], STONE, radius=0.09, radii=[1, 1, 0.45])
box("sky", 0, BACK + 1.6, 4.4, 5.6, 0.05, 7.6, SKY)

# ------------------------------------------------------------------ curtains on a rod, gathered back
ROD_Z = 7.86
tube("rod", [(-3.15, BACK - 0.35, ROD_Z), (3.15, BACK - 0.35, ROD_Z)], TRIM, radius=0.055, smooth=False)
for s in (-1, 1):
    lathe("finial", s * 3.2, BACK - 0.35, ROD_Z - 0.14, [(0.02, 0), (0.13, 0.08), (0.15, 0.14), (0.09, 0.22),
                                                         (0.01, 0.34)], STONE, steps=20)
    bm = bmesh.new()
    NU, NV = 48, 60
    grid = []
    for j in range(NV + 1):
        v = j / NV
        z = 0.05 + (ROD_Z - 0.05) * v
        pinch = math.exp(-((z - 2.9) / 0.85) ** 2)          # the tie-back
        outer = 3.02 + 0.06 * (1 - v)
        inner = 1.98 + 0.55 * pinch + 0.12 * math.exp(-((z - 0.2) / 1.2) ** 2)
        row = []
        for i in range(NU + 1):
            u = i / NU
            xx = inner + (outer - inner) * u
            yy = BACK - 0.34 + 0.13 * math.sin(u * math.pi * 9) * (1 - 0.55 * pinch)
            row.append(bm.verts.new((s * xx, yy, z)))
        grid.append(row)
    for j in range(NV):
        for i in range(NU):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("curtain")
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    obj("curtain", me, CLOTH)
    tube("tie", [(s * 2.50, BACK - 0.52, 3.02), (s * 2.78, BACK - 0.55, 2.80), (s * 3.06, BACK - 0.45, 3.00)],
         THREAD, radius=0.045)


FRAME = {o for o in set(coll.objects) - frame_from if o.type == "MESH" and o.name != "sky" and not o.hide_render}
# ------------------------------------------------------------------ panelling
def frame(cx, cy, cz, w, h, depth, along="x", t=0.07):
    """A raised rectangle of moulding on a wall that runs along x (back) or y (sides)."""
    for dz in (-h / 2, h / 2):
        size = (w, depth, t) if along == "x" else (depth, w, t)
        box("panel", cx, cy, cz + dz, *size, TRIM, bevel=0.015)
    for d in (-w / 2, w / 2):
        pos = (cx + d, cy) if along == "x" else (cx, cy + d)
        size = (t, depth, h) if along == "x" else (depth, t, h)
        box("panel", pos[0], pos[1], cz, *size, TRIM, bevel=0.015)


for s in (-1, 1):
    for cx in [s * c for c in (4.2, 5.95) if c + 0.8 < HALF]:
        frame(cx, BACK - 0.03, 1.15, 1.45, 1.55, 0.06)
        frame(cx, BACK - 0.02, 1.15, 1.13, 1.23, 0.04, t=0.035)
    box("chairrail", s * 5.05, BACK - 0.08, 2.28, 3.9, 0.16, 0.13, TRIM, bevel=0.03)
    box("skirting", s * 5.05, BACK - 0.07, 0.14, 3.9, 0.14, 0.28, TRIM, bevel=0.02)
    box("chairrail_s", s * (HALF - 0.08), 1.0, 2.28, 0.16, 18, 0.13, TRIM, bevel=0.03)
    box("skirting_s", s * (HALF - 0.07), 1.0, 0.14, 0.14, 18, 0.28, TRIM, bevel=0.02)
    for i in range(7):
        frame(s * (HALF - 0.03), BACK - 1.45 - i * 2.35, 1.15, 1.9, 1.55, 0.06, along="y")
box("ceiling", 0, (BACK + FRONT) / 2, TOP + 0.1, 2 * HALF, BACK - FRONT, 0.2, RUG)

# ------------------------------------------------------------------ a shelf on the left, answering the mirror
SX, SZ = -4.5, 4.9
shelf_from = set(coll.objects)
box("shelf", SX, BACK - 0.26, SZ, 2.3, 0.52, 0.12, WOOD, bevel=0.03)
for s in (-1, 1):
    tube("bracket", [(SX + s * 0.9, BACK - 0.05, SZ - 0.7), (SX + s * 0.9, BACK - 0.14, SZ - 0.38),
                     (SX + s * 0.9, BACK - 0.44, SZ - 0.1)], WOOD, radius=0.055)
bx = SX - 1.0
for w, h, m in ((0.17, 0.78, WOOD), (0.13, 0.66, CLOTH), (0.2, 0.9, TRIM), (0.12, 0.72, WOOD), (0.16, 0.6, STONE)):
    box("book", bx + w / 2, BACK - 0.28, SZ + 0.06 + h / 2, w, 0.4, h, m, bevel=0.018)
    for band in (0.22, 0.78):
        box("band", bx + w / 2, BACK - 0.485, SZ + 0.06 + h * band, w * 0.9, 0.012, 0.03, THREAD)
    bx += w + 0.012
leaning = box("leaning", bx + 0.2, BACK - 0.28, SZ + 0.4, 0.13, 0.4, 0.74, CLOTH, bevel=0.018)
leaning.rotation_euler = (0, math.radians(-17), 0)
lathe("vase", SX + 0.75, BACK - 0.28, SZ + 0.06, [(0.13, 0), (0.24, 0.18), (0.2, 0.36), (0.08, 0.48),
                                                  (0.12, 0.58)], STONE, steps=28)
for k, (dx, dz, bend) in enumerate(((-0.28, 0.75, -0.1), (0.02, 0.98, 0.05), (0.3, 0.68, 0.12))):
    base = (SX + 0.75, BACK - 0.28, SZ + 0.62)
    tip = (base[0] + dx, base[1], base[2] + dz)
    tube("stem", [base, (base[0] + bend, base[1], base[2] + dz * 0.55), tip], TRIM, radius=0.014)
    for j in range(7):
        lathe("bud", tip[0] + 0.045 * (-1) ** j, tip[1], tip[2] - 0.075 * j,
              [(0.008, -0.04), (0.04, 0), (0.008, 0.05)], THREAD, steps=10)


if TALL:                                            # no wall left for it beside the curtains
    for o in set(coll.objects) - shelf_from:
        bpy.data.objects.remove(o, do_unlink=True)

# ------------------------------------------------------------------ furniture
def cabriole(x, y, top, dx, dy, thick=1.0):
    n = math.hypot(dx, dy) or 1
    ux, uy = dx / n, dy / n
    path = [(0.00, 1.00, 1.10), (0.20, 0.84, 1.55), (0.06, 0.56, 0.78), (-0.05, 0.24, 0.52), (0.06, 0.09, 0.62),
            (0.17, 0.035, 0.95)]
    tube("leg", [(x + ux * o, y + uy * o, top * h) for o, h, _ in path], WOOD, radius=0.12 * thick,
         radii=[r for *_, r in path])
    lathe("foot", x + ux * 0.17, y + uy * 0.17, 0, [(0.12, 0), (0.15, 0.05), (0.07, 0.11)], WOOD, steps=18)


near_from = set(coll.objects)                       # the furniture is its own layer, to slide against the wall
# the writing desk, right: its top at 2.31
DX, DY, DT = (2.45 if TALL else 3.55), 3.8, 2.31
box("desktop", DX, DY, DT - 0.07, 3.55 * DK, 1.55, 0.14, WOOD, bevel=0.05)
box("desklip", DX, DY, DT - 0.18, 3.38 * DK, 1.4, 0.08, TRIM, bevel=0.025)
box("apron", DX, DY, DT - 0.48, 3.12 * DK, 1.2, 0.52, WOOD, bevel=0.02)
for s in (-1, 1):
    cx = DX + s * 0.77 * DK
    frame(cx, DY - 0.62, DT - 0.48, 1.32 * DK, 0.34, 0.04, t=0.035)
    lathe("knob", cx, DY - 0.66, DT - 0.53, [(0.02, 0), (0.07, 0.05), (0.02, 0.1)], STONE, steps=18)
for sx in (-1, 1):
    for sy in (-1, 1):
        cabriole(DX + sx * 1.45 * DK, DY + sy * 0.52, DT - 0.5, sx, sy * 0.35)

# the round table, left: its top at 2.84
TX, TY, TT = (-2.6 if TALL else -3.98), 3.8, 2.84
lathe("tabletop", TX, TY, TT - 0.16, [(1.18, 0), (1.34, 0.05), (1.36, 0.12), (1.28, 0.16)], WOOD, steps=72)
lathe("tablering", TX, TY, TT - 0.36, [(1.02, 0), (1.07, 0.1), (1.04, 0.2)], TRIM, steps=72)
for k in range(3):
    a = math.radians(-90 + 120 * k)
    cabriole(TX + 0.78 * math.cos(a), TY + 0.78 * math.sin(a), TT - 0.3, math.cos(a), math.sin(a), thick=1.05)

# one candle on the desk, the room's single warm point
CX, CY = DX - 1.53 * DK, 3.55
lathe("dish", CX, CY, DT, [(0.2, 0), (0.23, 0.05), (0.07, 0.07), (0.05, 0.2), (0.1, 0.24)], STONE, steps=24)
lathe("candle", CX, CY, DT + 0.24, [(0.07, 0), (0.07, 0.62), (0.05, 0.65)], THREAD, steps=20)
lathe("flame", CX, CY, DT + 0.94, [(0.005, 0), (0.055, 0.07), (0.03, 0.17), (0.003, 0.27)], FLAME, steps=14)

NEAR = set(coll.objects) - near_from
# ------------------------------------------------------------------ the rug: the circle the six will make
RY, RR = 4.9, 3.0
lathe("rug", 0, RY, 0, [(RR + 0.22, 0), (RR + 0.2, 0.02)], RUG, steps=96)


def ring(r, thick):
    tube("rugring", [(r * math.cos(t), RY + r * math.sin(t), 0.035) for t in
                     (2 * math.pi * i / 96 for i in range(96))], THREAD, radius=thick, smooth=False, closed=True, res=1)


ring(RR, 0.022)
ring(RR - 0.17, 0.01)
ring(RR - 0.62, 0.012)
for off in (0, 60):
    pts = [((RR - 0.62) * math.cos(math.radians(off + 90 + 120 * i)),
            RY + (RR - 0.62) * math.sin(math.radians(off + 90 + 120 * i)), 0.035) for i in range(3)]
    tube("rugstar", pts, THREAD, radius=0.014, smooth=False, closed=True, res=1)
for i in range(48):
    t = 2 * math.pi * i / 48
    a, b = (RR + 0.04, RR + (0.18 if i % 4 == 0 else 0.11))
    tube("tick", [(a * math.cos(t), RY + a * math.sin(t), 0.035), (b * math.cos(t), RY + b * math.sin(t), 0.035)],
         THREAD, radius=0.01, smooth=False, res=1)

# ------------------------------------------------------------------ eye and light
cam_data = bpy.data.cameras.new("eye")
cam_data.lens, cam_data.sensor_width, cam_data.sensor_fit = (69 if TALL else 54), 36 * RES[0] / BASE[0], "HORIZONTAL"
cam = bpy.data.objects.new("eye", cam_data)
coll.objects.link(cam)
cam.location = (0.0, -14.0, 4.55) if TALL else (0.18, -20.8, 4.55)
cam.rotation_euler = (math.radians(90), 0, 0)       # level, so that every upright stays upright
cam_data.shift_y = 0.0 if TALL else -0.057 * max(BASE) / max(RES)   # the same shift in pixels
scene.camera = cam

world = bpy.data.worlds.get("room_w") or bpy.data.worlds.new("room_w")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.55, 0.55, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.34
scene.world = world


def light(name, kind, loc, energy, aim=None, size=None):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    if size is not None:
        if kind == "AREA":
            ld.size = size
        elif kind == "SUN":
            ld.angle = size
        else:
            ld.shadow_soft_size = size
    lo = bpy.data.objects.new(name, ld)
    coll.objects.link(lo)
    lo.location = loc
    if aim is not None:
        lo.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return lo


light("moon", "SUN", (3.0, 26, 15), 14, aim=(0.4, 4, 0), size=math.radians(1.2))
light("fill", "AREA", (-6.5, -4, 8), 620, aim=(0, 6, 2), size=7)
light("sheen", "AREA", (0, 8.2, 7.9), 90, aim=(0, 7, 0), size=3)
light("candlelight", "POINT", (CX, CY - 0.15, DT + 1.1), 90, size=0.1)
bpy.data.objects["sky"].visible_shadow = False

# ------------------------------------------------------------------ where the six stand (centre of the foot, width)
SIX = {
    "contact": ((0.6 if TALL else -0.5, 9.62, SILL), 1.04),
    "about": ((3.95 if TALL else 3.95, 9.84, 4.6 if TALL else 4.12), 1.3 if TALL else 1.5),
    "posters": ((-0.95 if TALL else -2.12, 7.2, 0.0), 1.8),
    "films": ((TX - 0.04, 3.76, TT), 1.8 if TALL else 2.0),
    "brands": ((DX - 0.17 * DK, 3.76, DT), 1.7 * DK),
    "products": ((DX + 1.31 * DK, 3.76, DT), 0.58),
}

# ------------------------------------------------------------------ render
r = scene.render
try:
    r.engine = "BLENDER_EEVEE"
except TypeError:
    r.engine = "BLENDER_EEVEE_NEXT"
r.resolution_x, r.resolution_y, r.resolution_percentage = *RES, 100
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGB"
r.film_transparent = False
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
ee = scene.eevee
for attr, val in (("taa_render_samples", 48), ("use_raytracing", True), ("use_shadows", True)):
    if hasattr(ee, attr):
        setattr(ee, attr, val)
bpy.context.view_layer.update()

anchors = {}
for key, (p, w) in SIX.items():
    c = world_to_camera_view(scene, cam, Vector(p))
    a = world_to_camera_view(scene, cam, Vector((p[0] - w / 2, p[1], p[2])))
    b = world_to_camera_view(scene, cam, Vector((p[0] + w / 2, p[1], p[2])))
    anchors[key] = {"x": c.x * RES[0], "y": (1 - c.y) * RES[1], "w": (b.x - a.x) * RES[0]}
flame = world_to_camera_view(scene, cam, Vector((CX, CY, DT + 1.06)))
anchors["_flame"] = {"x": flame.x * RES[0], "y": (1 - flame.y) * RES[1]}
with open(os.path.join(OUT, "anchors.json"), "w") as f:
    json.dump(anchors, f, indent=1)


def render(name):
    r.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True, scene=scene.name)


# three layers: the wall (with a real hole where the window is), the window's frame and curtains, and the furniture
MESH = [o for o in coll.all_objects if o.type == "MESH" and not o.hide_render]
SKYO = bpy.data.objects["sky"]
FAR = [o for o in MESH if o not in NEAR and o not in FRAME and o is not SKYO]
NEARS, FRAMES = list(NEAR), list(FRAME)


def reset():
    for o in MESH:
        o.visible_camera = True
        o.hide_render = False


def shoot(name, objs, flag="visible_camera", transparent=False):
    """flag visible_camera: the others are not seen but still cast shadows; hide_render: the others are not there."""
    r.film_transparent = transparent
    r.image_settings.color_mode = "RGBA" if transparent else "RGB"
    keep = set(objs)
    for o in MESH:
        if flag == "visible_camera":
            o.visible_camera = o in keep
        else:
            o.hide_render = o not in keep
    render(name)
    reset()
    r.film_transparent = False
    r.image_settings.color_mode = "RGB"


# 1. tone (the others stay in the scene, so they still cast their shadows)
r.use_freestyle = False
shoot("far-tone.png", FAR)
shoot("near-tone.png", NEARS, transparent=True)
shoot("frame-tone.png", FRAMES, transparent=True)

# 2. lines: every surface black, only the drawn edges white
originals = {o: [s.material for s in o.material_slots] for o in MESH}
BLACK = material("flat_black", 0.0, emit=True)
WHITE = material("flat_white", 1.0, emit=True)
for o in originals:
    for s in o.material_slots:
        s.material = BLACK
bg = world.node_tree.nodes["Background"].inputs[1]
strength, bg.default_value = bg.default_value, 0.0
r.use_freestyle = True
r.line_thickness_mode = "ABSOLUTE"
r.line_thickness = 1.5
vl = scene.view_layers[0]
vl.use_freestyle = True
fs = vl.freestyle_settings
fs.crease_angle = math.radians(128)
while len(fs.linesets):
    fs.linesets.remove(fs.linesets[0])
ls = fs.linesets.new("edges")
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = True
ls.select_contour = False
ls.select_external_contour = True
ls.select_material_boundary = False
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new("engrave")
ls.linestyle.color = (1, 1, 1)
ls.linestyle.thickness = 1.5
shoot("far-lines.png", FAR, "hide_render")
shoot("near-lines.png", NEARS, "hide_render")
shoot("frame-lines.png", FRAMES, "hide_render")

# 3. mask: white where the wall has no wall, i.e. the window's hole onto the night
r.use_freestyle = False
for s in SKYO.material_slots:
    s.material = WHITE
shoot("far-mask.png", FAR + [SKYO])

for o, mats in originals.items():
    for s, m in zip(o.material_slots, mats):
        s.material = m
bg.default_value = strength
bpy.data.libraries.write(os.path.join(HERE, "room.blend"), {scene}, fake_user=True)
print("ROOM_DONE", r.engine, len(coll.all_objects))
