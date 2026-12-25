from concurrent.futures import ThreadPoolExecutor
from gen import gen
D={'club':'spiked wooden club','hammer':'stone hammer tied with rope','sling':'Y-shaped slingshot holding a small clay pot','bomb':'round gourd bomb with a short rope fuse and no flame, no smoke','staff':'twisted root staff with a teal crystal','ogreclub':'big mossy tree-trunk club'}
def f(k): 
  try: return k,gen(f'/work/imp/w_{k}.png',f'The exact same {D[k]} as in the reference picture, alone, whole, standing perfectly upright, seen straight from the front, centered and filling the height. Same soft clay cartoon finish, same colours and carvings. Even soft light, no shadow on the ground, no glow, no text, transparent background.',[f'/work/imp/w_{k}_src.png'],'1:1')
  except Exception as e: return k,repr(e)[:200]
with ThreadPoolExecutor(6) as p:
  for r in p.map(f,D): print(r)
