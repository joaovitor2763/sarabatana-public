import sys
from gen import gen
from concurrent.futures import ThreadPoolExecutor as X
A='tools/refs/natal/'; R='tools/refs/'
C=" Single full-body image for 3D modelling: neutral standing A-pose, facing the viewer straight on, back straight enough to rig, both arms held away from the body at 40 degrees with relaxed hands, empty hands, legs slightly apart with a clear gap, feet flat. Smooth matte clay toy finish, thick solid shapes, no thin strands, no smoke, no glow, no sparks. No ground, no cast shadow. Flat even soft lighting. Whole figure inside the frame with margin. Plain transparent background. No text."
O=" One single isolated object as a clean 3D game asset, seen from the front, slightly to the right and slightly above, whole object inside the frame with margin. Soft matte clay and felt look, thick rounded shapes, no thin parts, flat even soft light, no glow around it, no smoke, no ground, no cast shadow, no text, plain transparent background."
J={
'krampus':("Take the Krampus from the sheet, the front view: same shaggy charcoal-brown fur in big pointed tufts, wooden mask-like face with ember eyes, long curled red tongue, ridged horns, chain with three round bells, red torn loincloth, one hoof and one clawed foot, wicker basket with toys on the back. Remove the birch switches from the hand."+C,[A+'krampus.jpg',R+'brute.png']),
'breu':("Take the tall lamplighter villain from the sheet, the front view: same brass candle-snuffer bell hat, pale wax face with dripping wax moustache, long soot-indigo coat with silver buttons, high collar, belt with four little glass jars holding coloured lights, grey gloves, dark boots. Remove the pole and the smoke. The coat ends in solid thick ragged points at the shins, both boots and shins clearly visible below it. Make the limbs a little thicker so that it can be modelled."+C,[A+'breu.jpg',R+'shaman.png']),
's_factory':("Santa's toy factory from the picture, the whole building alone, compact and chubby: hollow trunk of a giant paineira with a few thorns in the middle as a tower, cut off at the top under a thick cap of snow with no branches and no leaves; cream and berry red clay walls, big arched red double door with a golden star, great round yellow window above it, bell tower with a golden bell at the left, three short chubby chimneys at the right, side hatch with a red and white awning and a short toy conveyor with presents, candy-striped posts, thick rounded snow on all roofs, a garland of coloured lamps along the eaves."+O,[A+'fabrica.jpg',R+'s_house_twin.png']),
's_fir':("A chubby fir tree with four layers of thick rounded green felt boughs, every layer topped with a thick rounded cushion of snow, short brown trunk, snow at the foot. No decoration."+O,[A+'enfeites.jpg',R+'s_tree.png']),
's_snowman':("The snowman from the sheet: two round snow balls, carrot nose, dark buttons, red knitted hat with a pompom, red scarf, two short thick stick arms."+O,[A+'enfeites.jpg']),
's_presents':("A tidy heap of five wrapped presents of different sizes, red, teal, cream and mustard, thick ribbons and bows, a little snow on top."+O,[A+'enfeites.jpg']),
's_sleigh':("The red wooden sleigh with thick curved golden runners from the sheet, a cushion seat, a little snow on the edges."+O,[A+'enfeites.jpg',A+'fabrica.jpg']),
's_candypost':("The candy-striped red and white post with a golden ring and a round cap of snow, standing in a small mound of snow."+O,[A+'enfeites.jpg']),
}
B={'krampus':" The wicker basket full of toys hangs on the back with two leather straps.",'breu':" The coat has a split tail at the back and the belt runs round.",'s_factory':" The back is simple: cream walls, two round windows, snow on the roofs, the trunk in the middle; bell tower now at the RIGHT, chimneys at the LEFT."}
def f(k):
  try: gen(k+'.png',J[k][0],J[k][1],'1:1',background='transparent')
  except Exception as e: print(k,repr(e)[:300]); return
  if k in B:
    try: gen(k+'_back.png',"Draw the exact back view (camera directly behind, silhouette mirrored left to right) of this same figure or object."+B[k]+" Exactly the same proportions, colours, scale, position in the frame and finish. No face visible. Flat even light, no ground, no shadow, plain transparent background.",[k+'.png'],'1:1',background='transparent')
    except Exception as e: print(k,repr(e)[:300])
ks=sys.argv[1:] or list(J)
with X(8) as x: list(x.map(f,ks))
from PIL import Image
import os
L=[n for k in J for n in (k,k+'_back') if os.path.exists(n+'.png')]
c=Image.new('RGB',(2000,500*((len(L)+3)//4)),(150,170,150))
for i,n in enumerate(L):
  m=Image.open(n+'.png').convert('RGBA').resize((500,500)); c.paste(m,(i%4*500,i//4*500),m)
c.save('v/D.jpg',quality=85); print(L)
