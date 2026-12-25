# menhir.py in.glb out.glb : upright, wide slab with a slanted top, narrower upwards, lilac-grey stone
import sys,numpy as np,glbio
m=glbio.load(sys.argv[1]); v=m['v'].astype(float); X=glbio.texels(m); ok=~np.isnan(X[...,0]); P=X[ok]; C=m['im'][ok].astype(float); H=v[:,1].max()
rock=(C[:,0]>C[:,1]+22)&(C[:,2]>C[:,1]-25)&(C[:,0]-C[:,1]<95); c=[]; ys=np.linspace(.22,.72,9)*H
for y in ys: q=P[rock&(abs(P[:,1]-y)<.03*H)]; c.append([(np.percentile(q[:,a],3)+np.percentile(q[:,a],97))/2 for a in (0,2)])
c=np.array(c); kx,kz=np.polyfit(ys,c[:,0],1),np.polyfit(ys,c[:,1],1); print('lean x %.2f z %.2f'%(kx[0],kz[0]),'H',H)
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def warp(p):
    p=p.astype(float).copy(); y=p[:,1].copy(); h=y/H; p[:,0]-=kx[0]*y; p[:,2]-=kz[0]*y; ax,az=kx[1],kz[1]; x=p[:,0]-ax; z=p[:,2]-az
    w=S(.10,.30,h); s=1.42-.62*S(.25,1.,h); x=x*(1+(s-1)*w); z=z*(1+((1.05-.30*S(.3,1,h))-1)*w); x+=.05*w*np.sin(h*4.2)
    y=y+S(.55,.95,h)*(.75*x)-.06*H*S(.8,1,h); return np.c_[x,y,z]
Q=warp(v); m['v']=Q.astype('f4'); f=m['f']; k=np.unique(np.round(v*2e4).astype(int),axis=0,return_inverse=True)[1].ravel(); g=np.cross(Q[f[:,1]]-Q[f[:,0]],Q[f[:,2]]-Q[f[:,0]]); N=np.zeros((k.max()+1,3)); [np.add.at(N,k[f[:,a]],g) for a in range(3)]; N=N[k]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; m['n']=N.astype('f4'); m['v'][:,1]-=m['v'][:,1].min()
im=m['im'].astype(float); r,gg,b=im[...,0],im[...,1],im[...,2]; q=gg/np.maximum(r,1); w=np.clip((q-.50)/.05,0,1)*np.clip((.72-q)/.05,0,1)*np.clip((b-gg+34)/14,0,1); from scipy.ndimage import uniform_filter; XX=np.nan_to_num(X,nan=9.); d=np.linalg.norm(XX-np.array([-0.128, 0.117, 0.035]),axis=-1); w=w*np.clip((d-.10)/.02,0,1); foot=np.clip((.17-XX[...,1])/.03,0,1)*np.clip((.10-XX[...,2])/.03,0,1)*np.clip((r-gg-18)/12,0,1); w=np.maximum(w,foot)*np.clip((d-.10)/.02,0,1); w=np.clip(uniform_filter(w,3)*1.1,0,1)
lum=(.3*r+.59*gg+.11*b)[...,None]; stone=lum*np.array([1.07,.95,1.22]); im=im*(1-w[...,None]*.92)+stone*w[...,None]*.92; m['im']=np.clip(im,0,255).astype('f4'); glbio.save(m,sys.argv[2]); print('size',np.ptp(Q,axis=0).round(3))
