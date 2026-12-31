"""Turns screenshots of scripts/cases.html into the pictures the game shows (see scripts/cases.js).

python3 scripts/cases.py white.png black.png assets/case-1.webp

The two screenshots show the same case on white and on black at 8 times its size: where they differ, the picture is
see-through. Needs numpy and Pillow."""
import sys
import numpy as np
from PIL import Image

W, H, SCALE = 332, 354, 4  # the sheet's own size, and how many pixels the picture has for each point
white, black = (np.asarray(Image.open(p).convert("RGB")).astype(float)[: H * 8, : W * 8] for p in sys.argv[1:3])
alpha = np.clip(1 - (white - black).mean(2) / 255, 0, 1)
colour = np.where(alpha[..., None] > 0.004, black / np.maximum(alpha[..., None], 0.004), 0).clip(0, 255)
rgba = np.dstack([colour, alpha * 255]).round().astype("uint8")
Image.fromarray(rgba, "RGBA").resize((W * SCALE, H * SCALE), Image.LANCZOS).save(sys.argv[3], quality=82, method=6)
