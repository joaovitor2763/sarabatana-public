# strandmix.py <folder with fig_hero.jpg, fig_hero_aim.jpg> <out folder> : the grey thread maps (tools/proposals/wool) over the game's pictures; hollows go warm pink, never grey.
# Run once after each rig.py of Paina: a second pass darkens the threads twice
import os,sys,numpy as np; from PIL import Image
wool=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','proposals','wool')
for n,f in (('body','fig_hero'),('aim','fig_hero_aim')):
    a=np.asarray(Image.open(f'{sys.argv[1]}/{f}.jpg').convert('RGB')).astype(float); k=(1-np.asarray(Image.open(f'{wool}/strands_{n}.png')).astype(float)/128)[...,None]*.85; t=np.where(k>0,k*np.array([.50,1.05,.95]),k*np.array([.7,1.,1.])); Image.fromarray(np.clip(a*(1-t),0,255).round().astype('u1')).save(f'{sys.argv[2]}/{f}.jpg',quality=92,subsampling=0)
