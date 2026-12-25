import sys,io;sys.path.insert(0,'tools/draw')
from gen import gen
from concurrent.futures import ThreadPoolExecutor as E
from PIL import Image
A='a/';R='tools/refs/'
import os
os.makedirs('ui',exist_ok=True)
def png(n):
    o=f'ui/ref_{n}.png';im=Image.open(A+n+'.webp').convert('RGBA');im.save(o);return o
P=R+'paina_natal.png'
KEEP="Keep exactly the same layout, size, positions, framing, soft handmade 3D felt-and-clay style and lighting as image 1. Transparent background outside the objects. No text. "
J=[
('m_perks',KEEP+"Image 1 is a 4x4 sheet of round red felt medallions with rope rims. Redraw the sheet for a Christmas edition, same 16 circles in the same grid, new subjects, left to right, top to bottom: 1 the white antlered creature of image 2 (berry-red knitted scarf with snowflakes) puffing cheeks, eyes shut; 2 a heart of plump white wool; 3 one big shiny snowball with golden sparkles; 4 three snowballs flying up in a fan; 5 a wicker basket heaped with snowballs; 6 a dandelion-like snowflake seed floating; 7 running white furry legs with berry-red boots; 8 a golden honey drop; 9 a long sharp blue icicle flying; 10 a pale cyan frosty snowflake crystal with a cold breath swirl; 11 a burst of blue ice shards exploding outward; 12 the same creature roaring with sound waves; 13 an owl eye with white feathers; 14 a snowball curving along a dotted path to a glowing target; 15 a small wrapped gift with gold ribbon; 16 a red berry with holly leaves.",[P],'1:1'),
('m_icons',KEEP+"Image 1 is a 4x2 sheet of icons. Redraw it for a Christmas edition: the same eight objects in the same places (flag, green goblin head, target, stopwatch, camera, wooden gear, two fir trees, dice), with the little flowers and leaves replaced by small caps and heaps of snow and holly sprigs; the goblin wears a ragged red woolly hat; the firs are snowy with tiny colourful baubles.",[],'16:9'),
('m_offer',KEEP+"Redraw this same creature in the same pose with open arms, wearing the winter clothes of image 2: berry-red knitted scarf with cream snowflakes and fir sprigs, berry-red mittens with thick cream wool cuffs, holly with red berries at the base of its right antler (left in the picture), a small gold bell hanging from the other antler.",[P],'5:4'),
('m_nap',KEEP+"Redraw this same sleeping creature in the same pose, wearing the winter clothes of image 2: berry-red knitted scarf with cream snowflakes, berry-red mittens with cream wool cuffs, holly at one antler, a gold bell at the other.",[P],'4:3'),
('ui_face',KEEP+"Redraw this same head in the same pose, with the berry-red knitted snowflake scarf, holly at one antler and the small gold bell at the other, as in image 2.",[P],'1:1'),
('m_board',KEEP+"Redraw this same hanging wooden board for Christmas: same shape and same large empty plain wood middle, but the moss, flowers and cotton at the four corners become thick soft white snow, holly leaves with red berries, small pine cones and little baubles; soft snow lies along the top edge.",[],'2:3'),
('m_ribbon',KEEP+"Redraw this same red felt ribbon banner for Christmas: same shape and empty middle, but the flower and cotton become holly with red berries on the left and a gold bell with fir sprigs on the right, with a little snow on top.",[],'16:9'),
('ui_logo',"Redraw this game logo for a Christmas edition. Same word, spelled exactly 'Sarabatana', same rounded cream letters on dark wood, same bamboo blowgun under it. Thick soft snow caps on top of the letters and the blowgun, holly with red berries on the left in place of the flower, a gold bell with fir sprigs on the right in place of the cotton, a small string of glowing coloured lights under the letters, berry-red cloth. Handmade 3D felt-and-clay style. Transparent background. No other text.",[],'16:9'),
('load_p',"Redraw this vertical loading picture as deep winter at Christmas: same composition, with the empty calm sky at the top left free for a logo. The creature sits on a snowy rock dressed as in image 2 (berry-red snowflake scarf blowing, mittens and boots with cream wool cuffs, holly and gold bell on the antlers), blowgun in its lap; the pink blossom trees carry heavy snow, the lake is frozen, and across it stands the toy factory of image 3 built round a giant tree, windows lit, strings of coloured lights. Lavender and rose morning light, falling snow. No text.",[P,R+'s_factory.png'],'9:16'),
('load_l',"Redraw this wide loading picture as deep winter at Christmas: same composition, empty sky on the left for a logo. The creature sits on a snowy rock dressed as in image 2 (berry-red snowflake scarf blowing, mittens and boots with cream wool cuffs, holly and gold bell on the antlers), blowgun in its lap; the pink blossom trees carry heavy snow, the lake is frozen, and across it stands the toy factory of image 3 built round a giant tree, windows lit, strings of coloured lights. Lavender and rose morning light, falling snow. No text.",[P,R+'s_factory.png'],'16:9'),
('ammo',"Three game icons side by side on a transparent background, evenly spaced in a row, same size, soft handmade 3D felt-and-clay style with warm studio light like image 1's objects: left, one plump white snowball with a few crumbs of snow; middle, a frosty cyan snowball with ice crystals and a small cold swirl; right, a sharp cluster of three deep-blue translucent icicle shards tied with a berry-red cloth band. No text.",[],'16:9'),
]
def go(j):
    n,p,r,a=j; ref=[png('ui_thorn' if n=='ammo' else n)]+r
    gen(f'ui/{n}.png',p,ref,a,**({} if n.startswith('load') else dict(background='transparent')))
if __name__=='__main__':
    want=sys.argv[1:]
    with E(6) as e: list(e.map(go,[j for j in J if not want or j[0] in want]))
