"""Independent verifier for the seven Genesis founder SVGs. Python stdlib only.

Run: python3 check.py <directory with trench/console/graft/avozinha/comb/> <kit directory>
It reads the canonical SVG as bytes and recomputes every sample. It never invokes a renderer.
"""
import argparse
import binascii
import hashlib
import json
import re
import struct
from pathlib import Path
from fractions import Fraction
from xml.etree import ElementTree as ET

FORMAT = struct.pack('<HHIIHH', 1, 2, 48000, 192000, 4, 16)
SVG_NS = '{http://www.w3.org/2000/svg}'
SINE_DIGEST = 'e86b43603308114f7a83d4aa7f6a5bfb8371ea176ce11fb7f2e6383a2fd6282d'
BOUND = {'trench': ('trench',3132), 'console': ('resident',744)}


def sha(data):
    return hashlib.sha256(data).digest()


def check(ok, message):
    if not ok:
        raise ValueError(message)


def svg_checks(svg):
    root = ET.fromstring(svg)
    check(root.tag == SVG_NS + 'svg' and root.get('viewBox','').split() == ['0','0','1024','1024'], 'SVG root or square')
    ids = []
    targets = []
    for el in root.iter():
        check(el.tag.startswith(SVG_NS), 'foreign content')
        tag = el.tag.removeprefix(SVG_NS)
        check(tag not in {'text','tspan','script','image','font','foreignObject','animate','set'}, f'nonstatic, raster or font element: {tag}')
        if tag=='style':
            check(re.fullmatch(r'(?:\.[a-z]+\{fill:#[0-9a-fA-F]{6}\})+',el.text or '') is not None,'unsupported stylesheet')
        for key,value in el.attrib.items():
            if key == 'id':
                ids.append(value)
            check(not key.lower().startswith('on') and not key.startswith('font'), 'font or event attribute')
            if key.split('}')[-1] == 'href':
                check(value.startswith('#'), 'external resource')
                targets.append(value[1:])
            for url in re.findall(r'url\((.*?)\)', value):
                check(url.startswith('#'), 'external URL in attribute')
                targets.append(url[1:])
    check(len(ids) == len(set(ids)) and set(targets).issubset(ids),'unresolved or duplicate SVG reference')
    return root


def plain_line_vertices(commands):
    """Expand this profile's SVG M/L/l syntax, including implicit line segments."""
    tokens=re.findall(r'[MLlzZ]|-?\d+(?:\.\d+)?', commands)
    check(re.sub(r'[MLlzZ]|-?\d+(?:\.\d+)?|[ ,\r\n]+','',commands)=='','unsupported aperture syntax')
    out=[]
    cursor=0
    mode=None
    while cursor<len(tokens):
        value=tokens[cursor]
        if value.isalpha():
            mode=value; cursor+=1
            if mode.upper()=='Z':
                check(cursor==len(tokens),'aperture is a single polyline')
                break
        check(mode and mode.upper() in {'M','L'},'unsupported aperture verb')
        x,y=map(float,tokens[cursor:cursor+2]); cursor+=2
        if mode=='l':
            x+=out[-1][0]; y+=out[-1][1]
        out.append((x,y))
        if mode=='M': mode='L'
    return out


def normalized_line(points):
    corners=[]
    for p in points:
        if corners and corners[-1]==p: continue
        while len(corners)>=2:
            a,b=corners[-2:]
            u=(b[0]-a[0],b[1]-a[1]); v=(p[0]-b[0],p[1]-b[1])
            if u[0]*v[1]!=u[1]*v[0] or u[0]*v[0]+u[1]*v[1]<0: break
            corners.pop()
        corners.append(p)
    if corners[0]==corners[-1]: corners.pop()
    return corners


def check_window(root,table,key):
    glyphs=root.findall(".//*[@id='genesis-colophon']")
    check(len(glyphs)==1 and len(glyphs[0].findall('.//'+SVG_NS+'use'))>20,'outlined Archivo colophon')
    trace_element=root.findall(".//*[@id='carrier-trace']")
    check(len(trace_element)==1,'single trace window')
    xy=list(struct.iter_unpack('<hh',table))
    if key in {'trench','comb','traverse','court'}:
        # Map data bounds into the available stepped-aperture rectangle.
        from math import floor
        x,y=zip(*xy)
        mx=Fraction(max(x)+min(x),2)
        my=Fraction(max(y)+min(y),2)
        scale=min(Fraction(238,max(x)-min(x)),Fraction(210,max(y)-min(y)))
        expected=[(818+floor((a-mx)*scale+Fraction(1,2)),222+floor((my-b)*scale+Fraction(1,2))) for a,b in xy]
    else:
        expected=[(round(512+l/48),round(512-r/48)) for l,r in xy]
    actual=plain_line_vertices(trace_element[0].get('d',''))
    check(normalized_line(actual)==normalized_line(expected),'SVG aperture differs from decoded trace')


def riff_chunks(wav):
    check(wav[:4] == b'RIFF' and wav[8:12] == b'WAVE' and int.from_bytes(wav[4:8], 'little') == len(wav)-8, 'RIFF envelope')
    i, parts = 12, {}
    while i < len(wav):
        tag = wav[i:i+4]
        n = int.from_bytes(wav[i+4:i+8], 'little')
        j, k = i+8, i+8+n
        check(tag not in parts and k <= len(wav), 'chunk shape')
        parts[tag] = wav[j:k]
        if n % 2:
            check(wav[k:k+1]==b'\0','padding')
        i=k+n%2
    check(i==len(wav) and parts[b'fmt ']==FORMAT and len(parts[b'data'])==49152*4, 'PCM format')
    return parts


def check_archive(env, pcm, table, svg, sphere, archive, m, rec):
    check(env[:4] == b'CS04' and len(env)==2369, 'CS04 length or tag')
    check(int.from_bytes(env[4:36], 'big') == m['chainId'] == rec['chainId'] == 46630, 'chain id')
    check('0x' + env[36:56].hex() == m['collection'].lower() == rec[m['kind']].lower(), 'contract')
    check(int.from_bytes(env[56:88], 'big') == int(m['tokenId']) == rec['tokenId'] == 1, 'token id')
    check(env[88:92] == bytes(4) and env[92:124]==sha(svg) and env[124:156]==bytes(32),'study art, head or depth')
    check(env[156:188] == sha(env[220:]) and env[188:220].hex()==SINE_DIGEST,'ground or profile')
    check(env[220:] == table + bytes(archive['columns']) + bytes([archive['focus']]),'embedded trace or chamber')
    head, unit = pcm[:16384], pcm[:16384]
    check(head*12 == pcm, 'sample block repeat')
    rows = list(struct.iter_unpack('<hh',unit))
    # Decode each of the three watermarked blocks, then compare its named fields and CRC.
    for copy in range(3):
        start=1280*copy
        descriptor = bytes(sum((rows[start+i*8+j][0] & 1) << (7-j) for j in range(8)) for i in range(160))
        check(descriptor[:8] == b'TRNCSC04' and descriptor[8:16]==bytes.fromhex('0400010000000000'),'watermark header')
        check(descriptor[16:144] == sha(svg)+sha(sphere)+bytes(32)+sha(env),'watermark hashes')
        check(struct.unpack('<III',descriptor[144:156]) == (48000,49152,0), 'watermark timing')
        check(struct.unpack('<I',descriptor[156:])[0] == binascii.crc32(descriptor[:156]),'CRC')
    sine=json.loads(sphere)['sineQ15']
    trace=list(struct.iter_unpack('<hh',table))
    lanes=[(level, 1025+8*c, 1024+(4096*((131*c)%360))//360) for c,level in enumerate(archive['columns']) if 0<level<255]
    phases=(4096*archive['focus'])//100
    for j,(a,b) in enumerate(rows):
        total=100*sine[(1825*j+phases)%4096]
        total+=sum(level*sine[(frequency*j+phase)%4096] for level,frequency,phase in lanes)
        modulation=(abs(total)//25000)*(1 if total>=0 else -1)
        left,right=trace[j%512]
        check((a&~1 if j<3840 else a)==((left+modulation)&~1 if j<3840 else left+modulation) and b == right-modulation,'PCM differs from source trajectory')


def inspect_release(key, data, kit):
    folder=data/key
    m=json.loads((folder/'manifest.json').read_bytes())
    svg, wav, table = [(folder/name).read_bytes() for name in ('plate.svg','carrier.wav','trace.bin')]
    for val,k in ((svg,'artSha256'),(wav,'wavSha256'),(table,'traceTableSha256')):
        check(sha(val).hex()==m[k], 'file commitment: '+k)
    root=svg_checks(svg)
    check(m['artFile']=='plate.svg' and m['artMimeType']=='image/svg+xml' and len(table)==2048 and m['points']==512, 'canon or table length')
    coords=list(struct.iter_unpack('<hh',table))
    check(len(set(coords))>=128 and all(max(map(abs,p))<=24576 for p in coords),'trace richness or bounds')
    parts=riff_chunks(wav)
    if key in BOUND:
        kind,edition=BOUND[key]
        check(m['kind']==kind and m['designId']==edition and m['binding']=='historical-testnet', 'release provenance')
        rec=json.loads((kit/'evidence/pair-1.json').read_bytes())
        check(any(x['id']=='mint' and x['outcome']=='confirmed' for x in rec['transactions']), 'recorded mint')
        check(any(x['kind']==kind and x['design']==edition and x['metadataHash'].removeprefix('0x')==m['sourceMetadataSha256'].removeprefix('0x') for x in rec['records']),'source record')
        check(list(parts)==[b'fmt ', b'cs04', b'data'], 'bound chunks')
        profile=(kit/'carrier/definition.json').read_bytes()
        check(sha(profile).hex()==SINE_DIGEST,'archive definition')
        archive=json.loads((kit/'carrier'/f'{kind}-archive.json').read_bytes())
        check_archive(parts[b'cs04'],parts[b'data'],table,svg,profile,archive,m,rec)
    else:
        check(m['binding']=='unissued-design' and m['profile']=='strata/xy-study/1' and all(m[k] is None for k in ('chainId','tokenId','collection','pairedDesignId','referenceBlock')), 'unissued provenance')
        check(list(parts)==[b'fmt ', b'stxy', b'data'], 'unissued chunks')
        check(parts[b'stxy'] == b'STXY'+sha(svg)+sha(table)+table, 'unissued trace or artwork digest')
        check(parts[b'data']==table*96, 'unissued PCM')
    png=(folder/'thumb.png').read_bytes()
    check(png[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II', png[16:24])==(64,64),'thumbnail size')
    check_window(root,table,key)
    return (sha(svg).hex(),sha(table).hex(),sha(wav).hex())


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('data',type=Path); parser.add_argument('kit',type=Path)
    args=parser.parse_args()
    keys=['trench','console','comb','graft','avozinha','lobo','traverse','court']
    digests=[inspect_release(k,args.data,args.kit) for k in keys]
    check(all(len(set(group))==len(keys) for group in zip(*digests)), 'repeated art, trace, or carrier')
    print(f'Checked {len(keys)} standalone SVGs with distinct art and trace hashes and {len(keys)*49152:,} stereo frames.')
