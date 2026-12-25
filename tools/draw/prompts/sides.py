import sys; sys.path.insert(0,'/work/imp'); from gen import gen
from concurrent.futures import ThreadPoolExecutor
R='/repo/tools/refs/'
base=("Orthographic character turnaround sheet view, no perspective, a single figure alone on a fully transparent background. Exactly the same small clay-toy creature as in the reference images: soft matte cream-white sculpted hair locks, orange clay antlers, long hanging ears with pink ends, orange knitted scarf ring with cream leaf marks, pink feet, round pink tail ball. Same height, same ground line, same scale and same soft even light as the front reference. She stands upright and still, the head level. ")
prof=("Strict 90 degree profile. Only ONE eye is visible, a tall dark brown oval near the front edge of the face, small coral blush under it, tiny nose-less flat face front. The hanging ear covers the middle of the side of the head, its pink end reaching the scarf. The scarf is an even level ring of constant height all the way round, no tails. The belly is only slightly deeper than the head, front to back; the back is gently rounded. The feet are SHORT rounded stubs, no longer than the leg is thick by one and a half. The round pink tail ball sits at the lower back. ")
noarm="She has NO arms at all: the side of the torso is a smooth uninterrupted surface of cream hair locks. "
aim=("She is about to blow: a round full puffed cheek like a ball below the eye, small pursed pink lips sticking out at the front of the face. Both short arms are raised in front of the chest, elbows down and slightly out, plain cream sleeves with a soft cuff, two small closed pink fists held just below and in front of the lips, one a little ahead of the other, with a clear gap of air between the fists and the scarf. She holds NOTHING, no pipe, no flute. ")
J={
 'hero_body_right':(base+prof+noarm+"We see HER OWN RIGHT side: she faces the LEFT edge of the picture.",['hero_body.png','hero_body_back.png','hero_front.png']),
 'hero_body_left':(base+prof+noarm+"We see HER OWN LEFT side: she faces the RIGHT edge of the picture. The single flicked lock of hair on her left side of the head is visible.",['hero_body.png','hero_body_back.png','hero_front.png']),
 'hero_aim_right':(base+prof+aim+"We see HER OWN RIGHT side: she faces the LEFT edge of the picture.",['hero_aim.png','hero_aim_34.png','hero_body_back.png']),
 'hero_aim_left':(base+prof+aim+"We see HER OWN LEFT side: she faces the RIGHT edge of the picture. The single flicked lock of hair on her left side of the head is visible.",['hero_aim.png','hero_aim_34.png','hero_body_back.png']),
 'hero_aim_back':(base+"Exact back view, 180 degrees from the front. No face visible. Both short arms are raised in front of the chest, so from behind we see only the rounded shoulders and the elbows sticking out a little at both sides, plain cream sleeves; the hands are hidden by the body. She holds nothing. The scarf is an even ring with no tails. Round pink tail ball, short feet.",['hero_aim.png','hero_body_back.png']),
}
fix="The LAST reference image shows her other side in the correct style. Draw the opposite profile: her FACE is at the RIGHT edge of the head and looks to the right, with the one oval eye and the blush clearly visible near the right edge of the head, bare smooth cheek between the eye and the ear, forehead with little hair because the fringe sweeps away to the far side. The back of the head and the pink tail ball are on the LEFT. The small flicked lock of hair sticks out at the BACK of the head, on the left of the picture, never over the face. "
P='/work/imp/pose/'
J['hero_body_left']=(base+prof+noarm+fix,['hero_body.png','hero_body_back.png',P+'hero_body_right.png']); J['hero_aim_left']=(base+prof+aim+fix+"The puffed cheek ball, the pursed lips and the raised fists are at the RIGHT.",['hero_aim.png','hero_body_back.png',P+'hero_aim_right.png'])
want=sys.argv[1:] or list(J)
def go(k):
    try: return k,gen(f'/work/imp/pose/{k}.png',J[k][0],[r if r[0]=='/' else R+r for r in J[k][1]],'1:1',background='transparent')
    except Exception as e: return k,repr(e)[:200]
with ThreadPoolExecutor(5) as ex:
    for r in ex.map(go,want): print(r)
