import numpy as np
from core import *
from hq import *

def _leg(r, h, x, z, finish=BRUSHED_STEEL):
    return cyl(r, h, c=(x, h/2, z), sec=20)

def _legs_rect(W, D, r, h, inset, finish=BRUSHED_STEEL, zc=0):
    px, pz = W/2-inset, D/2-inset
    return cat(*[_leg(r, h, x, z + zc) for x,z in ((-px,-pz),( px,-pz),(-px, pz),(px,pz))])

# ─── bed ──────────────────────────────────────────────────────────────────────
def bed_upholstered(W=1.80, D=2.10, fabric=FABRIC_GREY, leg=BRUSHED_STEEL):
    """King/queen/single: W=1.80 king, 1.50 queen, 0.90 single. D always 2.10."""
    FH = 1.1  # headboard height
    leg_h = 0.12; th_base = 0.28
    # base platform
    base = rbox((W, th_base, D), 0.014, n=5, c=(0, th_base/2+leg_h, 0))
    legs = _legs_rect(W, D, 0.028, leg_h, 0.08, leg)
    # headboard: upholstered panel with button tufting
    hb_h = FH - 0.04
    hb = cushion(W-0.02, 0.14, hb_h, puff=0.038)
    hb = G(hb.V + np.array([0, leg_h+th_base+hb_h/2, -D/2+0.055+0.07]), hb.F)
    buttons = tuft_buttons(W*0.72, FH*0.65, 3, int(W*4.5), -D/2+0.192, 0.009)
    buttons = G(buttons.V + np.array([0, leg_h+th_base+0.12, 0]), buttons.F)
    hb_frame = rbox((W, FH, 0.055), 0.014, n=5, c=(0, leg_h+th_base+FH/2, -D/2+0.028))
    # mattress
    matt = rbox((W-0.04, 0.26, D-0.06), 0.016, n=5, c=(0, leg_h+th_base+0.13, 0.03))
    matt_m = mat('mattress_white', (248,245,240), 0, 0.86)
    # pillow (2 for double, 1 for single)
    n_pil = 2 if W >= 1.4 else 1
    pillows = []
    for i in range(n_pil):
        ox = (i - (n_pil-1)/2) * (W/n_pil - 0.02)
        p = cushion(W/n_pil - 0.08, 0.46, 0.11, puff=0.042)
        p = G(p.V + np.array([ox, leg_h+th_base+0.26+0.055, -D/2+0.44]), p.F)
        pillows.append(('pillow_'+str(i), p, mat('pillow_white',(250,248,244),0,0.82)))
    # duvet
    duvet = rbox((W-0.04, 0.085, D*0.68), 0.028, n=6, c=(0, leg_h+th_base+0.26+0.042, D/2*0.3))
    duvet_m = mat('duvet_white',(248,246,242),0,0.84)
    return ([('platform', base, fabric), ('headboard_pad', hb, fabric), ('hb_buttons', buttons, mat('btn_dark',(38,36,34),0.6,0.5)),
             ('headboard_frame', hb_frame, leg), ('legs', legs, leg), ('mattress', matt, matt_m), ('duvet', duvet, duvet_m)]
            + pillows)

# ─── bedside table ─────────────────────────────────────────────────────────────
def bedside_table(W=0.50, D=0.42, H=0.55, finish=LIGHT_OAK, handle=BRUSHED_STEEL):
    th=0.018; leg_h=0.14
    top = rbox((W, 0.030, D), 0.008, n=4, c=(0, H-0.015, -D/2+0.012))
    shell = cat(rbox((th, H-leg_h-0.030, D), 0.004, c=(-W/2+th/2, leg_h+(H-leg_h-0.030)/2, -D/2+0.012)),
                rbox((th, H-leg_h-0.030, D), 0.004, c=(W/2-th/2, leg_h+(H-leg_h-0.030)/2, -D/2+0.012)),
                rbox((W-2*th, th, D), 0.004, c=(0, leg_h+th/2, -D/2+0.012)),
                rbox((W-2*th, th, D*0.7), 0.004, c=(0, H-0.030-th/2, -D/2*0.7/D*D+0.012)))
    door_h = H-leg_h-0.030-th*2-0.006
    door = rbox((W-2*th-0.004, door_h, 0.019), 0.004, c=(0, leg_h+th+0.003+door_h/2, 0.009))
    pull = rbox((0.010, door_h*0.4, 0.010), 0.003, c=(W/2-th-0.024, leg_h+th+door_h/2, 0.024))
    legs = _legs_rect(W, D, 0.018, leg_h, 0.045, finish, zc=-D/2+0.012)
    lamp_base = cyl(0.08, 0.016, c=(0, H, 0), sec=48)
    return [('top', top, finish), ('shell', shell, mat('carcass_light',(205,195,180),0,0.55)),
            ('door', door, finish), ('pull', pull, handle), ('legs', legs, finish)]

# ─── wardrobe sliding 2-door ───────────────────────────────────────────────────
def wardrobe_sliding(W=1.80, H=2.20, D=0.60, finish=LACQUER_WHITE, handle=BRUSHED_STEEL):
    th=0.018; gap=0.004
    carcass = cat(rbox((th, H, D), 0.004, c=(-W/2+th/2, H/2, -D/2)),
                  rbox((th, H, D), 0.004, c=(W/2-th/2, H/2, -D/2)),
                  rbox((W, th, D), 0.004, c=(0, H-th/2, -D/2)),
                  rbox((W, th, D), 0.004, c=(0, th/2, -D/2)),
                  rbox((W-2*th, th, D*0.55), 0.003, c=(0, H/2, -D*0.55/2)))
    # two overlapping sliding panels
    pw = W/2+0.02; ph = H-0.030
    panel_l = rbox((pw, ph, 0.022), 0.005, c=(-W/4+0.01, 0.015+ph/2, -0.011))
    panel_r = rbox((pw, ph, 0.022), 0.005, c=(W/4-0.01, 0.015+ph/2, -0.033))
    track_top = rbox((W+0.02, 0.016, 0.055), 0.003, c=(0, H-0.008, -0.012))
    track_bot = rbox((W+0.02, 0.009, 0.045), 0.002, c=(0, 0.004, -0.006))
    hbar_l = rbox((0.012, ph*0.42, 0.012), 0.004, c=(-pw/2+0.055, 0.015+ph/2, 0.004))
    hbar_r = rbox((0.012, ph*0.42, 0.012), 0.004, c=(pw/2-0.055, 0.015+ph/2, -0.019))
    mir = rbox((pw-0.03, ph-0.03, 0.005), 0.002, c=(W/4-0.01, 0.015+ph/2, -0.019))
    return [('carcass', carcass, mat('wardrobe_body',(232,228,220),0,0.6)),
            ('panel_left', panel_l, finish), ('panel_right', panel_r, finish),
            ('tracks', cat(track_top, track_bot), BRUSHED_STEEL),
            ('handles', cat(hbar_l, hbar_r), handle), ('mirror', mir, MIRROR)]

# ─── chest of drawers ─────────────────────────────────────────────────────────
def chest_of_drawers(W=0.90, H=0.95, D=0.45, finish=LIGHT_OAK, handle=BRUSHED_STEEL):
    th=0.018; leg_h=0.10; gap=0.005; n_drawers=4
    carcass = cat(rbox((th, H-leg_h, D), 0.004, c=(-W/2+th/2, leg_h+(H-leg_h)/2, -D/2)),
                  rbox((th, H-leg_h, D), 0.004, c=(W/2-th/2, leg_h+(H-leg_h)/2, -D/2)),
                  rbox((W, th, D), 0.004, c=(0, H-th/2, -D/2)),
                  rbox((W, th, D*0.8), 0.004, c=(0, leg_h+th/2, -D*0.8/2)))
    top = rbox((W+0.012, 0.030, D+0.012), 0.008, n=4, c=(0, H+0.015, -D/2))
    dh = (H-leg_h-th*2-gap*(n_drawers+1))/n_drawers; parts = []
    for i in range(n_drawers):
        yb = leg_h+th+gap+i*(dh+gap)
        df = rbox((W-2*th-gap, dh-gap, 0.020), 0.005, c=(0, yb+dh/2, -gap/2))
        bar = rbox((W*0.38, 0.011, 0.011), 0.004, c=(0, yb+dh-0.025, 0.025))
        parts += [(f'drawer_{i}', df, finish), (f'handle_{i}', bar, handle)]
    legs = _legs_rect(W, D, 0.020, leg_h, 0.055, BRUSHED_STEEL, zc=-D/2)
    return [('carcass', carcass, mat('carcass_mid',(200,190,175),0,0.58)), ('top', top, finish), ('legs', legs, BRUSHED_STEEL)] + parts

# ─── floor lamp ───────────────────────────────────────────────────────────────
def floor_lamp(finish=mat('lamp_brass',(188,152,78),1.0,0.22)):
    base_pr = prof_hq([(0,0),(0.22,0),(0.23,0.008),(0.14,0.025),(0.09,0.055),(0,0.055)], 4)
    base = lathe_hq(base_pr, seg=72)
    shaft = tube([(0,0.055,0),(0,1.30,0)], 0.016, sec=24)
    arc_path = densify(np.array([(0,1.30,0),(0.08,1.42,0.12),(0.0,1.44,0.42)],float), 0.02)
    arm = tube(arc_path, 0.013, sec=20)
    shade_pr = prof_hq([(0.08,0.0),(0.22,0.0),(0.24,0.015),(0.24,0.22),(0.21,0.26),(0,0.26)], 4)
    shade = lathe_hq(shade_pr, seg=72).t(0, 1.44, 0.42)
    glow = cyl(0.07, 0.003, c=(0, 1.44+0.015, 0.42), sec=48)
    shade_m = mat('shade_cream',(232,218,185),0,0.75)
    return [('base', base, finish), ('shaft', shaft, finish), ('arm', arm, finish), ('shade', shade, shade_m), ('glow', glow, LED_WARM2)]

def dressing_table(finish=LIGHT_OAK, handle=BRUSHED_STEEL):
    W, D, H = 1.10, 0.45, 0.76
    top = rbox((W+0.012, 0.030, D+0.012), 0.008, n=4, c=(0, H+0.015, -D/2))
    th = 0.018; leg_h = 0.12; gap = 0.005
    side_cab = lambda x: cat(rbox((0.30, H-leg_h, D), 0.004, c=(x, leg_h+(H-leg_h)/2, -D/2)),
                              rbox((0.28, (H-leg_h)/2-0.030-gap, 0.019), 0.004, c=(x, leg_h+0.015+(H-leg_h)/4, -gap/2)),
                              rbox((0.28, (H-leg_h)/2-0.030-gap, 0.019), 0.004, c=(x, leg_h+0.015+(H-leg_h)*3/4, -gap/2)))
    cabs = cat(side_cab(-W/2+0.15), side_cab(W/2-0.15))
    apron = rbox((W-0.30*2-0.008, 0.11, D*0.85), 0.004, c=(0, H-0.055, -D*0.85/2))
    cabs = cat(cabs, apron)
    pull_lt = rbox((0.010, 0.080, 0.010), 0.003, c=(-W/2+0.15, leg_h+(H-leg_h)*0.75, 0.018))
    pull_lb = rbox((0.010, 0.080, 0.010), 0.003, c=(-W/2+0.15, leg_h+(H-leg_h)*0.25, 0.018))
    pull_rt = rbox((0.010, 0.080, 0.010), 0.003, c=(W/2-0.15, leg_h+(H-leg_h)*0.75, 0.018))
    pull_rb = rbox((0.010, 0.080, 0.010), 0.003, c=(W/2-0.15, leg_h+(H-leg_h)*0.25, 0.018))
    legs = _legs_rect(W, D, 0.020, leg_h, 0.07, BRUSHED_STEEL, zc=-D/2)
    # mirror
    mir_w, mir_h = 0.72, 0.68
    mir_frame = rbox((mir_w+0.04, mir_h+0.04, 0.025), 0.008, c=(0, H+0.030+mir_h/2, -D/2+0.013))
    mir_glass = rbox((mir_w, mir_h, 0.005), 0.002, c=(0, H+0.030+mir_h/2, -D/2+0.027))
    mir_support = cat(rbox((0.018, 0.22, 0.016), 0.004, c=(-mir_w*0.3, H+0.022, -D/2+0.008)),
                      rbox((0.018, 0.22, 0.016), 0.004, c=(mir_w*0.3, H+0.022, -D/2+0.008)))
    return [('top', top, finish), ('carcass', cabs, mat('carcass_light',( 212,202,186),0,0.58)),
            ('pulls', cat(pull_lt,pull_lb,pull_rt,pull_rb), handle), ('legs', legs, BRUSHED_STEEL),
            ('mirror_frame', mir_frame, finish), ('mirror_glass', mir_glass, MIRROR), ('mirror_support', mir_support, BRUSHED_STEEL)]
