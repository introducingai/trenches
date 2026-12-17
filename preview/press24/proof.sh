set -eu
node press23/build.cjs
node press24/build.cjs
node press24/test.cjs
node press24/view.cjs
node press24/view-test.cjs
node press24/isolate.cjs
python3 press24/board.py
sha256sum -c press24/expected.txt
