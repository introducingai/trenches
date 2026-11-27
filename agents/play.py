import base64,datetime,getpass,hashlib,json,sys,time,uuid,urllib.request,urllib.error
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
base='https://meme-surgery-workflow.z3c4.chatgpt.site'
D=Path(sys.argv[1])
class Direct(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args):return None
import os
local = os.getenv('TRENCHES_LOCAL') == '1'
if local: base = 'http://127.0.0.1:8787'
secret = None if local else os.getenv('CUT_ROOM_TOKEN') or getpass.getpass('Private Meme Surgery site credential: ')
def req(path,method='GET',body=None,seat=None,response='json'):
 if not path.startswith('/api/game/') or '//' in path:raise ValueError('unexpected route')
 h={'Accept':'application/json','Cache-Control':'no-cache'}
 if secret:h['OAI-Sites-Authorization']='Bearer '+secret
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
def persist(name,obj):
 target=D/name
 temp=target.with_suffix('.tmp')
 temp.write_text(json.dumps(obj,ensure_ascii=False))
 temp.replace(target)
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
 create={'title':'The Bend · Who gets wall space?','prompt':'Who gets wall space? Print a notice for a wall that is already occupied.','durationSeconds':60,'votingSeconds':90,'maxPlayers':len(seats),'minimumPlayers':2,'kitId':'10000000-0000-4000-8000-000000000001','testMode':True,'isRanked':False,'isWager':False,'economyMode':'free','entryFeeLamports':0}
 # Resolve the private room's existing kit from the actual submitted layers.
 # This also preserves older saved Dead Internet Office compositions.
 kit_prefixes={n['materialAssetId'].partition('-')[0] for en in entries for n in en['scene']['nodes'] if n['type']=='asset'}
 if len(kit_prefixes)>1 or not kit_prefixes.issubset({'10000000','20000000'}):
  raise ValueError('A private round must use materials from one original kit.')
 if kit_prefixes:
  create['kitId']=next(iter(kit_prefixes))+'-0000-4000-8000-000000000001'
 if plan:
  create.update(title='The Bend · Field '+str(plan['fieldRound']),prompt=plan['prompt'])
 a=req('/api/game/rooms','POST',{'input':create,'user':people[0]});battle=a['battle'];ident=battle['id'];code=battle['roomCode'];host=a['seatToken'];route='/api/game/rooms/'+ident
 persist('live-room.json',{'id':ident,'code':code,'roundId':battle['roundId'],'source':base+'/battle/'+ident})
 mark('Original private room '+code+' · '+ident)
 tokens=[host]
 for person in people[1:]:
  joined=req('/api/game/rooms/'+code+'/join','POST',person)
  tokens.append(joined['seatToken'])
 assert len(set(tokens))==len(seats)
 batch=req(route,seat=tokens[-1])
 assert {p['displayName'] for p in batch['players']}==set(names)
 # Private native rooms merge both catalogs by file URL. Shared drawings
 # can therefore have a newer ID in a live room than in the local kit.
 by_url={asset['assetUrl']:asset['id'] for asset in batch['kit']['assets'] if asset.get('assetUrl')}
 for en in entries:
  for node in en['scene']['nodes']:
   if node['type']=='asset':
    if node['assetUrl'] not in by_url:raise ValueError('Material missing from the room catalog: '+node['name'])
    node['materialAssetId']=by_url[node['assetUrl']]
  en['placedAssetIds']=[node['materialAssetId'] for node in en['scene']['nodes'] if node['type']=='asset']
 for token in tokens[1:]:
  req(route+'/actions','POST',{'action':'ready','ready':True},token)
 state=req(route+'/actions','POST',{'action':'start'},host)
 wait_until(state['battle']['startsAt'],1)
 for i,(token,en) in enumerate(zip(tokens,entries)):
  if i==len(entries)-1:
   req(route+'/draft','PUT',en,token)
   assert req(route+'/draft',seat=token)['scene']==en['scene']
  else:
   req(route+'/submit','POST',en,token)
 mark('Submitted collages and saved the last seat’s editable draft.')
 wait_until(state['battle']['endsAt'],1)
 blind=req(route,seat=host)
 subs={s['userId']:s for s in blind['submissions']}
 assert all(subs[p['id']]['canvasScene']==en['scene'] for p,en in zip(people,entries))
 for person,token,label in zip(people,tokens,labels):
  eligible=[s for uid,s in subs.items() if uid!=person['id']]
  def preference(s):
   scene=s['canvasScene']
   assets=[n for n in scene['nodes'] if n['type']=='asset']
   text_nodes=[n for n in scene['nodes'] if n['type']=='text']
   score={'splicer':len(scene['strokes']), 'billposter':sum(n['width'] for n in assets),
          'vandal':len(assets),'captionist':sum(len(n['text']) for n in text_nodes)}[label]
   return score,hashlib.sha256(json.dumps(scene,sort_keys=True).encode()).hexdigest()
  eligible.sort(key=preference,reverse=True)
  choices={medal:s['id'] for medal,s in zip(('gold','silver','bronze'),eligible)}
  req(route+'/vote','POST',{'choices':choices},token)
 final=req(route);result=final['battle']['resultPayload']
 assert result['resultType'] in ('winner','tie') and result['winnerSubmissionIds'] and result['ballotCount']==len(seats)
 persist('live-bundle.json',final)
 for label,p in zip(labels,people):
  s=subs[p['id']];data=req(s['imageUrl'],response='bytes');assert data==(D/(label+'.png')).read_bytes()
  (D/(label+'-production.png')).write_bytes(data)
 mark('Original game locked the ballot, '+result['commitment']+'. Downloaded PNGs match the originals.')
 time.sleep(5)
 frozen=req(route);assert frozen['battle']['status']=='finished' and frozen['battle']['resultPayload']==result
 mark('Frozen result verified. Ready for wall import.')
 if '--hold' in sys.argv:
  ask=input('Enter rematch only after both wall records have been imported, or press Return to finish: ')
  if ask=='rematch':
   rem=req(route+'/actions','POST',{'action':'rematch'},host)
   assert rem['battle']['roundNumber']==2 and len(rem['players'])==len(seats) and rem['series']['roundsPlayed']==1
   for label,p in zip(labels,people):assert req(subs[p['id']]['imageUrl'],response='bytes')==(D/(label+'.png')).read_bytes()
   mark('Live rematch verified. Both original round images are still retrievable.')
def recover():
 # A reboot never buys another seat or replays a ballot for a previous commission.
 room_file=D/'live-room.json'
 if room_file.exists():
  room=json.loads(room_file.read_text())
  bundle=req('/api/game/rooms/'+room['id'])
  battle=bundle['battle']
  result=battle.get('resultPayload') or {}
  if battle['roundId']==room['roundId'] and result.get('resultType') in ('winner','tie'):
   persist('live-bundle.json',bundle)
   return
 persist('interrupted.json',{'reason':'Interrupted before a scored receipt was available.'})

if __name__=='__main__':
 if '--recover' in sys.argv:recover()
 else:run()
