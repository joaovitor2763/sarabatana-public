import numpy as np,glbio as G
from scipy import ndimage as nd
p='../out/s_spire/s_spire.glb';m=G.load(p);T=G.texels(m);ok=~np.isnan(T[...,0]);P=T[ok];im=m['im'].astype(float);C=im[ok];top=m['v'][:,1].max()
d=np.hypot(P[:,0]+.048,P[:,1]-.482);r,g,b=C.T;stone=(b>g*1.05);w=np.clip((.095-d)/.022,0,1);w=w*w*(3-2*w)*(P[:,2]<.01)*stone
ring=(d>.09)&(d<.15)&(P[:,2]<.0)&stone;pk=r>b*1.0;base=np.median(C[ring&~pk],0);cream=np.median(C[ring&pk],0);print(base,cream,(w>0).sum())
a=np.arctan2(P[:,0],P[:,2]);y=P[:,1]+.018*np.sin(a*2+.6)+.010*np.sin(a*5+P[:,1]*9)-.06*np.sin(a-.4)*.6
D=np.repeat(base[None],len(P),0)*(1+.03*np.sin(P[:,1:2]*37+P[:,:1]*51))
for c0,W in ((.47,.012),(.56,.008),(.60,.012),(.70,.010),(.36,.006)):
    k=np.clip((W*(1+.5*np.sin(a*3+c0*20))-np.abs(y-c0*top))/.004+.5,0,1);D=D*(1-k[:,None])+cream*k[:,None]
im[ok]=C*(1-w[:,None])+D*w[:,None];ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);im=im[ix[0],ix[1]];m['im']=np.clip(im,0,255).astype(m['im'].dtype);G.save(m,p,94)
