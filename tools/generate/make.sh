#!/bin/zsh
# make.sh name front.png back.png|- faces tex [seed] [steps] : generate, finish, light model, views -> $T/out/<name>/
. ${0:A:h}/env.sh; cd $T/image-to-3dlab
n=$1 f=$2 b=$3 faces=$4 tex=$5 seed=${6:-42} steps=${7:-12}
back=(); [ "$b" != - ] && back=(--back $b); O=$T/out/$n; mkdir -p $O; t0=$(date +%s)
if [ ! -f $O/raw.glb ]; then $P scripts/pixal3d_generate.py $f $O/raw.glb $back --seed $seed --steps $steps --no-matte > $O/gen.log 2>&1 || { echo "$n GENERATE FAILED"; tail -5 $O/gen.log; exit 1; }; fi
t1=$(date +%s)
$P $G/shell.py $O/raw.post.bin $O/shell.post.bin || cp $O/raw.post.bin $O/shell.post.bin
$P scripts/retopo_repaint.py $O/raw.glb $f $O/fin.glb --faces $faces --native-dump $O/shell.post.bin --views $O/raw.svviews --skip-paint --skip-bake --skip-compress --texture-size $tex --atlas $tex --blender $BLENDER > $O/fin.log 2>&1 || { echo "$n FINISH FAILED"; tail -8 $O/fin.log; exit 1; }
$P $G/light.py $O/fin.glb $O/$n.glb $tex || exit 1
$BLENDER -b --factory-startup -P $G/views.py -- $O/$n.glb $O/v 2>&1 | grep -E 'MODEL|rror'
rm -f $O/shell.post.bin; $P $G/sheet2.py $O/v $O/$n.jpg $n $f ${back[2]}; echo "$n done: generate $((t1-t0)) s, finish $(( $(date +%s)-t1 )) s"
