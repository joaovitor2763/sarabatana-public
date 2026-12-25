#!/bin/zsh
# full.sh name [lo hi] : 8 angles, painted and in plain clay -> out/<name>/full[_z].jpg
. ${0:A:h}/env.sh; n=$1; s=full; [ -n "$2" ] && s=full_z
mkdir -p $T/out/$n/f; $BLENDER -b --factory-startup -P $G/full.py -- $T/out/$n/$n.glb $T/out/$n/f/$s 520 $2 $3 2>&1 | grep -E 'MODEL|rror'
$P -c "
from PIL import Image
W=Image.new('RGB',(8*320,640))
for r,k in enumerate(('tex','clay')):
    for j in range(8): W.paste(Image.open(f'$T/out/$n/f/${s}_{k}{j}.png').convert('RGB').resize((320,320)),(320*j,320*r))
W.save('$T/out/$n/$s.jpg',quality=90)"
