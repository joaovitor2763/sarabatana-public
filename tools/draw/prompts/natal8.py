from gen import gen
from concurrent.futures import ThreadPoolExecutor as X
R='tools/refs/'; L=R+'natal/lugares.jpg'
S=" Handmade felt, clay and wood toy look exactly like the reference picture, soft rounded shapes, warm painterly light, rich but clean colours. No text, no letters, no logos."
O=" One single object, centred, whole object in view, seen straight from the front and slightly from above, flat even light, no ground, no shadow, plain transparent background. Thick rounded shapes with no thin parts, easy to model in 3D."+S
J={'barraca':"A Christmas market stall: stout wooden posts and counter, a thick red and cream striped awning with puffy snow on top, a red felt bow at the corner, garland with bulbs under the awning, on the counter chunky gingerbread hearts and wrapped gifts, a hanging golden lantern.",
'carrossel':"A small round wooden carousel: red and cream striped cone roof with puffy snow and a gold star on top, thick central column, golden round platform with bulbs along the edge, four chunky white rocking horses on thick golden poles.",
'ponte':"A short sturdy curved wooden bridge seen from the side: thick arched deck of planks with snow, stout round railing posts with snow caps, thick rope rail, four golden lanterns at the ends, two stone footings.",
'rampa':"A wooden sleigh launch ramp: a rising plank deck on thick crossed wooden beams, snow along the edges, chunky side rails with little red and green pennants, a red and white striped lip at the high end.",
'toco':"A giant hollow tree stump: broad rounded trunk with thick roots, a big arched opening in front with warm glow inside, moss, snow on the rim, chunky red mushrooms with cream dots at its foot.",
'portao_espinhos':"A goblin gate in a forest: a thick round arch of twisted dark brown thorny branches between two stone posts with torches, two torn crimson banners, the opening completely dark with nothing in it, a little snow.",
'caverna':"A goblin cave mouth: a rounded mound of big grey violet boulders with puffy snow on top, a wide dark opening in the middle, two stubby wooden torches at the sides, a crooked wooden sign with a claw mark.",
'tunel_gelo':"An icy tunnel mouth: a rounded mound of snow and pale blue ice with a wide dark opening, thick stubby icicles hanging along the top edge, clusters of chunky blue ice crystals at both sides.",
'ruina':"A broken old stone bridge gate: a thick mossy stone arch with a dark opening, crumbling top, one broken pillar at each side, fallen stone blocks, ivy and puffy snow on every ledge.",
'arvore':"A giant decorated Christmas tree: very full fir with thick rounded boughs in five tiers with puffy snow, big red and gold balls, red bows, glowing coloured bulbs, a large gold star on top, wrapped gifts round its foot on a low round stone base."}
with X(5) as x: list(x.map(lambda k:gen('r2/s_%s.png'%k,J[k]+O,[L],'1:1',background='transparent'),J))
