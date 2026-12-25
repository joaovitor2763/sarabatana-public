from gen import gen
B=" Exactly the same character, proportions, colours, scale, position in the frame and vinyl-toy finish. Same A-pose with arms away from the body. Flat even light, no ground, no shadow, plain transparent background."
gen('hero_front2.png',"Edit this character sheet drawing: remove the two hanging scarf ends at the sides and remove the pink pompom tail from the side, so only the snug patterned scarf ring round the neck remains and the background shows cleanly beside the hips."+B,['hero.png'],aspect='1:1',background='transparent')
from concurrent.futures import ThreadPoolExecutor as X
P="Draw the exact back view (camera directly behind, straight on, silhouette mirrored) of this character. "
J=[('hero_back2.png',P+"White swept cotton tufts of hair flowing down the back of the round head as large smooth overlapping pointed locks, antlers, long drooping ears with coral tips, snug patterned terracotta scarf ring round the neck with no hanging ends, white body with big soft overlapping tufts, one big round pompom tail in the middle of the lower back fading from white to coral pink, coral mitten hands and feet. No face visible."+B,['hero_front2.png','key.png'])]
with X(2) as x: list(x.map(lambda j:gen(j[0],j[1],j[2],aspect='1:1',background='transparent'),J))
