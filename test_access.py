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
 return res[1]['Set-Cookie'].split(';')[0] if path=='login' else json.loads(o)
admin=call('login',dict(user='admin',password=os.environ['ADMIN_PASSWORD']))
account=dict(name='Marie',password='celloteacher1',instruments=['Cello'])
call('teachers',account,admin)
teacher=call('login',dict(user='Marie',password=account['password']))
for parts in [['Cello'],['Trompet'],['Cello','Trompet']]:
 i=call('save',dict(title='study',author='',parts=[[x,'2.2',''] for x in parts]),admin)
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
