from concurrent.futures import ThreadPoolExecutor
from gen import gen
P='/work/imp/pose/'; K=' Keep the character exactly the same: colours, proportions, clay finish, scarf with white leaf pattern, no loose scarf ends, standing on both feet with legs apart and slightly bent, whole body in frame, nothing cut off, plain transparent background, no shadow, no text.'
A='Remove the blowgun completely, there is no object in the picture. Both short arms stay bent with the elbows down, and both small hands stay raised in front of the mouth, one behind the other, each closed in a loose fist around empty space as if holding an invisible tube. Both cheeks are fully puffed out with held breath, and the lips are pursed into a small round pink kiss. Eyes open.'
I={'aim_34':(A+K,[P+'inhale.png','/repo/tools/refs/hero_puff.png']),
'aim_front':('Straight front view. '+A+' The two hands are just below the mouth so that the whole face stays visible.'+K,['/repo/tools/refs/hero_puff.png',P+'inhale.png'])}
def f(k):
  try: gen(f'/work/imp/{k}.png',I[k][0],I[k][1],'1:1',background='transparent')
  except Exception as e: print(k,repr(e)[:300])
with ThreadPoolExecutor(2) as p: list(p.map(f,I))
