"""Measure reference codec files and independently decode each in its native library."""
from io import BytesIO
from hashlib import sha256
import subprocess
from PIL import Image, features, __version__

def compare(rgb,w,h):
    image=Image.frombytes('RGB',(w,h),rgb)
    results={}
    for name,settings in [('PNG',{'optimize':True}),('WEBP',{'method':6,'quality':100,'lossless':True})]:
        file=BytesIO()
        image.save(file,format=name,**settings)
        data=file.getvalue()
        decoded=Image.open(BytesIO(data))
        if decoded.size!=(w,h) or decoded.convert('RGB').tobytes()!=rgb:
            raise ValueError(name+' RGB mismatch')
        results[name]={'bytes':len(data),'sha256':sha256(data).hexdigest(),'exact':True,'encoder':'Pillow '+__version__,'library':features.version('webp' if name=='WEBP' else 'zlib')}
    args=['ffmpeg','-nostdin','-v','error','-threads','1']
    enc=args+['-f','rawvideo','-pixel_format','rgb24','-video_size',f'{w}x{h}','-i','pipe:0','-frames:v','1','-c:v','libjxl','-threads','1','-distance','0','-effort','7','-f','image2pipe','pipe:1']
    data=subprocess.run(enc,input=rgb,capture_output=True,check=True,timeout=45).stdout
    dec=args+['-f','image2pipe','-c:v','libjxl','-i','pipe:0','-frames:v','1','-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1']
    raw=subprocess.run(dec,input=data,capture_output=True,check=True,timeout=45).stdout
    if raw!=rgb: raise ValueError('JPEG XL RGB mismatch')
    results['JXL']={'bytes':len(data),'sha256':sha256(data).hexdigest(),'exact':True,'encoder':subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0],'effort':7,'distance':0}
    return results
