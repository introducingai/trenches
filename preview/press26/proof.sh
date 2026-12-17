set -eu
bash press25/proof.sh
mkdir -p proof26
node press26/build.cjs
node press26/people.cjs
node press26/trenches.cjs
CHECK=1 node press26/trenches.cjs
sha256sum -c press26/expected.txt
python3 press26/render.py {1..100} r{1..100}
python3 press26/metrics.py
python3 press26/audit.py
node press26/verify.cjs
