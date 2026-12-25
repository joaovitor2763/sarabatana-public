import sys; sys.path.insert(0,'/work/imp'); from gen import gen
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S='/work/shots/'; O='/work/imp/r2/'; R='/repo/tools/refs/'; K='/work/imp/key.png'
def q(f,i,w=900,h=700): im=Image.open(S+f).crop(((i%2)*w,(i//2)*h,(i%2+1)*w,(i//2+1)*h)); p=O+f[:-4]+str(i)+'_game.png'; im.save(p); return p
im=Image.open(S+'p-pl.jpg').crop((880,0,1320,592)); im.save(O+'pl_game.png')
rep=("The FIRST image is a screenshot of a real-time 3D game. The SECOND image is the approved art direction. Repaint the screenshot as the finished game: keep the camera, the composition and the position and size of every object exactly, but raise every surface to the quality of the art direction: soft hand-sculpted clay-toy shapes, rounded thick forms, gentle painted gradients, contact shadows where things meet the ground, warm rim light, cool lilac shadows, soft bounce light, luminous haze in the distance. Replace weak parts (flat stretched cliff wall, thin flat grass blades, thin bare palm trunks, smooth cones, plain mushrooms, bare ground edges) with rich sculpted versions in the same place. No text, no interface, no extra characters. ")
prop=("Single 3D game asset, sculpted clay-toy style exactly like the reference images: soft rounded thick forms, matte painted surface with gentle gradients, small Brazilian indigenous painted leaf marks in cream where fitting. Three-quarter front view from slightly above, the whole object visible with margin, centred, even soft light, no cast shadow, no ground plane, fully transparent background. No text. The object: ")
ref=[R+'s_tree.png',R+'s_rock.png',R+'s_plants.png']
J={
 'redo_path':(rep,[q('pls-t.jpg',0),K],'4:3'),'redo_valley':(rep,[q('pls-t.jpg',2),K],'4:3'),'redo_grove':(rep,[q('cr-t.jpg',3),K],'4:3'),'redo_play':(rep+'The white creature is seen from behind, fighting; keep her hair, antlers, ears and scarf.',[O+'pl_game.png',K],'3:4'),
 's_cliff':(prop+"a tall chunk of mountain wall, about as wide as it is high, flat at the back, front made of big rounded stacked rock slabs in warm pink-mauve stone with lilac creases, thick moss cushions and small ferns on every ledge, a few white flowers, one hanging vine.",ref),
 's_menhir':(prop+"a tall narrow standing stone, slightly leaning, rounded top, warm pink-mauve rock with chiselled soft facets, a carved spiral and leaf marks glowing softly in cream on the front, moss cap on top and moss and small ferns at the foot.",ref),
 's_log':(prop+"a short thick fallen tree trunk lying on its side, hollow, chunky bark ridges in warm brown, pale rings at the cut end, moss draped over the top, two small orange mushrooms and a fern growing on it.",ref),
 's_stump':(prop+"a wide low tree stump with thick spreading roots, pale smooth cut top with rings, warm brown bark with cream painted leaf marks, moss on the roots, two little mushrooms at the side.",ref),
 's_mushroom':(prop+"a big bouncy mushroom, very wide plump round cushion cap in coral red with raised cream dots, soft gills visible under the rim, short thick cream stem, moss, two baby mushrooms and tiny ferns at the foot.",ref),
 's_lantern':(prop+"a forest lantern: a crooked wooden post wrapped with orange rope, a curved branch arm, and hanging from it a round woven gourd lantern glowing warm yellow through leaf-shaped holes, moss at the foot.",ref),
 's_grass':(prop+"one round tuft of thick rounded grass blades, chunky and plump like soft clay petals, yellow-green tips and deep green base, curving outward, three tiny white flowers. Wide low clump, very readable simple shapes.",ref),
 's_shroomglow':(prop+"a cluster of five slender glowing turquoise mushrooms of different heights with plump bell caps, softly luminous rims, pale thick stems, moss cushion at the foot.",ref),
}
want=sys.argv[1:] or list(J)
def go(k):
    j=J[k]
    try: return k,gen(O+k+'.png',j[0],j[1],j[2] if len(j)>2 else '1:1',**({} if len(j)>2 else dict(background='transparent')))
    except Exception as e: return k,repr(e)[:200]
with ThreadPoolExecutor(8) as ex:
    for r in ex.map(go,want): print(r)
