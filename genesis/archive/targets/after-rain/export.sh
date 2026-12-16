#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
mkdir -p neutral after-rain
kin=(dome hook anvil crest heart fan spire cowl)
for i in {0..7}; do
  for set in neutral after-rain; do
    if [ "$set" = neutral ]; then
      src=neutral-$((i/4+1)); x=$((627*(i%2))); y=$((627*((i/2)%2)))
    else
      src=rain-$((i/2+1)); x=0; y=$((627*(i%2)))
    fi
    for size in 1024 64 32; do
      convert plates/$src.webp -crop 627x627+$x+$y +repage -filter Lanczos -resize ${size}x${size} -quality 93 "$set/${kin[i]}-$size.webp"
    done
  done
done
