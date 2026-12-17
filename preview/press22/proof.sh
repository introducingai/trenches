set -eu
mkdir -p samples
node --check press22/press.cjs
node press22/run.cjs
ids=(3132 6 43 9 Heart Hook Spire Cowl)
for id in "${ids[@]}";do sha256sum samples/$id.svg;done >samples/22.txt
node press22/run.cjs
sha256sum -c samples/22.txt
sha256sum -c press21/expected.txt
python3 press22/board.py
node press22/view.cjs
node press22/view-test.cjs
for size in 640 64;do
 montage 3132.png 6.png 43.png 9.png Heart.png Hook.png Spire.png Cowl.png -background '#251e24' -tile 4x2 -geometry ${size}x${size}+2+2 samples/grid$size.png
done
cp samples/grid640.png Press-22.png
for row in 'Heart-Hook Heart 0' 'Heart-Hook Hook 627' 'Spire-Cowl Spire 0' 'Spire-Cowl Cowl 627';do
 set -- $row
 convert Press-14/$1.png -crop 627x627+627+$3 +repage $2.png -resize 627x627 +append samples/$2-pair.png
done
montage samples/{Heart,Hook,Spire,Cowl}-pair.png -tile 2x2 -geometry +3+3 -background '#251e24' Press-22-Studies.png
