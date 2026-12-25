from concurrent.futures import ThreadPoolExecutor
from gen import gen
B='Seamless tileable game texture of a flat surface, seen straight on, flat even light, no perspective, evenly spread detail, no single object standing out, soft 3D clay cartoon style like the reference picture. '
R=['/work/sarabatana/alvo/lago.jpg']
I={'stone':'One continuous smooth face of soft lilac grey rock with gentle rounded vertical ridges, soft hand painted strokes, faint warm pink lichen and faint fine cracks. No separate stones, no plants.','moss':'Plump velvety green moss cushions, soft rounded, golden green tips, very fine fuzzy grain, tiny white flowers here and there.','bark':'Smooth olive green and golden tree bark with soft vertical grain, faint lighter vertical streaks and a few small rounded knots. No plants, no thorns.','bloom':'Dense heap of tiny soft pink cotton candy like blossoms, puffy rounded velvety clusters, light pink highlights and deeper pink between the puffs, fine fuzzy grain.','leaf':'Dense heap of tiny soft rounded green leaves in puffy velvety clusters, golden green highlights and deeper green between the puffs, fine fuzzy grain.'}
def f(k):
  try: gen(f'/work/imp/t_{k}.png',B+I[k],R,'1:1')
  except Exception as e: print(k,repr(e)[:300])
with ThreadPoolExecutor(5) as p: list(p.map(f,I))
