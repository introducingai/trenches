"""Emit the full RIFF file for a pinned-block reader snapshot on stdin."""
import base64
import hashlib
import json
import struct
import sys
import zlib

def raw(s):
    return bytes.fromhex(s.removeprefix("0x"))

def div(n, d):
    return n // d if n >= 0 else -((-n) // d)

def chunk(tag, payload):
    return tag + struct.pack("<I", len(payload)) + payload + bytes(len(payload) % 2)

def encode(s):
    definition = base64.b64decode(s["definitionBytes"],validate=True)
    assert hashlib.sha256(definition).digest() == raw(s["definition"])
    profile = json.loads(definition)
    assert hashlib.sha256(base64.b64decode(s["rulesBytes"],validate=True)).hexdigest() == profile["rulesSha256"]
    t = profile["sineQ15"]
    b = raw(s["birth"])
    g = list(struct.iter_unpack("<hh", b[:2048]))
    row, focus = b[2048:2148], b[2148]
    if len(b) != 2149 or focus >= 100 or any(v > 30 and v != 255 for v in row):
        raise ValueError("invalid chamber")
    depth = s["depth"]
    env = (b"CS04" + int(s["chain"]).to_bytes(32,"big") + raw(s["collection"])
           + int(s["token"]).to_bytes(32,"big") + struct.pack("<I",depth)
           + b"".join(raw(s[k]) for k in ("asset","head","ground","definition")) + b)
    desc = (b"TRNCSC04" + struct.pack("<HBBI",4,1,0,depth) + raw(s["asset"])
            + raw(s["definition"]) + raw(s["head"]) + hashlib.sha256(env).digest()
            + struct.pack("<III",48000,49152,0))
    desc += struct.pack("<I",zlib.crc32(desc))
    tones = [(1025+8*c,1024+4096*((131*c)%360)//360,v) for c,v in enumerate(row) if 0<v<=30]
    pcm = bytearray()
    for j in range(4096):
        i = j % 512
        l,r = g[i]
        l += min(depth,12)*div(492*t[40*i%4096],32767)
        r += min(depth,12)*div(492*t[(56*i+1024)%4096],32767)
        n = 100*t[(1825*j+4096*focus//100)%4096]
        n += sum(v*t[(f*j+p)%4096] for f,p,v in tones)
        mix = div(n,25000)
        l,r = l+mix,r-mix
        if j<3840:
            l = (l & ~1) | ((desc[(j//8)%160] >> (7-j%8)) & 1)
        pcm += struct.pack("<hh",l,r)
    body = b"WAVE"+chunk(b"fmt ",struct.pack("<HHIIHH",1,2,48000,192000,4,16))+chunk(b"cs04",env)+chunk(b"data",pcm*12)
    return b"RIFF"+struct.pack("<I",len(body))+body

if __name__ == "__main__":
    sys.stdout.buffer.write(encode(json.load(sys.stdin)))
