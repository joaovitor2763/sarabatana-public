from concurrent.futures import ThreadPoolExecutor
from gen import gen
B='Seamless tileable game texture seen straight from above, flat even light, no shadows cast from outside, no perspective, evenly spread detail, no single object standing out, soft 3D clay cartoon style of the reference picture. '
R=['/work/sarabatana/alvo/lago.jpg']
I={'grass':'Short, soft, plump grass tufts and moss in fresh spring green with warm yellow green tips, a few very small clover leaves. No flowers.','petals':'Many fallen soft pink flower petals lying densely over short fresh green grass, petals in two tones of light pink, some grass showing between them.','path':'Packed warm sandy earth path in peach and soft terracotta, with small rounded pebbles half sunk in it and soft worn ridges.','rock':'Smooth rounded lilac grey stone with soft rosy lichen patches and faint soft cracks.'}
def f(k):
  try: gen(f'/work/imp/t_{k}.png',B+I[k],R,'1:1')
  except Exception as e: print(k,repr(e)[:300])
with ThreadPoolExecutor(4) as p: list(p.map(f,I))
