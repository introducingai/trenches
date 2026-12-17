set -eu
mkdir -p samples
node press19/run.cjs
sha256sum -c press19/expected.txt
python3 press19/board.py
for id in 43 3132; do cp "$id.png" "samples/old$id.png";done
node --check press20/press.cjs
node press20/run.cjs
sha256sum samples/{6,9,3132,43}.svg >samples/20.txt
node press20/run.cjs
sha256sum -c samples/20.txt
python3 press20/board.py
node press20/view.cjs
node -e "Function(require('fs').readFileSync('Press-20.html','utf8').split('<script>')[1].split('</script>')[0])"
for row in 'Lobo-Graft 0 6' 'Lobo-Graft 627 9' 'Console-Vozinha 0 3132' 'Console-Vozinha 627 43';do
 set -- $row
 convert Press-14/$1.png -crop 627x627+627+$2 +repage "$3.png" -resize 627x627 +append +repage "samples/pair$3.png"
done
convert samples/pair6.png samples/pair9.png samples/pair3132.png samples/pair43.png -append Press-20-Studies.png
montage 6.png 9.png 3132.png 43.png -tile 2x2 -geometry 800x800+2+2 -background '#231a22' Press-20.png
montage 6.png 9.png 3132.png 43.png -tile 4x1 -geometry 64x64+1+1 samples/thumb20.png
node press20/view-test.cjs
