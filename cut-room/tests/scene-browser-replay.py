"""Run after scene-replay.test.mjs. Set CHROMIUM_PATH for a custom Playwright browser."""
import asyncio, base64, hashlib, json, os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright

root = Path(__file__).resolve().parents[1]
fixture = json.loads((root/'tests/scene-vector-v1.json').read_text())
digests = json.loads((root/'tests/scene-digests-v1.json').read_text())

async def run():
    async with async_playwright() as playwright:
        opts = {'executable_path': os.environ['CHROMIUM_PATH']} if os.getenv('CHROMIUM_PATH') else {}
        browser = await playwright.chromium.launch(**opts)
        page = await browser.new_page()
        async def asset(route):
            path = urlsplit(route.request.url).path
            if path == '/':
                return await route.fulfill(body='<title>Print conformance</title>',content_type='text/html')
            target = (root/'public'/path.lstrip('/')).resolve()
            if root/'public' not in target.parents or not target.is_file():
                return await route.abort()
            mime = 'text/javascript' if path.endswith('.mjs') else 'application/octet-stream'
            await route.fulfill(path=str(target),content_type=mime)
        await page.route('https://cut-room.test/**',asset)
        await page.goto('https://cut-room.test/')
        for style, expected in digests.items():
            encoded = await page.evaluate("""async ([scene,id]) => {
                const {renderScenePng}=await import('/print-styles/scene.mjs');
                scene.style=id==='base'?undefined:{id,version:1,seed:427409,params:{}};
                const png=await renderScenePng(scene);
                let output='';
                for(let i=0;i<png.length;i+=8192)output+=String.fromCharCode(...png.subarray(i,i+8192));
                return btoa(output);
            }""", [fixture,style])
            data = base64.b64decode(encoded)
            assert hashlib.sha256(data).hexdigest() == expected, style
            print(style,len(data),expected)
        await browser.close()

asyncio.run(run())
