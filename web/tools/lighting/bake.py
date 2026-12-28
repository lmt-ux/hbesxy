"""Run blender -b -t 6 --factory-startup -P tools/lighting/bake.py from web.
Proxy coordinates are in world metres (the 1.2 plan scale is already applied).
"""
import bpy, json, math, random
from pathlib import Path
from math import sin, cos, pi
root = Path(__file__).resolve().parent
out = root.parents[1] / 'public/assets/light'
out.mkdir(parents=True, exist_ok=True)
(root / 'probes').mkdir(exist_ok=True)
site = json.loads((root/'site.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = 2
scene.cycles.use_denoising = True
scene.world = bpy.data.worlds.new('Overcast diffuse emitter')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.92,.96,1,1)
scene.view_settings.view_transform = 'Raw'
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.film_transparent = True
bpy.ops.object.camera_add()
cam = scene.camera = bpy.context.object
def render(name,w,h,samples):
    scene.render.resolution_x,scene.render.resolution_y = w,h
    scene.cycles.samples = samples
    target = root / 'probes' if name.startswith('probe') else out
    scene.render.filepath = str(target/(name+'.png'))
    bpy.ops.render.render(write_still=True)

def material(color):
    m = bpy.data.materials.new('Matte')
    m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*color,1)
    return m

def mesh(name,verts,faces,colors,labels):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    for c in colors: data.materials.append(material(c))
    for f,i in zip(data.polygons,labels): f.material_index = i
    obj = bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    return obj

verts,faces,labels = [],[],[]
palette = [(.61,.52,.40),(.34,.30,.24),(.054,.09,.118),(.19,.14,.1),(.073,.165,.033)]
def box(x,y,z,w,h,d,r,label):
    start=len(verts)
    for j in [-1,1]:
        for i,k in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            a,b=i*w*.5,k*d*.5
            verts.append((x+cos(r)*a-sin(r)*b,-z+sin(r)*a+cos(r)*b,y+j*h*.5))
    for quad in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
        faces.append([start+i for i in quad])
        labels.append(label)

for x,y,z,w,h,d,r,red,g,b in site['blocks']:
    if h<.52 or w*d<.12: continue
    box(x,y,z,w,h,d,r,2 if b>red+.016 else 0 if red>.42 else 1)
rng=random.Random(3)
for x,y,z,h,d in site['trees']:
    if h<2 or d>18: continue
    box(x,y+h*.3,z,.19,h*.6,.19,0,3)
    for _ in range(16):
        a=rng.random()*2*pi
        cx,cy,cz=x+cos(a)*d*.24,-z+sin(a)*d*.24,y+h*rng.uniform(.5,.82)
        t=len(verts)
        verts.extend([(cx,cy,cz-h*.21),(cx,cy,cz+h*.2)])
        for i in range(7):
            u=i*pi*2/7
            verts.append((cx+cos(u)*d*.22,cy+sin(u)*d*.22,cz))
        for i in range(7):
            j,k=t+2+i,t+2+(i+1)%7
            faces.extend([(t,k,j),(t+1,j,k)])
            labels.extend([4,4])
proxy=mesh('Building and canopy proxies',verts,faces,palette,labels)
proxy.visible_camera=False
def grade(x,z):
    t=min(1,max(0,(x/1.2-32)/104))
    a=-1.92*(1-t*t*(3-2*t))
    return a if z < -65 else -1.92 if x < 106 else 0
floor=[(x,-z,grade(x,z)+.14) for z in range(-240,121,3) for x in range(-60,361,3)]
quads=[(i,i+141,i+142,i+1) for i in range(141*120) if i%141<140]
ground=mesh('Diffuse receiver',floor,quads,[(.86,.86,.86)],[])
cam.data.type='ORTHO'
cam.data.ortho_scale=384
cam.location=(144,60,100)
cam.rotation_euler=(0,0,0)
# Bounds X [-48,336], Z [-204,84]. The camera sees the receiver only,
# secondary rays still hit proxies, recording sky occlusion and diffuse bounce.
render('irradiance',1024,768,24)
proxy.visible_camera=True
ground.data.materials[0]=material((.15,.16,.14))
cam.data.type='PANO'
cam.data.panorama_type='EQUIRECTANGULAR'
cam.rotation_euler=(pi/2,0,0)
for i,(x,z) in enumerate([(72,-120),(180,-120),(288,-120),(65,21)]):
    cam.location=(x,-z,grade(x,z)+1.8)
    render('probe'+str(i),512,256,6)
