# Render a looping point sculpture to ffmpeg over stdout.
import numpy as np,sys
from PIL import Image,ImageFilter,ImageChops
rng=np.random.default_rng(12)
n=48000
layer=rng.integers(0,4,n)
u=rng.uniform(0,1,n)
v=rng.integers(-17,18,n)/17
a=rng.integers(0,9,n)*2*np.pi/9+layer*.34
w=np.sin(u*np.pi)**.85*v
light=(.35+.65*rng.random(n))*(.45+.55*abs(v))
stars=rng.random((3,1400))
for i in range(144):
 t=i*np.pi/72
 k=.5-.5*np.cos(t)
 angle=.32+layer*.285+.5*(1-k)+u*.19
 length=(290-layer*41)*u
 r=length*np.cos(angle)
 theta=a+t*2/9+u*.25
 x=r*np.cos(theta)-w*61*np.sin(theta)
 z=r*np.sin(theta)+w*61*np.cos(theta)
 y=length*np.sin(angle)+w*w*35+24*np.sin(u*5)
 X=(480+x*1.35).astype(int)
 Y=(342-y*1.22+z*.39).astype(int)
 frame=np.zeros((540,960,3),np.uint8)
 frame[:]=[5,12,16]
 frame[(stars[0]*540).astype(int),(stars[1]*960).astype(int)]=(stars[2,:,None]*(65+54*np.cos(t+stars[0,:,None]*30))).astype('uint8')
 rgb=np.stack([235-105*u,128+110*u,50+205*u],1)*light[:,None]
 frame[Y,X]=rgb
 frame[398:]=frame[397:255:-1]//3
 for j in range(398,540):frame[j]=np.roll(frame[j],int((j-394)*.14*np.sin(j*34+t*3)),axis=0)
 im=Image.fromarray(frame)
 sys.stdout.buffer.write(ImageChops.add(im,im.filter(ImageFilter.GaussianBlur(4))).tobytes())
