"""Measure built-in lossless image formats and decode their complete output files."""
import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import subprocess
from PIL import Image, features


def ffmpeg(args, data):
    return subprocess.run(['ffmpeg', '-hide_banner', '-v', 'error', '-nostdin', '-cpucount', '1', *args],
                          input=data, capture_output=True, check=True).stdout


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('corpus', type=Path)
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    manifest = (args.corpus / 'manifest.json').read_bytes()
    report = {'format':'strata.image-prior-art/1',
              'corpusSha256':hashlib.sha256(manifest).hexdigest(),
              'units':'Complete encoded file bytes, using external decoders. Decoder size and EVM gas excluded.',
              'runtime':{'pillow':Image.__version__,'webp':features.version('webp'),
                         'ffmpeg':subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0]},
              'settings':{'png':'Pillow optimize=True','webp':'Pillow lossless=True, quality=100, method=6',
                          'jxl':'FFmpeg libjxl distance=0 effort=7 threads=1, codestream'},
              'assets':[], 'totals':{'png':0,'webp':0,'jxl':0}}
    args.out.mkdir(parents=True, exist_ok=True)
    for asset in json.loads(manifest)['assets']:
        w,h=asset['width'],asset['height']
        raw=(args.corpus / asset['rgb']).read_bytes()
        if hashlib.sha256(raw).hexdigest() != asset['pixelSha256']:
            raise SystemExit('Corpus mismatch')
        image=Image.frombytes('RGB',(w,h),raw)
        row={'id':asset['id'],'pixelSha256':asset['pixelSha256'],'outputs':{}}
        for codec in ('png','webp','jxl'):
            if codec == 'jxl':
                data=ffmpeg(['-f','rawvideo','-pixel_format','rgb24','-video_size',f'{w}x{h}','-i','pipe:0',
                             '-frames:v','1','-c:v','libjxl','-distance','0','-effort','7','-threads','1','-f','image2pipe','pipe:1'],raw)
                original=ffmpeg(['-f','image2pipe','-c:v','libjxl','-i','pipe:0','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-threads','1','pipe:1'],data)
            else:
                stream=BytesIO()
                settings={'optimize':True} if codec=='png' else {'lossless':True,'quality':100,'method':6}
                image.save(stream,format=codec.upper(),**settings)
                data=stream.getvalue()
                with Image.open(BytesIO(data)) as frame: original=frame.convert('RGB').tobytes()
            if original != raw:raise SystemExit(f"{asset['id']}: {codec} failed exact RGB replay")
            name=asset['id']+'.'+codec
            (args.out / name).write_bytes(data)
            row['outputs'][codec]={'file':name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
            report['totals'][codec]+=len(data)
        report['assets'].append(row)
    (args.out / 'prior-art.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report['totals']))


if __name__=='__main__':
    main()
