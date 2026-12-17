set -eu
node press23/build.cjs
node press23/test.cjs
python3 press23/board.py
node press23/view.cjs
node press23/view-test.cjs
node press23/isolate.cjs
python3 press23/isolate.py >out/isolation.txt
sha256sum -c press23/expected.txt
