"""Bake static ground contact into the spare linear channel of the Cycles field."""
from pathlib import Path
import json
from math import cos, sin

import cv2 as cv
import numpy as np


def ground(x, z):
    t = min(1, max(0, (x/1.2 - 32) / 104))
    return -1.92*(1-t*t*(3-2*t)) if z < -65 else -1.92 if x < 106 else 0


def contact_field(site, rows, cols):
    # Texel centres, same projection as bake.py. Occluders overlap by max
    # rather than multiplication so a stack of facade trims cannot go black.
    xs = (np.arange(cols, dtype=np.float32) + .5) * (384 / cols) - 48
    zs = (np.arange(rows, dtype=np.float32) + .5) * (288 / rows) - 204
    field = np.zeros((rows, cols), dtype=np.float32)

    def region(x, z, dx, dz):
        i, j = xs.searchsorted([x-dx, x+dx])
        k, l = zs.searchsorted([z-dz, z+dz])
        return xs[None, i:j]-x, zs[k:l, None]-z, field[k:l, i:j]

    for x, y, z, height, spread in site['trees']:
        if height < 2 or spread > 18 or abs(y - ground(x, z)) > 1.2:
            continue
        radius = min(1.08, .31 + .054*spread)
        u, v, out = region(x, z, 4*radius, 4*radius)
        d2 = (u*u + v*v) / (radius*radius)
        np.maximum(out, .31*np.exp(-d2*1.7) + .13*np.exp(-d2*.25), out=out)

    for x, y, z, w, height, depth, yaw, *_ in site['blocks']:
        if height < 1.25 or min(w, depth) < .12 or abs(y-height*.5-ground(x, z)) > 1.15:
            continue
        c, s = cos(yaw), sin(yaw)
        a, b = w*.5, depth*.5
        u, v, out = region(x, z, abs(c)*a + abs(s)*b + 3, abs(s)*a + abs(c)*b + 3)
        dx = np.maximum(np.abs(c*u - s*v) - a, 0)
        dz = np.maximum(np.abs(s*u + c*v) - b, 0)
        d2 = dx*dx + dz*dz
        np.maximum(out, .27*np.exp(-d2*3.6) + .11*np.exp(-d2*.48), out=out)
    return np.rint((1-field)*255).astype(np.uint8)


def pack_contact(path):
    site = json.loads(Path(__file__).with_name('site.json').read_text())
    field = cv.imread(str(path), cv.IMREAD_UNCHANGED)
    assert field.shape == (768, 1024, 4) and field.dtype == np.uint8
    field[:, :, 3] = contact_field(site, *field.shape[:2])
    if not cv.imwrite(str(path), field):
        raise OSError(path)


if __name__ == '__main__':
    pack_contact(Path('public/assets/light/irradiance.png'))
