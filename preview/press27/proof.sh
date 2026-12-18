set -eu
mkdir -p proof27
node press27/run.cjs
python3 press27/render.py r{1..100}
montage proof{26,27}/r1.webp proof{26,27}/r7.webp proof{26,27}/r2.webp proof{26,27}/r4.webp -background '#181621' -tile 2x4 -geometry 600x600+3+3 -quality 96 Press-27-Fit.jpg
montage proof27/r{1..100}.webp -background '#181621' -tile 10x10 -geometry 300x300+2+2 -quality 94 Press-27.jpg
zip -q -0 Press-27.zip proof27/*.webp proof27/*.svg press27/* proof26/studies.csv
