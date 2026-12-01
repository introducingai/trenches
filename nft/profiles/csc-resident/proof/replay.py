"""Rebuild a WAV from captured contract reads using only the Python standard library."""
import io, json, struct, sys, wave

if __name__ == '__main__':
    r = json.load(sys.stdin)
    pcm = list(struct.unpack('<1024h', bytes.fromhex(r['ground'][2:])))
    table = struct.unpack('<512h', bytes.fromhex(r['sine'][2:]))
    if r['depth'] not in (0, 1):
        raise ValueError('Unknown practice depth')
    if r['depth']:
        for frame in range(512):
            pcm[2*frame] += table[(5*frame) % 512]
            pcm[2*frame+1] += table[(7*frame+128) % 512]
    out = io.BytesIO()
    with wave.open(out, 'wb') as w:
        w.setparams((2,2,48000,512,'NONE','not compressed'))
        w.writeframes(struct.pack('<1024h',*pcm))
    sys.stdout.buffer.write(out.getvalue())
