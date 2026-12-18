set -eu
mkdir -p proof30
node press30/build.cjs >proof30/styles.txt
python3 press30/render.py {1..100}
python3 press30/board.py
node press30/test.cjs
zip -q -0 Press-30.zip proof30/*.webp proof30/pairs.csv
