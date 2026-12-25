# bands.py : glowing mushrooms: behind each cap, wipe the smeared cream marks and carry the front band round in one clean line
from caps import *
from scipy.interpolate import PchipInterpolator
A=[((90,.508),(195,.447),(298,.478),.0085),((105,.712),(180,.65),(232,.682),.009),((62,.365),(180,.322),(275,.356),.007),((86,.451),(180,.437),(258,.503),.0085),((95,.247),(185,.228),(275,.259),.0055)]
im=m['im'].astype('f4');D=C.copy()
for (k,c,s),(lo,hi),(p0,p1,p2,w) in zip(caps,box,A):
    r=np.hypot(P[:,0]-c[0],P[:,2]-c[2]);th=np.degrees(np.arctan2(P[:,0]-c[0],P[:,2]-c[2]))%360
    t=cKDTree(P[k][::2]);b=np.where((P>lo).all(1)&(P<hi).all(1))[0];b=b[t.query(P[b],distance_upper_bound=.03)[0]<.03]
    h=P[b,1]-(c[1]-s[1]/2);rr=r[b]>np.interp(h/s[1],[0,.45,.8,1],[.62,.5,.2,0])*min(s[0],s[2])/2
    b=b[rr&(h>.12*s[1])]
    arc=(th[b]>p0[0])&(th[b]<p2[0]);d=C[b];pale=(d[:,0]>.62*d[:,1])  # clean teal has little red
    from scipy.spatial import cKDTree as K
    pal=np.zeros(len(b),bool);tp=K(P[b][pale]);pal=tp.query(P[b],distance_upper_bound=.006)[0]<.006
    e=arc&pal;src=arc&~pal;dd,j=K(P[b][src]).query(P[b][e],k=80);ww=1/(dd+.01)**2;D[b[e]]=(C[b][src][j]*ww[...,None]).sum(1)/ww.sum(1)[:,None]
    f_=PchipInterpolator([p0[0],p1[0],p2[0]],[p0[1],p1[1],p2[1]]) if False else None
    ends=[]
    for q,sg in ((p0,-1),(p2,1)):  # where the front band really ends, and how it slopes there
        w1=(np.abs((th[b]-(q[0]+sg*5))%360-0)<0); u_=((th[b]-q[0])*sg)%360; z=(u_<13)&(d[:,0]>150)&(np.abs(P[b,1]-q[1])<.045); near_=z&(u_<5); y1=np.median(P[b,1][near_]) if near_.sum()>5 else q[1]; g_=np.polyfit(u_[z],P[b,1][z],1)[0]*sg if z.sum()>12 else 0; ends.append((y1,np.clip(g_,-.0015,.0015))); print('  end',q,'->',round(float(y1),3),round(float(g_),5),z.sum())
    from scipy.interpolate import CubicHermiteSpline
    H=CubicHermiteSpline([p0[0],p1[0],p2[0]],[ends[0][0],p1[1],ends[1][0]],[ends[0][1],0,ends[1][1]])
    x=(th[b]-p0[0])/(p2[0]-p0[0]);xm=(p1[0]-p0[0])/(p2[0]-p0[0]);y=H(np.clip(th[b],p0[0],p2[0]))
    cream=np.median(C[b][pale&~arc&(C[b][:,0]>185)],0);a=np.clip((w-np.abs(P[b,1]-y))/.0025+.5,0,1)*arc;a=a[:,None];D[b]=D[b]*(1-a)+cream*a
    lit=np.clip((D[b][:,1]-150)/70,0,1)*np.clip((.55-h[rr&(h>.12*s[1])]/s[1])/.25,0,1)*(D[b][:,0]<.62*D[b][:,1]);D[b]=D[b]*(1-.55*lit[:,None])+np.array([112,255,228.])*.55*lit[:,None]
    u=k&(P[:,1]<c[1])&(r<.55*min(s[0],s[2])/2*1.6)&(C[:,1]>140);q_=np.setdiff1d(np.where(u)[0],b);D[q_]=D[q_]*.6+np.array([112,255,228.])*.4
    print(c.round(2),'wiped',e.sum(),'clean',src.sum(),'cream',cream.round())
from scipy import ndimage as nd
im[ok]=D;ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);im=im[ix[0],ix[1]];m['im']=im.astype(m['im'].dtype)
# the moss reaches the ground all round
G.save(m,'../out/s_shroomglow/s_shroomglow.glb')
