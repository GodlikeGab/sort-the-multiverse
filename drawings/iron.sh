#!/bin/sh
# Draws all the iron of the app anew: sh drawings/iron.sh <python with bpy> <a folder for the renders> [samples] [python with numpy and pillow]
# iron.py and plate.py say what each is. Two at a time; about ten minutes on four processors.
set -e
cd "$(dirname "$0")/.."; P=$1; O=$2; N=${3:-48}; Q=${4:-python3}; mkdir -p "$O" apps/magic/iron
one() { "$P" drawings/iron.py "$1" "$2" "$O/$1-$2.png" "$3" "${4:-$N}" > /dev/null 2>&1; }
sheet() { "$P" drawings/plate.py "$1" "$O/plate-$1.png" 780 "$N" > /dev/null 2>&1; }
(one mold cold 900; one mold hot 900 24; one mold mask 900 16; sheet iron; one basin cold 640) &
(one card cold 760; one card hot 760 24; one card mask 760 16; sheet bright; sheet beam; one basin hot 640 24; one basin mask 640 16) &
wait
sign() { "$P" drawings/signs.py "$1" "$2" "$O/$1-$2.png" 192 "$N" > /dev/null 2>&1; }
part() { "$P" drawings/iron.py "$1" cold "$O/$1.png" "$2" "$N" > /dev/null 2>&1; }
(for s in anvil chest lens swords brazier; do sign $s cold; done; part rim 480; part well 480; part stud 480; part back 440) &
(for s in anvil chest lens swords brazier; do sign $s hot; done; part frame 576; part boss 620; part far 800; part near 800) &
wait
"$Q" drawings/maps.py "$O" apps/magic/iron
mkdir -p "$O/parts"; "$Q" drawings/parts.py "$O" "$O/parts"      # frame, boss, far and near are for the table of the Proving Ground
for f in rim rim-bright rim-hot stud stud-bright well signs back; do cp "$O/parts/$f.webp" apps/magic/iron/; done
