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

async def render(root, workers):
    source=root/'svg'
    rendered=root/'chromium'
    normalized=root/'normalized'
    rendered.mkdir(exist_ok=True)
    normalized.mkdir(exist_ok=True)
    paths=sorted(source.glob('anatomy-*.svg'),key=lambda p:int(p.stem.split('-')[-1]))
    assert len(paths)==4000
    queue=asyncio.Queue()
    for path in paths:queue.put_nowait(path)
    script="""async (text)=>{
      const blob=new Blob([text.replace('<svg ', '<svg width="192" height="192" ')],{type:'image/svg+xml'});
      const url=URL.createObjectURL(blob);
      try{
        const image=new Image();image.src=url;await image.decode();
        const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
        const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,192,192);
        const bytes=ctx.getImageData(0,0,192,192).data;
        return {uri:canvas.toDataURL('image/png'),sample:Array.from(bytes.slice(0,4))};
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
                    data=await page.evaluate(script,path.read_text())
                    png=base64.b64decode(data['uri'].split(',')[1],validate=True)
                    (rendered/(path.stem+'.png')).write_bytes(png)
            finally:await page.close()
        await asyncio.gather(*(worker() for _ in range(workers)))
        await browser.close()
    images=sorted(rendered.glob('anatomy-*.png'))
    assert len(images)==len(paths)
    for start in range(0,len(images),80):
        proc=await asyncio.create_subprocess_exec('magick','mogrify','-path',str(normalized),'-strip','-define','png:exclude-chunks=date,time','-define','png:color-type=6','-format','png',*(str(p) for p in images[start:start+80]),env={**os.environ,'MAGICK_THREAD_LIMIT':'1'})
        assert await proc.wait()==0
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
    options=args.parse_args()
    assert 1<=options.workers<=16
    asyncio.run(render(options.root.resolve(),options.workers))
