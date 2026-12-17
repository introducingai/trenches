set -eu
node press23/build.cjs
node press24/build.cjs
node press25/draw.cjs render
node press25/check.cjs
python3 press25/raster.py
python3 press25/audit.py
node press25/verify.cjs
sha256sum -c press25/expected.txt
