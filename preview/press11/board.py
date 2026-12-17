from ctypes import *
from PIL import Image
from pathlib import Path
import json,io
r=CDLL('librsvg-2.so.2')
c=CDLL('libcairo.so.2')
for f in [r.rsvg_handle_new_from_file,c.cairo_image_surface_create,c.cairo_create]:f.restype=c_void_p
def render(i,w):
 s=c_void_p(c.cairo_image_surface_create(0,w,w))
 ctx=c_void_p(c.cairo_create(s))
 doc=c_void_p(r.rsvg_handle_new_from_file(f'samples/{i}.svg'.encode(),None))
 assert doc and r.rsvg_handle_render_document(doc,ctx,(c_double*4)(0,0,w,w),None)
 c.cairo_surface_flush(s)
 c.cairo_image_surface_get_data.restype=c_void_p
 data=string_at(c.cairo_image_surface_get_data(s),w*w*4)
 im=Image.frombytes('RGBA',(w,w),data,'raw','BGRA')
 c.cairo_destroy(ctx);c.cairo_surface_destroy(s);r.g_object_unref(doc)
 return im.convert('RGB')
from PIL import ImageDraw,ImageFont
out=Image.new('RGB',(8*320+220,14*320+80),'#19191b')
dr=ImageDraw.Draw(out)
font=ImageFont.truetype('DejaVuSans.ttf',25)
for i,k in enumerate('Dome Hook Anvil Crest Heart Fan Spire Cowl'.split()):dr.text((232+320*i,25),k,'#99ccb7',font)
for i,k in enumerate('High coat|Strap coat|Windbreaker|Jersey|White suit|Patchwork|Cowl robe|Wrap robe|Folded cape|Poncho|Tabard|Split robe|Bias robe|Stole drape'.split('|')):
 dr.text((20,220+i*320),k,'#ffe6c5',font)
 for j in range(8):out.paste(render('look'+str(i*8+j),314),(220+320*j,80+320*i))
out.save('Wardrobe-11.png')
out.thumbnail((730,1200));out.save('/tmp/check.png')
