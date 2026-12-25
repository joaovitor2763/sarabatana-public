from gen import gen
from concurrent.futures import ThreadPoolExecutor as X
S=" Match exactly the art style of the reference images: smooth soft vinyl-toy 3D render, warm palette, gentle violet shading, rounded chunky stylised forms with crisp designed details. "
A=S+"One single isolated object, three-quarter front view from slightly above, whole object inside the frame with margin, flat even soft light, no ground, no cast shadow, no text, plain transparent background. Made as a clean 3D game asset."
R=['key.png']
J={
'tree_paineira':'A paineira (silk floss tree): thick bottle-shaped trunk with chunky conical thorns, few curved limbs, layered rounded canopy of pink blossom clumps with white cotton pods hanging.',
'tree_green':'A jungle tree with a curved trunk, buttress roots and layered rounded teal and moss green leaf-clump canopy, one hanging vine.',
'palm':'A stylised palm with a ringed curved trunk and broad chunky drooping leaves, coral fruit cluster.',
'rock':'A cluster of three smooth rounded sandstone boulders with moss caps, tiny ferns and two small mushrooms.',
'spire':'A tall slender rock spire, blue-violet stone with soft horizontal strata, moss ledges and a small pink tree on top.',
'plants':'A clump of jungle plants: big monstera-like leaves, a coral hibiscus flower, ferns and a bromeliad.',
'hut':'A crooked goblin hut made of a hollow giant gourd and patched cloth, crooked chimney, round door, small lantern, mushrooms growing on the side.',
'totem':'A goblin totem: carved wooden stump with a grinning long-nosed face, horns, rope, beads and feathers.',
}
W={'weapons':'A neat row of six separate goblin props, not touching each other, on a plain background: spiked wooden club, stone-tied hammer, leather sling with acorn, round gourd bomb with fuse, crooked staff with glowing teal crystal, tree-trunk club with moss.'+S,
'blowgun':'A neat arrangement of separate hero props, not touching: a long bamboo blowgun with terracotta cloth wraps and leaf charms, three darts with cotton-tuft tails (white, coral, teal), a small woven dart pouch, a glowing cotton seed.'+S,
'boss':'Full-body concept of a final boss for this game, front view: a giant living goblin walking hut-machine made of gourds, wood, rope and patched cloth on four stubby legs, with a grinning long-nosed mask face, chimney smoke and tiny goblins peeking out.'+S+'Plain warm background.',
'night':'In-game screenshot of the same world at night: the small white antlered hero with scarf seen from behind in a jungle clearing, glowing mushrooms and fireflies, teal moonlight and violet mist, goblins with lanterns approaching from a crooked gourd-hut village, readable silhouettes.'+S,
'lake':'In-game screenshot of the same world: the small white antlered hero with scarf gliding on a big cotton tuft above a turquoise lake with waterfall, pink silk floss trees on the banks, blue rock spires, golden light.'+S}
jobs=[(k+'.png',v+A,R,dict(aspect='1:1',background='transparent')) for k,v in J.items()]
jobs+=[(k+'.png',v,R+(['goblins.png'] if k in('weapons','boss','night') else ['paina.png']),dict(aspect='16:9')) for k,v in W.items()]
def f(j):
    try: gen(j[0],j[1],j[2],**j[3])
    except Exception as e: print(j[0],'ERR',str(e)[:200])
with X(8) as x: list(x.map(f,jobs))
