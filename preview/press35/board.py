import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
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
 doc=c_void_p(r.rsvg_handle_new_from_file(f'{i}.svg'.encode(),None))
 assert doc and r.rsvg_handle_render_document(doc,ctx,(c_double*4)(0,0,w,w),None)
 c.cairo_surface_flush(s)
 c.cairo_image_surface_get_data.restype=c_void_p
 data=string_at(c.cairo_image_surface_get_data(s),w*w*4)
 im=Image.frombytes('RGBA',(w,w),data,'raw','BGRA')
 c.cairo_destroy(ctx);c.cairo_surface_destroy(s);r.g_object_unref(doc)
 return im.convert('RGB')
import numpy as np
for w in [64,512]:
 out=Image.new('RGB',(4*w,4*w))
 for j,(a,b) in enumerate([(1140,2950),(761,1881),(2581,2654),(2901,2926)]):
  for k,p in enumerate(['old','new']):
   x,y=[render(p+str(i),w) for i in [a,b]]
   out.paste(x,(2*k*w,j*w));out.paste(y,((2*k+1)*w,j*w))
   if w==64:
    x,y=[render("cut"+p+str(i),w) for i in [a,b]]
    print(a,p,round(abs(np.asarray(x,float)-np.asarray(y,float)).mean(),2))
 out.save(f'Press-35-{w}.png')
