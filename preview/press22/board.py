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
for i in [3132,43,6,9,'Heart','Hook','Spire','Cowl']:render(i,1024).save(str(i)+'.png')
