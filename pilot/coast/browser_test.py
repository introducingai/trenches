"""Run with the built HTML path and a Playwright Chromium installation."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    doc = Path(sys.argv[1]).resolve()
    for w,h in [(1360,880),(390,844)]:
        t=browser.new_page(viewport=dict(width=w,height=h))
        errors=[]
        t.on('pageerror',lambda e: errors.append(e))
        t.goto(doc.as_uri())
        t.screenshot(path=str(doc.parent/f'coast-{w}.png'),full_page=True)
        for n in ('0','1'):
            t.select_option('#pick',n)
            for btn in t.locator('nav button').all():
                btn.click()
                t.wait_for_function("document.getElementById('art').naturalWidth===1024",timeout=3500)
            t.click('#next')
            assert 'parade' in t.inner_text('#text')
            t.click('#next')
            assert t.is_visible('#print')
            t.click('#next')
            t.wait_for_function("document.getElementById('verify').textContent.startsWith('3 / 3')",timeout=3500)
            assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
            t.click('#next')
        t.evaluate("pair.images[0]=pair.images[1];step=3;show()")
        t.wait_for_function("document.getElementById('verify').textContent.startsWith('Image mismatch')",timeout=3500)
        t.evaluate("data.signal.state='quiet';select()")
        assert not t.is_visible('#next')
        assert not errors,errors
        print(w,'passed')
