"""Independent standard-library RIFF reader. Requires an external trusted manifest.
Batch protocol: one JSON line {manifest,length}, then length raw WAV bytes.
Replies with recovered artwork/PCM hashes, without evaluating the SVG.
"""
import hashlib,json,struct,sys

def sha(b):return hashlib.sha256(b).hexdigest()
def trait_pcm(score):
    # Independent integer oscillator reconstruction for profile 2.
    if not isinstance(score,list) or not 1<=len(score)<=32:raise ValueError('score')
    voices=[]
    for item in score:
        payload=json.dumps({'trait':item['trait'],'value':item['value']},ensure_ascii=False,separators=(',',':')).encode()
        seed=hashlib.sha256(payload).digest()
        voices.append(((2+seed[0]%12)*8,2+seed[1]%4,3000+seed[2]*8,64+seed[3]%129))
    def triangle(p):
        p%=4096
        return p*32 if p<1024 else 65536-p*32 if p<3072 else p*32-131072
    chunks=[]
    for block in range(12):
        index=block*len(voices)//12
        frequency,harmonic,amplitude,pan=voices[index]
        other=voices[(index+1)%len(voices)][0]
        pairs=[]
        for i in range(512):
            note=int((triangle(i*frequency)+int(triangle(i*frequency*harmonic)/3))*amplitude/43692)
            harmony=int(triangle(i*other)*1100/32768)
            pairs.append((note*pan/192+harmony,note*(256-pan)/192-harmony))
        cycle=b''.join(struct.pack('<hh',int(l),int(r)) for l,r in pairs)
        attack=b''.join(struct.pack('<hh',int(pairs[i][0]*i/256),int(pairs[i][1]*i/256)) for i in range(256))
        release=b''.join(struct.pack('<hh',int(pairs[i+256][0]*(255-i)/256),int(pairs[i+256][1]*(255-i)/256)) for i in range(256))
        chunks.append(attack+cycle[1024:]+cycle*6+cycle[:1024]+release)
    return b''.join(chunks)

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
    if descriptor['profile'] not in ('strata/0x-carrier/design/1','strata/0x-carrier/design/2') or anchor['profile']!=descriptor['profile']:raise ValueError('profile')
    if descriptor['identity']!=anchor['identity']:raise ValueError('identity')
    art=chunks[b's0ar'];pcm=chunks[b'data']
    if len(pcm)!=196608 or descriptor['frames']!=49152 or descriptor['sampleRate']!=48000 or descriptor['artworkBytes']!=len(art):raise ValueError('dimensions')
    if sha(art)!=descriptor['artworkSha256'] or sha(art)!=anchor['artworkSha256'] or sha(pcm)!=descriptor['pcmSha256'] or sha(chunks[b's0id'])!=anchor['descriptorSha256'] or sha(data)!=anchor['wavSha256']:raise ValueError('hash')
    if descriptor['profile']=='strata/0x-carrier/design/2' and descriptor['identity']['kind']=='resident':
        if descriptor.get('traceKind')!='resident-trait-score' or descriptor.get('scoreVersion')!='integer-triangle/1' or trait_pcm(descriptor['score'])!=pcm:raise ValueError('trait score replay')
    return {'artworkSha256':sha(art),'pcmSha256':sha(pcm)}

if __name__=='__main__':
    while line:=sys.stdin.buffer.readline():
        request=json.loads(line);length=request['length']
        if not 44<=length<=9*1024*1024:raise ValueError('batch size')
        data=sys.stdin.buffer.read(length)
        try:result=decode(data,request['manifest'])
        except Exception as error:result={'error':str(error)}
        print(json.dumps(result),flush=True)
