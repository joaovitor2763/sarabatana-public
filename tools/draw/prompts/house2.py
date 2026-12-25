from gen import gen
from concurrent.futures import ThreadPoolExecutor
R='/repo/tools/refs/'
B=('One single small storybook house as a clean 3D game asset, from the same village and by the same sculptor as the house in the first picture: same materials, same thick rounded shapes, same palette, same red wooden door with a gold ring, same warm yellow window. But a clearly different silhouette: %s Seen from the front, slightly to the right and slightly above, the complete house in frame with margin, nothing else. Soft matte clay and felt look, no thin parts, even soft light, no ground, no cast shadow, plain light grey background. No text.')
J={'s_house_mushroom':'a tall house in a giant mushroom: thick cream stem as the wall, a wide plump coral red cap with raised cream dots as the roof, two round windows one above the other, a tiny wooden balcony under the cap, a coil of rope at the side.',
's_house_stump':'a low wide house carved in a huge old tree stump: chunky brown bark with painted cream leaf marks, thick spreading roots that frame the door, a flat roof of moss with small flowers and a tiny watch-hut with a leaf hat on top, a short rounded ladder leaning at one side.',
's_house_twin':'two round clay huts of different heights joined together, the tall one with a pointed roof of layered pink petals like an upside-down flower, the low one with a dome of green leaves, a round window on each, a barrel and a full sack beside the door.'}
def go(k): gen(k+'.png',B%J[k],[R+'s_house.png',R+'scenes/c_village.jpg'],'1:1')
with ThreadPoolExecutor(3) as ex: list(ex.map(go,J))
from PIL import Image
W=Image.new('RGB',(2400,2400))
for i,k in enumerate(['s_house']+list(J)): W.paste(Image.open(k+'.png').convert('RGB').resize((1200,1200),Image.LANCZOS),(i%2*1200,i//2*1200))
W.save('/work/sarabatana/comparacao/5-casas-desenho.jpg',quality=92);W.resize((1200,1200)).save('/tmp/ho.jpg')
