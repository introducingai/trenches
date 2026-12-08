"""Independent standard-library RIFF reader. Requires an external trusted manifest.
Batch protocol: one JSON line {manifest,length}, then length raw WAV bytes.
Replies with recovered artwork/PCM hashes, without evaluating the SVG.
"""
import hashlib,json,struct,sys

def sha(b):return hashlib.sha256(b).hexdigest()
def decode(data,anchor):
    if not 44<=len(data)<=9*1024*1024:raise ValueError('size')
    if data[:4]!=b'RIFF' or data[8:12]!=b'WAVE' or struct.unpack_from('<I',data,4)[0]!=len(data)-8:raise ValueError('RIFF')
    offset=12;chunks={}
    for key in (b'fmt ',b's0id',b's0ar',b'data'):
        if data[offset:offset+4]!=key:raise ValueError('chunk')
        length=struct.unpack_from('<I',data,offset+4)[0];offset+=8
        if offset+length+length%2>len(data):raise ValueError('truncated')
        chunks[key]=data[offset:offset+length];offset+=length
        if length%2:
            if data[offset]!=0:raise ValueError('padding')
            offset+=1
    if offset!=len(data):raise ValueError('trailing data')
    if struct.unpack('<HHIIHH',chunks[b'fmt '])!=(1,2,48000,192000,4,16):raise ValueError('format')
    descriptor=json.loads(chunks[b's0id'])
    if descriptor['profile']!='strata/0x-carrier/design/1' or anchor['profile']!=descriptor['profile']:raise ValueError('profile')
    if descriptor['identity']!=anchor['identity']:raise ValueError('identity')
    art=chunks[b's0ar'];pcm=chunks[b'data']
    if len(pcm)!=196608 or descriptor['frames']!=49152 or descriptor['sampleRate']!=48000 or descriptor['artworkBytes']!=len(art):raise ValueError('dimensions')
    if sha(art)!=descriptor['artworkSha256'] or sha(art)!=anchor['artworkSha256'] or sha(pcm)!=descriptor['pcmSha256'] or sha(chunks[b's0id'])!=anchor['descriptorSha256'] or sha(data)!=anchor['wavSha256']:raise ValueError('hash')
    return {'artworkSha256':sha(art),'pcmSha256':sha(pcm)}

if __name__=='__main__':
    while line:=sys.stdin.buffer.readline():
        request=json.loads(line);length=request['length']
        if not 44<=length<=9*1024*1024:raise ValueError('batch size')
        data=sys.stdin.buffer.read(length)
        try:result=decode(data,request['manifest'])
        except Exception as error:result={'error':str(error)}
        print(json.dumps(result),flush=True)
