"""High-quality helpers on top of core. Higher segment counts, sharper edge work, better profiles."""
import numpy as np
from core import *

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
def cushion(w, d, h, puff=0.055, segs=14):
    """Puffy rectangular cushion with quilted-ish silhouette via lathe cross-section."""
    # Build as a rounded box with extra top puff
    base = rbox((w, h, d), 0.018, n=5)
    # Add puff on top face by displacing vertices
    V = base.V.copy()
    top_mask = V[:, 1] > h * 0.3
    if top_mask.any():
        cx, cz = V[top_mask, 0], V[top_mask, 2]
        r2 = (cx / (w * 0.6)) ** 2 + (cz / (d * 0.6)) ** 2
        V[top_mask, 1] += puff * np.clip(1 - r2, 0, 1) ** 0.6
    return G(V, base.F)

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
