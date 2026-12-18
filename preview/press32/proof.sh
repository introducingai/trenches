set -eu
mkdir -p proof32
node press32/build.cjs >proof32/styles.txt
python3 press32/render.py {1..100}
python3 press32/board.py
node press32/audit.cjs
node press32/test.cjs
zip -q -0 Press-32.zip proof32/*.webp proof32/pairs.csv
