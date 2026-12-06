"""Doors and windows. Origin: x centred on the opening; y=0 = bottom of the opening (floor for doors, sill line for windows);
z=0 = room-side wall face. Frame sits inside the wall at z in [-0.115, 0]; casing/sill protrude to +z."""
import numpy as np
from core import *
def B(size, r, c): return rbox(size, r, n=3, c=c)

ALU_BLACK = mat('aluminium_black', (28, 29, 31), 0.7, 0.45)
ALU_WHITE = mat('aluminium_white', (236, 236, 233), 0.3, 0.4)
FRAME_WHITE = mat('frame_white_lacquer', (238, 236, 230), 0, 0.45)
DARKLINE = mat('groove_dark', (30, 28, 26), 0, 0.8)

def _casing(w, h, m):
    t = 0.07
    l = B((t, h + t, 0.016), 0.004, (-(w / 2 + t / 2), (h + t) / 2, 0.008))
    r = B((t, h + t, 0.016), 0.004, ((w / 2 + t / 2), (h + t) / 2, 0.008))
    top = B((w + 2 * t, t, 0.016), 0.004, (0, h + t / 2, 0.008))
    return cat(l, r, top)

def door_flush(w=0.9, h=2.1, leaf=OAK, frame=FRAME_WHITE, handle=CHROME):
    j = 0.045
    jambs = cat(B((j, h, 0.10), 0.004, (-(w / 2 - j / 2), h / 2, -0.06)), B((j, h, 0.10), 0.004, ((w / 2 - j / 2), h / 2, -0.06)),
                B((w, j, 0.10), 0.004, (0, h - j / 2, -0.06)))
    lw = w - 2 * j - 0.006; lh = h - j - 0.012
    leafg = B((lw, lh, 0.040), 0.004, (0, 0.010 + lh / 2, -0.04))
    zf = -0.02 + 0.0006; ins = 0.11; g = 0.004
    ry0, ry1 = 0.010 + ins, 0.010 + lh - ins
    grooves = cat(B((lw - 2 * ins, g, 0.002), 0.0006, (0, ry1, zf)), B((lw - 2 * ins, g, 0.002), 0.0006, (0, ry0, zf)),
                  B((g, ry1 - ry0, 0.002), 0.0006, (-(lw / 2 - ins), (ry0 + ry1) / 2, zf)), B((g, ry1 - ry0, 0.002), 0.0006, ((lw / 2 - ins), (ry0 + ry1) / 2, zf)))
    hx = lw / 2 - 0.06
    plate = B((0.040, 0.17, 0.008), 0.003, (hx, 1.0, -0.016))
    lever = tube(chaikin([(hx, 1.0, -0.012), (hx, 1.0, 0.030), (hx - 0.035, 1.0, 0.040), (hx - 0.115, 1.0, 0.040)], 3), 0.0085, sec=14)
    lock = cyl(0.009, 0.006, axis='z', c=(hx, 0.93, -0.012))
    hinges = cat(*[cyl(0.0095, 0.10, c=(-(lw / 2) - 0.002, y, -0.04), sec=14) for y in (0.25, 1.05, 1.85)])
    return [('frame', cat(jambs, _casing(w, h, frame)), frame), ('door_leaf', leafg, leaf), ('leaf_grooves', grooves, DARKLINE),
            ('handle', cat(plate, lever, lock), handle), ('hinges', hinges, handle)]

def door_glazed(w=0.9, h=2.1, finish=ALU_BLACK):
    j = 0.045
    jambs = cat(B((j, h, 0.10), 0.004, (-(w / 2 - j / 2), h / 2, -0.06)), B((j, h, 0.10), 0.004, ((w / 2 - j / 2), h / 2, -0.06)), B((w, j, 0.10), 0.004, (0, h - j / 2, -0.06)))
    lw = w - 2 * j - 0.006; lh = h - j - 0.012; st = 0.07; bot = 0.20; z = -0.04
    y0 = 0.010
    bars = cat(B((st, lh, 0.045), 0.004, (-(lw / 2 - st / 2), y0 + lh / 2, z)), B((st, lh, 0.045), 0.004, ((lw / 2 - st / 2), y0 + lh / 2, z)),
               B((lw - 2 * st, st, 0.045), 0.004, (0, y0 + lh - st / 2, z)), B((lw - 2 * st, bot, 0.045), 0.004, (0, y0 + bot / 2, z)),
               B((lw - 2 * st, 0.035, 0.045), 0.004, (0, y0 + bot + (lh - bot - st) * 0.5, z)))
    gh = lh - bot - st
    glass = cat(B((lw - 2 * st + 0.01, gh + 0.01, 0.008), 0.001, (0, y0 + bot + gh / 2, z)))
    hx = lw / 2 - 0.035
    pull = tube([(hx, 0.85, 0.0), (hx, 0.85, 0.06), (hx, 1.35, 0.06), (hx, 1.35, 0.0)], 0.0125, sec=14)
    return [('frame', cat(jambs, _casing(w, h, finish)), finish), ('door_leaf_frame', bars, finish), ('glass', glass, GLASS), ('handle', pull, CHROME)]

def _sash(w, h, x, z, finish, bar=0.04, depth=0.035):
    fr = cat(B((bar, h, depth), 0.003, (x - w / 2 + bar / 2, h / 2, z)), B((bar, h, depth), 0.003, (x + w / 2 - bar / 2, h / 2, z)),
             B((w - 2 * bar, bar, depth), 0.003, (x, bar / 2, z)), B((w - 2 * bar, bar, depth), 0.003, (x, h - bar / 2, z)))
    gl = B((w - 2 * bar + 0.01, h - 2 * bar + 0.01, 0.006), 0.001, (x, h / 2, z))
    return fr, gl

def window_sliding(w=1.5, h=1.2, finish=ALU_BLACK, sill=True):
    j = 0.05
    outer = cat(B((j, h, 0.10), 0.003, (-(w / 2 - j / 2), h / 2, -0.06)), B((j, h, 0.10), 0.003, ((w / 2 - j / 2), h / 2, -0.06)),
                B((w, j, 0.10), 0.003, (0, h - j / 2, -0.06)), B((w, j, 0.10), 0.003, (0, j / 2, -0.06)))
    sw = (w - 2 * j) / 2 + 0.02; ih = h - 2 * j
    fa, ga = _sash(sw, ih, -(w / 2 - j - sw / 2) , -0.045, finish); fa = fa.t(0, j, 0); ga = ga.t(0, j, 0)
    fb, gb = _sash(sw, ih, (w / 2 - j - sw / 2), -0.080, finish); fb = fb.t(0, j, 0); gb = gb.t(0, j, 0)
    hnd = B((0.014, 0.12, 0.016), 0.004, (0.0 + 0.0, h / 2, -0.026))
    parts = [('frame', cat(outer, _casing(w, h, finish)), finish), ('sash_left', fa, finish), ('sash_right', fb, finish),
             ('glass', cat(ga, gb), GLASS), ('handle', hnd, CHROME)]
    if sill: parts.append(('sill', B((w + 0.10, 0.03, 0.17), 0.006, (0, -0.015, -0.03)), STONE_WHITE))
    return parts

def window_fixed(w=0.9, h=1.2, finish=ALU_BLACK, sill=True):
    j = 0.05
    outer = cat(B((j, h, 0.10), 0.003, (-(w / 2 - j / 2), h / 2, -0.06)), B((j, h, 0.10), 0.003, ((w / 2 - j / 2), h / 2, -0.06)),
                B((w, j, 0.10), 0.003, (0, h - j / 2, -0.06)), B((w, j, 0.10), 0.003, (0, j / 2, -0.06)))
    gl = B((w - 2 * j + 0.01, h - 2 * j + 0.01, 0.008), 0.001, (0, h / 2, -0.05))
    parts = [('frame', cat(outer, _casing(w, h, finish)), finish), ('glass', gl, GLASS)]
    if sill: parts.append(('sill', B((w + 0.10, 0.03, 0.17), 0.006, (0, -0.015, -0.03)), STONE_WHITE))
    return parts

def window_casement(w=1.2, h=1.2, finish=ALU_WHITE):
    j = 0.05
    outer = cat(B((j, h, 0.10), 0.003, (-(w / 2 - j / 2), h / 2, -0.06)), B((j, h, 0.10), 0.003, ((w / 2 - j / 2), h / 2, -0.06)),
                B((w, j, 0.10), 0.003, (0, h - j / 2, -0.06)), B((w, j, 0.10), 0.003, (0, j / 2, -0.06)), B((0.05, h - 2 * j, 0.08), 0.003, (0, h / 2, -0.06)))
    sw = (w - 2 * j - 0.05) / 2; ih = h - 2 * j
    fa, ga = _sash(sw, ih, -(0.025 + sw / 2), -0.05, finish); fb, gb = _sash(sw, ih, (0.025 + sw / 2), -0.05, finish)
    fa, ga, fb, gb = fa.t(0, j, 0), ga.t(0, j, 0), fb.t(0, j, 0), gb.t(0, j, 0)
    hnd = cat(B((0.014, 0.10, 0.014), 0.004, (-0.04, h / 2, -0.026)), B((0.014, 0.10, 0.014), 0.004, (0.04, h / 2, -0.026)))
    return [('frame', cat(outer, _casing(w, h, finish)), finish), ('sash_left', fa, finish), ('sash_right', fb, finish), ('glass', cat(ga, gb), GLASS),
            ('handles', hnd, CHROME), ('sill', B((w + 0.10, 0.03, 0.17), 0.006, (0, -0.015, -0.03)), STONE_WHITE)]
