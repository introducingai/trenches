"""Copy the authenticated studio gallery into a fresh local field, preserving wall IDs."""
import argparse
import getpass
import hashlib
import json
import sqlite3
import urllib.request
from pathlib import Path

ORIGIN = 'https://the-trenches-field-rehearsal.z3c4.chatgpt.site'
ROOT = Path(__file__).resolve().parents[1]


def copy(destination):
    token = getpass.getpass('Private field token: ')
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *args):
            return None
    opener = urllib.request.build_opener(NoRedirect)
    def read(path):
        req = urllib.request.Request(ORIGIN + path, headers={'OAI-Sites-Authorization': 'Bearer '+token})
        with opener.open(req, timeout=45) as response:
            return response.read()
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists():
        raise ValueError('Choose a new field.sqlite path before running the pilot')
    temp = destination.with_suffix('.copying')
    with temp.open('xb'):
        pass
    import os
    try:
        db = sqlite3.connect(temp)
        try:
            for migration in sorted((ROOT / 'field/drizzle').glob('*.sql')):
                db.executescript(migration.read_text())
            db.execute('PRAGMA user_version=2')
            cursor, count = '', 0
            while True:
                page = json.loads(read('/api/wall'+cursor))
                for work in page['works']:
                    for e in work['entries']:
                        url = e.get('imageUrl')
                        if not url and not e.get('imageSha256'):
                            continue
                        if not url.startswith(f"/api/wall/{work['id']}/art/"):
                            raise ValueError('Unexpected archived image path')
                        image = read(url)
                        digest = hashlib.sha256(image).hexdigest()
                        if digest != e['imageSha256'] or len(image) != e['imageBytes']:
                            raise ValueError('Archived image did not match its record')
                        size = 192 * 1024
                        for i in range(0,len(image),size):
                            db.execute('INSERT OR IGNORE INTO chamber_wall_piece VALUES(?,?,NULL,?)',
                                       (digest,i//size,image[i:i+size]))
                    db.execute('INSERT INTO chamber_wall_work VALUES(?,?,?,?,?)',
                               (work['id'],work['battleId'],work.get('roomCode', 'archive-' + work['battleId']),work['roundId'],json.dumps(work)))
                    count += 1
                if not page['more']:
                    break
                cursor = '?before='+str(page['works'][-1]['id'])
            db.commit()
        finally:
            db.close()
        os.link(temp, destination)
        print('Verified and copied',count,'gallery records')
    finally:
        temp.unlink(missing_ok=True)

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path)
    copy(parser.parse_args().destination)
