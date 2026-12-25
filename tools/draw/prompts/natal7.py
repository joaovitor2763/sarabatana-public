from gen import gen
from concurrent.futures import ThreadPoolExecutor
R='tools/refs/natal/'
style="Soft clay and felt 3D render look, chunky rounded handmade shapes, thick puffy snow, warm golden windows and lanterns against lavender and rose winter light, same art style and same factory as the reference images. "
M=style+"""A large, rich game level map of a snowy Christmas valley, seen from high above at a steep three-quarter bird's-eye angle so that hills and heights read clearly. The whole level fits in the picture, IRREGULAR organic outline (not a circle, not symmetrical), enclosed by snowy cliffs, boulders and dense pink and teal trees, with misty mountains beyond. Lots of space between places, real differences in height, winding curved paths of trodden snow.
In the middle, small in the frame (about one sixth of the width), Santa's toy factory from the reference, on a round square ringed by candy canes with strings of light bulbs.
Around it, connected by winding paths that fork and cross, FIVE clearly different places, none alike:
1. top left: a hillside capybara village on three stepped terraces, mushroom-roofed cottages at different heights joined by stairs and little rope bridges between roofs;
2. top right: a high flat hill, the lookout, with Santa's red sleigh yard, a wooden launch ramp pointing over the valley, a small stable and a tall lantern pole, reached by a ramp path winding up;
3. right: a big frozen lake of pale blue cracked ice with a curved wooden bridge with lanterns crossing it, a tall frozen waterfall falling from the cliff, ice pillars;
4. bottom: a Christmas market, a lane of six wooden stalls with striped red and white awnings, barrels, sacks, stacks of presents, a small carousel;
5. left and bottom left: a deep fir wood with lantern posts along a dark winding trail, fallen logs, big glowing mushrooms, a hollow giant tree stump.
Near the factory on the upper side a plaza with one GIANT decorated Christmas tree with a gold star, taller than the factory.
Four goblin entrances, each one different, each with small yellow eyes glowing in the dark: a dark rock cave in the cliff at the far left, a broken stone bridge at the far right behind the waterfall, a thorny gate in the fir wood at the bottom left, an icy tunnel at the top.
No text, no labels, no user interface, no people."""
P=style+"""A sheet of five separate small scenes in a clean grid on a plain pale lavender background, each a little diorama seen at eye level three-quarter view, showing places of one snowy Christmas game level: (1) capybara village on stepped terraces, mushroom cottages at different heights, stairs, a rope bridge between two roofs; (2) hilltop lookout with a red sleigh, a wooden launch ramp over the edge, tall lantern pole; (3) frozen lake with cracked pale blue ice, curved wooden bridge with lanterns, frozen waterfall; (4) Christmas market lane with wooden stalls with red and white striped awnings, barrels, sacks and presents, small carousel; (5) fir wood trail with lantern posts, a hollow giant stump, glowing mushrooms, a thorny goblin gate with yellow eyes in the dark; and (6) a plaza with a giant decorated Christmas tree with a gold star. No text, no labels."""
J=[('r2/mapa2a.png',M,[R+'mapa.jpg',R+'fabrica.jpg'],'3:2'),('r2/mapa2b.png',M,[R+'fabrica.jpg',R+'cena-principal.jpg'],'3:2'),('r2/lugares.png',P,[R+'cena-principal.jpg',R+'vila.jpg'],'3:2')]
def f(j):
    try: return gen(j[0],j[1],j[2],aspect=j[3],background='opaque')
    except Exception as e: return repr(e)
with ThreadPoolExecutor(3) as x: print(list(x.map(f,J)))
