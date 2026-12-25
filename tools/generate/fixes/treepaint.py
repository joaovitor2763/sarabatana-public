# treepaint.py in.glb out.glb drawing.png : take the painted-in light out of the trunk, bring the pink to the drawing's
import sys,numpy as np,glbio; from PIL import Image; from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt
i,o,dr=sys.argv[1:4]; m=glbio.load(i); X=glbio.texels(m); ok=~np.isnan(X[...,0]); P=X[ok]; C=m['im'][ok].astype('f8')
D=np.asarray(Image.open(dr).convert('RGB').resize((700,700))).reshape(-1,3).astype(float)
pk=lambda c:(c[:,0]-c[:,1]>70)&(c[:,2]-c[:,1]>12)&(c[:,0]>150); a=np.median(D[pk(D)],0); b=np.median(C[pk(C)],0); print('pink drawing',a.round(),'model',b.round(),'share',pk(C).mean().round(2))
w=np.clip(((C[:,0]-C[:,1])-45)/40,0,1)*np.clip(((C[:,2]-C[:,1])-5)/20,0,1); C+=w[:,None]*(a-b)*.8
lum=C.mean(1); sat=C.max(1)-C.min(1); top=P[:,1].max(); rad=np.hypot(P[:,0],P[:,2]); br=(w<.05)&(C[:,2]<C[:,1]+6)&(C[:,0]>C[:,1]-14)&(lum<170)&(P[:,1]<.62*top)&~((C[:,1]>C[:,0]+4)&(sat>70)); leaf=(C[:,1]>C[:,0]+2)&(sat>75); br&=~leaf
s=np.where(br)[0]; s=s[np.random.default_rng(0).permutation(len(s))[:60000]]; T=cKDTree(P[s]); q=np.where(br)[0]; sub=q[::12]; d,j=T.query(P[sub],k=500,workers=6); low=C[s][j].mean(1); d2,j2=cKDTree(P[sub]).query(P[q],k=6,workers=6); lw=1/(d2+1e-4); L=(low[j2]*lw[...,None]).sum(1)/lw.sum(1)[:,None]
tg=np.median(D[(D[:,0]>D[:,2]+30)&(np.abs(D[:,0]-D[:,1])<40)&(D.mean(1)<170)&(D.mean(1)>80)],0); h=P[q,1]/top; T2=tg[None]*(1.02-.10*np.clip(1-h/.12,0,1)-.10*np.clip((h-.40)/.2,0,1))[:,None]; print('trunk target',tg.round(),'texels',len(q)); k=.85; C[q]=C[q]*(1-k)+k*np.clip(C[q]/L,.7,1.4)*T2
im=np.zeros_like(m['im']); im[ok]=C; n=distance_transform_edt(~ok,return_distances=False,return_indices=True); m['im']=np.clip(im[n[0],n[1]],0,255).astype('f4'); glbio.save(m,o); print('saved')
