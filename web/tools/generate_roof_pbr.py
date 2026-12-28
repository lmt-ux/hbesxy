"""Generate a seamless blue glazed-tile roof PBR set (diffuse / normal / roughness).

Palette is sampled from the west gate pavilion photos (dark slate-blue glazed tiles).
Outputs overwrite web/public/assets/pbr/ceramic_roof_01/{diffuse,nor_gl,rough}.jpg.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

SIZE = 1024
ROWS, COLS = 16, 20
OUT = Path(__file__).resolve().parents[1] / "public" / "assets" / "pbr" / "ceramic_roof_01"


def srgb_to_linear(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


rng = np.random.default_rng(20261224)
y, x = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
row_h = SIZE / ROWS
col_w = SIZE / COLS
row = np.floor(y / row_h).astype(int)
# staggered half-tile joints on alternate courses
x_stagger = (x + (row % 2) * col_w * 0.5) % SIZE
col = np.floor(x_stagger / col_w).astype(int)
u = (x_stagger % col_w) / col_w  # across tile
v = (y % row_h) / row_h  # down slope

# rounded pan tile profile
edge_u = np.clip(np.minimum(u, 1 - u) / 0.16, 0, 1)
edge_v = np.clip(np.minimum(v, 1 - v) / 0.22, 0, 1)
pan = (edge_u ** 0.55) * (edge_v ** 0.4)
# each course laps over the next: raised lip on the lower edge
lip = np.exp(-((v - 0.86) / 0.16) ** 2) * 0.35
height = np.clip(pan * 0.78 + lip, 0, 1)
# per-tile glaze variation
tile_rand = rng.random((ROWS, COLS))
tile_rand = tile_rand[row % ROWS, col % COLS]
glaze = 0.92 + 0.17 * tile_rand
# subtle glaze streaks and dark seams
seam = np.clip(1.0 - np.minimum(np.minimum(u, 1 - u) / 0.055, np.minimum(v, 1 - v) / 0.07), 0, 1)
micro = (rng.random((SIZE, SIZE)) - 0.5) * 0.07
shade = (0.62 + 0.52 * pan + 0.12 * lip) * glaze * (1 - 0.45 * seam) + micro

# vertical glaze color gradient (slightly lighter toward lip/crown)
base = np.array([42.0, 66.0, 96.0])
light = np.array([74.0, 103.0, 137.0])
t = np.clip(0.15 + 0.55 * pan + 0.18 * (tile_rand - 0.5), 0, 1)[..., None]
rgb = (base * (1 - t) + light * t) * shade[..., None]
# subtle desaturated mineral spots
spots = rng.random((SIZE, SIZE)) > 0.996
rgb[spots] = rgb[spots] * 0.72 + 40
rgb = np.clip(rgb, 0, 255).astype(np.uint8)
Image.fromarray(rgb).save(OUT / "diffuse.jpg", quality=93)

# normal map from wrapped height (OpenGL +Y up)
h = np.array(Image.fromarray((height * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32) / 255.0
dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 4.0
dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 4.0
nx, ny, nz = -dx, dy, np.ones_like(h)
ln = np.sqrt(nx * nx + ny * ny + nz * nz)
nrm = np.stack([(nx / ln * 0.5 + 0.5), (ny / ln * 0.5 + 0.5), (nz / ln * 0.5 + 0.5)], axis=-1)
Image.fromarray((nrm * 255).astype(np.uint8)).save(OUT / "nor_gl.jpg", quality=93)

# roughness map: glazed tile moderately glossy, grooves matte
rough = 0.30 + 0.22 * (1 - pan) + 0.20 * seam + (tile_rand[row % ROWS, col % COLS] - 0.5) * 0.12
rough = np.clip(rough, 0.18, 0.9)
Image.fromarray((rough * 255).astype(np.uint8)).save(OUT / "rough.jpg", quality=92)

lin = srgb_to_linear(rgb.astype(np.float32))
lum = float((lin[..., 0] * 0.2126 + lin[..., 1] * 0.7152 + lin[..., 2] * 0.0722).mean())
print("average linear luminance:", round(lum, 4))
