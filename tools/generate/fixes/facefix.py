# facefix.py in out : lifts grey smudges on the skin near the eyes to the smooth skin colour around them; eyes, blush, smile and hair stay
import sys,numpy as np; sys.path.insert(0,'.'); import glbio; from scipy.spatial import cKDTree
m=glbio.load(sys.argv[1]); X=glbio.texels(m); ok=~np.isnan(X[...,0]); P=X[ok]; C=m['im'][ok].copy(); y=P[:,1]/m['v'][:,1].max()
N=np.full(m['im'].shape,0,'f4')
eye=(C.max(1)<125)&(y>.6)&(y<.77)&(P[:,2]>.05)&(np.abs(P[:,0])<.13); t=cKDTree(P[eye]); d=t.query(P,distance_upper_bound=.06)[0]
for s in (-1,1): e=P[eye&(P[:,0]*s>0)]; print('eye',s,e.min(0).round(3),e.max(0).round(3),len(e))
top=P[eye,1].max(); pink=(C[:,0]-C[:,1]>52)
reg=(P[:,2]>.05)&(d<.055)&(P[:,1]<top+.004)&~eye&~pink
# the smooth skin: a robust quadratic in x,y,z fitted to the lighter half
fe=lambda p:np.stack([np.ones(len(p)),p[:,0],p[:,1]-.6,p[:,0]**2,(p[:,1]-.6)**2,p[:,0]*(p[:,1]-.6)],1)
g=reg&(d>.008); w=np.ones(g.sum()); F=fe(P[g])
for _ in range(12):
    K=np.linalg.lstsq(F*w[:,None],C[g]*w[:,None],rcond=None)[0]; r=(C[g]-F@K).mean(1); w=np.where(r<-3,.05,1/(1+(r/6)**2))
S=np.zeros_like(C); S[reg]=fe(P[reg])@K; low=S.mean(1)-C.mean(1); print('skin',np.median(S[reg],0).round(),'texels darker by 4+:',int((reg&(low>4)).sum()),'of',int(reg.sum()))
a=np.zeros(len(P)); a[reg]=np.clip((low[reg]-1)/5,0,1)*np.clip((d[reg]-.0035)/.003,0,1)*np.clip((.055-d[reg])/.012,0,1)*np.clip((55-(C[reg,0]-C[reg,1]))/10,0,1)
sm=(np.abs(P[:,0]-.005)<.016)&(np.abs(y-.62)<.02); a[sm]=0
C=C*(1-a[:,None])+S*a[:,None]; im=m['im'].copy(); im[ok]=C; m['im']=im; glbio.save(m,sys.argv[2])
