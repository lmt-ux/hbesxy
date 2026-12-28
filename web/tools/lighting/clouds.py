"""Bake the upper hemisphere of Poly Haven Kloofendal 48d Partly Cloudy (Pure Sky), CC0.
Run from web with python tools/lighting/clouds.py path/to/kloofendal_48d_partly_cloudy_puresky_4k.hdr
"""
import os
from pathlib import Path
import subprocess
import sys

import cv2 as cv
import numpy as np


def smooth(x):
    k = np.clip(x, 0, 1)
    return k*k*(3-2*k)


def extract(path):
    hdr = cv.imread(str(path), cv.IMREAD_UNCHANGED)
    if hdr is None or hdr.shape != (2048, 4096, 3):
        raise ValueError("Expected the 4096 x 2048 RGBE panorama")
    b, g, r = cv.split(hdr[:1024])
    sy, sx = np.unravel_index(g.argmax(), g.shape)
    y, x = np.ogrid[:1024, :4096]
    v = y.astype(np.float32) / 1024
    # Unmix blue sky and neutral condensate. Compensate for air mass and
    # subtract the aureole around the photographed sun before relighting.
    dx = (x.astype(np.float32) - sx) / 1024 * np.sin(sy*np.pi/2048)
    d2 = dx*dx + (v - sy/1024)**2
    glare = np.exp(-d2*12)
    blue = .31 + .35*v**10 + .22*glare
    white = .72 + .15*v**10 + .10*glare
    mask = smooth((r/np.maximum(b, .001) - blue)/(white - blue))
    light = np.maximum(0, g - .10) / (1 + 1.3*glare)
    tone = 1 - np.exp(-1.75*light)
    rim = smooth((light - .58)*.95)
    # Hide the baked disc in its cloud bank. The runtime draws the only sun.
    core = np.exp(-d2*250)
    tone = tone*(1-.33*core)
    rim *= 1-core
    return np.rint(cv.merge([rim, tone, mask])*255).astype(np.uint8)


if __name__ == '__main__':
    out = Path('public/assets/light/cumulus')
    if not cv.imwrite(str(out)+'.png', extract(sys.argv[1])):
        raise RuntimeError("Cannot write cloud field")
    subprocess.run([os.getenv('BASISU', 'basisu'), '-ktx2', '-uastc', '-uastc_level', '1',
                    '-uastc_rdo_l', '0.65', '-linear', '-mipmap', '-mip_linear', '-max_threads', '5',
                    '-output_file', str(out)+'.ktx2', str(out)+'.png'], check=True)
