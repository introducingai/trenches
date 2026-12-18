set -eu
mkdir -p proof29
node press29/build.cjs >proof29/styles.txt
python3 press29/render.py {1..100}
python3 press29/board.py
node press29/test.cjs
zip -q -0 Press-29.zip proof29/*.webp proof29/pairs.csv
