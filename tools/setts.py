# Turns the scanned cobbles (Poly Haven "cobblestone_square", CC0: pinkish stones in sandy mortar) into Paris granite: neutral
# grey stones with dark joints, as measured on photographs of Avenue Junot, Place Marcel-Aymé and Place du Tertre (red and blue
# equal to within 3%). Reads data/raw/tex/, writes data/tex/setts_col.jpg. Run after `node tools/textures.mjs setts`: python3 tools/setts.py
import os
import numpy as np
from PIL import Image, ImageFilter
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
im = Image.open(os.path.join(root, "data/raw/tex/cobblestone_square_col_2k.jpg")).convert("RGB")
c = (np.asarray(im, np.float32) / 255) ** 2.2
g, b = c[..., 1], c[..., 2]
sand = np.clip(((g - b) / (g + 1e-4) - 0.24) / 0.16, 0, 1)  # mortar is far yellower than any stone
sand = np.asarray(Image.fromarray((sand * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
lum = c @ np.array([0.25, 0.6, 0.15], np.float32)
grey = lum[..., None] * np.array([0.965, 0.995, 1.04], np.float32)
stone = grey * 0.9 + c * 0.1 * np.array([0.9, 1.0, 1.15], np.float32)  # a trace of each stone's own colour
out = stone * (1 - 0.62 * sand[..., None])
out *= 0.135 / out.mean()  # average share of light sent back: a little more than the asphalt's 0.112
Image.fromarray((np.clip(out, 0, 1) ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(os.path.join(root, "data/tex/setts_col.jpg"), quality=82)
print("setts: mean", (out.mean(axis=(0, 1))).round(3))
