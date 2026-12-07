import numpy as np
from core import *
from hq import *

def _leg_taper(r_top, r_bot, h, x=0, z=0, sec=20):
    pr = prof_hq([(r_bot,0),(r_top,0),(r_top,h*0.05),(r_top*0.96,h*0.5),(r_bot*1.05,h*0.9),(r_bot,h)], 3)
    return lathe_hq(pr, seg=sec).t(x, 0, z)

def _sofa_legs(W, D, leg_h=0.08, finish=BRUSHED_STEEL):
    px, pz = W/2-0.08, D/2-0.08
    return cat(*[_leg_taper(0.025, 0.018, leg_h, x, z) for x,z in ((-px,-pz),(px,-pz),(-px,pz),(px,pz))])

def _throw_pillow(w=0.40, h=0.38, thick=0.14):
    """Plush diagonal-tucked accent pillow."""
    return cushion(w, thick, h, puff=0.040, segs=14, round_r=0.035, crown_sides=0.016, pinch=0.008)

# ─── sofa ─────────────────────────────────────────────────────────────────────
def sofa_3seater(fabric=FABRIC_GREY, leg=BRUSHED_STEEL):
    W, D, H = 2.24, 0.94, 0.86; leg_h = 0.12; seat_h = 0.30
    arm_w = 0.15; inner_w = W - 2*arm_w
    # recessed upholstered plinth base
    frame = rbox((inner_w + 0.04, seat_h - leg_h, D - 0.04), 0.022, n=5, c=(0, leg_h + (seat_h - leg_h)/2, -0.01))
    legs = _sofa_legs(W - 0.04, D - 0.04, leg_h, leg)
    # three plush seat cushions
    cush_w = (inner_w - 0.018)/3; cush_h = 0.16; cush_d = D - 0.20
    cush_parts = []
    for i in range(3):
        cx = -inner_w/2 + 0.009 + cush_w/2 + i*cush_w
        c = cushion(cush_w - 0.010, cush_d, cush_h, puff=0.052, segs=18, round_r=0.034, crown_sides=0.014, pinch=0.008)
        c = G(c.V + [cx, seat_h + cush_h/2 - 0.012, 0.09], c.F)
        cush_parts.append((f'seat_cush_{i}', c, fabric))
    # reclined back cushions (3) tilted -12 deg
    bk_h = 0.44; bk_d = 0.18
    bk_parts = []
    for i in range(3):
        cx = -inner_w/2 + 0.009 + cush_w/2 + i*cush_w
        bk = cushion(cush_w - 0.014, bk_d, bk_h, puff=0.048, segs=16, round_r=0.032, crown_sides=0.012, pinch=0.007)
        bk = bk.rot([1, 0, 0], -12)
        bk = G(bk.V + [cx, seat_h + cush_h + bk_h/2 - 0.055, -D/2 + 0.19 + bk_d/2], bk.F)
        bk_parts.append((f'back_cush_{i}', bk, fabric))
    # softly contoured track arms
    arm_h = H - leg_h - 0.16
    arm_l = cushion(arm_w, D - 0.02, arm_h, puff=0.024, segs=14, round_r=0.038, crown_sides=0.012, pinch=0.004)
    arm_l = G(arm_l.V + [-W/2 + arm_w/2, leg_h + arm_h/2, 0], arm_l.F)
    arm_r = cushion(arm_w, D - 0.02, arm_h, puff=0.024, segs=14, round_r=0.038, crown_sides=0.012, pinch=0.004)
    arm_r = G(arm_r.V + [ W/2 - arm_w/2, leg_h + arm_h/2, 0], arm_r.F)
    # sculpted back structure
    back = cushion(inner_w + 0.04, 0.16, H - leg_h - 0.02, puff=0.016, segs=14, round_r=0.032, crown_sides=0.008, pinch=0.0)
    back = G(back.V + [0, leg_h + (H - leg_h)/2, -D/2 + 0.08], back.F)
    # 2 accent throw pillows
    p_mat = FABRIC_CREAM if fabric is not FABRIC_CREAM else FABRIC_SAGE
    pil_l = _throw_pillow(0.38, 0.36, 0.13).rot([0, 1, 0], 26).rot([1, 0, 0], -16).t(-inner_w/2 + 0.22, seat_h + cush_h + 0.15, -D/2 + 0.34)
    pil_r = _throw_pillow(0.38, 0.36, 0.13).rot([0, 1, 0], -26).rot([1, 0, 0], -16).t( inner_w/2 - 0.22, seat_h + cush_h + 0.15, -D/2 + 0.34)
    return ([('frame', frame, fabric), ('back_frame', back, fabric), ('arm_left', arm_l, fabric), ('arm_right', arm_r, fabric),
             ('legs', legs, leg), ('pillow_l', pil_l, p_mat), ('pillow_r', pil_r, p_mat)]
            + cush_parts + bk_parts)

def sofa_2seater(fabric=FABRIC_CHARCOAL, leg=BRUSHED_STEEL):
    W, D, H = 1.62, 0.92, 0.84; leg_h=0.11; seat_h=0.29
    arm_w = 0.14; inner_w = W - 2*arm_w
    frame = rbox((inner_w + 0.04, seat_h - leg_h, D - 0.04), 0.022, n=5, c=(0, leg_h + (seat_h - leg_h)/2, -0.01))
    legs = _sofa_legs(W - 0.04, D - 0.04, leg_h, leg)
    cush_w = (inner_w - 0.016)/2; cush_h = 0.16; cush_d = D - 0.20
    bk_h = 0.42; bk_d = 0.18
    cush_parts = []
    for i in range(2):
        cx = -inner_w/2 + 0.008 + cush_w/2 + i*cush_w
        c = cushion(cush_w - 0.010, cush_d, cush_h, puff=0.052, segs=18, round_r=0.034, crown_sides=0.014, pinch=0.008)
        c = G(c.V + [cx, seat_h + cush_h/2 - 0.012, 0.09], c.F)
        bk = cushion(cush_w - 0.014, bk_d, bk_h, puff=0.046, segs=16, round_r=0.032, crown_sides=0.012, pinch=0.007)
        bk = bk.rot([1, 0, 0], -12)
        bk = G(bk.V + [cx, seat_h + cush_h + bk_h/2 - 0.055, -D/2 + 0.19 + bk_d/2], bk.F)
        cush_parts += [(f'seat_{i}', c, fabric), (f'back_{i}', bk, fabric)]
    arm_h = H - leg_h - 0.16
    arm_l = cushion(arm_w, D - 0.02, arm_h, puff=0.024, segs=14, round_r=0.038, crown_sides=0.012, pinch=0.004)
    arm_l = G(arm_l.V + [-W/2 + arm_w/2, leg_h + arm_h/2, 0], arm_l.F)
    arm_r = cushion(arm_w, D - 0.02, arm_h, puff=0.024, segs=14, round_r=0.038, crown_sides=0.012, pinch=0.004)
    arm_r = G(arm_r.V + [ W/2 - arm_w/2, leg_h + arm_h/2, 0], arm_r.F)
    back = cushion(inner_w + 0.04, 0.16, H - leg_h - 0.02, puff=0.016, segs=14, round_r=0.032, crown_sides=0.008, pinch=0.0)
    back = G(back.V + [0, leg_h + (H - leg_h)/2, -D/2 + 0.08], back.F)
    p_mat = FABRIC_CREAM if fabric is not FABRIC_CREAM else FABRIC_SAGE
    pil = _throw_pillow(0.36, 0.34, 0.12).rot([0, 1, 0], 24).rot([1, 0, 0], -16).t(-inner_w/2 + 0.21, seat_h + cush_h + 0.14, -D/2 + 0.34)
    return [('frame', frame, fabric), ('back', back, fabric), ('arm_l', arm_l, fabric), ('arm_r', arm_r, fabric),
            ('legs', legs, leg), ('pillow', pil, p_mat)] + cush_parts

def armchair(fabric=VELVET_TEAL, leg=SATIN_GOLD):
    W, D, H = 0.88, 0.86, 0.86; leg_h=0.15; seat_h=0.31
    arm_w = 0.12; inner_w = W - 2*arm_w
    frame = rbox((inner_w + 0.03, seat_h - leg_h, D - 0.04), 0.022, n=5, c=(0, leg_h + (seat_h - leg_h)/2, -0.01))
    legs = cat(*[_leg_taper(0.022, 0.015, leg_h, x, z) for x,z in ((-W/2+0.09,-D/2+0.09),(W/2-0.09,-D/2+0.09),(-W/2+0.09,D/2-0.09),(W/2-0.09,D/2-0.09))])
    cush_h = 0.16; cush_d = D - 0.18
    seat = cushion(inner_w - 0.012, cush_d, cush_h, puff=0.055, segs=18, round_r=0.035, crown_sides=0.015, pinch=0.008)
    seat = G(seat.V + [0, seat_h + cush_h/2 - 0.012, 0.08], seat.F)
    bk_h = H - seat_h - cush_h + 0.04
    back = cushion(inner_w - 0.014, 0.18, bk_h, puff=0.050, segs=16, round_r=0.034, crown_sides=0.014, pinch=0.007)
    back = back.rot([1, 0, 0], -14)
    back = G(back.V + [0, seat_h + cush_h + bk_h/2 - 0.055, -D/2 + 0.17 + 0.09], back.F)
    arm_h = H - leg_h - 0.16
    arm_l = cushion(arm_w, D*0.90, arm_h, puff=0.024, segs=14, round_r=0.038, crown_sides=0.012, pinch=0.004)
    arm_l = G(arm_l.V + [-W/2 + arm_w/2, leg_h + arm_h/2, 0.02], arm_l.F)
    arm_r = cushion(arm_w, D*0.90, arm_h, puff=0.024, segs=14, round_r=0.038, crown_sides=0.012, pinch=0.004)
    arm_r = G(arm_r.V + [ W/2 - arm_w/2, leg_h + arm_h/2, 0.02], arm_r.F)
    bk_struct = cushion(inner_w + 0.03, 0.15, H - leg_h - 0.02, puff=0.016, segs=14, round_r=0.032, crown_sides=0.008, pinch=0.0)
    bk_struct = G(bk_struct.V + [0, leg_h + (H - leg_h)/2, -D/2 + 0.075], bk_struct.F)
    return [('frame', frame, fabric), ('back_struct', bk_struct, fabric), ('seat', seat, fabric), ('back', back, fabric),
            ('arm_l', arm_l, fabric), ('arm_r', arm_r, fabric), ('legs', legs, leg)]

# ─── coffee table ─────────────────────────────────────────────────────────────
def coffee_table_rect(finish=LIGHT_OAK, leg=BRUSHED_STEEL):
    W, D, H = 1.20, 0.65, 0.40
    top = rbox((W, 0.030, D), 0.008, n=4, c=(0, H-0.015, 0))
    shelf = rbox((W-0.08, 0.018, D-0.08), 0.006, n=4, c=(0, H*0.33, 0))
    legs = cat(*[rbox((0.038, H-0.030, 0.038), 0.006, c=(x, (H-0.030)/2, z)) for x,z in ((-W/2+0.055,-D/2+0.055),(W/2-0.055,-D/2+0.055),(-W/2+0.055,D/2-0.055),(W/2-0.055,D/2-0.055))])
    return [('top', top, finish), ('shelf', shelf, finish), ('legs', legs, leg)]

def coffee_table_round(finish=CALACATTA, leg=POWDER_BLACK):
    pr_top = prof_hq([(0,0),(0.58,0),(0.60,0.012),(0.60,0.040),(0.58,0.052),(0,0.052)], 4)
    top = lathe_hq(pr_top, seg=96).t(0, 0.36, 0)
    pr_base = prof_hq([(0,0),(0.045,0),(0.055,0.008),(0.040,0.11),(0.025,0.21),(0.015,0.30),(0.045,0.33),(0.065,0.342),(0.065,0.358),(0.045,0.36),(0,0.36)], 4)
    base = lathe_hq(pr_base, seg=72)
    return [('top', top, finish), ('base', base, leg)]

# ─── TV unit ──────────────────────────────────────────────────────────────────
def tv_unit(finish=WENGE, handle=BRUSHED_STEEL):
    W, D, H = 1.80, 0.42, 0.52; th=0.018; gap=0.004; leg_h=0.08
    body_h = H - leg_h
    carcass = cat(rbox((th, body_h, D), 0.004, c=(-W/2+th/2, leg_h+body_h/2, -D/2)),
                  rbox((th, body_h, D), 0.004, c=(W/2-th/2, leg_h+body_h/2, -D/2)),
                  rbox((W, th, D), 0.004, c=(0, leg_h+body_h-th/2, -D/2)),
                  rbox((W, th, D*0.9), 0.004, c=(0, leg_h+th/2, -D*0.9/2)),
                  rbox((W-2*th, th, D*0.75), 0.003, c=(0, leg_h+body_h/2, -D*0.75/2)))
    top = rbox((W+0.012, 0.022, D+0.012), 0.006, n=4, c=(0, H+0.011, -D/2))
    # 2 doors + open centre niche
    door_w = (W-2*th-0.14)/2 - gap; door_h = body_h-2*th-gap*2
    dl = rbox((door_w, door_h, 0.020), 0.005, c=(-W/4, leg_h+th+gap+door_h/2, -gap/2))
    dr = rbox((door_w, door_h, 0.020), 0.005, c=(W/4, leg_h+th+gap+door_h/2, -gap/2))
    pl = rbox((0.010, door_h*0.42, 0.010), 0.003, c=(-W/4+door_w/2-0.025, leg_h+th+door_h/2, 0.018))
    pr = rbox((0.010, door_h*0.42, 0.010), 0.003, c=(W/4-door_w/2+0.025, leg_h+th+door_h/2, 0.018))
    feet = cat(*[rbox((0.036, leg_h, 0.036), 0.006, c=(x, leg_h/2, z-D/2)) for x,z in ((-W/2+0.08,-D/2+0.08),(W/2-0.08,-D/2+0.08),(-W/2+0.08,D/2-0.08),(W/2-0.08,D/2-0.08))])
    return [('carcass', carcass, mat('tv_body',(38,34,30),0,0.58)), ('top_slab', top, finish), ('door_l', dl, finish), ('door_r', dr, finish),
            ('pulls', cat(pl, pr), handle), ('feet', feet, GUNMETAL)]

# ─── shelving unit ────────────────────────────────────────────────────────────
def shelving_unit(finish=LIGHT_OAK, metal=GUNMETAL):
    W, D, H = 0.80, 0.30, 1.80; th=0.022; gap=0.004
    # uprights (open frame style)
    ups = cat(rbox((0.030, H, 0.030), 0.004, c=(-W/2+0.015, H/2, -D+0.015)),
              rbox((0.030, H, 0.030), 0.004, c=(W/2-0.015, H/2, -D+0.015)),
              rbox((0.030, H, 0.030), 0.004, c=(-W/2+0.015, H/2, -0.015)),
              rbox((0.030, H, 0.030), 0.004, c=(W/2-0.015, H/2, -0.015)))
    shelves = cat(*[rbox((W-0.03, th, D-0.03), 0.005, c=(0, 0.08+i*(H-0.08)/4, -D/2)) for i in range(5)])
    # diagonal braces at back
    # skip for clean look
    return [('uprights', ups, metal), ('shelves', shelves, finish)]
