"""
Post-process Blender Cycles baked lightmaps:
1. Edge-preserving bilateral denoise (removes Monte Carlo grain while keeping contact shadows crisp).
2. Lanczos upscale to 8192x8192 (8K) and encode as WebP (quality=92).
"""
import glob
import os
import sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "public", "lightmaps")


def bilateral_denoise(arr: np.ndarray, radius: int = 3, sigma_spatial: float = 1.8, sigma_color: float = 0.08) -> np.ndarray:
    """Fast vectorized 2D bilateral filter in [0, 1] float32 RGB."""
    h, w, c = arr.shape
    acc = np.zeros_like(arr, dtype=np.float32)
    wsum = np.zeros((h, w, 1), dtype=np.float32)
    inv_2s2 = -0.5 / (sigma_spatial * sigma_spatial)
    inv_2c2 = -0.5 / (sigma_color * sigma_color)
    padded = np.pad(arr, ((radius, radius), (radius, radius), (0, 0)), mode="edge")

    for dy in range(-radius, radius + 1):
        for dx in range(-radius, radius + 1):
            ws = np.exp((dx * dx + dy * dy) * inv_2s2)
            shifted = padded[radius + dy : radius + dy + h, radius + dx : radius + dx + w]
            diff = shifted - arr
            dist2 = np.sum(diff * diff, axis=2, keepdims=True) / 3.0
            wc = np.exp(dist2 * inv_2c2)
            wt = ws * wc
            acc += shifted * wt
            wsum += wt

    return np.clip(acc / (wsum + 1e-8), 0.0, 1.0)


def process_file(tmp_png: str, target_res: int = 8192):
    base = os.path.basename(tmp_png).replace("_8k_tmp.png", "")
    out_webp = os.path.join(OUT_DIR, f"{base}_8k.webp")
    with Image.open(tmp_png) as im:
        rgb = im.convert("RGB")
        arr = np.asarray(rgb, dtype=np.float32) / 255.0

    # Two-pass bilateral denoise for silky-smooth GI gradients + crisp shadow edges
    clean = bilateral_denoise(arr, radius=5, sigma_spatial=2.8, sigma_color=0.14)
    clean = bilateral_denoise(clean, radius=3, sigma_spatial=2.0, sigma_color=0.09)

    out_im = Image.fromarray((clean * 255.0 + 0.5).astype(np.uint8), mode="RGB")
    if out_im.size != (target_res, target_res):
        out_im = out_im.resize((target_res, target_res), Image.Resampling.LANCZOS)

    out_im.save(out_webp, "WEBP", quality=92, method=4)
    os.remove(tmp_png)
    size_mb = os.path.getsize(out_webp) / (1024 * 1024)
    print(f"Finalized {out_webp} ({target_res}x{target_res}, {size_mb:.2f} MB)")


if __name__ == "__main__":
    only = sys.argv[1] if len(sys.argv) > 1 else None
    files = sorted(glob.glob(os.path.join(OUT_DIR, "*_8k_tmp.png")))
    if only:
        files = [f for f in files if os.path.basename(f).startswith(only + "_")]
    for f in files:
        process_file(f)
