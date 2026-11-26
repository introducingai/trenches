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
            assert json.loads(read(field+'/api/state'))['paused']
            for slot in ('avo','lobo','graft','console'):
                read(field+'/api/active',dict(id=slot,active=True))
            result=Path(folder)/'commissions/2/hung.json'
            for _ in range(300):
                if result.exists() or services.poll() is not None:
                    break
                time.sleep(1)
            record=json.loads(result.read_text())
            work=json.loads(read(field+'/api/wall/'+str(record['id'])))['work']
            assert {e['resident'] for e in work['entries']}=={'vandal-native','captionist-jersey','splicer-native','billposter-native'}
            for e in work['entries']:
                assert hashlib.sha256(read(field+e['imageUrl'])).hexdigest()==e['imageSha256']
            battle=json.loads(read(game+'/api/game/rooms/'+work['battleId']))['battle']
            assert battle['resultPayload']['commitment']==work['commitment']
            print('Four original submissions, verified native receipt and matching durable images.')
        finally:
            services.terminate()
