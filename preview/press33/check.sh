set -eu
mkdir -p proof33
node press33/pool.cjs
python3 press33/sim.py
OPENBLAS_NUM_THREADS=2 python3 press33/pixels.py
python3 press33/review.py
