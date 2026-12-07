"""High-quality helpers on top of core. Higher segment counts, sharper edge work, better profiles."""
import numpy as np
from core import *
from core import _orient

# ── quality overrides ──────────────────────────────────────────────────────────
def lathe_hq(profile, seg=128): return lathe(profile, seg=seg)
def prof_hq(pts, it=5): return prof(pts, it=it)

# ── panel with shadow gap reveal (cabinet doors, drawer fronts) ───────────────
def panel_reveal(w, h, d=0.018, bevel=0.0025, inset_d=0.001):
    """Flat panel with chamfered edge. Front face at z=d."""
    face = rbox((w - 0.006, h - 0.006, d), bevel, n=4)
    return face

def shadow_gap(w, h, gap=0.005):
    return rbox((w, gap, 0.012), 0.001)

# ── upholstered surface (sofa seat, chair back, bed headboard) ────────────────
def cushion(w, d, h, puff=0.055, segs=16, round_r=0.028, crown_sides=0.010, pinch=0.006):
    """High-resolution sculpted cushion with smooth dome puff, side belly, and tailored seam pinch."""
    H = np.array([w, h, d], float) / 2.0
    r = float(min(round_r, H.min() * 0.48))
    hi = H - r
    nx = max(12, int(segs))
    ny = max(8, int(segs // 2))
    nz = max(12, int(segs))
    counts = [nx, ny, nz]

    Vs = []; Fs = []; off = 0
    for a in range(3):
        b, c = [i for i in range(3) if i != a]
        nb, nc = counts[b], counts[c]
        ub = np.linspace(-1.0, 1.0, nb + 1)
        uc = np.linspace(-1.0, 1.0, nc + 1)
        for s in (-1.0, 1.0):
            B, C = np.meshgrid(ub, uc, indexing='ij')
            P = np.zeros(B.shape + (3,))
            P[..., a] = s * H[a]
            P[..., b] = B * H[b]
            P[..., c] = C * H[c]
            P = P.reshape(-1, 3)
            idx = np.arange((nb + 1) * (nc + 1)).reshape(nb + 1, nc + 1)
            f = []
            for i in range(nb):
                for j in range(nc):
                    f += [[idx[i, j], idx[i + 1, j], idx[i + 1, j + 1]],
                          [idx[i, j], idx[i + 1, j + 1], idx[i, j + 1]]]
            Vs.append(P); Fs.append(np.array(f) + off); off += len(P)

    V = np.concatenate(Vs); F = np.concatenate(Fs)
    # Round corners smoothly onto inner box [-hi, hi] + r * normal
    p = np.clip(V, -hi, hi)
    diff = V - p
    L = np.linalg.norm(diff, axis=1, keepdims=True)
    mask_corner = L[:, 0] > 1e-8
    N_box = np.zeros_like(V)
    N_box[mask_corner] = diff[mask_corner] / L[mask_corner]
    V[mask_corner] = p[mask_corner] + N_box[mask_corner] * r

    # Merge shared edge/corner vertices
    key = np.round(V, 6)
    _, ui, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    V = V[ui]; F = inv[F.reshape(-1)].reshape(-1, 3)

    # Normalized coordinates [-1, 1]
    nx_c = np.clip(V[:, 0] / max(H[0], 1e-6), -1.0, 1.0)
    ny_c = np.clip(V[:, 1] / max(H[1], 1e-6), -1.0, 1.0)
    nz_c = np.clip(V[:, 2] / max(H[2], 1e-6), -1.0, 1.0)

    # Dome envelope on X-Z plane (1 at center, 0 at edges)
    dome_xz = np.clip(np.cos(nx_c * np.pi * 0.5) * np.cos(nz_c * np.pi * 0.5), 0.0, 1.0) ** 0.72
    # Top & bottom puff
    top_w = np.clip((ny_c - 0.15) / 0.85, 0.0, 1.0) ** 1.2
    bot_w = np.clip((-ny_c - 0.15) / 0.85, 0.0, 1.0) ** 1.2
    V[:, 1] += puff * dome_xz * top_w
    V[:, 1] -= (puff * 0.28) * dome_xz * bot_w

    # Side belly (plush outward curve on vertical sides)
    mid_y = np.clip(np.cos(ny_c * np.pi * 0.5), 0.0, 1.0) ** 0.8
    V[:, 0] += crown_sides * np.sign(V[:, 0]) * (np.abs(nx_c) ** 1.5) * mid_y * np.cos(nz_c * np.pi * 0.45)
    V[:, 2] += crown_sides * np.sign(V[:, 2]) * (np.abs(nz_c) ** 1.5) * mid_y * np.cos(nx_c * np.pi * 0.45)

    # Tailored seam pinch near top/bottom perimeter bevel
    if pinch > 0:
        seam_band = np.exp(-((np.abs(ny_c) - 0.82) / 0.14) ** 2)
        perim = np.maximum(np.abs(nx_c), np.abs(nz_c)) ** 3
        V[:, 0] -= pinch * np.sign(V[:, 0]) * seam_band * perim
        V[:, 2] -= pinch * np.sign(V[:, 2]) * seam_band * perim

    # Orient faces outward using vertex directions from center
    N_approx = V / (np.linalg.norm(V, axis=1, keepdims=True) + 1e-12)
    F = _orient(V, F, N_approx)
    return G(V, F)

# ── tufting line on a surface ─────────────────────────────────────────────────
def tuft_buttons(w, d, rows, cols, z_base, button_r=0.009):
    parts = []
    for i in range(rows):
        for j in range(cols):
            x = -w/2 + w/(cols+1)*(j+1)
            y = d/(rows+1)*(i+1)
            parts.append(cyl(button_r, 0.006, axis='z', c=(x, y, z_base+0.003), sec=14))
    return cat(*parts) if parts else rbox((0.001,0.001,0.001), 0)

# ── fabric material presets ────────────────────────────────────────────────────
FABRIC_CREAM  = mat('fabric_cream',    (228, 220, 208), 0,   0.88)
FABRIC_GREY   = mat('fabric_mid_grey', (148, 150, 155), 0,   0.90)
FABRIC_CHARCOAL=mat('fabric_charcoal', (58, 60, 65),    0,   0.88)
FABRIC_NAVY   = mat('fabric_navy',     (38, 48, 72),    0,   0.88)
FABRIC_SAGE   = mat('fabric_sage',     (138, 158, 142), 0,   0.88)
LEATHER_TAN   = mat('leather_tan',     (172, 128, 88),  0,   0.52, clearcoat=0.25)
LEATHER_DARK  = mat('leather_dark',    (42, 32, 26),    0,   0.48, clearcoat=0.3)
VELVET_TEAL   = mat('velvet_teal',     (60, 128, 138),  0,   0.82)

# ── metal presets ──────────────────────────────────────────────────────────────
BRUSHED_STEEL = mat('brushed_steel',    (188, 190, 194), 0.92, 0.28)
SATIN_GOLD    = mat('satin_gold',       (200, 162, 80),  1.0,  0.22)
GUNMETAL      = mat('gunmetal',         (48, 50, 54),    0.9,  0.38)
POWDER_BLACK  = mat('powder_coat_black',(20, 21, 24),    0.4,  0.65)
POLISHED_CHROME=mat('polished_chrome',  (228, 232, 234), 1.0,  0.04)

# ── wood presets ───────────────────────────────────────────────────────────────
LIGHT_OAK   = mat('light_oak',    (210, 182, 138), 0, 0.52, clearcoat=0.1)
DARK_OAK    = mat('dark_oak',     (120, 88, 56),   0, 0.50)
WHITE_OAK   = mat('white_oak',    (218, 200, 172), 0, 0.54)
WENGE       = mat('wenge',        (48, 36, 28),    0, 0.58)
TEAK        = mat('teak',         (158, 108, 60),  0, 0.50)

# ── stone/lacquer ──────────────────────────────────────────────────────────────
CALACATTA   = mat('calacatta_marble', (238, 236, 232), 0,    0.14, clearcoat=0.9)
NERO_MARBLE = mat('nero_marquina',    (22, 20, 20),    0,    0.16, clearcoat=0.85)
TRAVERTINE  = mat('travertine',       (216, 200, 176), 0,    0.40)
LACQUER_WHITE=mat('lacquer_white',    (242, 240, 236), 0,    0.35, clearcoat=0.6)
LACQUER_DARK= mat('lacquer_charcoal', (38, 40, 44),    0,    0.35, clearcoat=0.6)
GLASS_TINTED= mat('glass_tinted',     (180, 200, 195), 0,    0.04, alpha=0.28, double=True, transmission=0.88)
CERAMIC_HQ  = mat('ceramic_gloss',    (248, 247, 244), 0,    0.06, clearcoat=1.0)
SS_BRUSHED  = mat('stainless_brushed',(178, 182, 186), 0.95, 0.22)
SS_MIRROR   = mat('stainless_mirror', (210, 215, 218), 1.0,  0.06)
CONCRETE    = mat('concrete_smooth',  (175, 172, 168), 0,    0.72)
STONE_DARK  = mat('stone_dark',       (88, 84, 82),    0,    0.65)
RENDER_WHITE= mat('render_white',     (232, 230, 225), 0,    0.78)
GLASS_BALCONY=mat('glass_balcony',    (200, 218, 220), 0,    0.03, alpha=0.18, double=True, transmission=0.92)
RUBBER_FLOOR= mat('rubber_floor',     (40, 40, 42),    0,    0.85)
PAINT_WHITE = mat('paint_white',      (240, 238, 234), 0,    0.82)
RATTAN      = mat('rattan',           (188, 158, 110), 0,    0.72)
OUTDOOR_GREY= mat('outdoor_plastic',  (96, 100, 104),  0,    0.78)
LED_COOL    = mat('led_cool',         (230, 240, 255), 0,    0.5, emissive=(210,228,255), emissive_strength=3.5)
LED_WARM2   = mat('led_warm2',        (255, 218, 158), 0,    0.5, emissive=(255,195,110), emissive_strength=4.0)
ACRYLIC_CLEAR=mat('acrylic_clear',    (230, 238, 242), 0,    0.03, alpha=0.15, double=True, transmission=0.95)
