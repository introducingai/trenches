set -eu
mkdir -p proof28
node press23/build.cjs
node press24/build.cjs
node press26/build.cjs
node press28/build.cjs >proof28/styles.txt
node press28/run.cjs
python3 press28/render.py {1..100} r{1..100}
python3 press28/board.py
zip -q -0 Press-28.zip proof28/*.webp proof28/pairs.csv
