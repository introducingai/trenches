set -eu
mkdir -p proof31
node press31/build.cjs >proof31/styles.txt
python3 press31/render.py {1..100}
python3 press31/board.py
node press31/test.cjs
zip -q -0 Press-31.zip proof31/*.webp proof31/pairs.csv
