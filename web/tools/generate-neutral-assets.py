"""Create original privacy-safe campus loading image, stone lettering and a seamless normal map."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
root=Path(__file__).resolve().parents[1]/'public/assets'
campus=root/'campus';campus.mkdir(parents=True,exist_ok=True)
# Abstract architectural silhouette, not based on the withheld reference photograph.
w,h=1600,1000
y=np.linspace(0,1,h)[:,None,None];c0=np.array([111,169,202])[None,None,:];c1=np.array([224,232,217])[None,None,:]
pixels=np.broadcast_to((1-y)*c0+y*c1,(h,w,3)).astype(np.uint8).copy()
im=Image.fromarray(pixels,'RGB');d=ImageDraw.Draw(im)
d.polygon([(0,670),(260,430),(540,620),(820,405),(1130,650),(1410,480),(1600,640),(1600,1000),(0,1000)],fill=(108,147,114))
d.rectangle([0,800,w,h],fill=(183,198,177))
d.rounded_rectangle([340,355,1260,813],radius=14,fill=(205,192,165),outline=(151,143,123),width=4)
d.polygon([(290,350),(1300,350),(1260,302),(340,302)],fill=(77,95,105))
for j in range(4):
 for i in range(12):
  x=385+i*70;yy=390+j*95
  shade=(85+i%3*12,133+j*5,155+i%3*9)
  d.rounded_rectangle([x,yy,x+52,yy+65],radius=3,fill=shade)
d.rectangle([650,685,950,813],fill=(105,125,133))
for i in range(7): d.rectangle([300-i*13,815+i*12,1300+i*13,823+i*12],fill=(157+i*6,161+i*6,159+i*6))
im.save(campus/'library-front.webp',quality=90)
# Stone panel is original lettering and a neutral background, not copied from school crest/artwork.
panel=Image.new('RGB',(432,920),(163,160,147));arr=np.asarray(panel).astype(float);rng=np.random.default_rng(97);arr=np.clip(arr+rng.normal(0,3,(920,432,1)),0,255).astype(np.uint8);panel=Image.fromarray(arr);d=ImageDraw.Draw(panel)
try:font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',86)
except OSError:
 try:font=ImageFont.truetype('NotoSansCJK-Regular.ttc',86)
 except OSError:font=ImageFont.load_default()
for k,ch in enumerate('校园导览'):
 d.text((216,140+k*155),ch,font=font,fill=(44,59,85),anchor='mm',stroke_width=1)
panel.save(campus/'motto.png')
# Seamless periodic normal field. No third-party texture required.
size=512;x,y=np.meshgrid(np.arange(size)/size*2*np.pi,np.arange(size)/size*2*np.pi)
rng=np.random.default_rng(127);z=np.zeros((size,size),float)
for _ in range(30):
 kx,ky=rng.integers(-14,15,2)
 if kx==0 and ky==0:continue
 f=np.hypot(kx,ky);z+=np.sin(kx*x+ky*y+rng.random()*2*np.pi)/(f**1.1)
dx=(np.roll(z,-1,axis=1)-np.roll(z,1,axis=1))*4
dy=(np.roll(z,-1,axis=0)-np.roll(z,1,axis=0))*4
n=np.stack([-dx,-dy,np.ones_like(dx)],axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
p=root/'water';p.mkdir(parents=True,exist_ok=True);Image.fromarray(np.rint((n+1)*127.5).astype(np.uint8),'RGB').save(p/'waternormals.jpg',quality=95,subsampling=0)
