# hutcolor.py in.glb out.glb wall(r,g,b) cloth(r,g,b) : recolour the gourd wall and the red cloth, keep their shading. Same rule is short enough for a shader
import sys,numpy as np,glbio
m=glbio.load(sys.argv[1]); a=m['im'].astype(float); W=np.array(eval(sys.argv[3]),float); K=np.array(eval(sys.argv[4]),float); r,g,b=np.moveaxis(a,-1,0); mx=a.max(-1); s=(mx-a.min(-1))/np.maximum(mx,1); h=(g-b)/np.maximum(r-b,1)   # 0 red, .5 orange, 1 yellow
st=lambda x,lo,hi: np.clip((x-lo)/(hi-lo),0,1)
wall=st(s,.55,.66)*st(h,.28,.36)*(1-st(h,.68,.78))*st(r,165,195)*(r>g)
cloth=st(s,.42,.52)*(1-st(h,.16,.26))*st(r,95,120)*(r>=g)*(1-st(b-g,18,34))
L=(.3*r+.59*g+.11*b); lw=np.median(L[wall>.9]); lc=np.median(L[cloth>.9]); print('wall %.1f%% median light %.0f colour %s | cloth %.1f%% light %.0f'%((wall>.5).mean()*100,lw,np.median(a[wall>.9],0),(cloth>.5).mean()*100,lc))
for w,T,l in ((wall,W,lw),(cloth,K,lc)): a=a*(1-w[...,None])+w[...,None]*np.clip(T*(L/l)[...,None],0,255)
m['im']=a.astype('f4'); glbio.save(m,sys.argv[2])
