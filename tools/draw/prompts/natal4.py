from gen import gen
from concurrent.futures import ThreadPoolExecutor as X
E=" Exactly the same proportions, colours, scale and position in the frame, same A-pose. Flat even light, no ground, no shadow, plain transparent background. No text."
J=[('m/paina_natal_back2.png',"The first image is the back view, the second is the front view. Redraw the back view exactly as it is and only add what is missing: seen from behind, the small golden bell hangs on the LEFT antler of the picture and the sprig of holly with red berries sits at the foot of the RIGHT antler of the picture."+E,['m/paina_natal_back.png','m/paina_natal.png']),
('m/papai_noel_back2.png',"Redraw this back view of Father Christmas correctly, seen from directly behind: the red felt hood falls over the back of the head down to the wool collar, no beard and no white hair visible, the back of the coat is plain red felt with one line of cream leaf embroidery near the hem and no front opening, the belt is a plain leather strap with no buckle and no tools, the pompom hangs on the RIGHT side of the picture."+E,['m/papai_noel_back.png'])]
with X(2) as x: list(x.map(lambda j:gen(j[0],j[1],j[2],'1:1',background='transparent'),J))
