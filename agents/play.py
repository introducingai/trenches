import base64,datetime,getpass,hashlib,json,sys,time,uuid,urllib.request,urllib.error
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
base='https://meme-surgery-workflow.z3c4.chatgpt.site'
D=Path(sys.argv[1])
class Direct(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args):return None
import os
secret=os.getenv('CUT_ROOM_TOKEN') or getpass.getpass('Private Meme Surgery site credential: ')
def req(path,method='GET',body=None,seat=None,response='json'):
 if not path.startswith('/api/game/') or '//' in path:raise ValueError('unexpected route')
 h={'OAI-Sites-Authorization':'Bearer '+secret,'Accept':'application/json','Cache-Control':'no-cache'}
 if seat:h['Authorization']='Bearer '+seat
 b=None
 if body is not None:b=json.dumps(body,separators=(',',':')).encode();h['Content-Type']='application/json'
 request=urllib.request.Request(base+path,headers=h,data=b,method=method)
 try:
  with urllib.request.build_opener(Direct).open(request,timeout=35) as r:v=r.read()
 except urllib.error.HTTPError as e:
  try:reason=json.loads(e.read()).get('error','')
  except Exception:reason=''
  raise RuntimeError(f'{method} {path.split("?")[0]} {e.code} {reason}') from None
 return json.loads(v) if response=='json' else v
def now():return datetime.datetime.now(datetime.timezone.utc)
def wait_until(ts,advance=0):
 dt=datetime.datetime.fromisoformat(ts.replace('Z','+00:00'))
 time.sleep(max(0,(dt-now()).total_seconds()+advance))
def mark(msg):print(msg,flush=True)
def persist(name,obj): (D/name).write_text(json.dumps(obj,ensure_ascii=False))
def entry(name):
 scene=json.loads((D/(name+'.json')).read_text());image='data:image/png;base64,'+base64.b64encode((D/(name+'.png')).read_bytes()).decode()
 return {'scene':scene,'image':image,'placedAssetIds':[n['materialAssetId'] for n in scene['nodes'] if n['type']=='asset']}
def run():
 # Fixed original owner-private host, free entries only. Never create another room over existing evidence.
 if (D/'live-room.json').exists():raise RuntimeError('A previous room exists. Inspect live-room.json before starting a new private room.')
 plan_file=D/'commission.json'
 plan=json.loads(plan_file.read_text()) if plan_file.exists() else None
 seats=plan['seats'] if plan else [{'name':'Vandal','character':'vandal','fit':'native'},{'name':'Captionist','character':'captionist','fit':'jersey'}]
 labels=[s['character'] for s in seats]
 names=[s['name']+' · field agent' if s['fit'] else s['name'] for s in seats]
 people=[{'id':str(uuid.uuid4()),'displayName':name,**({'resident':s['character']+'-'+s['fit']} if s['fit'] else {})} for s,name in zip(seats,names)]
 entries=[entry(label) for label in labels]
 create={'title':'The Bend · Who gets wall space?','prompt':'Who gets wall space? Print a notice for a wall that is already occupied.','durationSeconds':60,'votingSeconds':90,'maxPlayers':2,'minimumPlayers':2,'kitId':'10000000-0000-4000-8000-000000000001','testMode':True,'isRanked':False,'isWager':False,'economyMode':'free','entryFeeLamports':0}
 if plan:
  create.update(title='The Bend · Field '+str(plan['fieldRound']),prompt=plan['prompt'])
 a=req('/api/game/rooms','POST',{'input':create,'user':people[0]});battle=a['battle'];ident=battle['id'];code=battle['roomCode'];host=a['seatToken'];route='/api/game/rooms/'+ident
 persist('live-room.json',{'id':ident,'code':code,'roundId':battle['roundId'],'source':base+'/battle/'+ident})
 mark('Original private room '+code+' · '+ident)
 b=req('/api/game/rooms/'+code+'/join','POST',people[1]);guest=b['seatToken']
 assert guest!=host;batch=req(route,seat=guest);assert batch['viewerUserId']==people[1]['id'];assert {p['displayName'] for p in batch['players']}==set(names)
 allowed={s['id']:s['assetUrl'] for s in batch['kit']['assets']}
 for en in entries:
  for n in en['scene']['nodes']:
   if n['type']=='asset':assert allowed.get(n['materialAssetId'])==n['assetUrl']
 req(route+'/actions','POST',{'action':'ready','ready':True},guest)
 state=req(route+'/actions','POST',{'action':'start'},host)
 mark('Distinct seats and original kit verified. Round ends '+state['battle']['endsAt'])
 wait_until(state['battle']['startsAt'],1)
 with ThreadPoolExecutor(2) as ex:
  manual=ex.submit(req,route+'/submit','POST',entries[0],host);auto=ex.submit(req,route+'/draft','PUT',entries[1],guest)
  manual.result();auto.result()
 draft=req(route+'/draft',seat=guest);assert draft['scene']==entries[1]['scene']
 mark('First submission received. Second seat draft restored. Waiting for the real round deadline.')
 wait_until(state['battle']['endsAt'],1)
 blind=req(route,seat=host);assert blind['battle']['status']=='voting',blind['battle']['status']
 subs={s['userId']:s for s in blind['submissions']};assert len(subs)==2
 assert all(subs[p['id']]['canvasScene']==en['scene'] for p,en in zip(people,entries))
 mark('Deadline promoted the intact draft. Both entries reached blind voting.')
 for index,seat in enumerate((host,guest)):
  req(route+'/vote','POST',{'choices':{'gold':subs[people[1-index]['id']]['id']}},seat)
 final=req(route);result=final['battle']['resultPayload']
 assert result['resultType']=='tie' and len(result['winnerSubmissionIds'])==2 and result['ballotCount']==2
 persist('live-bundle.json',final)
 for label,p in zip(labels,people):
  s=subs[p['id']];data=req(s['imageUrl'],response='bytes');assert data==(D/(label+'.png')).read_bytes()
  (D/(label+'-production.png')).write_bytes(data)
 mark('Original v41 returned two jointly selected works, '+result['commitment']+'. Both downloaded production PNGs match the originals.')
 time.sleep(5)
 frozen=req(route);assert frozen['battle']['status']=='finished' and frozen['battle']['resultPayload']==result
 mark('Frozen result verified. Ready for wall import.')
 if '--hold' in sys.argv:
  ask=input('Enter rematch only after both wall records have been imported, or press Return to finish: ')
  if ask=='rematch':
   rem=req(route+'/actions','POST',{'action':'rematch'},host)
   assert rem['battle']['roundNumber']==2 and len(rem['players'])==2 and rem['series']['roundsPlayed']==1
   for label,p in zip(labels,people):assert req(subs[p['id']]['imageUrl'],response='bytes')==(D/(label+'.png')).read_bytes()
   mark('Live rematch verified. Both original round images are still retrievable.')
if __name__=='__main__':run()
