from pathlib import Path
import urllib.request,urllib.error,getpass,json,hashlib,ssl,sys
from concurrent.futures import ThreadPoolExecutor
base='https://the-trenches-field-rehearsal.z3c4.chatgpt.site'
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*a):return None
import os
local = os.getenv('TRENCHES_LOCAL') == '1'
if local: base = 'http://127.0.0.1:3000'
key=os.getenv('TRENCHES_TOKEN')
def req(path,data=None,commission_key=None,timeout=45):
 global key
 if not local and not key:key=getpass.getpass('Private Trenches credential: ')
 hdr={} if local else {'OAI-Sites-Authorization':'Bearer '+key}
 if commission_key:hdr['Authorization']='Bearer '+commission_key
 if data is not None:hdr.update({'content-type':'application/json','origin':base})
 r=urllib.request.Request(base+path,headers=hdr,data=(json.dumps(data).encode() if data is not None else None))
 with urllib.request.build_opener(NoRedirect).open(r,timeout=timeout) as resp:return resp.read(),resp.status,resp.headers.get_content_type()
def jsonreq(path,data=None):return json.loads(req(path,data)[0])
def main():
 d=Path(sys.argv[1]);bundle=json.loads((d/'live-bundle.json').read_text());b=bundle['battle'];room,round=b['roomCode'],b['roundId']
 # Synthetic studio inputs already ran through the original private game on its production clock.
 item={'character':'vandal','fit':'native','roomCode':room,'roundId':round}
 plan_file=d/'commission.json'
 seats=json.loads(plan_file.read_text())['seats'] if plan_file.exists() else [dict(name='Vandal',character='vandal',fit='native'),dict(name='Captionist',character='captionist',fit='jersey')]
 lead=seats[0];item.update(character=lead['character'],fit=lead['fit'])
 expected_art={s['name']+(' · field agent' if s['fit'] else ''):s for s in seats}
 status=jsonreq('/api/surgery/room?code='+room);print('Verified original phase',status,flush=True)
 assert status['phase'] in ('reveal','finished') and status['outcome']==b['resultPayload']['resultType']
 before=jsonreq('/api/state');assert len(before['roster'])==4 and before['round']>0
 work=jsonreq('/api/wall',item)['work'];winners=[e for e in work['entries'] if e['selected']]
 print('Comparison',len(winners),work['commitment']==b['resultPayload']['commitment'],work['roundId']==round,work.get('fieldRoundAtMount'),flush=True)
 assert len(winners)==len(b['resultPayload']['winnerSubmissionIds']) and work['commitment']==b['resultPayload']['commitment'] and work['roundId']==round
 assert {e['artist'] for e in work['entries']}==set(expected_art)
 for e in work['entries']:
  seat=expected_art[e['artist']]
  assert e['resident']==(seat['character']+'-'+seat['fit'] if seat['fit'] else None)
 print('Chamber record',work['id'],work['resultType'],'in field round',work['fieldRoundAtMount'],flush=True)
 def check(e):
  p=e['imageUrl'];assert p.startswith('/api/wall/'+str(work['id'])+'/art/')
  v,code,ctype=req(p);expected=(d/(expected_art[e['artist']]['character']+'.png')).read_bytes()
  assert v==expected and hashlib.sha256(v).hexdigest()==e['imageSha256']
  return [e['artist'],len(v),ctype]
 with ThreadPoolExecutor(2) as pool:print('Durable originals:',list(pool.map(check,work['entries'])),flush=True)
 assert jsonreq('/api/wall',item)['work']['id']==work['id'];assert jsonreq('/api/wall/'+str(work['id']))['work']['id']==work['id']
 for e in work['entries']:
  seat=expected_art[e['artist']]
  role=seat['character']
  choices=d/(role+'-choices.json')
  if not choices.is_file():continue
  scene=json.loads((d/(role+'.json')).read_text())
  assets=[n for n in scene['nodes'] if n['type']=='asset']
  fragment=next((n for n in assets if n['assetUrl'].startswith('/assets/memes/')),next(iter(assets),None))
  if fragment:
   memory=json.loads(choices.read_text())
   memory['parent']={'work':work['id'],'entry':e['id'],'receipt':work['commitment'],'assetUrl':fragment['assetUrl']}
   choices.write_text(json.dumps(memory))
 # Write the reveal only after the wall commitment, credits and every PNG were verified.
 import broadcast
 broadcast.reveal(d,bundle,work)
 (d/'hung.json').write_text(json.dumps({'id':work['id'],'room':room,'round':round,'field':work['fieldRoundAtMount']}))
 print('Idempotent repeat and public-facing archive detail verified.',flush=True)
if __name__=='__main__':
 main()
