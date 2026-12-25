import sys
from concurrent.futures import ThreadPoolExecutor
from gen import gen
F='/repo/tools/refs/hero_front.png'; H,Gf,Ps,Rs=['ui/m_%s.png'%k for k in('home','gifts','pause','result')]
T=' Same materials, colours, light and finish as in the reference. Isolated on a plain fully transparent background, nothing else in the picture, no text, no letters, no shadow on the ground, straight front view, perfectly horizontal, centered, filling the picture width.'
C=' The exact same white creature with orange antlers, long floppy ears with pink tips and orange leaf scarf. Soft 3D clay finish. Isolated on a plain fully transparent background, no text, no ground, no shadow.'
P={'btn':('Only the red cloth covered button from the reference, EMPTY: a wide pill of red woven cloth with cream stitches near the edge, a small cream leaf twig embroidered at the far left and far right, rope trim all round the edge. The wide middle is blank cloth. No tassels.'+T,[H],'3:1'),
'plank':('Only one light wooden plank button from the reference, EMPTY: a wide rounded plank of light carved wood with soft bevel, a tiny carved leaf twig at the far left and far right. The middle is blank wood.'+T,[Ps],'3:1'),
'ribbon':('Only the red cloth ribbon banner from the reference, EMPTY: a gently arched red woven ribbon with folded swallow tail ends, cream stitched edge, a cream leaf twig at each end, a pink hibiscus with leaves on its upper left corner and a cotton boll with leaves on its upper right corner. The middle is blank cloth.'+T,[Gf],'3:1'),
'card':('Only one upgrade card from the reference, EMPTY: a wide rounded cream felt card with red dashed stitching inside a carved light wood frame with a carved leaf in each corner. The whole inside is blank cream felt, no icon, no circle.'+T,[Gf],'16:9'),
'felt':('Only the cream felt panel from the reference, EMPTY: a rounded rectangle of blank cream felt with one line of coral dashed stitching along its edge. No moss, no text, no rows, no icons.'+T,[Rs],'1:1'),
'board':('Only the hanging wooden sign board from the reference, EMPTY: a tall board of warm carved wood with a rounded raised rim, moss on the upper corners and lower corners, a pink hibiscus at the upper left and a cotton boll at the upper right, two short red ropes going up from its upper corners. The inside is one blank smooth wooden surface: no creature, no buttons, no bamboo, no carvings.'+T,[Ps],'2:3'),
'nap':('The creature from the reference naps with its chin on its folded paws, seen from the front as if peeking over the top edge of a wall: only the head, antlers, ears, scarf and the two pink paws are visible, cut off by a straight horizontal line at the bottom. Eyes closed, happy.'+C,[Ps,F],'3:2'),
'sleep':('The creature sleeping, lying on its belly on a small strip of moss with daisies, head on its paws at the left, eyes closed, body to the right.'+C,[Rs,F],'16:9'),
'offer':('The creature from the reference seen from the front from the waist up, arms open wide in a welcoming gesture, palms up, happy small smile, cut off by a straight horizontal line at the bottom.'+C,[Gf,F],'3:2'),
'icons':('A sheet of exactly eight small 3D icons in a regular grid of 4 columns and 2 rows, evenly spaced, each centered in its cell, all the same size, on a fully transparent background, no text. Same clay, cloth and wood finish as the reference. First row: a red flag with a cream leaf; a green goblin head with big ears; a round red target; a red pocket stopwatch. Second row: a wooden camera; a wooden gear; two green pine trees; a wooden dice.',[Rs,Ps],'16:9')}
def f(k):
  try: t,r,a=P[k]; gen(f'ui/{k}.png',t,r,a,background='transparent')
  except Exception as e: print(k,repr(e)[:200])
if __name__=='__main__':
  with ThreadPoolExecutor(10) as p: list(p.map(f,sys.argv[1:] or P))
