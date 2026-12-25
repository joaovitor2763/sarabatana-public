from gen import gen
from concurrent.futures import ThreadPoolExecutor as X
from PIL import Image
T=" Same proportions, colours, scale, position in the frame and finish. Same A-pose. No face visible. Flat even light, no ground, no shadow, plain transparent background."
J={'thief':"The first image is the front view, the second is a back view with a mistake. Redraw the back view: seen from behind, the loot sack must hang off to the LEFT side of the picture, sticking out past the left shoulder and hip exactly as far as it sticks out on the right in the front view, with its strap crossing the back; the right half of the back stays free.",
'brute':"The first image is the front view, the second is a back view with a mistake. Redraw the back view as a true mirror: the small cream patch on the cape must be on the LEFT shoulder edge of the picture, the cream trouser patch on the RIGHT leg, the red trouser patch on the LEFT leg.",
'shaman':"The first image is the front view, the second is a back view with a mistake. Redraw the back view without any bead necklace: only the hood, robe tatters, white hair and mushroom hat. Mirror the patches left to right compared with the front."}
def f(k): gen(k+'_back.png',J[k]+T,[k+'.png',k+'_back.png'],aspect='1:1',background='transparent')
with X(3) as x: list(x.map(f,J))
o=Image.new('RGB',(1500,1000),(150,170,150))
for i,k in enumerate(J):
    m=Image.open(k+'_back.png').convert('RGBA');m.putalpha(m.getchannel('A').point(lambda v:0 if v<100 else min(255,int((v-100)*255/140))));m.save('/repo/tools/refs/'+k+'_back.png')
    for j,q in enumerate((Image.open('/repo/tools/refs/'+k+'.png'),m)): q=q.resize((500,500));o.paste(q,(i*500,j*500),q)
o.save('fix.jpg')
