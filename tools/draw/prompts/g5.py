from gen import gen
from concurrent.futures import ThreadPoolExecutor as X
from PIL import Image
N={'scamp':'','thief':' The loot sack hangs on the back.','slinger':'','bomber':'','brute':'','shaman':'','ogre':' The mossy hump with mushrooms covers the upper back.'}
def f(k):
    try: gen(k+'_back.png',"Draw the exact back view (camera directly behind, straight on, silhouette mirrored left to right) of this same character. No face visible, only the back of the head, headgear, ears, clothes, belt, legs."+N[k]+" Exactly the same proportions, colours, costume, scale, position in the frame and finish. Same A-pose with arms away from the body. Flat even light, no ground, no shadow, plain transparent background.",[k+'.png'],aspect='1:1',background='transparent')
    except Exception as e: print(k,str(e)[:200])
with X(7) as x: list(x.map(f,N))
o=Image.new('RGB',(2100,600),(150,170,150))
for i,k in enumerate(N):
    for j,s in enumerate(('','_back')):
        m=Image.open(k+s+'.png').convert('RGBA');m.putalpha(m.getchannel('A').point(lambda v:0 if v<100 else min(255,int((v-100)*255/140))));m.save('/repo/tools/refs/'+k+s+'.png');m=m.resize((300,300));o.paste(m,(i*300,j*300),m)
o.save('backs.jpg')
