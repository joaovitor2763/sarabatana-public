import sys
from concurrent.futures import ThreadPoolExecutor
from gen import gen
R='/repo/tools/refs/'; F,B=R+'hero_front.png',R+'hero_back.png'; G='/work/imp/blowgun.png'
C='The exact same character as in the reference pictures: small round white creature with sculpted clay fur, long floppy ears with pink tips, orange antlers, orange scarf with cream leaf pattern, pink mitten hands with three fingers and a thumb, big pink pompom tail, tiny mouth. Same soft 3D clay cartoon finish, same proportions, warm soft light. '
E=' Whole body visible, centered, plain transparent background, no text, no ground, no shadow.'
Z=' The blowgun is the green bamboo tube with the red cloth mouthpiece shown in the last reference, about as long as the body is tall.'
P={'inhale':('Three quarter front view. It holds the blowgun to its lips with both hands under and around the tube near the mouthpiece, cheeks puffed round with air, chest swollen, leaning slightly back, eyes open and focused.'+Z,1),
'blow':('Three quarter front view, the instant of blowing: leaning forward into the blowgun, eyes squeezed shut as happy arcs, lips on the mouthpiece, both hands gripping the tube, ears flung back by the force.'+Z,1),
'blowside':('Exact side view facing left, blowing a blowgun held level at the lips with both hands, sleeves curved softly from shoulder to hand, one foot forward.'+Z,1),
'blowback':('Seen from behind and slightly to the right, over the shoulder, blowing a blowgun pointed away into the distance to the upper right, the tube and one hand visible beside the head, pompom tail and scarf ends hanging.'+Z,1),
'run':('Side view facing left, running fast mid stride, body leaning forward, ears and scarf ends streaming behind, right hand carrying the blowgun level at the hip, the left arm swinging.'+Z,1),
'load':('Three quarter front view, reloading: the right hand holds the blowgun diagonally in front of the belly, the left hand pushes a small dart with a white cotton tuft into the mouthpiece, looking down at it.'+Z,1),
'glide':('Three quarter front view, gliding in the air hanging by both raised hands from a big palm leaf used as a hang glider, legs dangling, ears lifted by the wind, delighted face.',0),
'roar':('Front view, letting out a big joyful roar: mouth wide open, eyes shut, arms thrown up and wide, chest out, ears flying up.',0),
'jump':('Three quarter front view, jumping up: legs tucked, arms up and out for balance, ears trailing down, excited face.',0),
'swim':('Side view facing left, paddling in water like a little dog, body almost level, arms reaching forward, cheeks full of air, ears floating back.',0),
'eat':('Front view, munching a red berry held in both hands, one cheek bulging, eyes closed with delight.',0),
'hurt':('Three quarter front view, hit and knocked back: one eye shut, arms flung forward, ears flying, off balance on one heel.',0)}
S={'hero_roar':([F],'Edit only the face: eyes squeezed shut and the mouth wide open in a big joyful roar, dark red inside with a pink tongue. Everything else stays pixel for pixel identical: same pose, outline, size and position. Transparent background.'),
'hero_happy':([F],'Edit only the mouth: a small open happy smile with a pink tongue. Everything else stays pixel for pixel identical: same eyes, pose, outline, size and position. Transparent background.'),
'hero_hurt':([F],'Edit only the face: both eyes squeezed shut like > <, small round open mouth saying ouch. Everything else stays pixel for pixel identical: same pose, outline, size and position. Transparent background.'),
'hero_body':([F],'The exact same picture, same pose, size and position, but the character has NO arms and NO hands: at the shoulders the fur body is smooth, round and closed. Nothing else changes. Transparent background.'),
'hero_body_back':([B],'The exact same picture, same pose, size and position, but the character has NO arms and NO hands: at the shoulders the fur body is smooth, round and closed. Nothing else changes. Transparent background.'),
'hero_shut':([F],'Edit only the eyes: closed, drawn as two small soft happy dark brown arcs. Everything else stays pixel for pixel identical: same pose, outline, size and position. Transparent background.'),
'hero_puff':([F],'Edit only the lower face: both cheeks puffed full and round with air and a tiny pursed mouth. Everything else stays pixel for pixel identical. Transparent background.'),
'hero_hand_open':([F],'Only one right hand of this character, large, alone, palm towards us, relaxed and open: pink clay mitten with three plump fingers and a thumb, a short rolled white fur sleeve cuff at the wrist. Hand pointing up. Transparent background, no shadow.'),
'hero_hand_fist':([F,G],'Only one right hand of this character, large, alone, closed as a fist around an empty round hole (as if gripping an invisible horizontal tube that comes towards us): pink clay, three plump fingers curled over the top, thumb closing underneath, a short rolled white fur sleeve cuff at the wrist below. Transparent background, no shadow, no tube.')}
def f(k):
  try:
    if k in P: t,g=P[k]; return gen(f'/work/imp/pose/{k}.png',C+t+E,[F,B]+([G] if g else []),'1:1',background='transparent')
    r,t=S[k]; return gen(f'/work/imp/pose/{k}.png',t,r,'1:1',background='transparent')
  except Exception as e: print(k,repr(e)[:200])
K=sys.argv[1:] or list(P)+list(S)
with ThreadPoolExecutor(9) as p: list(p.map(f,K))
