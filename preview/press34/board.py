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
 doc=c_void_p(r.rsvg_handle_new_from_file(f'proof34/{i}.svg'.encode(),None))
 assert doc and r.rsvg_handle_render_document(doc,ctx,(c_double*4)(0,0,w,w),None)
 c.cairo_surface_flush(s)
 c.cairo_image_surface_get_data.restype=c_void_p
 data=string_at(c.cairo_image_surface_get_data(s),w*w*4)
 im=Image.frombytes('RGBA',(w,w),data,'raw','BGRA')
 c.cairo_destroy(ctx);c.cairo_surface_destroy(s);r.g_object_unref(doc)
 return im.convert('RGB')
def board(name,ids,w,cols):
 im=Image.new('RGB',((w+4)*cols-4,(w+4)*((len(ids)+cols-1)//cols)-4),'#201824')
 for j,i in enumerate(ids):im.paste(render(i,w),((j%cols)*(w+4),(j//cols)*(w+4)))
 im.save(name+'.jpg',quality=95)
board('Press-34',[p+str(i) for i in [1,2,5,7,11,13,41,91] for p in ('f','')],512,4)
board('Press-34-fit',[p+str(i) for i in [16,36,44,72] for p in ('r','')],512,4)
board('Press-34-retries',[p+str(r['id']) for r in json.load(open('proof34/audit.json'))['log'] for p in ('a','b')],320,2)
