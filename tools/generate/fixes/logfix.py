# logfix.py in.glb out.glb : lay a log along x, underside level, painted shine on plain bark removed
import sys,numpy as np,glbio; from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt
m=glbio.load(sys.argv[1]); v=m['v'].astype(float); n=m['n'].astype(float); X=glbio.texels(m); ok=~np.isnan(X[...,0]); C=m['im'][ok].astype(float); P=X[ok]; r,g,b=C.T
bark=(r-g>25)&(g>=b-6)&(r-g<95); B=P[bark]; H=v[:,1].max(); B=B[B[:,1]<.62*H]; q=B[:,[0,2]]-B[:,[0,2]].mean(0); w,e=np.linalg.eigh(np.cov(q.T)); a=e[:,1]; a=a*np.sign(a[0]); t=np.arctan2(a[1],a[0]); print('axis turned by',np.degrees(t).round(1),'spread',np.sqrt(w).round(3))
R=np.array([[np.cos(t),0,np.sin(t)],[0,1,0],[-np.sin(t),0,np.cos(t)]]); v=v@R.T; n=n@R.T; Q=B@R.T
for axis,oth,span in ((0,2,.9),):
    x=Q[:,0]; lo,hi=np.percentile(x,[4,96]); E=np.linspace(lo,hi,13); xs=[];ys=[]
    for i in range(12):
        k=(x>=E[i])&(x<E[i+1]); xs.append((E[i]+E[i+1])/2); ys.append(np.percentile(Q[k,1],1.5))
    s=np.polyfit(xs,ys,1)[0]; print('underside',np.round(ys,3),'slope deg',np.degrees(np.arctan(s)).round(1)); d=-np.arctan(s); Z=np.array([[np.cos(d),-np.sin(d),0],[np.sin(d),np.cos(d),0],[0,0,1]]); v=v@Z.T; n=n@Z.T; P2=P@R.T@Z.T
f=m['f']; u=v[f.ravel()]; low=np.percentile(P2[bark][:,1],.8); v-=np.array([(u[:,0].min()+u[:,0].max())/2,low,(u[:,2].min()+u[:,2].max())/2]); m['v']=v.astype('f4'); m['n']=n.astype('f4')
lum=C.mean(1); T=cKDTree(P[bark][::7]); Lb=lum[bark][::7]; Cb=C[bark][::7]; side=P2[:,2]<np.median(P2[bark][:,2])  # the side away from the drawing
k=bark&side; dd,j=T.query(P[k],k=300,workers=6); med=np.median(Lb[j],1); hi=lum[k]>med*1.03; K=C[k]; f_=(np.minimum(lum[k],med*1.03)/lum[k])[:,None]; mc=np.median(Cb[j[:, ::10]],1); w=np.clip((lum[k]/med-1.03)/.15,0,1)[:,None]; K=K*f_*(1-w)+w*mc*1.0; C[k]=K; print('shine softened on',hi.sum(),'texels')
im=np.zeros_like(m['im']); im[ok]=C; i=distance_transform_edt(~ok,return_distances=False,return_indices=True); m['im']=im[i[0],i[1]].astype('f4'); glbio.save(m,sys.argv[2]); print('min y',m['v'][f.ravel()][:,1].min().round(3),'size',np.ptp(m['v'][f.ravel()],axis=0).round(3))
