#!/bin/zsh
# runq.sh : makes everything in queue.txt (name faces tex steps) from tools/refs/<name>.png, plus <name>_back.png when there is one. The list is read again
# for each model, so it can be edited while it runs. To make one again, delete $T/out/<name>
. ${0:A:h}/env.sh
while true; do
  L=$(while read n f t s; do [ -n "$n" ] && [ ! -e $T/out/$n/tried ] && echo $n $f $t $s && break; done < $G/queue.txt); [ -z "$L" ] && break
  set -- ${=L}; mkdir -p $T/out/$1; touch $T/out/$1/tried; F=$REPO/tools/refs/$1.png B=${F%.png}_back.png
  $P $G/clean.py $T/clean $F; [ -f $B ] && $P $G/clean.py $T/clean $B && B=$T/clean/$1_back.png || B=-
  $G/make.sh $1 $T/clean/$1.png $B $2 $3 42 $4
done; echo QUEUE EMPTY
