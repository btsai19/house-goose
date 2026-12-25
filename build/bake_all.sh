#!/bin/sh
# bake_all.sh <python with bpy> <threads> : every stage of the three newer rooms, one after another
cd "$(dirname "$0")"; P=$1; T=${2:-3}
for j in "c wall" "c tile" "c floor" "c pics" "c env" "c props" "d wall" "d floor" "d pics" "d door" "d slot" "d env" "d props" "b floor" "b rug" "b pics" "b shell" "b env" "b props"; do
  set -- $j; [ -f "geo/$1/$2.done" ] && continue
  $P bake.py $1 $2 $T > "geo/$1/$2.log" 2>&1 && touch "geo/$1/$2.done" || echo "FAILED $j"; echo "$j $(date +%T)"
done; echo ALL DONE
