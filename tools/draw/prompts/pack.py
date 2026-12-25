from PIL import Image
import numpy as np
from scipy import ndimage as nd
U='/work/imp/ui/';O='/repo/a/'
def op(k):
  m=Image.open(U+k+'.png').convert('RGBA');a=np.array(m);
  L,n=nd.label(a[...,3]>90);
  if n>1 and k not in('g1','g2','icons'):
    s=np.bincount(L.ravel());s[0]=0;keep=s>s.max()*.004;a[...,3]=np.where(keep[nd.maximum_filter(L,3)]|0,a[...,3],0)
  a[...,3][a[...,3]<12]=0
  return a
def trim(a): 
  y,x=np.where(a[...,3]>40);return Image.fromarray(a[y.min():y.max()+1,x.min():x.max()+1])
for k,w in(('btn',960),('plank',840),('ribbon',1040),('card',900),('felt',640),('board',860),('nap',640),('offer',640)):
  m=trim(op(k));m=m.resize((w,round(m.height*w/m.width)),3);m.save(O+f'm_{k}.webp',quality=86,method=6);print(k,m.size,__import__('os').path.getsize(O+f'm_{k}.webp')//1024)
def cells(k,c):
  a=op(k);L,n=nd.label(nd.binary_dilation(a[...,3]>60,iterations=1));sl=nd.find_objects(L);sl=sorted([(s,(L[s]==i+1).sum()) for i,s in enumerate(sl)],key=lambda t:-t[1])[:8];sl=[s for s,_ in sl];sl.sort(key=lambda s:((s[0].start+s[0].stop)//2>a.shape[0]*.25*1.6,s[1].start));r=[]
  for s in sl:
    m=trim(a[s]);q=max(m.size);o=Image.new('RGBA',(q,q));o.paste(m,((q-m.width)//2,(q-m.height)//2));r.append(o.resize((c,c),3))
  return r
for out,K,c in(('m_perks',('g1','g2'),190),('m_icons',('icons',),120)):
  I=sum((cells(k,c) for k in K),[]);s=Image.new('RGBA',(c*4+0,c*(len(I)//4)))
  for i,m in enumerate(I): s.paste(m,(i%4*c,i//4*c))
  s.save(O+out+'.webp',quality=88,method=6);print(out,len(I),s.size,__import__('os').path.getsize(O+out+'.webp')//1024);b=Image.new('RGB',s.size,(90,120,160));b.paste(s,(0,0),s);b.save(f'/tmp/{out}.png')
