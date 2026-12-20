import os,tempfile,io,json
temp=tempfile.TemporaryDirectory()
os.environ.update(DATA=temp.name,ADMIN_PASSWORD='temporary test password',DEMO='0')
from app import application
def call(path,data=None,cookie='',status=200):
 b=json.dumps(data).encode() if data!=None else b''
 res=[]
 e=dict(PATH_INFO='/'+path,REQUEST_METHOD='POST' if data!=None else 'GET',HTTP_COOKIE=cookie,HTTP_X_FOLIO='1',CONTENT_LENGTH=str(len(b)),HTTP_X_NAME='piece.pdf',QUERY_STRING='',**{'wsgi.input':io.BytesIO(b)})
 o=b''.join(application(e,lambda s,h:res.extend([s,dict(h)])))
 assert int(res[0][:3])==status,(path,res)
 return res[1]['Set-Cookie'].split(';')[0] if path=='login' and status==200 else json.loads(o)
admin=call('login',dict(user='admin',password=os.environ['ADMIN_PASSWORD']))
account=dict(name='Marie',password='celloteacher1',instruments=['Cello'])
call('teachers',account,admin)
teacher=call('login',dict(user='Marie',password=account['password']))
for parts in [['Cello'],['Trompet'],['Cello','Trompet']]:
 i=call('save',dict(owner='',title='study',author='',parts=[[x,'2.2',''] for x in parts]),admin)
 call('upload/'+str(i),'test',admin)
assert [s['id'] for s in call('scores',cookie=teacher)]==[3,1]
call('file/2',cookie=teacher,status=404)
assert call('file/3',cookie=teacher)=='test'
for path in ['upload/1','save','teachers','inspect']:call(path,{},teacher,403)
call('teachers',cookie=teacher,status=403)
call('scores',status=401)
call('teachers',dict(account,password='',instruments=['Cello','Trompet']),admin)
call('file/1',cookie=teacher,status=401)
teacher=call('login',dict(user='Marie',password=account['password']))
assert len(call('scores',cookie=teacher))==3
print('Access checks passed')

# Owner and performer are separate. Marie owns a mixed duet visible to another teacher.
from app import db,D
def inventory():
 return call('inventory',cookie=admin)
def select(owner):
 return [[x['id'],x['revision']] for x in inventory()['rows'] if x['owner']==owner and not x['hidden']]
def action(op,owner,selection,**extra):
 return dict(action=op,owner=owner,selection=selection,**extra)
def visible(cookie):
 return [x['id'] for x in call('scores',cookie=cookie)]
def score(owner,title):
 return dict(owner=owner,title=title,author='Composer',parts=[['Cello','2.1','']])
call('teachers',dict(account,name='Lisa'),admin)
other=call('login',dict(user='Lisa',password=account['password']))
call('inventory',cookie=teacher,status=403)
call('inventory',action('depart','Marie',[]),teacher,403)
call('save',score('Unknown','bad'),admin,400)
# Pre-upgrade catalogue rows remain visible but have unassigned ownership.
with db() as c:c.execute('delete from ownership where score=3')
assert select(None)==[[3,0]]
call('inventory',action('assign',None,select(None),target='Marie'),admin)
assert call('save',score('Marie','Study 2'),admin)==4
call('upload/4','audio',admin)
call('upload/4','notation',admin)
stale=select('Marie')
call('upload/3','new attachment',admin)
call('inventory',action('depart','Marie',stale),admin,400)
assert visible(other)==[4,3,1]
assert call('inventory',action('depart','Marie',select('Marie')),admin)['count']==2
assert visible(other)==[1] and visible(admin)==[2,1]
call('scores',cookie=teacher,status=401)
call('login',dict(user='Marie',password=account['password']),status=401)
call('save',score('Marie','no'),admin,400)
call('upload/4','no',admin,400)
for i in [3,4,5,6]:
 for cookie in [other,admin]:call('file/'+str(i),cookie=cookie,status=404)
assert call('file/1',cookie=other)=='test'
hidden=[[x['id'],x['revision']] for x in inventory()['rows'] if x['hidden']]
assert len(hidden)==2
call('inventory',action('delete','Marie',hidden,confirm='DELETE 1'),admin,400)
call('inventory',action('delete','Lisa',hidden,confirm='DELETE 2'),admin,400)
call('inventory',action('delete','Marie',hidden,confirm='DELETE 2'),other,403)
call('inventory',action('delete','',select(''),confirm='DELETE 2'),admin,400)
call('inventory',action('return','Marie',[]),admin)
assert visible(other)==[1]
call('inventory',action('restore','Marie',hidden[:1]),admin)
assert visible(other)==[3,1] and call('file/3',cookie=other)=='test'
call('inventory',action('delete','Marie',hidden,confirm='DELETE 2'),admin,400)
assert not call('inventory',action('delete','Marie',hidden[1:],confirm='DELETE 1'),admin)['pending']
assert not (D/'4').exists() and not (D/'5').exists() and (D/'6').exists()
call('inventory',action('disable','Marie',select('Marie')),admin)
last=next(x for x in inventory()['rows'] if x['id']==3)
call('inventory',action('delete','Marie',[[3,last['revision']]],confirm='DELETE 1'),admin)
assert not (D/'6').exists()
assert call('save',score('Lisa','Replacement'),admin)==5
call('upload/5','replacement file',admin)
assert call('file/7',cookie=other)=='replacement file'
call('file/6',cookie=other,status=404)
print('Legacy ownership, departure, restoration, confirmation and deletion checks passed')
assert call('me',cookie=admin)['mode']=='school'
call('mode',dict(mode='home'),other,403)
call('mode',dict(mode='invalid'),admin,400)
call('mode',dict(mode='home'),admin)
assert call('me',cookie=other)['mode']=='home'
assert visible(other)==[5,1]
call('mode',dict(mode='school'),admin)
assert call('me',cookie=other)['mode']=='school'
print('Mode persistence and permissions passed')
