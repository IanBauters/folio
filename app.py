import os,sqlite3,json,secrets,hashlib,hmac,time,io,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
from wsgiref.util import FileWrapper
from urllib.parse import quote
D=Path(os.getenv('DATA','data'));D.mkdir(exist_ok=True)
demo=os.getenv('DEMO')=='1'
default_mode=os.getenv('FOLIO_MODE','school')
if default_mode not in ('home','school'):raise ValueError('FOLIO_MODE must be home or school')

def library_mode(c):
 row=c.execute("select value from preferences where key='mode'").fetchone()
 return row[0] if row else default_mode

def db():
 c=sqlite3.connect(D/'catalog.db')
 c.execute('pragma journal_mode=WAL')
 c.executescript('create table if not exists teachers(name text primary key,salt blob,digest blob,instruments text);create table if not exists scores(id integer primary key,info text); create table if not exists files(id integer primary key,score integer,name text,mime text);create table if not exists sessions(token text primary key,user text,expires real);')
 c.executescript("""
 create table if not exists preferences(key text primary key,value text not null);
 create table if not exists ownership(score integer primary key,owner text,hidden integer,revision integer default 0);
 create table if not exists departed(name text primary key);
 create table if not exists retired(kind text primary key,high integer);
 create table if not exists pending_cleanup(id integer primary key);
 create index if not exists files_by_score on files(score);
 """)
 return c

def next_id(c,kind):
 # Never issue an old download URL or favourite ID again after deletion.
 return max(c.execute('select coalesce(max(id),0) from '+kind).fetchone()[0],
            (c.execute('select high from retired where kind=?',(kind,)).fetchone() or [0])[0])+1

def cleanup(c):
 ids=[i for i, in c.execute('select id from pending_cleanup')]
 if not ids:return 0
 done=[]
 for i in ids:
  try:(D/str(i)).unlink(missing_ok=True)
  except OSError:continue
  done.append((i,))
 with c:c.executemany('delete from pending_cleanup where id=?',done)
 return len(ids)-len(done)

def departed(c,name):
 return bool(c.execute('select 1 from departed where name=?',(name,)).fetchone())

def valid_owner(c,name):
 return name=='' or (isinstance(name,str) and not departed(c,name) and
                     bool(c.execute('select 1 from teachers where name=?',(name,)).fetchone()))

def inventory(c):
 return [dict(id=i,title=json.loads(info)['title'],author=json.loads(info)['author'],
              owner=owner,hidden=hidden,revision=rev,files=count)
         for i,info,owner,hidden,rev,count in c.execute("""
         select s.id,s.info,o.owner,o.hidden,coalesce(o.revision,0),
         (select count(*) from files where score=s.id)
         from scores s left join ownership o on s.id=o.score order by s.id""")]

def manage(c,a):
 action=a['action'];owner=a['owner']
 with c:
  c.execute('begin immediate')
  if action in ('depart','return'):
   if not owner or not c.execute('select 1 from teachers where name=?',(owner,)).fetchone():raise ValueError()
   if action=='return':
    c.execute('delete from departed where name=?',(owner,))
    return dict(count=0)
   if departed(c,owner):raise ValueError()
  if action not in ('depart','disable','restore','delete','assign'):raise ValueError()
  hidden=action in ('restore','delete')
  chosen={x[0]:x[1] for x in a['selection']}
  rows=[r for r in inventory(c) if r['owner']==owner and bool(r['hidden'])==hidden
        and (action=='depart' or r['id'] in chosen)]
  if chosen!={r['id']:r['revision'] for r in rows} or (not rows and action!='depart'):raise ValueError()
  if action=='assign' and not valid_owner(c,a['target']):raise ValueError()
  if action=='depart':
   c.execute('insert into departed values(?)',(owner,))
   c.execute('delete from sessions where user=?',(owner,))
  if action=='delete':
   if a.get('confirm')!='DELETE '+str(len(rows)):raise ValueError()
   for kind in ('scores','files'):
    c.execute('insert or replace into retired values(?,?)',(kind,next_id(c,kind)-1))
  for r in rows:
   i=r['id']
   if action=='delete':
    c.execute('insert into pending_cleanup select id from files where score=?',(i,))
    c.execute('delete from files where score=?',(i,))
    c.execute('delete from ownership where score=?',(i,))
    c.execute('delete from scores where id=?',(i,))
   else:
    c.execute('insert or replace into ownership values(?,?,?,?)',
      (i,a['target'] if action=='assign' else owner,int(time.time()) if action in ('depart','disable') else None,r['revision']+1))
 return dict(count=len(rows),pending=cleanup(c) if action=='delete' else 0)

def inspect_score(b):
 if b.startswith(b'PK'):
  z=zipfile.ZipFile(io.BytesIO(b))
  def read(n):
   if z.getinfo(n).file_size>12000000:raise ValueError()
   return z.read(n)
  b=read(ET.fromstring(read('META-INF/container.xml')).find('.//{*}rootfile').get('full-path'))
 root=ET.fromstring(b)
 if not root.tag.endswith(('score-partwise','score-timewise')):raise ValueError()
 return dict(title=root.findtext('.//{*}work-title') or root.findtext('{*}movement-title'),author=root.findtext('.//{*}creator[@type="composer"]'),parts=[x.text for x in root.findall('.//{*}part-name') if x.text])
types={'pdf':'application/pdf','wav':'audio/wav','mp3':'audio/mpeg','m4a':'audio/mp4','flac':'audio/flac','xml':'application/octet-stream','musicxml':'application/octet-stream','mxl':'application/octet-stream','mscz':'application/octet-stream','dorico':'application/octet-stream'}
def application(e,start):
 p=e['PATH_INFO'];method=e['REQUEST_METHOD'];post=method=='POST';c=db()
 def reply(o,status='200 OK',mime='application/json',headers=[]):
  if mime=='application/json':o=json.dumps(o).encode()
  start(status,[('Content-Type',mime),('Cache-Control','no-store'),('X-Content-Type-Options','nosniff'),('Content-Length',str(len(o)))]+headers)
  return [o]
 def fail(status='400 Bad Request'):return reply(False,status)
 if p in ['/','/app.js','/style.css','/logo.svg','/samples.js']:
  return reply((Path('public')/('index.html' if p=='/' else p[1:])).read_bytes(),mime={'/':'text/html; charset=utf-8','/style.css':'text/css','/logo.svg':'image/svg+xml'}.get(p,'application/javascript'))
 if method not in ('GET','POST') or (post and e.get('HTTP_X_FOLIO')!='1'):return fail('403 Forbidden')
 def body(limit):
  n=int(e.get('CONTENT_LENGTH') or 0)
  if not 0<n<=limit:raise ValueError()
  return e['wsgi.input'].read(n)
 try:
  if p=='/login' and post:
   a=json.loads(body(2048));u=a['user'];pw=a['password']
   if not isinstance(u,str) or not isinstance(pw,str):return fail()
   teacher=c.execute('select salt,digest from teachers where name=?',(u,)).fetchone()
   if u=='admin':
    secret=os.getenv('ADMIN_PASSWORD')
    ok=demo or (secret and hmac.compare_digest(secret.encode(),pw.encode()))
   elif demo and u=='teacher':ok=True
   else:ok=teacher and hmac.compare_digest(teacher[1],hashlib.pbkdf2_hmac('sha256',pw.encode(),teacher[0],600000))
   if not ok:return fail('401 Unauthorized')
   token=secrets.token_hex(32)
   with c:
    c.execute('begin immediate')
    if departed(c,u):return fail('401 Unauthorized')
    c.execute('delete from sessions where expires<?',(time.time(),))
    c.execute('insert into sessions values(?,?,?)',(token,u,time.time()+28800))
   return reply(True,headers=[('Set-Cookie','folio='+token+'; Path=/; HttpOnly; SameSite=Strict'+('' if demo or os.getenv('LOCAL_HTTP')=='1' else '; Secure'))])
  from http.cookies import SimpleCookie
  cookie=SimpleCookie(e.get('HTTP_COOKIE','')).get('folio');token=cookie.value if cookie else ''
  row=c.execute('select user from sessions where token=? and expires>?',(token,time.time())).fetchone()
  u=row and row[0]
  scope=None if u=='admin' else (['Piano'] if demo and u=='teacher' else json.loads((c.execute('select instruments from teachers where name=?',(u,)).fetchone() or ['[]'])[0]))
  def allowed(a):return scope is None or any(x[0].strip().casefold() in [y.casefold() for y in scope] for x in a['parts'])
  if p=='/me':return reply(dict(user=u,demo=demo,scope=scope,mode=library_mode(c)))
  if not row:return fail('401 Unauthorized')
  if post and p=='/logout':
   with c:c.execute('delete from sessions where token=?',(token,))
   return reply(True)
  if post and row[0]!='admin':return fail('403 Forbidden')
  if post and p=='/mode':
   value=json.loads(body(128))['mode']
   if value not in ('home','school'):return fail()
   with c:c.execute("insert or replace into preferences values('mode',?)",(value,))
   return reply(True)
  if p=='/inventory':
   if u!='admin':return fail('403 Forbidden')
   if post:
    a=json.loads(body(2000000))
    if a['action']=='cleanup':return reply(dict(pending=cleanup(c)))
    return reply(manage(c,a))
   return reply(dict(rows=inventory(c),blocked=[x[0] for x in c.execute('select name from departed')],
                     pending=c.execute('select count(*) from pending_cleanup').fetchone()[0]))
  if p=='/teachers':
   if u!='admin':return fail('403 Forbidden')
   if post:
    a=json.loads(body(4096));name=a['name'].strip();pw=a['password'];ins=a['instruments']
    if not name or name in ('admin','teacher') or not isinstance(ins,list) or not all(isinstance(v,str) and v.strip() for v in ins):return fail()
    with c:
     if pw:
      if len(pw)<12:return fail()
      salt=secrets.token_bytes(16)
      c.execute('insert or replace into teachers values(?,?,?,?)',(name,salt,hashlib.pbkdf2_hmac('sha256',pw.encode(),salt,600000),json.dumps(ins)))
     elif not c.execute('update teachers set instruments=? where name=?',(json.dumps(ins),name)).rowcount:return fail()
     c.execute('delete from sessions where user=?',(name,))
   return reply({n:json.loads(v) for n,v in c.execute('select name,instruments from teachers order by name')})
  if p=='/scores'  and not post:
   scores=[]
   for i,info in c.execute('select s.id,s.info from scores s left join ownership o on o.score=s.id where o.hidden is null order by s.id desc'):
    if not allowed(json.loads(info)):continue
    scores.append(dict(**json.loads(info),id=i,files=list(c.execute('select id,name,mime from files where score=?',(i,)))))
   return reply(scores)
  if p.startswith('/file/') and not post:
   i=int(p.split('/')[-1]);record=c.execute('select name,mime,info from files join scores on scores.id=files.score left join ownership o on o.score=scores.id where files.id=? and o.hidden is null',(i,)).fetchone()
   if not record or not allowed(json.loads(record[2])):return fail('404 Not Found')
   name,mime=record[:2]
   f=D/str(i);mode='inline' if e['QUERY_STRING']=='view' and mime!='application/octet-stream' else 'attachment'
   start('200 OK',[('Content-Type',mime),('Content-Length',str(f.stat().st_size)),('Cache-Control','private, no-store'),('X-Content-Type-Options','nosniff'),('Content-Disposition',mode+"; filename*=UTF-8''"+quote(name))])
   return FileWrapper(f.open('rb'),65536)
  if post and p=='/inspect':return reply(inspect_score(body(12000000)))
  if post and p=='/save':
   a=json.loads(body(65536));i=int(a.pop('id',0))
   owner=a.pop('owner',None);rev=a.pop('revision',None)
   if set(a)!={'title','author','parts'} or not a['title'].strip() or not a['parts'] or not all(isinstance(s,str) for part in a['parts'] for s in part) or not all(len(part)==3 for part in a['parts']):return fail()
   with c:
    c.execute('begin immediate')
    if not valid_owner(c,owner):return fail()
    if i:
     record=c.execute('select coalesce(o.revision,0) from scores s left join ownership o on o.score=s.id where s.id=? and o.hidden is null',(i,)).fetchone()
     if not record or rev!=record[0]:return fail('409 Conflict')
     c.execute('update scores set info=? where id=?',(json.dumps(a),i))
    else:
     i=next_id(c,'scores');rev=0
     c.execute('insert into scores(id,info) values(?,?)',(i,json.dumps(a)))
    c.execute('insert or replace into ownership values(?,?,null,?)',(i,owner,rev+1))
   return reply(i)
  if post and p.startswith('/upload/'):
   from urllib.parse import unquote
   i=int(p.split('/')[-1]);name=unquote(e['HTTP_X_NAME']);mime=types[name.split('.')[-1].lower()]
   n=int(e['CONTENT_LENGTH'])
   if not 0<n<=150000000:return fail()
   with c:
    c.execute('begin immediate')
    if not c.execute('select 1 from scores s left join ownership o on o.score=s.id where s.id=? and o.hidden is null',(i,)).fetchone():return fail()
    k=next_id(c,'files')
    c.execute('insert into files values(?,?,?,?)',(k,i,name,mime))
    c.execute('insert or ignore into ownership(score) values(?)',(i,))
    c.execute('update ownership set revision=revision+1 where score=?',(i,))
    with (D/str(k)).open('wb') as f:
     while n:
      b=e['wsgi.input'].read(min(65536,n))
      if not b:raise ValueError()
      f.write(b);n-=len(b)
   return reply(True)
 except Exception:return fail()
 return fail('404 Not Found')
if __name__=='__main__':
 from wsgiref.simple_server import make_server
 make_server('127.0.0.1',8095,application).serve_forever()
