# clean.py outdir drawing.png ... : crisp edge, no loose specks, plain colour under the transparent pixels
import sys,numpy as np; from PIL import Image; from scipy import ndimage as nd
for f in sys.argv[2:]:
    a=np.array(Image.open(f).convert('RGBA')).astype(np.float32); al=np.clip((a[...,3]-24)/(245-24),0,1)
    l,n=nd.label(al>.3); s=np.bincount(l.ravel()); s[0]=0; keep=np.isin(l,np.where(s>150)[0]); al*=nd.binary_dilation(keep,iterations=2)
    solid=al>.97; i=nd.distance_transform_edt(~solid,return_distances=False,return_indices=True); rgb=a[...,:3][i[0],i[1]]
    Image.fromarray(np.dstack([rgb,al*255]).round().astype(np.uint8)).save(sys.argv[1]+'/'+f.split('/')[-1]); print(f.split('/')[-1],'dropped',int((s>0).sum()-(s>150).sum()),'pieces, semi %.1f%%'%(((al>0)&(al<1)).mean()*100))
