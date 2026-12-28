"""Generate a seamless lush summer grass PBR set (diffuse / normal / roughness).

Palette sampled from summer campus reference photos (image/综合 实验楼, image/双至大道):
fresh mid-green lawn with sunlit highlights and deeper shaded clumps.
Overwrites web/public/assets/pbr/grass_ground/{diffuse,nor_gl,rough}.jpg.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIZE = 1024
OUT = Path(__file__).resolve().parents[1] / "public" / "assets" / "pbr" / "grass_ground"
rng = np.random.default_rng(20261224)


def periodic_noise(sigma: float) -> np.ndarray:
    white = rng.normal(size=(SIZE, SIZE))
    f = np.fft.fft2(white)
    fy = np.fft.fftfreq(SIZE)[:, None]
    fx = np.fft.fftfreq(SIZE)[None, :]
    filt = np.exp(-2.0 * (np.pi * sigma) ** 2 * (fx**2 + fy**2))
    n = np.real(np.fft.ifft2(f * filt))
    n -= n.min()
    n /= max(n.max(), 1e-6)
    return n


def srgb_to_linear(c: np.ndarray) -> np.ndarray:
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# Multi-scale season variation
n_big = periodic_noise(110)
n_mid = periodic_noise(28)
n_fine = periodic_noise(6)

# Palette (linear blend in sRGB space for readability)
dark = np.array([52.0, 96.0, 40.0])
mid = np.array([92.0, 146.0, 62.0])
light = np.array([132.0, 178.0, 82.0])
warm = np.array([156.0, 170.0, 88.0])

t1 = np.clip((n_big - 0.30) / 0.45, 0, 1)[..., None]
t2 = np.clip((n_mid - 0.35) / 0.4, 0, 1)[..., None]
col = dark * (1 - t1) + mid * t1
col = col * (1 - t2 * 0.55) + light * (t2 * 0.55)
# tiny dry/yellow patches (sparse, keeps summer freshness)
t3 = np.clip((n_fine - 0.72) / 0.25, 0, 1)[..., None]
col = col * (1 - t3 * 0.12) + warm * (t3 * 0.12)
# fine grain
col *= (0.90 + 0.20 * n_fine[..., None])

img = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).convert("RGB")
draw = ImageDraw.Draw(img, "RGBA")
# Draw wrapped fine grass blades for directional detail
blade_colors = [
    (146, 190, 92, 70),
    (62, 112, 46, 85),
    (176, 206, 112, 55),
    (44, 88, 36, 70),
]
for _ in range(15000):
    x = rng.integers(0, SIZE)
    y = rng.integers(0, SIZE)
    ln = rng.integers(5, 15)
    lean = rng.integers(-4, 5)
    c = blade_colors[int(rng.integers(0, len(blade_colors)))]
    for ox in (-SIZE, 0, SIZE):
        for oy in (-SIZE, 0, SIZE):
            if -20 < x + ox < SIZE + 20 and -20 < y + oy < SIZE + 20:
                draw.line([(x + ox, y + oy), (x + ox + lean, y + oy - ln)], fill=c, width=1)
img = img.filter(ImageFilter.GaussianBlur(0.35))
img.save(OUT / "diffuse.jpg", quality=93)

# Normal map from blurred luminance height
h = np.array(img.convert("L").filter(ImageFilter.GaussianBlur(0.6)), dtype=np.float32) / 255.0
dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 2.2
dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 2.2
nx, ny, nz = -dx, dy, np.ones_like(h)
ln = np.sqrt(nx * nx + ny * ny + nz * nz)
nrm = np.stack([nx / ln * 0.5 + 0.5, ny / ln * 0.5 + 0.5, nz / ln * 0.5 + 0.5], axis=-1)
Image.fromarray((nrm * 255).astype(np.uint8)).save(OUT / "nor_gl.jpg", quality=92)

rough = np.clip(0.82 + (0.5 - h) * 0.18, 0.65, 0.98)
Image.fromarray((rough * 255).astype(np.uint8)).save(OUT / "rough.jpg", quality=90)

lin = srgb_to_linear(np.array(img, dtype=np.float32))
lum = float((lin[..., 0] * 0.2126 + lin[..., 1] * 0.7152 + lin[..., 2] * 0.0722).mean())
print("average linear luminance:", round(lum, 4))
