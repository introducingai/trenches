"""Raster proof sheet from the SVGs. Requires Pillow and rsvg-convert."""
from io import BytesIO
from pathlib import Path
import subprocess
import sys
from PIL import Image

out = Path(sys.argv[1])
for size in [64, 1024]:
    gap = size//32
    page = Image.new('RGB',(size*3+gap*2,size*2+gap),'#231A23')
    for row,key in enumerate(['lobo','graft']):
        for col,svg in enumerate(['plate','study','resident']):
            data = subprocess.check_output(['rsvg-convert','-w',str(size),'-h',str(size),
                                            str(out/key/(svg+'.svg'))])
            page.paste(Image.open(BytesIO(data)),(col*(size+gap),row*(size+gap)))
    page.save(out/f'Founder-proof-{size}.png')
