from concurrent.futures import ThreadPoolExecutor
from gen import gen
L='/tmp/logo.png';M='/tmp/mm.jpg';F='/repo/tools/refs/hero_front.png'
from PIL import Image
Image.open('/repo/a/ui_logo.webp').save(L)
S='Mobile game menu screen design for a cozy adventure game, portrait phone screen filling the whole image, no phone frame. Same world and finish as the references: soft 3D clay and felt, carved light wood, red woven cloth with cream leaf embroidery, bamboo, rope ties, cotton tufts, moss and hibiscus. Warm golden light, blurred forest behind. Rounded chunky cream lettering, very readable, generous spacing, large buttons for thumbs. Clean hierarchy, polished like a top Nintendo-quality game. '
P={'pause':('Pause menu. A hanging wooden sign board with rope and moss, title "Catching breath" carved on top. Paina, the white creature with orange antlers and scarf from the last reference, naps peeking over the top edge of the board. Buttons stacked: big red cloth covered button "Back to the hunt", then two plain wood plank buttons "Camera" and "Settings", then a small quiet text button "Give up this run".'),
'gifts':('Choose one of three upgrades. Title "The forest gives" on a cloth ribbon banner at top, small subtitle "Take one gift". Three wide cards stacked vertically, each a cream felt card with stitched edge and wooden frame, a big round illustrated 3D clay icon at left (a roaring creature throat with sound rings; a curved glowing dart path; three darts fanning out) and at right a bold name and a one line description: "Old throat", "Whispered name", "Split reed".'),
'result':('End of run screen. Large number "4,820" in cream carved letters with a wooden plaque, above it the rank "Goblin bane" on a red cloth ribbon. Under it a cream felt panel with four stat rows with tiny icons: "Wave 7", "Goblins 42", "Hits 81%", "Time 6:12", a row of three round goblin portrait badges with counts, then a big red cloth button "Hunt again" and two smaller wood buttons "New forest" and "Menu". The white creature sleeps lying in the grass at the top.'),
'home':('Title screen. The logo from the reference at top third, the white creature with orange antlers standing in the middle holding a bamboo blowgun, sunny forest path behind. At the bottom a big red cloth covered button with rope trim "Start the hunt", under it a small wooden plank with "Forest: amber-jaguar-31" and a round wooden dice button, and a small line "Best 4,820  Wave 7". Very little text.')}
def f(k):
  try: gen(f'ui/m_{k}.png',S+P[k],[L,F],'9:16')
  except Exception as e: print(k,repr(e)[:200])
with ThreadPoolExecutor(4) as p: list(p.map(f,P))
