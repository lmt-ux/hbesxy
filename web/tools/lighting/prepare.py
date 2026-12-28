"""Prepare runtime lighting data. Run in web after bake.py with numpy, opencv-python and basisu."""
from pathlib import Path
import numpy as np
import cv2 as cv
import subprocess, os, shutil
from contact import pack_contact
out=Path('public/assets/light')
out.mkdir(parents=True,exist_ok=True)
for name,peak,target in [('day',49.83,19.71),('sunset',6.09,7.35)]:
    src=cv.imread(f'public/assets/hdri/summer_{name}.hdr',cv.IMREAD_UNCHANGED)
    env=cv.resize(src,(2048,1024),interpolation=cv.INTER_AREA)
    del src
    # Remap altitude only above the horizon. Keep the horizon level.
    y,x=np.indices((1024,2048),np.float32)
    v=np.interp(y,[0,512-target*1024/180,512,1023],[0,512-peak*1024/180,512,1023])
    env=cv.remap(env,x,v.astype(np.float32),cv.INTER_LINEAR)
    # Remove the sharp solar core. The shadow-casting key light provides it.
    lum=np.maximum(env.max(2,keepdims=True),.0001)
    env*=np.minimum(1,(1.35+.95*(1-np.exp(-np.maximum(lum-1.35,0))))/lum)
    cv.imwrite(str(out/f'{name}.hdr'),env)
rng=np.random.default_rng(425)
# The spherical cloud field is built separately by clouds.py.
# High-pass rank noise for spatial sample jitter, fixed in screen coordinates.
r=rng.random((128,128))
r-=cv.GaussianBlur(r,(5,5),1)
cv.imwrite(str(out/'jitter.png'),(r.ravel().argsort().argsort().reshape(r.shape)//64).astype('uint8'))
probes=np.vstack([cv.imread(f'tools/lighting/probes/probe{i}.png',-1) for i in range(4)])
cv.imwrite(str(out/'local.png'),probes)
pack_contact(out/'irradiance.png')
for name in ['local','irradiance']:
    subprocess.run([os.getenv('BASISU','basisu'),'-ktx2','-uastc','-uastc_level','1','-uastc_rdo_l','0.65','-linear','-mipmap','-mip_linear','-max_threads','5','-output_file',str(out/f'{name}.ktx2'),str(out/f'{name}.png')],check=True)
for ext in ('wasm','js'):
    shutil.copy('node_modules/three/examples/jsm/libs/basis/basis_transcoder.'+ext,out)
