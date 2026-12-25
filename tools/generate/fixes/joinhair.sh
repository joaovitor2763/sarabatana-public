#!/bin/zsh
# joinhair.sh : how hero_aim was finished: face, arms and body of aim3 with the back hair of hero_body, one new unwrap, colours taken back from both -> $T/out/aim4/aim4.glb
# hero_aim_hair.npz holds the patch from hairblend.py (V, F) and the faces of aim3 to keep (A2, picked by a command that was not saved)
. ${0:A:h:h}/env.sh; O=$T/out/aim4 A=$REPO/tools/models3d/before/aim3.glb B=$REPO/tools/models3d/hero_body.glb; mkdir -p $O
$BLENDER -b --factory-startup -P $G/fixes/backhair2.py -- $A $B $O/j.glb $REPO/tools/models3d/before/hero_aim_hair.npz 2>&1 | grep -E "REMOVED|FACES|rror"
$P $G/light.py $O/j.glb $O/jl.glb 2048 && $P $G/fixes/refill2.py $O/jl.glb $A $B $O/aim4.glb && $G/full.sh aim4
