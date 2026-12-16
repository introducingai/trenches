"""Offline rehearsal adapter. Supply one bounded observation window and a reviewed topic list."""
import hashlib,json,sys,re
from datetime import datetime
from pathlib import Path
def digest(o):
 return hashlib.sha256(json.dumps(o,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()).hexdigest()
def events(data):
 # Inputs are local response excerpts. Raw text is never included in output.
 for p in data.get('bluesky',{}).get('posts',[]):
  yield 0,p['uri'],p['record']['text'],1
 for c in data.get('farcaster',{}).get('casts',[]):
  yield 1,c['hash'],c['text'],1
 for a in data.get('wikipedia',{}).get('items',[]):
  yield 2,a['article']+'@'+a['timestamp'],a['article'].replace('_',' '),a['views']
 for a in data.get('gdelt',{}).get('articles',[]):
  yield 3,a['url'],a['title'],1
def counts(data,pattern):
 result=[0]*4;seen=set()
 for i,key,body,n in events(data):
  if not key or not isinstance(body,str) or type(n)!=int or n<0:raise ValueError('bad observation')
  if (i,key) in seen:continue
  seen.add((i,key))
  if pattern.search(body):result[i]+=n
 return result
def distil(data):
 start,mid,end=[datetime.fromisoformat(x) for x in data['bounds']]
 if not all(d.tzinfo for d in [start,mid,end]) or end<=mid or end-mid!=mid-start:raise ValueError('equal consecutive windows required')
 report=[];choices=[]
 for pos,c in enumerate(data['candidates']):
  term=c['term'].strip()
  if not term:raise ValueError('missing term')
  p=re.compile(r'(?<!\w)'+re.escape(term)+r'(?!\w)',re.I)
  prev=counts(data['previous'],p);now=counts(data['current'],p)
  walls=[i for i,n in enumerate(now) if n>0]
  score=sum((now[i]-prev[i])/(1+prev[i]+now[i]) for i in walls)
  why=next((reason for ok,reason in [
   (c.get('review')=='approved','content review required'),
   (c.get('early') is True,'past peak or unknown'),
   (all(isinstance(c.get(k),str) and 0<len(c[k].strip())<=220 for k in ['topic','brief']),'missing playable brief'),
   (len(walls)>=2,'insufficient spread'),(score>0,'no growth')] if not ok),'eligible')
  report.append(dict(candidate=pos,previous=prev,current=now,result=why,score=round(score,6)))
  if why=='eligible':choices.append((score,-pos,walls))
 record=dict(format='field-rehearsal/2',window=data['bounds'],input_sha256=digest(data),audit=report,state='quiet')
 if choices:
  _,i,walls=max(choices);c=data['candidates'][-i]
  record.update(state='rehearsal',topic=c['topic'],brief=c['brief'],walls=walls,selected=-i)
 return dict(record,sha256=digest(record))
if __name__=='__main__':
 print(json.dumps(distil(json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))),indent=2))
