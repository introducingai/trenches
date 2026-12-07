"""Independent Python SSP1 decoder, taken unchanged from round2/codec/verify-independent.py."""
import struct
import zlib


def decode(packet):
    if len(packet)<16:
        raise ValueError("short header")
    magic,w,h,mode,color,flt,layout,size = struct.unpack(">4sHHBBBBI",packet[:16])
    body=packet[16:]
    if magic!=b"SSP1" or not (0<w<=4096 and 0<h<=4096 and w*h<=1048576) or size!=len(body):
        raise ValueError("invalid packet header")
    if mode==0:
        if (color,flt,layout)!=(0,0,0) or len(body)!=w*h*3:
            raise ValueError("invalid raw record")
        return w,h,body
    if mode!=1 or color>3 or flt>5 or layout>1:
        raise ValueError("unknown profile")
    n=1 if color==3 else 3
    prefix=h if flt==5 else 0
    expected=w*h*n+prefix
    z=zlib.decompressobj()
    if len(body)>expected+65536:
        raise ValueError("oversized input")
    data=z.decompress(body,expected+1)
    if len(data)!=expected or not z.eof or z.unused_data or z.unconsumed_tail:
        raise ValueError("incorrect decompressed size/stream")
    # Keep each color channel as a separate flat plane.
    planes=[bytearray(w*h) for _ in range(n)]
    for k,plane in enumerate(planes):
        for y in range(h):
            filter_id=data[y] if prefix else flt
            if not 0<=filter_id<=4:
                raise ValueError("bad filter")
            for x in range(w):
                i=y*w+x
                a=plane[i-1] if x else 0
                b=plane[i-w] if y else 0
                c=plane[i-w-1] if x and y else 0
                if filter_id==4:
                    p=a+b-c
                    pred=min([a,b,c],key=lambda v:abs(p-v))
                else:
                    pred=[0,a,b,(a+b)//2][filter_id]
                index=k*w*h+i if layout else i*n+k
                plane[i]=(pred+data[prefix+index])%256
    rgb=bytearray()
    for samples in zip(*planes):
        if color==0: rgb.extend(samples)
        elif color==1:
            g,dr,db=samples
            rgb.extend(((dr+g)%256,g,(db+g)%256))
        elif color==2:
            lum,co,cg=samples
            t=(lum-cg//2)%256
            g=(cg+t)%256
            b=(t-co//2)%256
            rgb.extend(((co+b)%256,g,b))
        else: rgb.extend(samples*3)
    return w,h,bytes(rgb)
