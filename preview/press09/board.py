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
out=Image.new('RGB',(2048,2048))
for j,i in enumerate([3132,43]*2):out.paste(render(str(i)+('before' if j<2 else 'after'),1024),(j%2*1024,j//2*1024))
out.save('Press-09.png')
out.thumbnail((800,800));out.save('/tmp/b9.png')
out=Image.new('RGB',(256,96),'#202020')
for j,i in enumerate([6,9,3132,43]):
 for w in [64,32]:out.paste(render(str(i)+'after',w),(j*64+(64-w)//2,0 if w==64 else 64))
out.save('/tmp/t9.png')
proof=Image.new('RGB',(1536,540),'#181621')
for j,i in enumerate([6,3132,43]):
 im=render(str(i)+'after',1024)
 proof.paste(im.crop((300,300,812,730)),(512*j,0))
 for w in [64,32]:proof.paste(render(str(i)+'after',w),(512*j+(182 if w==64 else 276),485-w//2))
proof.save('Anatomy-09.png')
proof.thumbnail((960,360));proof.save('/tmp/proof9.png')
