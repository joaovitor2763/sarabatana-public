import sys,os
from gen import gen
from concurrent.futures import ThreadPoolExecutor as X
A='tools/refs/natal/'; R='tools/refs/'
T=" Same pose, proportions, position and scale in the frame as the character in the first image. Neutral standing A-pose, arms held away from the body, legs apart with a clear gap, empty hands, feet flat. Smooth matte clay and felt toy finish, thick solid shapes, no thin strands, no smoke, no glow. No ground, no cast shadow. Flat even soft lighting. Whole figure inside the frame with margin. Plain transparent background. No text."
D="Redress the character of the first image for the Christmas edition: keep exactly the same face, build, skin and proportions, and take the costume from the second image, "
O=" One single isolated object as a clean 3D game asset, seen from the front, slightly to the right and slightly above, whole object inside the frame with margin. Soft matte clay and felt look, thick rounded shapes, no thin parts, flat even soft light, no glow around it, no smoke, no ground, no cast shadow, no text, plain transparent background."
H="Exactly the same house as in the first image, same shape, same colours, same position in the frame, now in winter: thick rounded cushions of snow on the roof, the chimney and every ledge, a holly wreath with a red bow on the door, one garland of round coloured lamps under the eave, a low bank of snow round the foot. Windows warm yellow."
g=lambda t,f:(D+t+T,[R+f+'.png',A+'goblins.jpg'],1)
o=lambda t,*r:(t+O,[*r] or [A+'enfeites.jpg'],0)
h=lambda f,x='':(H+x+O,[R+f+'.png',A+'vila.jpg'],0)
J={
'paina_natal':("Dress the character of the first image with the winter outfit of the second image: deep berry red knitted scarf ring with cream leaves and snowflakes and no loose ends, red mittens with cream wool cuffs, red felt boots with a cream wool rim, a small sprig of holly with red berries at the foot of the antler on the left side of the picture, a small golden bell on the antler on the right side of the picture. Keep the face, hair, ears and body exactly. "+T,[R+'hero_front.png',A+'ficha-paina.jpg'],1),
'scamp_natal':g("the tiny one with the red and cream striped stocking as a hood with a pompom, a ragged little scarf.",'scamp'),
'thief_natal':g("the masked thief: pale hood, dark mask, small scarf, and the loot sack on the back overflowing with wrapped presents.",'thief'),
'slinger_natal':g("the slinger with the pine-cone helmet dusted with snow and a mustard scarf.",'slinger'),
'bomber_natal':g("the bomber with the big round red glass Christmas bauble as a helmet, with cream snowflakes, a golden cap and a rope fuse without flame.",'bomber'),
'brute_natal':g("the brute with the horned bone helmet hung with three small round bells and a thick red shawl with snowflakes.",'brute'),
'shaman_natal':g("the shaman with the mushroom hat under a thick cap of snow with short fat icicles along the rim and a purple robe with snowflakes.",'shaman'),
'ogre_natal':g("the huge ogre with snow and three small snowy fir trees on the mossy hump, a red scarf with a snowflake, and a garland of round yellow lamps wound round one arm.",'ogre'),
'papai_noel':("The Father Christmas from the first image alone, without the staff: short, very round, warm brown skin, swept white cotton beard, berry red felt coat with cream leaf embroidery and wool rim, red hood, tool belt, wooden clogs. Facing the viewer straight on."+T.replace(' Same pose, proportions, position and scale in the frame as the character in the first image.',''),[A+'papai-noel.jpg',R+'hero_front.png'],1),
'capivara':("One of the capybara helpers from the first image alone, without tool or present: standing upright, green felt apron with a cream leaf, striped red and cream scarf. Facing the viewer straight on."+T.replace(' Same pose, proportions, position and scale in the frame as the character in the first image.',''),[A+'papai-noel.jpg',R+'hero_front.png'],1),
's_house_neve':h('s_house'),'s_house_cone_neve':h('s_house_cone'),'s_house_mushroom_neve':h('s_house_mushroom'),'s_house_stump_neve':h('s_house_stump'),'s_house_twin_neve':h('s_house_twin'),
's_lantern_neve':o("The lantern post of the first image with a rounded cap of snow on the post and on the lamp, a big red felt bow tied to the post, a small mound of snow at the foot.",R+'s_lantern.png',A+'enfeites.jpg'),
's_fir_natal':o("The fir tree of the first image, decorated: golden star on top, a few large round red and gold baubles, one thick cream garland.",'s_fir.png',A+'enfeites.jpg'),
's_wreath':o("The holly wreath with a pine cone, red berries, a red bow and a little snow, seen straight from the front."),
's_bell':o("The golden bell with a red bow."),
's_guard':o("The wooden toy guard with a tall red hat, white beard and cream clover marks, standing on a small round wooden base."),
's_tapir':o("The rocking toy tapir with a red saddle cloth on curved wooden rockers."),
's_ginger':o("The gingerbread house with snow icing and round sweets."),
's_stall':o("The small wooden market stall with toys and gingerbread on the counter, a thick snowy roof, a garland with holly and one lantern.",A+'vila.jpg'),
's_stocking':o("Three Christmas stockings, red, green and cream, hanging from one thick wooden rail."),
's_rock_neve':o("The cluster of boulders of the first image under thick rounded snow, a little moss still showing at the sides.",R+'s_rock.png',A+'enfeites.jpg'),
's_log_neve':o("The hollow log of the first image with thick snow along its top and three short fat icicles.",R+'s_log.png',A+'enfeites.jpg'),
's_stump_neve':o("The tree stump of the first image with a thick round cushion of snow on top and a sprig of holly.",R+'s_stump.png',A+'enfeites.jpg'),
'w_candy':o("A red and cream striped candy cane club, wrapped with cord at the grip, standing perfectly upright, hook at the top, seen straight from the front.",A+'goblins.jpg'),
'w_firclub':o("The club made of a small decorated fir tree: thick bare trunk as the handle at the bottom, dense fir boughs at the top with a red bow, bells and baubles, standing perfectly upright.",A+'goblins.jpg'),
'w_icestaff':o("The shaman's twisted root staff with snow, short icicles and an ice-blue crystal, standing perfectly upright.",A+'goblins.jpg'),
'w_snuffer':o("The lamplighter's tall wooden pole with brass fittings ending in a brass candle-snuffer cone at the top, thick enough to model, standing perfectly upright.",A+'breu.jpg'),
'w_birch':o("A thick bundle of birch switches tied with rope at the grip, standing upright.",A+'krampus.jpg'),
}
BK={'paina_natal':[R+'hero_back.png',A+'ficha-paina.jpg'],'thief_natal':[],}
def f(k):
  t,r,b=J[k]; p='m/'+k+'.png'
  try:
    if not os.path.exists(p): gen(p,t,r,'1:1',background='transparent')
    if b and not os.path.exists('m/'+k+'_back.png'):
      base=k.replace('_natal',''); own=R+base+'_back.png'; rr=[p]+([own] if os.path.exists(own) else BK.get(k,[]))
      gen('m/'+k+'_back.png',"Draw the exact back view of the character of the first image: camera directly behind, silhouette mirrored left to right, whatever sits on the left in the front view sits on the right here. "+("The second image is the back view of the same character in the old costume: keep that back and change only the costume. " if len(rr)>1 else "")+"No face visible. Exactly the same proportions, colours, costume, scale, position in the frame and finish, same A-pose. Flat even light, no ground, no shadow, plain transparent background.",rr,'1:1',background='transparent')
  except Exception as e: print(k,repr(e)[:300])
ks=sys.argv[1:] or list(J)
with X(12) as x: list(x.map(f,ks))
