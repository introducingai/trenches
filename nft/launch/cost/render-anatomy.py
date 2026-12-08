"""Render Gen 0 v2's embedded WebP anatomy layers with native SVG/WebP support."""
import argparse
import asyncio
import base64
import hashlib
import json
import os
import re
from pathlib import Path
from playwright.async_api import async_playwright

async def render(root, workers, native_check=False):
    source=root/'svg'
    width=1254 if native_check else 192
    rendered=root/('native-check-chromium' if native_check else 'chromium')
    normalized=root/('native-check-png' if native_check else 'normalized')
    rendered.mkdir(exist_ok=True)
    normalized.mkdir(exist_ok=True)
    paths=sorted(source.glob('anatomy-*.svg'),key=lambda p:int(p.stem.split('-')[-1]))
    assert len(paths)==4000
    if native_check:paths=paths[:4]
    queue=asyncio.Queue()
    for path in paths:queue.put_nowait(path)
    script="""async ({text,width})=>{
      const blob=new Blob([text.replace('<svg ', '<svg width="'+width+'" height="'+width+'" ')],{type:'image/svg+xml'});
      const url=URL.createObjectURL(blob);
      try{
        const image=new Image();image.src=url;await image.decode();
        const canvas=document.createElement('canvas');canvas.width=canvas.height=width;
        const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,width,width);
        return canvas.toDataURL('image/png');
      }finally{URL.revokeObjectURL(url)}
    }"""
    # Validate every unique embedded source layer separately. SVG outer-image decode alone
    # does not tell a renderer whether all embedded WebPs were actually decoded.
    source_uris=set()
    for path in paths:source_uris.update(re.findall(r'href="(data:image/webp;base64,[^"]+)"',path.read_text()))
    assert source_uris,'Missing embedded WebP layers'
    async with async_playwright() as pw:
        options={'headless':True,'args':['--no-sandbox','--disable-gpu','--disable-extensions','--disable-dev-shm-usage']}
        if os.environ.get('CHROMIUM_BIN'):options['executable_path']=os.environ['CHROMIUM_BIN']
        browser=await pw.chromium.launch(**options)
        version=browser.version
        check=await browser.new_page()
        for uri in sorted(source_uris):
            dimensions=await check.evaluate('async src=>{const im=new Image();im.src=src;await im.decode();return [im.naturalWidth,im.naturalHeight]}',uri)
            assert min(dimensions)>0
        await check.close()
        async def worker():
            page=await browser.new_page()
            try:
                while not queue.empty():
                    path=queue.get_nowait()
                    data=await page.evaluate(script,{'text':path.read_text(),'width':width})
                    png=base64.b64decode(data.split(',')[1],validate=True)
                    (rendered/(path.stem+'.png')).write_bytes(png)
            finally:await page.close()
        await asyncio.gather(*(worker() for _ in range(workers)))
        await browser.close()
    images=sorted(rendered.glob('anatomy-*.png'))
    assert len(images)==len(paths)
    for start in range(0,len(images),80):
        proc=await asyncio.create_subprocess_exec('magick','mogrify','-path',str(normalized),'-strip','-define','png:exclude-chunks=date,time','-define','png:color-type=6','-format','png',*(str(p) for p in images[start:start+80]),env={**os.environ,'MAGICK_THREAD_LIMIT':'1'})
        assert await proc.wait()==0
    if native_check:
        rows=[]
        for path in paths:
            image=(normalized/(path.stem+'.png')).read_bytes()
            rows.append({'id':int(path.stem.split('-')[-1]),'width':width,'height':width,'rawPngBytes':len(image),'fitsFrozenCatalogue':len(image)<=262144,
                'originalSvgSha256':hashlib.sha256(path.read_bytes()).hexdigest(),'pngSha256':hashlib.sha256(image).hexdigest()})
        (root/'native-anatomy-samples.json').write_text(json.dumps({'renderer':'Chromium '+version,'sampleOnly':True,'profile':'gen0-v2','perDesignLimitBytes':262144,'records':rows},indent=2)+'\n')
        return
    reference={
        1:'c571170b00fbef50eb560f87f236e419afa1740ae99e47b4206ad05cdc3e5ae6',
        2:'eee3c1d66e41d1425892e7dcbe68c52ae9e70ff6bda76ac655bb46b9c98d645b',
        3:'3db125aed69b51aa268a3cac6932e01c5a8823d3874c4697af7ec4998d969156',
        4:'aee4955bc1b34e54ea53f9dc8926453ec05c78b9f4e7347c3c90e6d08ad92d72',
    }
    for token,expected in reference.items():
        assert hashlib.sha256((normalized/f'anatomy-{token}.png').read_bytes()).hexdigest()==expected,'Different pinned Gen 0 output'
    hashes={hashlib.sha256((normalized/(p.stem+'.png')).read_bytes()).digest() for p in paths}
    assert len(hashes)==len(paths),'Anatomy variation appears missing'
    (root/'anatomy-decoder.json').write_text(json.dumps({'renderer':'Chromium','version':version,'decodedWebpLayers':len(source_uris),'distinctOutputPngs':len(hashes)})+'\n')

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('root',type=Path)
    args.add_argument('workers',type=int)
    args.add_argument('--native-check',action='store_true')
    options=args.parse_args()
    assert 1<=options.workers<=16
    asyncio.run(render(options.root.resolve(),options.workers,options.native_check))
