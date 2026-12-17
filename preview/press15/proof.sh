set -eu
mkdir -p samples
node press15/run.cjs
sha256sum samples/{3132,43}.svg > hashes.txt
node press15/run.cjs
sha256sum -c hashes.txt
python3 press15/board.py
node press15/view.cjs
for row in '0 3132' '627 43';do
 set -- $row
 convert Press-14/Console-Vozinha.png -crop 627x627+627+$1 +repage "$2.png" -resize 627x627 +append "samples/row-$2.png"
done
convert samples/row-3132.png samples/row-43.png -append Press-15.png
