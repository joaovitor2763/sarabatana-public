import sys
from concurrent.futures import ThreadPoolExecutor
from gen import gen
B='Game interface icon in a soft 3D clay cartoon style matching the reference picture: rounded, plump, warm light, clean readable silhouette, centered, filling the frame. '
E=' Plain transparent background, no text, no shadow, no frame.'
R=['/work/sarabatana/alvo/lago.jpg']; W=['/work/imp/blowgun.png']
I={'heart':(B+'One glossy coral pink heart with a thick cream outline.',R),'thorn':(B+'One short bamboo dart with a fluffy white cotton tuft, pointing diagonally to the upper right.',W),
'frog':(B+'One short bamboo dart with a teal green cotton tuft and a tiny green poison drop on its tip, pointing diagonally to the upper right.',W),'fire':(B+'One short bamboo dart with a glowing orange cotton tuft and a small flame on its tip, pointing diagonally to the upper right.',W),
'blow':(B+'A cream white swirl of blown wind, three curling lines, thick and rounded.',R),'jump':(B+'One cream white rabbit-like foot print arrow: a plump rounded upward arrow in cream white.',R),'dash':(B+'Two plump rounded chevrons pointing right with small speed lines, cream white.',R),
'roar':(B+'The happy roaring face of this white creature with antlers, eyes shut, mouth wide open, head only.',['/repo/tools/refs/hero_roar.png']),'face':(B+'Portrait of this white creature with antlers and orange scarf, head and scarf only, calm, front view.',['/repo/tools/refs/hero_front.png'])}
def f(k):
  try: gen(f'/work/imp/ui_{k}.png',I[k][0]+E,I[k][1],'1:1',background='transparent')
  except Exception as e: print(k,repr(e)[:200])
def logo(_):
  try: gen('/work/imp/ui_logo.png','Game logo lettering that reads exactly "Sarabatana" in one line: plump rounded hand carved letters in cream with a thick dark brown outline, soft 3D clay finish, a green bamboo blowgun with red cloth wraps lying under the word, one pink hibiscus and a small white cotton puff at the corners. Cute, warm, matching the reference world. Plain transparent background, no other text.',R+W,'16:9',background='transparent')
  except Exception as e: print(repr(e)[:200])
with ThreadPoolExecutor(10) as p: x=[p.submit(f,k) for k in I]+[p.submit(logo,0)]; [a.result() for a in x]
