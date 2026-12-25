from PIL import Image,ImageDraw
import sys,os
def sheet(out,L,c=5,z=480):
  L=[n for n in L if os.path.exists(n)]; o=Image.new('RGB',(c*z,z*((len(L)+c-1)//c)),(164,146,136))
  for i,n in enumerate(L):
    m=Image.open(n).convert('RGBA').resize((z,z),3); o.paste(m,(i%c*z,i//c*z),m)
  o.save(out,quality=88)
P=['paina_natal','scamp_natal','thief_natal','slinger_natal','bomber_natal','brute_natal','shaman_natal','ogre_natal','papai_noel','capivara']
sheet('v/pers.jpg',[f'm/{n}{s}.png' for a in (0,5) for s in ('','_back') for n in P[a:a+5]])
sheet('v/pecas.jpg',sorted(f'm/{n}' for n in os.listdir('m') if n.startswith('s_')))
sheet('v/armas.jpg',sorted(f'm/{n}' for n in os.listdir('m') if n.startswith('w_')))
G=lambda n:n if os.path.exists(n) else None
D='tools/shots/natal/'; os.makedirs(D,exist_ok=True)
C=['m/paina_natal','krampus','breu','m/papai_noel','m/capivara','m/scamp_natal','m/thief_natal','m/slinger_natal','m/bomber_natal','m/brute_natal','m/shaman_natal','m/ogre_natal']
sheet(D+'personagens.jpg',[c+s+'.png' for a in (0,4,8) for s in ('','_back') for c in C[a:a+4]],4,640)
sheet(D+'fabrica-vila-e-enfeites.jpg',['s_factory.png','s_factory_back.png','m/s_house_neve.png','m/s_house_cone_neve.png','m/s_house_mushroom_neve.png','m/s_house_stump_neve.png','m/s_house_twin_neve.png','m/s_stall.png','m/s_ginger.png','m/s_lantern_neve.png','s_fir.png','m/s_fir_natal.png','s_candypost.png','s_snowman.png','s_sleigh.png','s_presents.png','m/s_wreath.png','m/s_bell.png','m/s_stocking.png','m/s_guard.png','m/s_tapir.png','m/s_rock_neve.png','m/s_log_neve.png','m/s_stump_neve.png'],6,480)
sheet(D+'armas.jpg',['m/w_candy.png','m/w_firclub.png','m/w_icestaff.png','m/w_snuffer.png','m/w_birch.png'],5,512)
sheet('v/fix.jpg',['m/paina_natal_back.png','m/papai_noel_back.png'],2)
