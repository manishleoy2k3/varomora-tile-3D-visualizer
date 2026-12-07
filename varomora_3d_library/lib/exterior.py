"""Parking, Elevation and Balcony assets."""
import numpy as np
from core import *
from hq import *
from openings import ALU_BLACK, ALU_WHITE

# ═══════════════════════════════════════ PARKING ═════════════════════════════
def parking_bollard(finish=CONCRETE):
    pr = prof_hq([(0,0),(0.075,0),(0.080,0.008),(0.072,0.65),(0.065,0.70),(0.075,0.705),(0.08,0.715),(0.075,0.725),(0.065,0.73),(0,0.73)], 4)
    body = lathe_hq(pr, seg=48)
    stripe = lathe_hq(prof_hq([(0.071,0.30),(0.078,0.30),(0.078,0.345),(0.071,0.345),(0.071,0.30)], 2), seg=48)
    stripe2 = lathe_hq(prof_hq([(0.071,0.50),(0.078,0.50),(0.078,0.545),(0.071,0.545),(0.071,0.50)], 2), seg=48)
    return [('body', body, finish), ('stripes', cat(stripe, stripe2), mat('stripe_yellow',(220,185,0),0.1,0.65))]

def wheel_stop(finish=CONCRETE):
    W, H, D = 1.80, 0.11, 0.16
    base = rbox((W, H*0.65, D), 0.010, n=4, c=(0, H*0.325, 0))
    top  = rbox((W-0.02, H*0.50, D*0.72), 0.012, n=4, c=(0, H*0.70, 0))
    strs = cat(*[rbox((0.12, H*0.96, D*0.86), 0.004, c=(-0.55+i*0.55, H*0.48, 0)) for i in range(3)])
    return [('body', cat(base, top), finish), ('stripes', strs, mat('stripe_yellow',(225,185,15),0.1,0.55))]

def parking_wall_light(finish=GUNMETAL):
    back = rbox((0.11, 0.26, 0.055), 0.006, c=(0, 0.13, 0.027))
    hood = rbox((0.13, 0.055, 0.145), 0.006, c=(0, 0.26-0.0275, 0.0725))
    lens = rbox((0.09, 0.035, 0.12), 0.003, c=(0, 0.228, 0.085))
    glow = rbox((0.085, 0.030, 0.115), 0.002, c=(0, 0.228, 0.086))
    return [('body', cat(back,hood), finish), ('lens', lens, ACRYLIC_CLEAR), ('glow', glow, LED_COOL)]

def floor_drain_parking(finish=SS_BRUSHED):
    rim = lathe_hq(prof_hq([(0.11,0),(0.115,0),(0.115,0.012),(0.11,0.016),(0,0.016)],2), seg=64)
    grate = cat(*[rbox((0.19,0.006,0.008), 0.001, c=(0,0.014+0.001,0.015*(j-3))) for j in range(7)])
    return [('rim', rim, finish), ('grate', grate, finish)]

def _loft_closed_sections(sections):
    """Loft a list of closed 2D (x, y) loops along Z: sections = [(z, [(x,y), ...]), ...].
    All loops must have the same number of vertices K in consistent CCW order."""
    K = len(sections[0][1])
    V = []
    for z, loop in sections:
        for x, y in loop:
            V.append([x, y, z])
    F = []
    n = len(sections)
    for i in range(n - 1):
        b0 = i * K
        b1 = (i + 1) * K
        for j in range(K):
            j2 = (j + 1) % K
            F.append([b0 + j, b0 + j2, b1 + j2])
            F.append([b0 + j, b1 + j2, b1 + j])
    # Cap rear (i=0) and front (i=n-1)
    c_rear = np.mean([ [x, y, sections[0][0]] for x, y in sections[0][1] ], axis=0)
    c_front = np.mean([ [x, y, sections[-1][0]] for x, y in sections[-1][1] ], axis=0)
    idx_rear = len(V); V.append(c_rear.tolist())
    idx_front = len(V); V.append(c_front.tolist())
    for j in range(K):
        j2 = (j + 1) % K
        F.append([idx_rear, j2, j])
        b = (n - 1) * K
        F.append([idx_front, b + j, b + j2])
    V = np.array(V, float)
    F = np.array(F, np.int64)
    # Ensure outward-facing winding using signed volume
    v0, v1, v2 = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    vol6 = np.sum(np.cross(v0, v1) * v2)
    if vol6 < 0:
        F = F[:, ::-1]
    m = trimesh.Trimesh(V, F, process=False)
    return G(V, F, m.vertex_normals)


def car_sedan():
    """Realistic luxury dark-metallic sports sedan (+Z is front, Y-up, resting at y=0)."""
    # Lower body stations: (z, y_bot, y_belt, y_hood_top, w_bot, w_belt, w_hood)
    # Sculpted with proper fastback proportions, hood crease, and flared fenders
    stations = [
        (-2.28, 0.25, 0.78, 0.80, 0.68, 0.76, 0.66),  # rear bumper tip
        (-2.18, 0.20, 0.88, 0.90, 0.82, 0.89, 0.78),  # rear valence / trunk lip
        (-1.85, 0.19, 0.91, 0.93, 0.86, 0.92, 0.82),  # trunk deck
        (-1.45, 0.19, 0.92, 0.95, 0.88, 0.94, 0.84),  # rear haunch
        (-1.05, 0.17, 0.93, 0.94, 0.86, 0.92, 0.82),  # C-pillar base
        (-0.20, 0.17, 0.91, 0.92, 0.85, 0.91, 0.82),  # mid door
        ( 0.75, 0.17, 0.90, 0.91, 0.86, 0.92, 0.82),  # A-pillar base / cowl
        ( 1.25, 0.18, 0.85, 0.87, 0.87, 0.93, 0.82),  # front fender arch
        ( 1.78, 0.18, 0.76, 0.79, 0.84, 0.90, 0.78),  # sloped hood
        ( 2.16, 0.19, 0.62, 0.65, 0.74, 0.82, 0.68),  # front nose
        ( 2.30, 0.22, 0.44, 0.46, 0.58, 0.66, 0.52),  # front bumper tip
    ]

    zs = np.array([s[0] for s in stations])
    vals = np.array([s[1:] for s in stations])
    z_dense = np.linspace(zs[0], zs[-1], 44)
    v_dense = np.column_stack([np.interp(z_dense, zs, vals[:, k]) for k in range(vals.shape[1])])

    body_sections = []
    for z, (yb, ybelt, ytop, wb, wbelt, wr) in zip(z_dense, v_dense):
        # Subtle fender flare around front (+1.36) and rear (-1.36) axles
        flare = 0.032 * (np.exp(-((z - 1.36) / 0.34) ** 2) + np.exp(-((z + 1.36) / 0.34) ** 2))
        wb_f = wb + flare * 0.6
        wbelt_f = wbelt + flare
        # Tuck bottom inward at wheel wells so tyres sit cleanly inside arches
        arch_cut = 0.14 * (np.exp(-((z - 1.36) / 0.26) ** 4) + np.exp(-((z + 1.36) / 0.26) ** 4))
        yb_f = yb + arch_cut * 0.55
        crown = 0.022 if z > 0.7 else 0.014
        loop = [
            (0.0,         yb_f),
            (wb_f * 0.78, yb_f),
            (wb_f,        yb_f + 0.07),
            (wbelt_f,     ybelt),
            (wr,          ytop),
            (wr * 0.48,   ytop + crown * 0.8),
            (0.0,         ytop + crown),
            (-wr * 0.48,  ytop + crown * 0.8),
            (-wr,         ytop),
            (-wbelt_f,    ybelt),
            (-wb_f,       yb_f + 0.07),
            (-wb_f * 0.78,yb_f),
        ]
        body_sections.append((float(z), loop))
    lower_body = _loft_closed_sections(body_sections)

    # Dark inner wheel-well liners behind the 4 wheels
    well_liners = []
    for xw in (-0.78, 0.78):
        for zw in (-1.36, 1.36):
            well_liners.append(cyl(0.36, 0.22, axis='x', c=(xw, 0.34, zw), sec=32))

    # Tinted greenhouse cabin (smooth fastback profile)
    glass_stations = [
        (-1.50, 0.91, 0.96, 0.78, 0.68),
        (-1.12, 0.92, 1.16, 0.84, 0.64),
        (-0.68, 0.92, 1.33, 0.85, 0.61),
        (-0.15, 0.91, 1.36, 0.85, 0.60),
        ( 0.30, 0.91, 1.34, 0.85, 0.60),
        ( 0.64, 0.90, 1.15, 0.84, 0.64),
        ( 1.02, 0.88, 0.92, 0.81, 0.70),
    ]
    gz = np.array([s[0] for s in glass_stations])
    gv = np.array([s[1:] for s in glass_stations])
    gz_d = np.linspace(gz[0], gz[-1], 24)
    gv_d = np.column_stack([np.interp(gz_d, gz, gv[:, k]) for k in range(gv.shape[1])])
    glass_sections = []
    for z, (yb, yt, wb, wt) in zip(gz_d, gv_d):
        loop = [(0.0, yb), (wb, yb), (wt, yt), (0.0, yt + 0.014), (-wt, yt), (-wb, yb)]
        glass_sections.append((float(z), loop))
    glass_shell = _loft_closed_sections(glass_sections)

    # Flush Roof Panel strictly between A-pillar top (z=0.30) and C-pillar top (z=-0.68)
    rz_d = np.linspace(-0.70, 0.32, 12)
    rv_d = np.column_stack([np.interp(rz_d, gz, gv[:, k]) for k in range(gv.shape[1])])
    roof_sections = []
    for idx_r, (z, (yb, yt, wb, wt)) in enumerate(zip(rz_d, rv_d)):
        # Taper roof thickness at front/rear edges so it blends seamlessly into windshield & rear glass
        edge_t = min(idx_r, len(rz_d) - 1 - idx_r) / 2.5
        thick = 0.016 * min(1.0, edge_t + 0.15)
        loop = [(0.0, yt - 0.004), (wt * 1.01, yt - 0.004), (wt * 0.96, yt + thick),
                (0.0, yt + thick + 0.012), (-wt * 0.96, yt + thick), (-wt * 1.01, yt - 0.004)]
        roof_sections.append((float(z), loop))
    roof_cap = _loft_closed_sections(roof_sections)

    # Flush A, B, C pillars lying cleanly along the glass contour
    def interp_glass(z_val):
        yb = float(np.interp(z_val, gz, gv[:, 0]))
        yt = float(np.interp(z_val, gz, gv[:, 1]))
        wb = float(np.interp(z_val, gz, gv[:, 2]))
        wt = float(np.interp(z_val, gz, gv[:, 3]))
        return yb, yt, wb, wt

    pillars = []
    yb_a0, _, wb_a0, _ = interp_glass(0.96)
    _, yt_a1, _, wt_a1 = interp_glass(0.32)
    yb_b0, yt_b1, wb_b0, wt_b1 = interp_glass(-0.16)
    yb_c0, _, wb_c0, _ = interp_glass(-1.25)
    _, yt_c1, _, wt_c1 = interp_glass(-0.68)
    for sx in (-1.0, 1.0):
        # A-pillar
        pillars.append(tube([(sx * wb_a0 * 0.99, yb_a0, 0.96), (sx * wt_a1 * 0.99, yt_a1, 0.32)], 0.022, sec=12))
        # B-pillar
        pillars.append(tube([(sx * wb_b0 * 0.99, yb_b0, -0.16), (sx * wt_b1 * 0.99, yt_b1, -0.16)], 0.026, sec=12))
        # C-pillar
        pillars.append(tube([(sx * wb_c0 * 0.99, yb_c0, -1.25), (sx * wt_c1 * 0.99, yt_c1, -0.68)], 0.032, sec=12))
        # Roof side rail connecting A -> C
        pillars.append(tube([(sx * wt_a1 * 0.99, yt_a1, 0.32), (sx * wt_b1 * 0.99, yt_b1 + 0.004, -0.16), (sx * wt_c1 * 0.99, yt_c1, -0.68)], 0.020, sec=12))

    # Aerodynamic side mirrors + flush door handles
    mir_l = cat(
        rbox((0.10, 0.025, 0.04), 0.006, c=(-0.90, 0.92, 0.64)),
        rbox((0.15, 0.070, 0.09), 0.024, n=4, c=(-0.98, 0.95, 0.62)),
    )
    mir_r = cat(
        rbox((0.10, 0.025, 0.04), 0.006, c=(0.90, 0.92, 0.64)),
        rbox((0.15, 0.070, 0.09), 0.024, n=4, c=(0.98, 0.95, 0.62)),
    )
    handles = cat(
        rbox((0.015, 0.022, 0.16), 0.006, c=(-0.92, 0.82, 0.08)),
        rbox((0.015, 0.022, 0.16), 0.006, c=( 0.92, 0.82, 0.08)),
        rbox((0.015, 0.022, 0.16), 0.006, c=(-0.92, 0.83, -0.68)),
        rbox((0.015, 0.022, 0.16), 0.006, c=( 0.92, 0.83, -0.68)),
    )

    # 19" 10-spoke alloy wheels + brake discs & calipers
    def wheel(side_x, z):
        tyre = lathe_hq(prof_hq([
            (0.22, -0.115), (0.315, -0.115), (0.335, -0.085),
            (0.335,  0.085), (0.315,  0.115), (0.22,  0.115), (0.22, -0.115)
        ], 3), seg=48).rot([0, 0, 1], 90).t(side_x, 0.335, z)
        sign = 1.0 if side_x > 0 else -1.0
        rim_outer = lathe_hq(prof_hq([
            (0.205, -0.09), (0.225, -0.09), (0.225, 0.09), (0.205, 0.09), (0.205, -0.09)
        ], 2), seg=40).rot([0, 0, 1], 90).t(side_x, 0.335, z)
        hub = cyl(0.052, 0.06, axis='x', c=(side_x + sign * 0.075, 0.335, z), sec=24)
        disc = cyl(0.165, 0.022, axis='x', c=(side_x + sign * 0.02, 0.335, z), sec=32)
        caliper = rbox((0.045, 0.10, 0.055), 0.008, c=(side_x + sign * 0.025, 0.37, z - 0.11))
        spokes = []
        for k in range(10):
            ang = k * 36.0
            sp = rbox((0.018, 0.19, 0.016), 0.004, c=(0, 0.105, 0)).rot([1, 0, 0], ang)
            sp = sp.t(side_x + sign * 0.088, 0.335, z)
            spokes.append(sp)
        return tyre, cat(rim_outer, hub, *spokes), disc, caliper

    wheels = []; rims = []; discs = []; calipers = []
    for xw in (-0.82, 0.82):
        for zw in (-1.36, 1.36):
            t, r, d, cal = wheel(xw, zw)
            wheels.append(t); rims.append(r); discs.append(d); calipers.append(cal)

    # Front grille, splitter, sleek LED headlights, rear lightbar, diffuser & twin exhausts
    grille = rbox((0.92, 0.17, 0.06), 0.014, n=4, c=(0, 0.36, 2.29))
    splitter = rbox((1.54, 0.030, 0.14), 0.010, n=4, c=(0, 0.21, 2.25))
    hl_l = rbox((0.30, 0.045, 0.09), 0.014, c=(-0.50, 0.53, 2.25)).rot([0, 1, 0], 20)
    hl_r = rbox((0.30, 0.045, 0.09), 0.014, c=( 0.50, 0.53, 2.25)).rot([0, 1, 0], -20)
    tl_bar = rbox((1.42, 0.042, 0.06), 0.012, c=(0, 0.74, -2.26))
    diffuser = rbox((1.34, 0.075, 0.10), 0.012, c=(0, 0.23, -2.24))
    ex_l = cyl(0.038, 0.09, axis='z', c=(-0.52, 0.22, -2.27), sec=20)
    ex_r = cyl(0.038, 0.09, axis='z', c=( 0.52, 0.22, -2.27), sec=20)

    CAR_BODY = mat('car_body_obsidian', (20, 22, 27), 0.78, 0.14, clearcoat=1.0)
    CAR_GLASS = mat('car_glass', (6, 8, 12), 0.15, 0.02, clearcoat=1.0)
    GRILLE_M = mat('car_grille', (18, 20, 22), 0.4, 0.45)
    TYRE = mat('tyre_black', (18, 18, 20), 0, 0.88)
    WHEEL_RIM = mat('alloy_rim', (212, 216, 222), 0.96, 0.14)
    DISC_M = mat('brake_disc', (145, 148, 154), 0.90, 0.32)
    CALIPER_M = mat('brake_caliper', (190, 28, 24), 0.35, 0.28, clearcoat=0.8)
    LIGHT_LENS = mat('light_lens', (245, 250, 255), 0, 0.05, emissive=(235, 245, 255), emissive_strength=2.0)
    TAIL_LENS = mat('tail_lens', (215, 24, 20), 0, 0.08, emissive=(210, 22, 18), emissive_strength=1.6)
    return [
        ('body', cat(lower_body, roof_cap, *pillars, mir_l, mir_r, handles), CAR_BODY),
        ('grille', cat(grille, splitter, diffuser, *well_liners), GRILLE_M),
        ('glass', glass_shell, CAR_GLASS),
        ('tyres', cat(*wheels), TYRE),
        ('rims', cat(*rims, ex_l, ex_r), WHEEL_RIM),
        ('discs', cat(*discs), DISC_M),
        ('calipers', cat(*calipers), CALIPER_M),
        ('front_lights', cat(hl_l, hl_r), LIGHT_LENS),
        ('rear_lights', tl_bar, TAIL_LENS),
    ]

# ═══════════════════════════════════════ ELEVATION ═══════════════════════════
def elevation_window_aluminium(w=1.40, h=1.60, finish=ALU_BLACK):
    j=0.065; th=0.045
    outer = cat(rbox((j,h,th), 0.004, c=(-w/2+j/2,h/2,-th/2)), rbox((j,h,th), 0.004, c=(w/2-j/2,h/2,-th/2)),
                rbox((w,j,th), 0.004, c=(0,h-j/2,-th/2)), rbox((w,j,th), 0.004, c=(0,j/2,-th/2)))
    mid_v = rbox((0.055,h-2*j,th), 0.003, c=(0,h/2,-th/2))
    gL = rbox(((w-2*j-0.055)/2-0.004, h-2*j-0.004, 0.008),0.001,c=(-w/4-0.0275/2, h/2,-th+0.004))
    gR = rbox(((w-2*j-0.055)/2-0.004, h-2*j-0.004, 0.008),0.001,c=(w/4+0.0275/2, h/2,-th+0.004))
    sill = rbox((w+0.12, 0.040, 0.165), 0.006, c=(0,-0.020,-0.025))
    return [('frame',cat(outer,mid_v),finish),('glass',cat(gL,gR),GLASS_TINTED),('sill',sill,RENDER_WHITE)]

def entrance_door_double(finish=GUNMETAL):
    W, H = 1.80, 2.60; th=0.055; j=0.065
    frame = cat(rbox((j,H,th), 0.005, c=(-W/2+j/2,H/2,-th/2)), rbox((j,H,th), 0.005, c=(W/2-j/2,H/2,-th/2)),
                rbox((W,j,th), 0.005, c=(0,H-j/2,-th/2)), rbox((W,0.090,th), 0.005, c=(0,0.045,-th/2)))
    lw = W/2-j-0.006; lh = H-j-0.090-0.006
    leaf_l = rbox((lw, lh, th-0.008),0.006, c=(-(lw/2+j+0.003), 0.090+0.003+lh/2,-th/2+0.004))
    leaf_r = rbox((lw, lh, th-0.008), 0.006, c=( lw/2+j+0.003,  0.090+0.003+lh/2,-th/2+0.004))
    # glazed upper panel per leaf
    gl_h = lh*0.52; gl_y = 0.090+0.003+lh*0.42
    glaz_l = rbox((lw-0.09, gl_h, 0.012),0.003, c=(-(lw/2+j+0.003), gl_y+gl_h/2,-th/2+th-0.010))
    glaz_r = rbox((lw-0.09, gl_h, 0.012), 0.003, c=( lw/2+j+0.003, gl_y+gl_h/2,-th/2+th-0.010))
    pull_l = tube([(-(lw/2+j+0.003)+0.055, 1.05, -0.004),(-(lw/2+j+0.003)+0.055, 1.42, -0.004)], 0.016, sec=18)
    pull_r = tube([( lw/2+j+0.003-0.055, 1.05, -0.004),( lw/2+j+0.003-0.055, 1.42, -0.004)], 0.016, sec=18)
    return [('frame',frame,finish),('leaf_left',leaf_l,finish),('leaf_right',leaf_r,finish),
            ('glazing',cat(glaz_l,glaz_r),GLASS_TINTED),('handles',cat(pull_l,pull_r),POLISHED_CHROME)]

def facade_wall_light(finish=GUNMETAL):
    back = rbox((0.065,0.350,0.070), 0.006, c=(0,0.175,0.035))
    arm  = rbox((0.030,0.025,0.185), 0.005, c=(0,0.300,0.0925))
    globe_pr = prof_hq([(0,0),(0.085,0),(0.096,0.016),(0.096,0.14),(0.085,0.165),(0.040,0.185),(0,0.185)],4)
    globe = lathe_hq(globe_pr,seg=72).t(0,0.145,0.185)
    return [('mount',cat(back,arm),finish),('globe',globe,ACRYLIC_CLEAR),('glow',cyl(0.044,0.003,c=(0,0.272,0.185),sec=48),LED_WARM2)]

def facade_column(H=3.0, finish=RENDER_WHITE):
    pr = prof_hq([(0,0),(0.11,0),(0.115,0.008),(0.115,H*0.08),(0.105,H*0.10),(0.105,H*0.90),(0.115,H*0.92),(0.115,H-0.008),(0.11,H),(0,H)],4)
    shaft = lathe_hq(pr,seg=48)
    cap = lathe_hq(prof_hq([(0,0),(0.145,0),(0.148,0.012),(0.148,0.055),(0.145,0.065),(0,0.065)],3),seg=48).t(0,H-0.001,0)
    base = lathe_hq(prof_hq([(0,0),(0.145,0),(0.148,0.012),(0.148,0.055),(0.145,0.065),(0,0.065)],3),seg=48).t(0,0,0)
    return [('shaft',shaft,finish),('capital',cap,finish),('plinth',base,finish)]

# ═══════════════════════════════════════ BALCONY ════════════════════════════
def balcony_glass_railing(W=3.0, H=1.10, posts_n=5, finish=BRUSHED_STEEL):
    base_ch = rbox((W+0.08,0.060,0.075), 0.005, c=(0,0.030,0.0375))
    top_rail = rbox((W+0.03,0.055,0.038), 0.005, c=(0,H-0.0275,0.019))
    posts = cat(*[rbox((0.038,H-0.06,0.038), 0.004, c=((-W/2+i*W/(posts_n-1)),H/2,0.019)) for i in range(posts_n)])
    # glass panels between posts
    gw = W/(posts_n-1) - 0.055
    glasses = cat(*[rbox((gw,H-0.14,0.012),0.001, c=((-W/2+(i+0.5)*W/(posts_n-1)),H/2,0.019)) for i in range(posts_n-1)])
    return [('channel',base_ch,finish),('top_rail',top_rail,finish),('posts',posts,finish),('glass',glasses,GLASS_BALCONY)]

def outdoor_chair(fabric=OUTDOOR_GREY, frame=POWDER_BLACK):
    W,D,H = 0.58, 0.62, 0.84; seat_h=0.44
    seat = cushion(W-0.04, D-0.08, 0.052, puff=0.016, segs=12, round_r=0.014, crown_sides=0.005, pinch=0.002)
    seat = G(seat.V + [0, seat_h, 0.01], seat.F)
    bk_h = H - seat_h
    back = cushion(W-0.04, 0.052, bk_h, puff=0.016, segs=12, round_r=0.014, crown_sides=0.005, pinch=0.002)
    back = back.rot([1, 0, 0], -18).t(0, seat_h + bk_h/2 - 0.01, -D/2 + 0.01)
    armL = rbox((0.038,0.030,D*0.55), 0.008, c=(-W/2+0.019,seat_h+0.075,-D/2+D*0.55/2 + 0.02))
    armR = rbox((0.038,0.030,D*0.55), 0.008, c=( W/2-0.019,seat_h+0.075,-D/2+D*0.55/2 + 0.02))
    # 4-leg frame
    legs = cat(*[rbox((0.028,seat_h+0.001,0.028), 0.006, c=(x,seat_h/2,z))
                 for x,z in ((-W/2+0.038,-D/2+0.038),(W/2-0.038,-D/2+0.038),(-W/2+0.038,D/2-0.038),(W/2-0.038,D/2-0.038))])
    # horizontal stretchers
    stret = cat(rbox((W-0.07,0.022,0.022), 0.004, c=(0,0.11,-D/2+0.038)),
                rbox((W-0.07,0.022,0.022), 0.004, c=(0,0.11, D/2-0.038)),
                rbox((0.022,0.022,D-0.07), 0.004, c=(-W/2+0.038,0.11,0)),
                rbox((0.022,0.022,D-0.07), 0.004, c=( W/2-0.038,0.11,0)))
    return [('seat',seat,fabric),('back',back,fabric),('arms',cat(armL,armR),frame),('frame',cat(legs,stret),frame)]

def planter_large(finish=CONCRETE):
    pr = prof_hq([(0,0),(0.28,0),(0.30,0.012),(0.34,0.08),(0.38,0.26),(0.40,0.44),(0.40,0.60),(0.38,0.615),(0.36,0.615),
                  (0.34,0.600),(0.34,0.46),(0.30,0.28),(0.26,0.10),(0.22,0.015),(0,0.015)],4)
    body = lathe_hq(pr,seg=64)
    soil = cyl(0.36,0.025,c=(0,0.598,0),sec=48)
    # agave-like plant (reuse smaller version)
    rng = np.random.default_rng(42); leaves = []
    for i in range(28):
        tilt = 15+55*(i/28)**0.7+rng.uniform(-3,3)
        L = 0.38 - 0.12*(i/28)+rng.uniform(-0.015,0.015)
        from core import ribbon
        leaves.append(ribbon(L,0.045,0.0,0.50+rng.uniform(-0.08,0.08),tilt,seg=10,azimuth=i*137.5).t(0,0.615,0))
    SOIL = mat('soil_dark',(52,38,26),0,0.95)
    from hq import LEAF
    return [('body',body,finish),('soil',soil,SOIL),('foliage',cat(*leaves),LEAF)]

def outdoor_sconce(finish=GUNMETAL):
    back = rbox((0.080,0.240,0.058), 0.006, c=(0,0.120,0.029))
    arm  = rbox((0.028,0.028,0.165), 0.005, c=(0,0.185,0.0825))
    pr   = prof_hq([(0,0),(0.058,0),(0.064,0.008),(0.064,0.11),(0.058,0.125),(0,0.125)],4)
    shade= lathe_hq(pr,seg=64).t(0,0.095,0.165)
    glow = cyl(0.040,0.003,c=(0,0.195,0.165),sec=40)
    return [('mount',cat(back,arm),finish),('shade',shade,finish),('glow',glow,LED_WARM2)]

def balcony_lounge_chair(fabric=OUTDOOR_GREY, frame=POWDER_BLACK):
    W, D = 0.72, 1.92; frame_h = 0.30
    # Sleek perimeter frame at y=frame_h, supported by 4 corner legs
    frame_base = rbox((W, 0.045, D), 0.010, n=4, c=(0, frame_h, 0))
    leg_pts = [(-W/2+0.055,-D/2+0.08),(W/2-0.055,-D/2+0.08),(-W/2+0.055,D/2-0.08),(W/2-0.055,D/2-0.08)]
    legs = cat(*[cyl(0.020, frame_h, c=(x, frame_h/2, z), sec=18) for x, z in leg_pts])
    # Sculpted seat cushion resting on front 60% of frame
    seat_d = D * 0.60
    seat = cushion(W-0.05, seat_d, 0.082, puff=0.020, segs=14, round_r=0.022, crown_sides=0.008, pinch=0.004)
    seat = G(seat.V + [0, frame_h+0.048, D/2 - seat_d/2 - 0.03], seat.F)
    # Reclined backrest cushion angled at 28 degrees from horizontal
    back_len = D * 0.38
    back_cush = cushion(W-0.05, back_len, 0.082, puff=0.020, segs=14, round_r=0.022, crown_sides=0.008, pinch=0.004)
    back_cush = back_cush.rot([1,0,0], 28).t(0, frame_h + 0.19, -D/2 + back_len*0.46)
    back_support = rbox((W-0.14, 0.025, back_len*0.85), 0.006).rot([1,0,0], 28).t(0, frame_h + 0.15, -D/2 + back_len*0.44)
    # Headrest bolster
    pillow = cushion(W*0.58, 0.18, 0.072, puff=0.022, segs=12, round_r=0.024, crown_sides=0.008, pinch=0.004)
    pillow = pillow.rot([1,0,0], 28).t(0, frame_h + 0.31, -D/2 + 0.14)
    return [('frame', cat(frame_base, legs, back_support), frame),
            ('seat', seat, fabric), ('back', back_cush, fabric),
            ('pillow', pillow, mat('lounger_pillow',(230,226,218),0,0.88))]
