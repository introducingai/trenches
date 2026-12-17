set -eu
mkdir -p samples
node press20/run.cjs
sha256sum -c press20/expected.txt
python3 press20/board.py
cp 9.png samples/old9.png
node --check press21/press.cjs
node press21/run.cjs
sha256sum samples/{6,9,3132,43}.svg > samples/21.txt
node press21/run.cjs
sha256sum -c samples/21.txt
grep -v 'samples/9.svg' press20/expected.txt | sha256sum -c -
if grep 'samples/9.svg' press20/expected.txt | grep -Fxf - samples/21.txt; then exit 1; fi
python3 press21/board.py
node press21/view.cjs
node press21/view-test.cjs
convert Press-14/Lobo-Graft.png -crop 627x627+627+627 +repage samples/old9.png 9.png -resize 627x627 +append Press-21.png
convert Press-21.png -resize 192 samples/thumb21.png
convert Press-21.png -crop 627x627 +repage -crop 260x290+168+192 +repage +append Press-21-Detail.png
