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
 doc=c_void_p(r.rsvg_handle_new_from_file(f'proofs/{i}.svg'.encode(),None))
 assert doc and r.rsvg_handle_render_document(doc,ctx,(c_double*4)(0,0,w,w),None)
 c.cairo_surface_flush(s)
 c.cairo_image_surface_get_data.restype=c_void_p
 data=string_at(c.cairo_image_surface_get_data(s),w*w*4)
 im=Image.frombytes('RGBA',(w,w),data,'raw','BGRA')
 c.cairo_destroy(ctx);c.cairo_surface_destroy(s);r.g_object_unref(doc)
 return im.convert('RGB')
rows=json.load(open('proofs/index.json'))
ids=[6,9,3132,43]+[next(x['id'] for x in rows if x['fixture']['kin']==k and x['fixture']['mask']==mask) for mask in ['pleated','grill'] for k in ['heart','hook','spire','cowl']]
def board(w,n,name,ids):
 out=Image.new('RGB',((w+3)*n-3,(w+3)*((len(ids)+n-1)//n)-3),'#15161b')
 for j,i in enumerate(ids):out.paste(render(i,w),(j%n*(w+3),j//n*(w+3)))
 out.save(name)
if __name__=='__main__':
 print(ids)
 board(224,4,'test.png',ids)
