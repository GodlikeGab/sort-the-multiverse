#!/bin/sh
# Draws all the iron of the app anew: sh drawings/iron.sh <python with bpy> <a folder for the renders> [samples] [python with numpy and pillow]
# iron.py says what each is. Two at a time; about ten minutes on four processors.
set -e
cd "$(dirname "$0")/.."; P=$1; O=$2; N=${3:-48}; Q=${4:-python3}; mkdir -p "$O" apps/magic/iron
one() { "$P" drawings/iron.py "$1" "$2" "$O/$1-$2.png" "$3" "${4:-$N}" > /dev/null 2>&1; }
(one mold cold 900; one mold hot 900 24; one mold mask 900 16; one beam cold 960; one basin cold 640) &
(one card cold 760; one card hot 760 24; one card mask 760 16; one tile cold 520; one basin hot 640 24; one basin mask 640 16) &
wait
"$Q" drawings/maps.py "$O" apps/magic/iron
