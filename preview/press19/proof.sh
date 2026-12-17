set -eu
mkdir -p samples
node press18/run.cjs
sha256sum -c press18/expected.txt
python3 press18/board.py
for id in 43 3132;do cp "$id.png" "samples/old$id.png";done
node press19/run.cjs
sha256sum samples/{3132,43}.svg > samples/19.txt
node press19/run.cjs
sha256sum -c samples/19.txt
python3 press19/board.py
node press19/view.cjs
for row in '0 3132' '627 43';do
 set -- $row
 convert Press-14/Console-Vozinha.png -crop 627x627+627+$1 +repage "samples/old$2.png" "$2.png" -resize 627x627 +append +repage "samples/trio$2.png"
done
convert samples/trio43.png samples/trio3132.png -append +repage Press-19.png
convert Press-19.png -resize 192 samples/thumb19.png
node --check press19/press.cjs
node -e "Function(require('fs').readFileSync('Press-19.html','utf8').split('<script>')[1].split('</script>')[0])"
