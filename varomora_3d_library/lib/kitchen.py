import numpy as np
from core import *
from hq import *

def _drawer_pulls(w, y_centres, z_front, finish=BRUSHED_STEEL):
    """Bar handles across a drawer front. y_centres is list of y positions."""
    pl = w * 0.38; return cat(*[rbox((pl, 0.012, 0.012), 0.004, c=(0, y, z_front + 0.022)) for y in y_centres])

def _hinge_pair(x_offset, y, z): return cat(rbox((0.028, 0.028, 0.012), 0.003, c=(x_offset, y, z)), rbox((0.028, 0.028, 0.012), 0.003, c=(-x_offset, y, z)))

# ─── worktop ─────────────────────────────────────────────────────────────────
def worktop(w, d=0.60, h=0.040, mat_=CALACATTA, overhang_front=0.015):
    slab = rbox((w, h, d + overhang_front), 0.004, n=4)
    edge = rbox((w, h + 0.002, 0.012), 0.003, c=(0, 0, -(d + overhang_front) / 2 + 0.006))
    return [('worktop', cat(slab, edge), mat_)]

# ─── base cabinet ─────────────────────────────────────────────────────────────
def cabinet_base(w=0.60, d=0.56, h=0.72, finish=LACQUER_WHITE, handle=BRUSHED_STEEL, drawers=False):
    gap = 0.004; th = 0.018
    body = cat(rbox((w, h, th), 0.003, c=(0, h/2, -d+th/2)),   # back
               rbox((th, h, d), 0.003, c=(-w/2+th/2, h/2, -d/2)),   # left
               rbox((th, h, d), 0.003, c=(w/2-th/2, h/2, -d/2)),    # right
               rbox((w-2*th, th, d), 0.003, c=(0, th/2, -d/2)),     # bottom
               rbox((w-2*th, th, d*.7), 0.003, c=(0, h-th/2, -d*.7/2)))  # top shelf
    if drawers:
        dh = (h - 0.08) / 3; parts = [('carcass', body, LACQUER_DARK)]
        for i in range(3):
            yb = 0.04 + i * (dh + gap)
            df = rbox((w-2*th-gap, dh-gap, 0.019), 0.004, c=(0, yb+dh/2, -gap/2))
            parts.append((f'drawer_{i}', df, finish))
        pulls = cat(*[rbox((w*0.4, 0.011, 0.011), 0.004, c=(0, 0.04+i*(dh+gap)+dh-0.03, 0.028)) for i in range(3)])
        parts.append(('handles', pulls, handle)); return parts
    door_w = w - 2*th - gap; door_h = h - 0.04 - gap
    door = rbox((door_w, door_h, 0.019), 0.004, c=(0, 0.02+door_h/2, -gap/2))
    pull = rbox((0.012, door_h*0.38, 0.012), 0.004, c=(door_w/2 - 0.028, 0.02+door_h/2, 0.025))
    hinge = _hinge_pair(door_w/2-0.04, 0.02+door_h*0.18, -0.009); hinge2 = _hinge_pair(door_w/2-0.04, 0.02+door_h*0.80, -0.009)
    return [('carcass', body, LACQUER_DARK), ('door', door, finish), ('handle', pull, handle), ('hinges', cat(hinge, hinge2), BRUSHED_STEEL)]

def cabinet_wall(w=0.60, d=0.33, h=0.60, finish=LACQUER_WHITE, handle=BRUSHED_STEEL):
    th = 0.018; gap = 0.004
    body = cat(rbox((w, h, th), 0.003, c=(0, h/2, -d+th/2)), rbox((th, h, d), 0.003, c=(-w/2+th/2, h/2, -d/2)),
               rbox((th, h, d), 0.003, c=(w/2-th/2, h/2, -d/2)), rbox((w-2*th, th, d), 0.003, c=(0, th/2, -d/2)),
               rbox((w-2*th, th, d), 0.003, c=(0, h-th/2, -d/2)))
    dw = w-2*th-gap; dh = (h-0.004)/2 - gap
    d1 = rbox((dw, dh, 0.019), 0.004, c=(0, gap+dh/2, -gap/2))
    d2 = rbox((dw, dh, 0.019), 0.004, c=(0, 2*gap+dh+dh/2, -gap/2))
    pull1 = rbox((0.012, dw*0.4, 0.012), 0.004, c=(0, gap+dh*0.85, 0.023)); pull2 = rbox((0.012, dw*0.4, 0.012), 0.004, c=(0, 2*gap+dh+dh*0.85, 0.023))
    return [('carcass', body, LACQUER_DARK), ('doors', cat(d1, d2), finish), ('handles', cat(pull1, pull2), handle)]

# ─── sink ─────────────────────────────────────────────────────────────────────
def sink_undermount_single(finish=SS_BRUSHED):
    W, D, dh = 0.46, 0.38, 0.19
    # Open-top basin (no cap at y=1.0)
    pr = prof_hq([(0,0),(0.48,0),(0.50,0.015),(0.50,0.96),(0.52,1.0)], 4)
    bowl = lathe_hq(pr, seg=72).sc(W/2, dh, D/2).t(0, -dh, 0)
    # 4-piece perimeter rim leaving the bowl opening visible
    rw = 0.024
    rim = cat(
        rbox((W+2*rw, 0.010, rw), 0.003, c=(0, 0.005, -D/2-rw/2)),
        rbox((W+2*rw, 0.010, rw), 0.003, c=(0, 0.005,  D/2+rw/2)),
        rbox((rw, 0.010, D), 0.003, c=(-W/2-rw/2, 0.005, 0)),
        rbox((rw, 0.010, D), 0.003, c=( W/2+rw/2, 0.005, 0)),
    )
    drain= cyl(0.040, 0.008, c=(0, -dh+0.005, 0), sec=48)
    drain_cover = cat(*[rbox((0.032, 0.004, 0.004), 0.001, c=(0, -dh+0.010, (j-1)*0.009)) for j in range(3)])
    return [('basin', bowl, finish), ('rim', rim, finish), ('drain', drain, SS_MIRROR), ('drain_cover', drain_cover, SS_MIRROR)]

def sink_undermount_double(finish=SS_BRUSHED):
    W, D, dh = 0.44, 0.38, 0.19
    def make_bowl(ox):
        pr = prof_hq([(0,0),(0.48,0),(0.50,0.015),(0.50,0.96),(0.52,1.0)], 4)
        bowl = lathe_hq(pr, seg=72).sc(W/2, dh, D/2).t(ox, -dh, 0)
        drain = cyl(0.038, 0.008, c=(ox, -dh+0.005, 0), sec=48)
        cover = cat(*[rbox((0.030, 0.004, 0.004), 0.001, c=(ox, -dh+0.010, (j-1)*0.009)) for j in range(3)])
        return bowl, drain, cover
    b1, d1, c1 = make_bowl(-0.25)
    b2, d2, c2 = make_bowl( 0.25)
    rw = 0.024; tot_w = 0.94
    divider = rbox((0.032, 0.19, D), 0.004, c=(0, -0.095, 0))
    rim = cat(
        rbox((tot_w+2*rw, 0.010, rw), 0.003, c=(0, 0.005, -D/2-rw/2)),
        rbox((tot_w+2*rw, 0.010, rw), 0.003, c=(0, 0.005,  D/2+rw/2)),
        rbox((rw, 0.010, D), 0.003, c=(-tot_w/2-rw/2, 0.005, 0)),
        rbox((rw, 0.010, D), 0.003, c=( tot_w/2+rw/2, 0.005, 0)),
    )
    return [('basin_l', b1, finish), ('basin_r', b2, finish), ('divider', divider, finish),
            ('rim', rim, finish), ('drains', cat(d1, d2), SS_MIRROR), ('drain_covers', cat(c1, c2), SS_MIRROR)]

def kitchen_tap(finish=BRUSHED_STEEL):
    base = cyl(0.038, 0.014, c=(0,0.007,0), sec=48)
    path = chaikin([(0,0.012,0),(0,0.22,0),(0,0.24,0.02),(0,0.24,0.14),(0,0.22,0.165)], 4)
    spout = tube(path, 0.014, sec=24)
    aerator = cyl(0.016, 0.022, c=(0, 0.218, 0.165), sec=24)
    lever = cat(cyl(0.022, 0.012, c=(0,0.16,0), sec=24), rbox((0.0085, 0.085, 0.0085), 0.003, c=(0.0, 0.205, 0.0)))
    return [('base', base, finish), ('spout', spout, finish), ('aerator', aerator, SS_MIRROR), ('lever', lever, finish)]

def tap_pullout(finish=BRUSHED_STEEL):
    base = cyl(0.036, 0.014, c=(0,0.007,0), sec=48)
    path = chaikin([(0,0.012,0),(0,0.28,0),(0,0.30,0.012),(0,0.30,0.18),(0,0.27,0.21)], 4)
    spout = tube(path, 0.015, sec=24)
    head_pr = prof_hq([(0,0),(0.028,0),(0.032,0.004),(0.028,0.055),(0.014,0.062),(0,0.062)], 3)
    head = lathe_hq(head_pr, seg=36).t(0, 0.248, 0.21)
    btn = rbox((0.012, 0.030, 0.008), 0.003, c=(0, 0.265, 0.218))
    return [('base', base, finish), ('spout', spout, finish), ('head', head, finish), ('button', btn, SS_MIRROR)]

# ─── hob ──────────────────────────────────────────────────────────────────────
def hob_induction(w=0.60, d=0.52, finish=mat('hob_glass_black',(16,16,20),0.4,0.08,clearcoat=0.8)):
    body = rbox((w, 0.058, d), 0.006, n=4)
    glass = rbox((w-0.012, 0.004, d-0.012), 0.003, c=(0, 0.031, 0))
    ring_r = [0.105, 0.085, 0.085, 0.105]; positions = [(-0.14,-0.11),(0.14,-0.11),(-0.14,0.11),(0.14,0.11)]
    zones = []
    for (x,z), r in zip(positions, ring_r):
        ring = lathe_hq(prof_hq([(r-0.003,0),(r,0),(r,0.0025),(r-0.003,0.0025)], 2), seg=72).t(x, 0.0325, z)
        zones.append(ring)
    indicator = rbox((0.062, 0.002, 0.018), 0.001, c=(0.06, 0.0335, d/2-0.045))
    knob_base = rbox((0.14, 0.002, 0.016), 0.001, c=(-0.06, 0.0335, d/2-0.045))
    return [('body', body, finish), ('glass_top', glass, finish), ('zone_rings', cat(*zones), LED_COOL), ('indicators', cat(indicator,knob_base), LED_COOL)]

def hob_gas(w=0.60, finish=SS_BRUSHED):
    body = rbox((w, 0.062, 0.52), 0.006, n=4)
    top = rbox((w-0.012, 0.004, 0.508), 0.002, c=(0, 0.033, 0))
    burner_pos = [(-0.14,-0.11),(0.14,-0.11),(-0.14,0.10),(0.14,0.10)]
    burner_sz  = [(0.058,4),(0.046,4),(0.046,3),(0.036,3)]
    burners = []; caps = []
    for (x,z),(r,n) in zip(burner_pos, burner_sz):
        pr_b = prof_hq([(0,0),(r,0),(r+0.006,0.006),(r+0.006,0.014),(r,0.016),(0,0.016)],3)
        b = lathe_hq(pr_b, seg=48).t(x, 0.035, z)
        cap_pr = prof_hq([(0,0),(r*0.85,0),(r*0.85+0.003,0.004),(0,0.008)],3)
        cap = lathe_hq(cap_pr, seg=48).t(x, 0.051, z)
        burners.append(b); caps.append(cap)
    knobs = cat(*[cyl(0.018, 0.022, axis='y', c=(-w/2+0.09+i*0.14, 0.044, 0.215), sec=28) for i in range(4)])
    grate_x = cat(*[rbox((w-0.06, 0.012, 0.010), 0.002, c=(0, 0.048, z)) for z in (-0.19, -0.03, 0.03, 0.17)])
    grate_z = cat(*[rbox((0.010, 0.012, 0.40), 0.002, c=(x, 0.048, -0.01)) for x in (-0.23, -0.05, 0.05, 0.23)])
    grate_bars = cat(grate_x, grate_z)
    return [('body', body, SS_BRUSHED), ('top_panel', top, mat('enamelled_black',(14,14,16),0,0.5)),
            ('burners', cat(*burners), mat('cast_iron',(44,44,46),0.4,0.72)), ('burner_caps', cat(*caps), mat('cast_iron_light',(62,62,64),0.3,0.6)),
            ('knobs', knobs, mat('knob_plastic',(38,38,42),0.1,0.65)), ('grates', grate_bars, mat('cast_iron_dark',(32,32,34),0.5,0.75))]

# ─── chimney hood ─────────────────────────────────────────────────────────────
def chimney_hood(w=0.60, finish=SS_BRUSHED):
    d = 0.46
    # Sleek architectural T-canopy + vertical duct, back at z = -d/2
    fascia = rbox((w, 0.055, d), 0.004, c=(0, 0.0275, 0))
    plenum = rbox((w*0.58, 0.14, d*0.72), 0.004, c=(0, 0.055+0.07, -d*0.14))
    chimney_lo = rbox((w*0.42, 0.36, 0.24), 0.003, c=(0, 0.195+0.18, -d/2+0.12))
    chimney_hi = rbox((w*0.38, 0.40, 0.21), 0.003, c=(0, 0.555+0.20, -d/2+0.105))
    mesh_grille = rbox((w-0.08, 0.006, d-0.12), 0.001, c=(0, 0.003, 0))
    lights = rbox((w*0.62, 0.005, 0.036), 0.001, c=(0, 0.003, -d/2+0.04))
    buttons = cat(*[rbox((0.024, 0.016, 0.006), 0.002, c=(-0.06+i*0.040, 0.028, d/2+0.002)) for i in range(4)])
    return [('canopy', cat(fascia, plenum), finish), ('chimney', cat(chimney_lo, chimney_hi), finish),
            ('grille', mesh_grille, mat('mesh_black',(36,36,40),0.5,0.6)), ('task_light', lights, LED_COOL), ('controls', buttons, mat('btn_dark',(28,28,32),0.3,0.65))]

# ─── fridge ───────────────────────────────────────────────────────────────────
def fridge_freezer(finish=SS_BRUSHED):
    W,D,H = 0.60, 0.65, 2.00
    body = rbox((W, H, D), 0.012, n=4, c=(0, H/2, 0))
    gap = 0.005
    # freezer door (bottom 30%)
    zh = H*0.30 - gap; zd = rbox((W-gap, zh, 0.032), 0.008, c=(0, zh/2, D/2+0.016))
    # fridge door (top 70%)
    fh = H*0.70 - gap; fd = rbox((W-gap, fh, 0.032), 0.008, c=(0, H*0.30+fh/2, D/2+0.016))
    hbar_f = rbox((0.014, fh*0.55, 0.014), 0.004, c=(W/2-0.035, H*0.30+fh/2, D/2+0.040))
    hbar_z = rbox((0.014, zh*0.50, 0.014), 0.004, c=(W/2-0.035, zh/2, D/2+0.040))
    logo = rbox((0.065, 0.014, 0.003), 0.001, c=(0, H-0.09, D/2+0.033))
    hinge_top = cyl(0.009, 0.014, c=(W/2-0.045, H-0.012, D/2+0.015), sec=16)
    hinge_mid = cyl(0.009, 0.014, c=(W/2-0.045, H*0.30, D/2+0.015), sec=16)
    return [('body', body, finish), ('door_fridge', fd, finish), ('door_freezer', zd, finish),
            ('handles', cat(hbar_f, hbar_z), CHROME), ('logo', logo, SS_MIRROR), ('hinges', cat(hinge_top, hinge_mid), CHROME)]

# ─── oven ─────────────────────────────────────────────────────────────────────
def oven_builtin(finish=SS_BRUSHED):
    W, H, D = 0.595, 0.595, 0.55
    gap = 0.004; th = 0.020
    body = rbox((W, H, D), 0.006, n=4, c=(0, H/2, 0))
    door = rbox((W-gap, H*0.78-gap, th), 0.006, c=(0, (H*0.78-gap)/2+0.004, D/2+th/2))
    glass1 = rbox((W-0.07, H*0.52, 0.006), 0.003, c=(0, H*0.38, D/2+th+0.002))
    hbar = rbox((W-0.09, 0.016, 0.016), 0.005, c=(0, H*0.78-0.045, D/2+th+0.014))
    top_panel = rbox((W-gap, H*0.19, th), 0.004, c=(0, H-H*0.095, D/2+th/2))
    knobs = cat(*[cyl(0.022, 0.034, axis='z', c=(-W/2+0.07+i*0.075, H*0.905, D/2+0.025), sec=28) for i in range(2)])
    display = rbox((0.14, 0.038, 0.004), 0.002, c=(W*0.12, H*0.905, D/2+th+0.003))
    return [('body', body, mat('oven_body',(28,28,30),0.4,0.72)), ('door_glass', door, mat('oven_glass_dark',(18,18,20),0.3,0.08,clearcoat=0.8)),
            ('inner_glass', glass1, mat('tempered_glass',(160,180,185),0,0.04,alpha=0.5,transmission=0.7)),
            ('handle', hbar, finish), ('top_panel', top_panel, finish), ('knobs', knobs, finish), ('display', display, LED_COOL)]

# ─── dishwasher ───────────────────────────────────────────────────────────────
def dishwasher(finish=SS_BRUSHED):
    W, H, D = 0.60, 0.82, 0.60
    body = rbox((W, H, D), 0.006, n=4, c=(0, H/2, 0))
    door = rbox((W-0.004, H*0.84-0.004, 0.022), 0.006, c=(0, (H*0.84)/2, D/2+0.011))
    hbar = rbox((W-0.09, 0.015, 0.015), 0.005, c=(0, H*0.84-0.038, D/2+0.025))
    ctrl = rbox((W-0.004, H*0.15, 0.022), 0.004, c=(0, H-H*0.075, D/2+0.011))
    leds = cat(*[cyl(0.004, 0.003, axis='z', c=(-0.06+i*0.025, H-H*0.075, D/2+0.023), sec=12) for i in range(6)])
    return [('body', body, mat('dw_body',(28,28,30),0.4,0.72)), ('door', door, finish), ('handle', hbar, finish),
            ('controls', ctrl, mat('dw_ctrl',(22,22,24),0.2,0.5)), ('leds', leds, LED_COOL)]
