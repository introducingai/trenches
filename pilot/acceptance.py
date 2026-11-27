"""Exercise the complete local game against new temporary data. Run with both ports free."""
import hashlib
import json
import os
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[1]
field = 'http://127.0.0.1:3000'
game = 'http://127.0.0.1:8787'
http = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def read(url, payload=None):
    body = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(url, data=body, headers={'Content-Type':'application/json'})
    with http.open(req,timeout=10) as res:
        return res.read()


def wait_for_artifact(path, services, timeout):
    deadline = time.monotonic() + timeout
    while not path.is_file():
        status = services.poll()
        if status is not None:
            raise RuntimeError(f'Pilot exited {status} before producing {path.parent.name}/{path.name}')
        if time.monotonic() >= deadline:
            raise TimeoutError(f'Pilot did not produce {path.parent.name}/{path.name} in {timeout}s')
        time.sleep(.5)


with tempfile.TemporaryDirectory(prefix='trenches-test-') as folder:
    env = dict(os.environ,TRENCHES_PILOT_DATA=folder,TRENCHES_INTERVAL='0')
    with subprocess.Popen(['bash',root/'pilot/start.sh'],env=env) as services:
        try:
            for _ in range(60):
                if services.poll() is not None:
                    raise RuntimeError('Pilot stopped')
                try:
                    read(game+'/api/game/rooms')
                    break
                except OSError:
                    time.sleep(1)
            else:
                raise TimeoutError('Cut Room did not become ready on port 8787')
            assert json.loads(read(field+'/api/state'))['paused']
            for slot in ('avo','lobo','graft','console'):
                read(field+'/api/active',dict(id=slot,active=True,editionId={'graft':1,'lobo':2,'avo':3,'console':4}[slot]))
            # The first resident completes a print before its 105-second field turn closes.
            first=Path(folder)/'commissions/1/hung.json'
            wait_for_artifact(first, services, 99)
            previous=json.loads(read(field+'/api/wall/'+str(json.loads(first.read_text())['id'])))['work']
            origin=next(e for e in previous['entries'] if e.get('editionId')==3)
            first_scene=json.loads((first.parent/'billposter.json').read_text())
            # The first two briefs both use the Goblin kit; prefer an original meme member.
            asset=next(n['assetUrl'].split('/')[-1] for n in first_scene['nodes'] if n.get('assetUrl','').startswith('/assets/memes/'))
            read(field+'/api/active',dict(id='avo',active=True,editionId=3,carry=dict(work=previous['id'],entry=origin['id'],asset=asset)))
            result=Path(folder)/'commissions/2/hung.json'
            wait_for_artifact(result, services, 300)
            record=json.loads(result.read_text())
            work=json.loads(read(field+'/api/wall/'+str(record['id'])))['work']
            assert {e['resident'] for e in work['entries']}=={'vandal-native','captionist-jersey','splicer-native','billposter-native'}
            for e in work['entries']:
                assert hashlib.sha256(read(field+e['imageUrl'])).hexdigest()==e['imageSha256']
            assert {e['editionId'] for e in work['entries']}=={1,2,3,4}
            billposter=next(e for e in work['entries'] if e['editionId']==3)
            assert billposter['parent']==dict(work=previous['id'],entry=origin['id'],receipt=previous['commitment'])
            assert any(n.get('asset')==asset for n in billposter['layers'])
            commission=result.parent
            midpoint=json.loads((commission/'midpoint.json').read_text())
            assert midpoint['rule']
            for role in ('vandal','splicer','billposter','captionist'):
                draft=json.loads((commission/(role+'-draft.json')).read_text())
                final=json.loads((commission/(role+'.json')).read_text())
                assert draft!=final
                assert all('TRENCH ' not in n.get('text','') for n in final['nodes'])
            for e in work['entries']:
                assert e['attribution']=='commission' and e['inherited'] in {'chair','bowl','radio','banner'}
                page=json.loads(read(field+'/api/wall?edition='+str(e['editionId'])))
                assert any(w['id']==work['id'] for w in page['works'])
                assert any(layer['kind']=='asset' for layer in e['layers'])
            Path(folder,'proof.json').write_text(json.dumps(work))
            if os.getenv('TRENCHES_EXPORT_PROOF'):
                import shutil
                output=Path(os.environ['TRENCHES_EXPORT_PROOF'])
                output.mkdir(exist_ok=True)
                shutil.copy(Path(folder,'proof.json'),output)
                (output/'parent.png').write_bytes(read(field+origin['imageUrl']))
                (output/'revision.json').write_text(json.dumps({'parent':origin,'originReceipt':previous['commitment'],'rule':midpoint['rule']}))
                for e in work['entries']:
                    (output/(str(e['editionId'])+'.png')).write_bytes(read(field+e['imageUrl']))
            battle=json.loads(read(game+'/api/game/rooms/'+work['battleId']))['battle']
            assert battle['resultPayload']['commitment']==work['commitment']
            print('Four original submissions, verified native receipt and matching durable images.')
        finally:
            services.terminate()
