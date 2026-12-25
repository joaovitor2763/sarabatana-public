#!/bin/zsh
# make4.sh name front back herright herleft faces tex [seed] : four drawings, two paint finishes, 8-angle checks
# herright = the picture that shows HER right side, where she faces the RIGHT edge of the picture
. ${0:A:h}/env.sh; cd $T/image-to-3dlab
n=$1 f=$2 b=$3 r=$4 l=$5 faces=$6 tex=$7 seed=${8:-42}; O=$T/out/$n; mkdir -p $O; t0=$(date +%s)
if [ ! -f $O/raw.glb ]; then $P scripts/pixal3d_generate.py $f $O/raw.glb --back $b --right $r --left $l --sides-paint safe --seed $seed --steps 12 --no-matte > $O/gen.log 2>&1 || { echo "$n GENERATE FAILED"; tail -5 $O/gen.log; exit 1; }; fi
t1=$(date +%s); $P $G/shell.py $O/raw.post.bin $O/shell.post.bin || cp $O/raw.post.bin $O/shell.post.bin
for k in own match; do x=(); [ $k = match ] && x=(--pixel-match); m=${n}_$k; mkdir -p $T/out/$m
  $P scripts/retopo_repaint.py $O/raw.glb $f $T/out/$m/fin.glb --faces $faces --native-dump $O/shell.post.bin --views $O/raw.svviews $x --skip-paint --skip-bake --skip-compress --texture-size $tex --atlas $tex --blender $BLENDER > $T/out/$m/fin.log 2>&1 || { echo "$m FINISH FAILED"; tail -8 $T/out/$m/fin.log; continue; }
  $P $G/light.py $T/out/$m/fin.glb $T/out/$m/$m.glb $tex && $G/full.sh $m
done
rm -f $O/shell.post.bin; echo "$n done: generate $((t1-t0)) s, finish $(( $(date +%s)-t1 )) s"
