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
 doc=c_void_p(r.rsvg_handle_new_from_file(f'proof34/figure{i}.svg'.encode(),None))
 assert doc and r.rsvg_handle_render_document(doc,ctx,(c_double*4)(0,0,w,w),None)
 c.cairo_surface_flush(s)
 c.cairo_image_surface_get_data.restype=c_void_p
 data=string_at(c.cairo_image_surface_get_data(s),w*w*4)
 im=Image.frombytes('RGBA',(w,w),data,'raw','BGRA')
 c.cairo_destroy(ctx);c.cairo_surface_destroy(s);r.g_object_unref(doc)
 return im.convert('RGB')
import numpy as np,hashlib
ids=[i for i in range(1,4001) if i not in (6,9,43,3132)]
xs=np.stack([np.asarray(render(i,64)) for i in ids])
print('64 exact',len(set(x.tobytes() for x in xs)))
small=xs.reshape(-1,16,4,16,4,3).mean((2,4)).reshape(len(ids),-1).astype('float32')
sq=(small**2).sum(1)
d=sq[:,None]+sq[None,:]-2*(small@small.T)
np.fill_diagonal(d,np.inf)
pairs=sorted(set((round(float(np.abs(xs[i].astype(float)-xs[j]).mean()),4),min(ids[i],ids[j]),max(ids[i],ids[j])) for i,j in enumerate(d.argmin(1))))
print(pairs[:10])
import csv
with open('proof34/portrait-neighbors.csv','w') as f:
 w=csv.writer(f);w.writerow(['mean_abs_64','id_a','id_b']);w.writerows(pairs)
