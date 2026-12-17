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
 doc=c_void_p(r.rsvg_handle_new_from_file(f'plates/{i}.svg'.encode(),None))
 assert doc and r.rsvg_handle_render_document(doc,ctx,(c_double*4)(0,0,w,w),None)
 c.cairo_surface_flush(s)
 c.cairo_image_surface_get_data.restype=c_void_p
 data=string_at(c.cairo_image_surface_get_data(s),w*w*4)
 im=Image.frombytes('RGBA',(w,w),data,'raw','BGRA')
 c.cairo_destroy(ctx);c.cairo_surface_destroy(s);r.g_object_unref(doc)
 return im.convert('RGB')
for w in [420,64]:
 result=Image.new('RGB',((w+4)*4,(w+4)*4),'#211a20')
 for i in range(16):
  p=render(i,w)
  result.paste(p,((i//2%4)*(w+4)+2,(i//8*2+i%2)*(w+4)+2))
 result.save('Press-24.png' if w==420 else 'plates/thumb.png')
from PIL import ImageChops
with open('plates/diffs.csv','w') as out:
 print('layout,axis,changed_128px',file=out)
 for i in range(8):
  base=render(2*i,128)
  for axis in ['span','depth','route','fracture','workshop','coast']:
   diff=ImageChops.difference(base,render('i'+str(i)+axis,128))
   if axis in ("coast","workshop"): assert diff.crop((0,44,128,128)).getbbox() is None
   count=sum(max(p)>10 for p in (diff.get_flattened_data() if hasattr(diff,'get_flattened_data') else diff.getdata()))
   assert count>0
   print(i,axis,count,sep=',',file=out)
