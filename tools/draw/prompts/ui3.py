from concurrent.futures import ThreadPoolExecutor
from gen import gen
F='/repo/tools/refs/hero_front.png';Gf='ui/m_gifts.png'
S=' A sheet of round badges in a perfectly regular grid of 4 columns and 2 rows, evenly spaced with clear gaps, all the same size, on a fully transparent background. Every badge is the round red felt disc with a cream rope rim from the reference, with one big chunky 3D clay icon on it that stays inside the disc. No text, no letters. In reading order: '
A='1 the white antlered creature with cheeks puffed full of air; 2 a plump white wool heart; 3 a sharp brown wooden thorn dart with golden sparkles; 4 three darts with cotton tufts fanning out; 5 a woven quiver full of cotton tufted darts; 6 a dandelion like fluffy seed floating; 7 two running deer legs with small motion lines; 8 a big golden drop of tree sap.'
B='1 a long white pointed bone needle with rings around it; 2 a cute green frog face; 3 a glowing orange firefly bug bursting with light; 4 the white antlered creature roaring with golden sound rings; 5 a big round golden owl eye; 6 a dart with cotton tuft following a curved golden dotted path to a small target; 7 a green leaf; 8 a red berry.'
J=[lambda:gen('ui/g1.png',S[1:]+A,[Gf,F],'16:9',background='transparent'),lambda:gen('ui/g2.png',S[1:]+B,[Gf,F],'16:9',background='transparent'),
lambda:gen('/repo/tools/refs/s_house_cone.png','The purple pointed goblin house from the first reference picture (the violet felt horn shaped houses by the path), drawn alone and large, in exactly the same presentation, camera angle, finish and detail level as the mushroom house in the second reference. A soft violet clay and felt horn with a gently bent rounded tip, a pointed arch doorway with a dark wooden rim, a small round wooden door slightly recessed with rope hinges and a brass ring, glowing amber round windows with wooden frames and crossbars, a stitched felt patch, a small string of red bunting, moss, stones, leaves, white daisies and a little purple mushroom at the foot, one stone step. Whole object visible, centered, plain transparent background, no ground, no shadow, no text.',['/repo/tools/refs/target/path.jpg','/repo/tools/refs/s_house_mushroom.png'],'1:1',background='transparent')]
def r(f):
  try: f()
  except Exception as e: print(repr(e)[:200])
with ThreadPoolExecutor(3) as p: list(p.map(r,J))
