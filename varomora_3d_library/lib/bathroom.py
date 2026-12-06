import numpy as np
from core import *
P = prof
def v(*a): return np.array(a, float)

# ------------------------------------------------------------------ taps
def faucet_deck(stem=0.26, reach=0.15, finish=CHROME):
    base = cyl(0.030, 0.030, c=(0, 0.015, 0))
    path = chaikin([(0, 0.02, 0), (0, stem - 0.05, 0), (0, stem, 0), (0, stem, 0.045), (0, stem, reach), (0, stem - 0.03, reach + 0.004)], 3)
    spout = tube(path, 0.0105, sec=20)
    hub = cyl(0.016, 0.032, axis='x', c=(0, 0.075 + 0.0, 0))
    lever = tube([(0.012, 0.075, 0), (0.07, 0.115, 0)], 0.0075, sec=14)
    return [('tap_base', base, finish), ('tap_spout', spout, finish), ('tap_lever', cat(hub, lever), finish)]

# ------------------------------------------------------------------ basins
def basin_vessel(a=0.29, b=0.19, finish=CHROME):
    pr = P([(0, 0), (0.42, 0), (0.46, 0.0), (0.60, 0.045), (0.84, 0.098), (0.97, 0.128), (1.0, 0.14), (0.985, 0.152), (0.955, 0.153),
            (0.935, 0.148), (0.90, 0.130), (0.78, 0.095), (0.56, 0.058), (0.30, 0.040), (0, 0.036)], it=3)
    bowl = lathe(pr, seg=64).sc(a, 1, b)
    drain = cyl(0.026, 0.005, c=(0, 0.0385, 0))
    parts = [('basin_bowl', bowl, CERAMIC), ('drain', drain, finish)]
    return parts

def basin_pedestal(finish=CHROME):
    pr = P([(0, 0.735), (0.45, 0.74), (0.78, 0.765), (0.95, 0.81), (1.0, 0.845), (0.97, 0.858), (0.93, 0.853), (0.88, 0.843),
            (0.70, 0.808), (0.40, 0.787), (0, 0.782)], it=3)
    bowl = lathe(pr, seg=64).sc(0.27, 1, 0.215).t(0, 0, 0.215)
    col = lathe(P([(0, 0), (0.105, 0), (0.108, 0.010), (0.075, 0.06), (0.062, 0.30), (0.070, 0.55), (0.105, 0.74), (0, 0.745)], it=3), seg=48).sc(1, 1, 0.8).t(0, 0, 0.11)
    tap = [(n, g.t(0, 0.858, 0.04), m) for n, g, m in faucet_deck(0.10, 0.075, finish)]
    return [('basin_bowl', bowl, CERAMIC), ('pedestal', col, CERAMIC)] + tap

# ------------------------------------------------------------------ toilets
def _bowl_profile(floor=True):
    top = [(1.0, 0.37), (0.99, 0.405), (0.96, 0.415), (0.88, 0.41), (0.84, 0.395), (0.80, 0.35), (0.60, 0.26), (0.30, 0.215), (0, 0.205)]
    if floor:
        return [(0, 0), (0.55, 0), (0.60, 0.010), (0.60, 0.17), (0.80, 0.22), (0.97, 0.30)] + top
    return [(0, 0.200), (0.55, 0.205), (0.80, 0.225), (0.97, 0.30)] + top

def _seat_lid(cz, a, b):
    ring = lathe(P([(0.58, 0), (0.99, 0), (1.04, 0.012), (1.04, 0.022), (0.99, 0.030), (0.58, 0.030), (0.55, 0.022), (0.55, 0.010), (0.58, 0)], it=2), seg=56).sc(a, 1, b).t(0, 0.415, cz)
    lid = lathe(P([(0, 0), (0.99, 0), (1.04, 0.012), (1.04, 0.020), (0.99, 0.028), (0, 0.028)], it=2), seg=56).sc(a, 1, b).t(0, 0.447, cz)
    hinge = cat(cyl(0.010, 0.035, axis='x', c=(-0.115, 0.462, cz - b + 0.02)), cyl(0.010, 0.035, axis='x', c=(0.115, 0.462, cz - b + 0.02)))
    return ring, lid, hinge

SEAT = mat('seat_soft_close', (242, 242, 240), 0, 0.28, clearcoat=0.5)

def toilet_floor(finish=CHROME):
    cz = 0.38
    bowl = lathe(P(_bowl_profile(True), it=3), seg=64).sc(0.185, 1, 0.28).t(0, 0, cz)
    block = rbox((0.29, 0.30, 0.17), 0.05, c=(0, 0.15, 0.09))
    tank = rbox((0.37, 0.34, 0.17), 0.03, c=(0, 0.59, 0.09))
    lidt = rbox((0.385, 0.025, 0.185), 0.010, c=(0, 0.7725, 0.09))
    ring, lid, hinge = _seat_lid(cz + 0.045, 0.19, 0.285)
    btn = cat(rbox((0.06, 0.010, 0.04), 0.004, c=(-0.045, 0.790, 0.09)), rbox((0.06, 0.010, 0.04), 0.004, c=(0.045, 0.790, 0.09)))
    return [('bowl', cat(bowl, block, tank), CERAMIC), ('tank_lid', lidt, CERAMIC), ('seat', ring, SEAT), ('seat_lid', lid, SEAT),
            ('hinges', hinge, finish), ('flush_buttons', btn, finish)]

def toilet_wall(finish=CHROME):
    cz = 0.27
    bowl = lathe(P(_bowl_profile(False), it=3), seg=64).sc(0.18, 1, 0.27).t(0, 0, cz)
    shroud = rbox((0.34, 0.24, 0.16), 0.05, c=(0, 0.31, 0.08))
    ring, lid, hinge = _seat_lid(cz + 0.005, 0.185, 0.275)
    plate = rbox((0.25, 0.17, 0.014), 0.005, c=(0, 1.00, 0.007))
    btn = cat(rbox((0.07, 0.05, 0.006), 0.002, c=(0, 1.035, 0.016)), rbox((0.07, 0.035, 0.006), 0.002, c=(0, 0.965, 0.016)))
    return [('bowl', cat(bowl, shroud), CERAMIC), ('seat', ring, SEAT), ('seat_lid', lid, SEAT), ('hinges', hinge, finish),
            ('flush_plate', plate, LINEN), ('flush_buttons', btn, finish)]

# ------------------------------------------------------------------ tub
def tub_freestanding(finish=CHROME):
    a, b = 0.85, 0.39
    pr = P([(0, 0), (0.50, 0), (0.58, 0.012), (0.68, 0.06), (0.86, 0.22), (0.97, 0.42), (1.0, 0.54), (0.99, 0.57), (0.96, 0.58), (0.925, 0.575),
            (0.90, 0.56), (0.88, 0.50), (0.80, 0.30), (0.66, 0.16), (0.45, 0.115), (0, 0.11)], it=3)
    g = lathe(pr, seg=72).sc(a, 1, b)
    def taper(V):
        u = V[:, 0] / a; V[:, 2] *= 0.88 + 0.12 * (u + 1) / 2; return V
    g = g.map(taper)
    drain = cyl(0.032, 0.005, c=(-0.55, 0.1125, 0))
    tower = tube([(0.98, 0, 0), (0.98, 0.78, 0)], 0.019, sec=28)
    spout = tube(chaikin([(0.98, 0.76, 0), (0.98, 0.86, 0), (0.93, 0.89, 0), (0.86, 0.86, 0), (0.83, 0.80, 0)], 3), 0.012, sec=18)
    mix = cat(cyl(0.032, 0.05, c=(0.98, 0.60, 0)), tube([(0.98, 0.63, 0.03), (0.98, 0.68, 0.10)], 0.0075, sec=14))
    ACRYLIC = mat('acrylic_gloss_white', (248, 248, 247), 0, 0.12, clearcoat=0.6)
    return [('tub_body', g, ACRYLIC), ('drain', drain, finish), ('tap_tower', cat(tower, spout, mix), finish)]

# ------------------------------------------------------------------ vanity
def vanity_wall(front=OAK, top=STONE_WHITE):
    W, D = 1.2, 0.46
    carcass = rbox((W - 0.02, 0.37, D - 0.02), 0.006, c=(0, 0.585, (D - 0.02) / 2))
    gapstrip = rbox((W - 0.03, gap_ := 0.0065, 0.010), 0.001, c=(0, 0.40 + 0.176 + 0.003 + 0.003, D - 0.012))
    h = 0.176; gap = 0.006
    f1 = rbox((W - 0.02, h, 0.016), 0.004, c=(0, 0.40 + h / 2 + 0.003, D - 0.008 - 0.0))
    f2 = rbox((W - 0.02, h, 0.016), 0.004, c=(0, 0.40 + h + gap + h / 2 + 0.003, D - 0.008))
    pulls = cat(rbox((0.5, 0.010, 0.012), 0.003, c=(0, 0.40 + 0.003 + h - 0.012, D + 0.0)),
                rbox((0.5, 0.010, 0.012), 0.003, c=(0, 0.40 + 0.003 + h * 2 + gap - 0.012, D + 0.0)))
    slab = rbox((W + 0.02, 0.03, D + 0.02), 0.006, c=(0, 0.785, D / 2))
    dark = mat('carcass_dark', (40, 40, 43), 0, 0.6)
    return [('carcass', carcass, front), ('gap_shadow', gapstrip, dark), ('drawer_fronts', cat(f1, f2), front), ('pulls', pulls, BLACK), ('countertop', slab, top)]

# ------------------------------------------------------------------ shower
def shower_screen(finish=CHROME):
    glass = rbox((0.90, 1.98, 0.008), 0.002, c=(0, 1.01, 0))
    chan = rbox((0.92, 0.02, 0.03), 0.004, c=(0, 0.01, 0))
    wallbar = rbox((0.02, 2.0, 0.03), 0.004, c=(-0.46, 1.0, 0))
    stab = tube([(0.20, 1.90, 0), (0.20, 1.90, 0.55)], 0.009, sec=16)
    clamp = cyl(0.016, 0.014, axis='z', c=(0.20, 1.90, 0.0))
    return [('glass', glass, GLASS), ('frame', cat(chan, wallbar, stab, clamp), finish)]

RUBBER = mat('nozzle_rubber', (70, 72, 75), 0, 0.7)
def shower_set(finish=CHROME):
    flange = cyl(0.04, 0.012, axis='z', c=(0, 2.05, 0.006))
    arm = tube(chaikin([(0, 2.05, 0.01), (0, 2.05, 0.30), (0, 2.03, 0.36)], 3), 0.011, sec=18)
    head = lathe(P([(0, 0.0), (0.10, 0.0), (0.125, 0.004), (0.125, 0.012), (0, 0.012)], it=2), seg=56).t(0, 1.985, 0.36)
    nozzle = cyl(0.105, 0.003, c=(0, 1.9835, 0.36))
    plate = cyl(0.05, 0.012, axis='z', c=(0, 1.10, 0.006))
    knob = cyl(0.028, 0.030, axis='z', c=(0, 1.10, 0.027))
    lever = rbox((0.075, 0.014, 0.014), 0.005, c=(0.035, 1.10, 0.052))
    return [('shower_head', cat(flange, arm, head), finish), ('nozzle', nozzle, RUBBER), ('mixer', cat(plate, knob, lever), finish)]

# ------------------------------------------------------------------ mirrors / rail
def mirror_round_led(d=0.80, finish=BLACK):
    r = d / 2; cy = r + 0.03
    back = cyl(r + 0.004, 0.030, axis='z', c=(0, cy, 0.015))
    glass = cyl(r, 0.004, axis='z', c=(0, cy, 0.032), sec=96)
    ring = lathe(P([(r + 0.002, 0), (r + 0.030, 0), (r + 0.030, 0.006), (r + 0.002, 0.006), (r + 0.002, 0)], it=1), seg=96).rot([1, 0, 0], 90).t(0, cy, 0.0015)
    return [('back_panel', back, finish), ('mirror_glass', glass, MIRROR), ('led_halo', ring, LED_WARM)]

def mirror_rect_led(w=0.60, h=0.90, finish=BLACK):
    back = rbox((w + 0.02, h + 0.02, 0.030), 0.008, c=(0, h / 2 + 0.01 + 0.03, 0.015))
    glass = rbox((w, h, 0.006), 0.002, c=(0, h / 2 + 0.01 + 0.03, 0.031))
    led = rbox((w + 0.07, h + 0.07, 0.004), 0.015, c=(0, h / 2 + 0.01 + 0.03, 0.002))
    return [('back_panel', back, finish), ('mirror_glass', glass, MIRROR), ('led_halo', led, LED_WARM)]

def towel_rail(finish=CHROME):
    bars = [tube([(-0.30, y, 0.10), (0.30, y, 0.10)], 0.008, sec=18) for y in (0.06, 0.20, 0.34)]
    posts = [tube([(x, 0.0, 0.10), (x, 0.40, 0.10)], 0.0105, sec=18) for x in (-0.30, 0.30)]
    legs = [tube([(x, y, 0.0), (x, y, 0.10)], 0.009, sec=16) for x in (-0.30, 0.30) for y in (0.10, 0.30)]
    plates = [cyl(0.026, 0.008, axis='z', c=(x, y, 0.004)) for x in (-0.30, 0.30) for y in (0.10, 0.30)]
    return [('rail', cat(*(bars + posts + legs + plates)), finish)]

# ------------------------------------------------------------------ lighting
def pendant_cluster():
    canopy = cyl(0.10, 0.02, c=(0, -0.01, 0))
    shades = []; cords = []; glows = []
    for (x, z, L) in ((-0.11, 0.02, 0.55), (0.04, -0.06, 0.80), (0.13, 0.06, 0.65)):
        sp = P([(0.050, -0.215), (0.058, -0.223), (0.062, -0.215), (0.058, -0.045), (0.050, -0.015), (0.018, 0.0), (0, 0.0)], it=2)
        shades.append(lathe(sp, seg=40).t(x, -L, z))
        glows.append(cyl(0.055, 0.004, c=(x, -L - 0.205, z), sec=40))
        cords.append(tube([(x, -0.02, z), (x, -L, z)], 0.0022, sec=8))
    return [('canopy', canopy, BLACK), ('cords', cat(*cords), CABLE), ('shades', cat(*shades), COPPER_DARK), ('glow', cat(*glows), LED_WARM)]

def spot_recessed():
    ring = lathe(P([(0.040, -0.006), (0.058, -0.006), (0.058, 0.0), (0.040, 0.0), (0.040, -0.006)], it=1), seg=48)
    lens = cyl(0.041, 0.002, c=(0, -0.004, 0), sec=48)
    return [('trim_ring', ring, CHROME), ('lens', lens, LED_SPOT)]

# ------------------------------------------------------------------ decor
def accessories_set():
    tray = rbox((0.24, 0.014, 0.10), 0.005, c=(0, 0.007, 0))
    out = []
    for x, k, m in ((-0.075, 1.0, AMBER_GLASS), (0.0, 0.80, DARK_GLASS), (0.075, 0.65, LINEN)):
        body = lathe(P([(0, 0), (0.030, 0), (0.034, 0.006), (0.034, 0.12), (0.030, 0.145), (0.014, 0.158), (0, 0.158)], it=2), seg=36).sc(1, k, 1).t(x, 0.014, 0)
        top = 0.014 + 0.158 * k
        pump = tube(chaikin([(x, top - 0.004, 0), (x, top + 0.030, 0), (x, top + 0.040, 0), (x + 0.0, top + 0.040, 0.035)], 2), 0.0055, sec=12)
        out.append((f'bottle_{x:+.2f}', cat(body), m)); out.append((f'pump_{x:+.2f}', pump, CHROME))
    return [('tray', tray, WALNUT)] + out

def plant_agave():
    pot = lathe(P([(0, 0), (0.060, 0), (0.065, 0.006), (0.072, 0.115), (0.076, 0.122), (0.070, 0.126), (0.066, 0.120), (0.064, 0.10), (0, 0.10)], it=2), seg=40)
    rr = lambda y: 0.0625 + 0.088 * y + 0.0007
    bands = [lathe([(rr(y0), y0), (rr(y1), y1)], seg=40) for y0, y1 in ((0.02, 0.045), (0.065, 0.09))]
    soil = cyl(0.062, 0.004, c=(0, 0.098, 0), sec=32)
    rng = np.random.default_rng(7); leaves = []
    for i in range(22):
        ring = i / 22.0
        tilt = 10 + 62 * ring ** 0.8 + rng.uniform(-4, 4)
        L = 0.205 - 0.075 * ring + rng.uniform(-0.012, 0.012)
        leaves.append(ribbon(L, 0.034, 0.0, 0.55 + rng.uniform(-0.1, 0.1), tilt, seg=9, azimuth=i * 137.5).t(0, 0.099, 0))
    WHITE_POT = mat('pot_white', (236, 236, 232), 0, 0.65)
    return [('pot', pot, WHITE_POT), ('pot_bands', cat(*bands), POT), ('soil', soil, mat('soil', (60, 42, 30), 0, 0.95)), ('leaves', cat(*leaves), LEAF)]
