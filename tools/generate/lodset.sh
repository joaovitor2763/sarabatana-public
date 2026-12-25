#!/bin/zsh
# lodset.sh name "mid args" "far args" : distant versions of tools/models3d/s_<name>.glb (args of lod.py after out.glb) and one comparison picture
. ${0:A:h}/env.sh; M=$REPO/tools/models3d n=$1; for k in near mid far; do mkdir -p $T/out/${n}_$k; done; cp $M/s_$n.glb $T/out/${n}_near/${n}_near.glb
$P $G/lod.py $M/s_$n.glb $T/out/${n}_mid/${n}_mid.glb ${=2} & p1=$!; $P $G/lod.py $M/s_$n.glb $T/out/${n}_far/${n}_far.glb ${=3} & p2=$!; wait $p1 || exit 1; wait $p2 || exit 1
for k in near mid far; do $G/full.sh ${n}_$k >/dev/null; done; $P -c "
from PIL import Image
W=Image.new('RGB',(2560,1920))
for i,k in enumerate(('near','mid','far')): W.paste(Image.open(f'$T/out/${n}_{k}/full.jpg'),(0,640*i))
W.save('$T/out/lods_$n.jpg',quality=90)"
