from pathlib import Path
import urllib.request,urllib.error,getpass,json,hashlib,ssl,sys
from concurrent.futures import ThreadPoolExecutor
base='https://the-trenches-field-rehearsal.z3c4.chatgpt.site'
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*a):return None
import os
key=os.getenv('TRENCHES_TOKEN') or getpass.getpass('Private Trenches credential: ')
def req(path,data=None):
 hdr={'OAI-Sites-Authorization':'Bearer '+key}
 if data is not None:hdr.update({'content-type':'application/json','origin':base})
 r=urllib.request.Request(base+path,headers=hdr,data=(json.dumps(data).encode() if data is not None else None))
 with urllib.request.build_opener(NoRedirect).open(r,timeout=45) as resp:return resp.read(),resp.status,resp.headers.get_content_type()
def jsonreq(path,data=None):return json.loads(req(path,data)[0])
def main():
 d=Path(sys.argv[1]);b=json.loads((d/'live-bundle.json').read_text())['battle'];room,round=b['roomCode'],b['roundId']
 # Synthetic studio inputs already ran through the original private game on its production clock.
 item={'character':'vandal','fit':'native','roomCode':room,'roundId':round}
 status=jsonreq('/api/surgery/room?code='+room);print('Verified original phase',status,flush=True)
 assert status['phase'] in ('reveal','finished') and status['outcome']=='tie'
 before=jsonreq('/api/state');assert len(before['roster'])==4 and before['round']>0
 work=jsonreq('/api/wall',item)['work'];winners=[e for e in work['entries'] if e['selected']]
 print('Comparison',len(winners),work['commitment']==b['resultPayload']['commitment'],work['roundId']==round,work.get('fieldRoundAtMount'),flush=True)
 assert len(winners)==2 and work['commitment']==b['resultPayload']['commitment'] and work['roundId']==round
 assert {e['resident'] for e in winners}=={'vandal-native','captionist-jersey'}
 print('Chamber record',work['id'],work['resultType'],'in field round',work['fieldRoundAtMount'],flush=True)
 def check(e):
  p=e['imageUrl'];assert p.startswith('/api/wall/'+str(work['id'])+'/art/')
  v,code,ctype=req(p);expected=(d/('vandal-production.png' if e['artist'].startswith('Vandal') else 'captionist-production.png')).read_bytes()
  assert v==expected and hashlib.sha256(v).hexdigest()==e['imageSha256']
  return [e['artist'],len(v),ctype]
 with ThreadPoolExecutor(2) as pool:print('Durable originals:',list(pool.map(check,winners)),flush=True)
 assert jsonreq('/api/wall',item)['work']['id']==work['id'];assert jsonreq('/api/wall/'+str(work['id']))['work']['id']==work['id']
 (d/'hung.json').write_text(json.dumps({'id':work['id'],'room':room,'round':round,'field':work['fieldRoundAtMount']}))
 print('Idempotent repeat and public-facing archive detail verified.',flush=True)
try:main()
except urllib.error.HTTPError as err:print('HTTP problem',err.code,err.read().decode()[:400]);sys.exit(2)
