const $=q=>document.querySelector(q),main=$('main'),modal=$('dialog'),head=$('header')
let en=localStorage.lang=='en',me,admin,items=[],fav=[],only=false,layout=localStorage.layout||'grid',q='',inst='',grade='',group='',format='',partner='',sort=false
const t=(a,b)=>en?b:a,esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const paths={library:'M4 3v18M9 3v18M14 4l5 16',heart:'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z',search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0m-2 6 6 6',down:'m6 9 6 6 6-6',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',note:'M9 17V5l12-2v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0m12-2a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',level:'M4 20v-4m5 4v-9m5 9V7m5 13V3',people:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21q0-6 8-6t8 6M17 5q6 3 0 6m2 4q4 2 3 6',file:'M5 2h9l5 5v15H5zM14 2v6h5M9 13h6m-6 4h4',plus:'M4 12h16M12 4v16',close:'M5 5l14 14M5 19 19 5',user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-6 8-6t8 6',sort:'M7 3v18l-4-4M7 21l4-4M17 21V3l4 4m-4-4-4 4'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const instruments={'Piano':'Piano','Zang':'Voice','Viool':'Violin','Cello':'Cello','Trompet':'Trumpet','Gitaar':'Guitar','Fluit':'Flute','Klarinet':'Clarinet','Altviool':'Viola','Contrabas':'Double bass','Harp':'Harp','Saxofoon':'Saxophone','Hobo':'Oboe','Fagot':'Bassoon','Hoorn':'Horn','Trombone':'Trombone','Tuba':'Tuba','Slagwerk':'Percussion','Accordeon':'Accordion','Orgel':'Organ','Piccolo':'Piccolo','Basklarinet':'Bass clarinet','Kornet':'Cornet','Althoorn':'Alto horn','Bariton':'Baritone','Bastuba':'Bass tuba'}
const tr=v=>en?instruments[v]||v:v,levels='1.1 1.2 2.1 2.2 2.3 2.4 3.1 3.2 3.3 4.1 4.2 4.3 Specialisatie'.split(' ')
const art='<svg class="art" viewBox="0 0 600 200" preserveAspectRatio="xMaxYMid slice"><circle cx="455" cy="106" r="79" fill="#b0e5e3"/><circle cx="551" cy="41" r="16" fill="#ffb887"/><g stroke="#4397a2" fill="none" stroke-width="1.45">'+[0,1,2,3,4].map(i=>'<path d="M25 '+(181+i*12)+' C270 '+(-114+i*16)+' 323 '+(313+i*11)+' 630 '+(-4+i*14)+'"/>').join('')+'</g>'+[[151,119,-12],[274,121,13],[391,157,-9],[501,123,-19]].map(([x,y,a],i)=>'<g transform="translate('+x+' '+y+') rotate('+a+')" fill="'+(i==1?'#008da1':'#143c4b')+'"><ellipse rx="12" ry="8" transform="rotate(-20)"/><path d="M8 0v-60h3V0z"/>'+(i%2?'<path d="M9-60l36-6v10l-36 6zM42-64h3v56h-3z"/><ellipse cx="34" cy="-7" rx="12" ry="8" transform="rotate(-20 34 -7)"/>':'')+'</g>').join('')+'</svg>'
async function api(url,data,extra={}){
 let r=await fetch('/'+url,data===undefined?{}:{method:'POST',headers:{'X-Folio':'1',...extra},body:data instanceof File?data:JSON.stringify(data)})
 if(!r.ok){if(r.status==401&&url!='login')location.reload();throw Error(r.status)}
 return r.json()
}
function popup(x){modal.innerHTML='<button class="close round" aria-label="Close" onclick="modal.close()">'+icon('close')+'</button>'+x;if(!modal.open)modal.showModal();modal.scrollTop=0}
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
const logout=async()=>{await api('logout',{});location.reload()}
let brand,home
function makeBrand(){return '<div class="brand"><img src="/logo.svg" alt=""><div>Folio<small>'+(home?t('Thuis','Home'):'Conservatorium Kortrijk')+'</small></div></div>'}
const language='<button onclick="localStorage.lang=en?\'nl\':\'en\';location.reload()">'+t('EN','NL')+'</button>'
async function login(user,password=''){try{await api('login',{user,password});location.reload()}catch{$('#error').textContent=t('Controleer je gegevens.','Check your credentials.')}}
async function init(){
 me=await api('me');admin=me.user=='admin';home=me.mode==='home'
 brand=makeBrand();document.title=home?'Folio':'Folio · Conservatorium Kortrijk'
 if(!me.user){
 head.innerHTML=brand+'<div class="tools">'+language+'</div>'
 main.innerHTML='<form class="login"><h2>'+t('Aanmelden','Sign in')+'</h2><label>'+t('Gebruikersnaam','Username')+'<input id="usr" required></label><label>'+t('Wachtwoord','Password')+'<input type="password" id="pwd" required></label><button class="primary">'+t('Aanmelden','Sign in')+'</button><small id="error"></small>'+(me.demo?'<button type="button" class="ghost" onclick="login(\'teacher\')">Demo · '+t('Leerkracht','Teacher')+'</button><button type="button" class="ghost" onclick="login(\'admin\')">Demo · Super admin</button>':'')+'</form>'
 $('form').onsubmit=e=>{e.preventDefault();login($('#usr').value,$('#pwd').value)};return}
 fav=JSON.parse(localStorage['fav:'+me.user]||'[]')
 await refresh();render()
}
async function refresh(){items=await api('scores');if(me.demo)items.push(...samples.filter(s=>admin||s.parts.some(p=>me.scope.includes(p[0]))))}
function account(){
 const settings=admin?'<label>'+t('Bibliotheekmodus','Library mode')+
  '<select id="libraryMode"><option value="home">'+t('Thuis','Home')+'</option><option value="school">'+t('School','School')+'</option></select></label>'+
  '<small>'+t('Thuis verbergt de graden voor iedereen in deze bibliotheek. Je gegevens blijven bewaard.','Home hides grades for everyone in this library. Saved data is preserved.')+'</small>'+
  '<button class="primary" id="saveMode">'+t('Opslaan','Save')+'</button>':''
 popup('<h2>'+esc(me.user)+'</h2><div class="stack"><p>'+(admin?'Super admin':me.scope.map(x=>esc(tr(x))).join(', ')||'—')+'</p>'+settings+'<button class="ghost" onclick="logout()">'+t('Afmelden','Sign out')+'</button></div>')
 if(admin){
  $('#libraryMode').value=me.mode
  $('#saveMode').onclick=async()=>{
   try{await api('mode',{mode:$('#libraryMode').value});location.reload()}
   catch{alert(t('Opslaan mislukt.','Unable to save.'))}
  }
 }
}
const options=(a,v)=>a.map(x=>'<option value="'+esc(x)+'" '+(x===v?'selected':'')+'>'+esc(tr(x))+'</option>').join('')
function pick(k,title,a,v,set){return '<div class="pick '+(v?'chosen':'')+'">'+icon(k)+'<select aria-label="'+title+'" onchange="'+set+'=this.value;render()"><option value="">'+title+'</option>'+options(a,v)+'</select>'+icon('down')+'</div>'}
function reset(){inst=grade=group=format=partner=q='';render()}
const groups=[t('Solo','Solo'),t('2 handen','2 hands'),t('4 handen','4 hands'),t('Met zang','With voice'),t('Samenspel','Ensemble')]
function render(){
 head.innerHTML=brand+'<nav><button class="'+(!only?'active':'')+'" onclick="only=false;reset()">'+icon('library')+t('Bibliotheek','Library')+'</button><button class="'+(only?'active':'')+'" onclick="only=true;reset()">'+icon('heart')+t('Favorieten','Favourites')+'</button>'+(admin?'<button onclick="teachers()">'+icon('people')+t('Leerkrachten','Teachers')+'</button>':'')+'</nav><div class="tools">'+(admin?'<button class="primary" aria-label="Upload" onclick="edit()">'+icon('plus')+t('Toevoegen','Upload')+'</button>':'')+language+'<button class="profile" onclick="account()" aria-label="Account"><div class="avatar">'+icon('user')+'</div><span>'+(admin?'Super admin':esc(me.user=='teacher'?t('Leerkracht','Teacher'):me.user))+'</span>'+icon('down')+'</button></div>'
 const names=[...new Set(items.flatMap(s=>s.parts.map(x=>x[0])))]
 main.innerHTML='<section class="hero">'+art+'<h1>'+ (only?t('Mijn favorieten','My favourites'):(admin?t('Partituren','Sheet music'):t('Mijn partituren','My sheet music')))+'</h1><div class="search">'+icon('search')+'<input type="search" value="'+esc(q)+'" oninput="q=this.value;results()" placeholder="'+t('Zoek op titel, componist of instrument…','Search by title, composer or instrument…')+'"></div></section><div class="filters">'+(admin||me.scope.length>1?pick('note','Instrument',admin?names:me.scope,inst,'inst'):'')+(home?'':pick('level',t('Graad','Grade'),levels,grade,'grade'))+pick('people',t('Bezetting','Ensemble type'),groups.filter((x,i)=>admin||me.scope.includes('Piano')||![1,2].includes(i)),group,'group')+(!admin&&names.some(x=>!me.scope.includes(x))?pick('note',t('Ook met','Also with'),names.filter(x=>me.scope.length>1||!me.scope.includes(x)),partner,'partner'):'')+(admin?pick('file',t('Bestandstype','File type'),['PDF','MusicXML','Audio','MuseScore','Dorico'],format,'format'):'')+(admin?'<button class="ghost" onclick="ownership()">'+icon('people')+t('Eigendom en archief','Ownership & archive')+'</button>':'')+'<button class="muted" id="clear"  onclick="reset()">'+t('Wis filters','Clear filters')+'</button></div><div class="row"><h2 id="count"></h2><button class="right muted" onclick="sort=!sort;render()">'+icon('sort')+(sort?'A–Z':t('Recentste','Newest'))+'</button><div class="switch">'+['grid','list'].map(k=>'<button aria-label="'+k+'" class="'+(layout==k?'active':'')+'" onclick="localStorage.layout=layout=\''+k+'\';render()">'+icon(k)+'</button>').join('')+'</div></div><div id="cards" class="grid '+layout+'"></div>'
 results()
}
const kind=f=>f[2].startsWith('audio')?'Audio':({pdf:'PDF',mscz:'MuseScore',dorico:'Dorico'}[f[1].split('.').pop().toLowerCase()]||'MusicXML')
function results(){
 $('#clear').style.display=q||inst||group||grade||format||partner?'flex':'none'
 let a=items.filter(s=>{
 let p=s.parts,i=groups.indexOf(group)
 return (!partner||p.some(x=>x[0]==partner))&&(!only||fav.includes(s.id))&&p.some(([n,g,h])=>(admin||me.scope.includes(n))&&(!inst||n===inst)&&(!grade||grade==g)&&(i!=1&&i!=2||h==i*2))&&(i!=0||p.length==1)&&(i!=3||p.some(x=>x[0]=='Zang'))&&(i!=4||p.length>1)&&(!format||(s.id<0&&format=='PDF')||s.files.some(f=>kind(f)==format))&&q.toLowerCase().trim().split(/\s+/).every(w=>[s.title,s.author,...p.flatMap(x=>home?[x[0],x[2],tr(x[0])]:[...x,tr(x[0])])].join(' ').toLowerCase().includes(w))
 })
 if(sort)a.sort((x,y)=>x.title.localeCompare(y.title))
 $('#count').textContent=(!admin&&me.scope.length?me.scope.map(tr).join(' + ')+' · ':'')+a.length+' '+(a.length==1?t('partituur','score'):t('partituren','scores'))
 $('#cards').innerHTML=a.map(card).join('')||'<div class="empty">'+(!admin&&!me.scope.length?t('Vraag de beheerder om je instrument toe te voegen.','Ask the administrator to assign your instrument.'):t('Geen partituren gevonden.','No scores found.'))+'<button class="ghost" onclick="only=false;reset()">'+t('Alle partituren','All scores')+'</button></div>'
}
function heart(id){fav=fav.includes(id)?fav.filter(x=>x!=id):[...fav,id];localStorage['fav:'+me.user]=JSON.stringify(fav);results()}
const find=id=>items.find(x=>x.id==id)
function download(id){let s=find(id),a=document.createElement('a');a.href=exercise(s,true);a.download=s.title+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function card(s){
 let id=s.id,p=s.parts,gradePart=p.find(x=>(admin||me.scope.includes(x[0]))&&(!inst||x[0]==inst)&&(!grade||x[1]==grade)&&(inst||grade||admin||me.scope.includes(x[0])))||p[0],notes=[...new Set(p.map(x=>tr(x[0])))].join(' + ')+(p.some(x=>x[2]=='4')?' · '+groups[2]:'')
 let pdf=s.files.find(f=>kind(f)=='PDF')
 let artPaper=id<0?exercise(s):'<svg viewBox="0 0 300 420"><text x="20" y="46" font-family="Georgia" font-size="21">'+esc(s.title.slice(0,24))+'</text>'+[82,142,202,262,322].map(y=>'<path stroke="#b5bdc0" d="M20 '+y+'h260m0 5H20m0 5h260m0 5H20m0 5h260"/><text x="30" y="'+(y+17)+'" font-size="23">♫</text>').join('')+'</svg>'
 return '<article class="card" onclick="detail('+id+')"><div class="cover" style="--tone:'+['#c5e8e4','#f8dac8','#dcd9f5','#f6e5ad','#d3e2f5','#ecced8','#d9e7be','#c8e5ee'][(Math.abs(id)-1)%8]+'"><div class="paper back"></div><div class="paper">'+artPaper+'</div><button aria-label="'+t('Favoriet','Favourite')+'" aria-pressed="'+fav.includes(id)+'" class="round '+(fav.includes(id)?'saved':'')+'" onclick="event.stopPropagation();heart('+id+')">'+icon('heart')+'</button></div><div class="meta"><strong>'+esc(s.title)+'</strong><p>'+esc(s.author||'—')+'</p>'+(!home&&gradePart[1]?'<span class="tag grade">'+esc((p.length>1?tr(gradePart[0])+' ':'')+gradePart[1])+'</span>':'')+'<span class="tag">'+esc(notes)+'</span>'+(s.files.some(f=>kind(f)=='Audio')?'<span class="tag">'+t('Met opname','Recording')+'</span>':'')+'</div><div class="foot row"><button onclick="event.stopPropagation();detail('+id+')">'+icon('file')+(id<0||pdf?t('Bekijk partituur','View score'):t('Bekijk bestanden','View files'))+'</button>'+(id<0?'<button class="right" onclick="event.stopPropagation();download('+id+')" aria-label="Download PDF">'+icon('download')+'Download PDF</button>':pdf?'<a class="right" onclick="event.stopPropagation()" href="/file/'+pdf[0]+'" aria-label="Download PDF">'+icon('download')+'Download PDF</a>':'')+'</div></article>'
}
function detail(id){
 let s=find(id),pdf=s.files.find(f=>kind(f)=='PDF')
 popup('<h2>'+esc(s.title)+'</h2><div class="stack"><div class="muted">'+esc(s.author)+'</div><div>'+s.parts.map(([n,g,h])=>'<span class="tag grade">'+esc(tr(n))+(h?' · '+groups[h/2]:'')+(home?'':' · '+esc(g||'—'))+'</span>').join('')+'</div>'+(id<0?'<div class="preview">'+exercise(s)+'</div><button class="primary" onclick="download('+id+')">'+icon('download')+'Download PDF</button>':(pdf?'<iframe title="PDF" src="/file/'+pdf[0]+'?view"></iframe>':'')+s.files.map(([k,n,m])=>(m.startsWith('audio')?'<audio controls preload="none" src="/file/'+k+'?view"></audio>':'')+'<a class="ghost" href="/file/'+k+'">'+icon('download')+esc(n)+'</a>').join('')+(admin?'<button class="primary" onclick="edit('+id+')">'+t('Bewerken','Edit')+'</button>':''))+'</div>')
}
const names=()=>Object.keys(instruments)
function part([n='Piano',g='',h='']=[]){
 let div=document.createElement('div');div.className='row'
 div.innerHTML='<select aria-label="Instrument">'+options([...new Set([...names(),n])],n)+'</select><select aria-label="Grade"><option value="">'+t('Graad','Grade')+'</option>'+options(levels,g)+'</select><select aria-label="Hands"><option value="">—</option>'+['2','4'].map(x=>'<option value="'+x+'" '+(x==h?'selected':'')+'>'+groups[x/2]+'</option>').join('')+'</select><button type="button" aria-label="Remove" onclick="this.parentNode.remove()">'+icon('close')+'</button>'
 let [a,b,d]=div.querySelectorAll('select')
 if(home){div.dataset.grade=g;b.remove()}
 a.onchange=()=>{d.disabled=a.value!='Piano';if(d.disabled)d.value=''};a.onchange()
 $('#parts').append(div)
}
async function edit(id=0){
 let [accounts,inventory]=await Promise.all([api('teachers'),api('inventory')])
 let record=inventory.rows.find(x=>x.id===id)
 if(id&&!record||record?.hidden){await refresh();render();return}
 let owner=home&&!id?'':(record?.owner??null)

 let s=find(id)||{title:'',author:'',parts:[['Piano','','2']]}
 popup('<h2>'+t('Partituur','Score')+'</h2><form><label>'+t('Eigenaar van de partituur en alle bestanden','Owner of this score and all files')+'<select id="owner" required>'+ownerOptions(accounts,inventory.blocked,owner)+'</select></label><label>'+t('Bestanden toevoegen','Attach files')+'<input type="file" id="files" multiple accept=".mp3,.wav,.flac,.m4a,.pdf,.mxl,.musicxml,.xml,.dorico,.mscz"></label><small>PDF · MusicXML · MuseScore · Dorico · Audio (150 MB)</small><label>'+t('Titel','Title')+'<input id="title" required maxlength="200" value="'+esc(s.title)+'"></label><label>'+t('Componist','Composer')+'<input id="author" value="'+esc(s.author)+'"></label><b>'+(home?t('Instrument · handen per piano','Instrument · hands per piano'):t('Instrument · graad · handen per piano','Instrument · grade · hands per piano'))+'</b><div class="stack" id="parts"></div><button class="ghost" type="button" onclick="part()">'+icon('plus')+t('Partij toevoegen','Add part')+'</button><small id="msg"></small><button class="primary" id="save">'+t('Opslaan','Save')+'</button></form>')
 s.parts.forEach(part)
 $('#files').onchange=async e=>{
 let f=[...e.target.files].find(x=>/\.(mxl|musicxml|xml)$/i.test(x.name))
 if(!f||id)return
 try{
 let r=await api('inspect',f)
 $('#title').value=r.title||$('#title').value;$('#author').value=r.author||$('#author').value
 if(r.parts.length){$('#parts').innerHTML='';r.parts.forEach(x=>{
 let l=x.trim().toLowerCase(),n=names().find(k=>[k.toLowerCase(),instruments[k].toLowerCase()].includes(l))||(/vocal|soprano|tenor|voice|zang/.test(l)?'Zang':/piano/.test(l)?'Piano':x)
 part([n,'',''])
 })}
 $('#msg').textContent=t('Controleer alle partijen voor je opslaat.','Check all parts before saving.')
 }catch{$('#msg').textContent=t('Vul de gegevens handmatig in.','Please enter metadata manually.')}
 }
 $('dialog form').onsubmit=async e=>{
 e.preventDefault()
 let parts=[...document.querySelectorAll('#parts .row')].map(r=>{let v=[...r.querySelectorAll('select')].map(s=>s.value);return home?[v[0],r.dataset.grade,v[1]]:v}),files=[...$('#files').files]
 if(!parts.length||(!id&&!files.length)||files.some(f=>!f.size||f.size>150000000||!(/\.(pdf|mp3|wav|flac|m4a|xml|musicxml|mxl|dorico|mscz)$/i.test(f.name))))return $('#msg').textContent=t('Controleer bestanden en partijen.','Check files and parts.')
 $('#save').disabled=true
 try{
 id=await api('save',{id,owner:$('#owner').value.slice(1),revision:record?.revision,title:$('#title').value,author:$('#author').value,parts})
 for(let f of files){$('#msg').textContent=f.name;await api('upload/'+id,f,{'X-Name':encodeURIComponent(f.name)})}
 await refresh();modal.close();only=false;reset()
 }catch{$('#msg').textContent=t('Opslaan mislukt. Controleer reeds opgeslagen bestanden.','Save failed. Check for partially saved files.');$('#save').disabled=false}
 }
}
async function teachers(name=''){
 let data=await api('teachers'),ins=data[name]||[]
 let all=[...new Set([...names(),...items.filter(s=>s.id>0).flatMap(s=>s.parts.map(p=>p[0])),...ins])]
 popup('<h2>'+t('Leerkrachten','Teachers')+'</h2><form><select id="who"><option value="">'+t('Nieuwe leerkracht','New teacher')+'</option>'+options(Object.keys(data),name)+'</select><label>'+t('Gebruikersnaam','Username')+'<input id="uname" required '+(name?'readonly':'')+' value="'+esc(name)+'"></label><label>'+t('Wachtwoord','Password')+(name?t(' (leeg laten om te behouden)',' (leave blank to keep)'):'')+'<input id="pass" type="password" autocomplete="new-password" minlength="12" placeholder="12+" '+(name?'':'required')+'></label><b>'+t('Instrumenten','Instruments')+'</b><small>'+t('Een overeenkomst volstaat. Zonder instrumenten is de bibliotheek leeg.','Any match grants access. No instruments means an empty library.')+'</small><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));max-height:32vh;overflow:auto">'+all.map(k=>'<label class="row" style="padding:6px"><input type="checkbox" value="'+esc(k)+'" '+(ins.includes(k)?'checked':'')+'>'+esc(tr(k))+'</label>').join('')+'</div><small id="msg"></small><button class="primary">'+t('Opslaan','Save')+'</button></form>')
 if(name){
  const btn=document.createElement('button')
  btn.type='button';btn.className='ghost';btn.textContent=t('Eigendom en vertrek beheren','Manage ownership and departure')
  btn.onclick=()=>ownership(name)
  $('#who').after(btn)
 }
 $('#who').onchange=e=>teachers(e.target.value)
 $('dialog form').onsubmit=async e=>{e.preventDefault();let user=$('#uname').value.trim()
 if(!name&&Object.hasOwn(data,user))return $('#msg').textContent=t('Naam bestaat al.','Name already exists.')
 try{await api('teachers',{name:user,password:$('#pass').value,instruments:[...document.querySelectorAll('dialog input:checked')].map(x=>x.value)});modal.close()}catch{$('#msg').textContent=t('Controleer naam en wachtwoord.','Check name and password.')}}
}
init()

function ownerLabel(name){
 return name===null?t('Niet toegewezen','Unassigned'):name===''?(home?t('Eigen collectie','Personal collection'):t('School','School')):name
}
function ownerOptions(accounts,blocked,owner){
 return '<option value="" disabled '+(owner===null?'selected':'')+'>'+t('Kies een eigenaar','Choose an owner')+'</option>'+
 ['',...Object.keys(accounts).filter(n=>!blocked.includes(n))].map(n=>'<option value=":'+esc(n)+'" '+(owner===n?'selected':'')+'>'+esc(ownerLabel(n))+'</option>').join('')
}
async function ownership(owner=null,archived=false,notice=''){
 const [accounts,data]=await Promise.all([api('teachers'),api('inventory')])
 const names=[null,'',...Object.keys(accounts)]
 const left=data.blocked.includes(owner)
 const mine=data.rows.filter(s=>s.owner===owner)
 const active=mine.filter(s=>!s.hidden)
 const rows=mine.filter(s=>Boolean(s.hidden)===archived)
 const action=(key,title,style='ghost')=>'<button type="button" class="'+style+'" data-operation="'+key+'">'+title+'</button>'
 const options=names.map((n,i)=>'<option value="'+i+'" '+(n===owner?'selected':'')+'>'+esc(ownerLabel(n))+(data.blocked.includes(n)?t(' (vertrokken)',' (departed)'):'')+' · '+data.rows.filter(s=>s.owner===n).length+'</option>').join('')
 const line=(r,i,check)=>'<label class="owned">'+(check?'<input type="checkbox" value="'+i+'">':'')+'<span><b>'+esc(r.title)+'</b> '+esc(r.author)+'<br><small>'+r.files+t(' bestanden',' files')+(r.hidden?' · '+t('Uitgeschakeld op ','Disabled on ')+new Date(r.hidden*1000).toLocaleDateString(en?'en-GB':'nl-BE'):'')+'</small></span></label>'
 popup('<h2>'+t('Eigendom en archief','Ownership & archive')+'</h2><div class="stack">'+
 (notice?'<div role="status">'+esc(notice)+'</div>':'')+
 (data.pending? action('cleanup',t('Bestanden opnieuw wissen','Retry file cleanup')+' ('+data.pending+')','ghost danger'):'')+
 '<label>'+t('Eigenaar','Owner')+'<select id="ownedBy">'+options+'</select></label>'+
 (owner?left?action('return',t('Account opnieuw activeren','Reactivate account')):action('depart',t('Leerkracht vertrekt','Teacher leaving')):'')+
 '<div class="row">'+action('active',t('Actief','Active')+' ('+active.length+')',archived?'ghost':'primary')+action('archive',t('Uitgeschakeld','Disabled')+' ('+(mine.length-active.length)+')',archived?'primary':'ghost')+'</div>'+
 (rows.length?'<label class="row"><input type="checkbox" id="every">'+t('Alles selecteren','Select all')+'</label><div class="ownedList">'+rows.map((r,i)=>line(r,i,true)).join('')+'</div><div class="row" id="operations">'+
 (archived?action('restore',t('Herstellen','Restore'),'primary')+action('delete',t('Definitief verwijderen','Delete permanently'),'ghost danger'):action('disable',t('Uitschakelen','Disable'),'primary')+action('assign',t('Eigenaar wijzigen','Change owner')))+'</div>':'<p>'+t('Geen partituren in deze lijst.','No scores in this list.')+'</p>')+'</div>')
 $('#ownedBy').onchange=e=>ownership(names[Number(e.target.value)])
 const checks=[...modal.querySelectorAll('.owned input')]
 const selected=()=>rows.filter((r,i)=>checks[i].checked)
 function update(){
  const n=selected().length
  $('#every').checked=n===rows.length;$('#every').indeterminate=n>0&&n<rows.length
  modal.querySelectorAll('#operations button').forEach(b=>b.disabled=!n)
 }
 if(checks.length){
  $('#every').onchange=e=>{checks.forEach(c=>c.checked=e.target.checked);update()}
  checks.forEach(c=>c.onchange=update);update()
 }
 for(let btn of modal.querySelectorAll('[data-operation]'))btn.onclick=()=>{
  const op=btn.dataset.operation
  if(op==='active'||op==='archive')return ownership(owner,op==='archive')
  if(op==='cleanup')return api('inventory',{action:op}).then(()=>ownership(owner,archived))
  const list=op==='depart'?active:op==='return'?[]:selected()
  const msg={
   depart:t('Blokkeer het account, meld de leerkracht af en schakel alle actieve partituren van deze eigenaar uit.','Block this account, sign the teacher out and disable all their active scores.'),
   return:t('Geef opnieuw toegang tot het account. Uitgeschakelde partituren blijven verborgen.','Allow sign-in again. Disabled scores stay hidden.'),
   disable:t('Deze partituren en alle bijlagen worden verborgen. Je kunt ze later herstellen.','Hide these scores and all files. You can restore them later.'),
   restore:t('De partituren worden opnieuw beschikbaar voor de betrokken instrumenten.','Make these scores available again to teachers of the matching instruments.'),
   assign:t('Dit wijzigt de eigenaar van de partituren en alle bijlagen.','This changes the owner of the scores and all attached files.'),
   delete:t('Dit wist de partituren en alle bestanden, inclusief opnames. Dit kan niet ongedaan worden gemaakt. Back-ups en eerdere downloads blijven bestaan.','This permanently removes the scores and all files, including recordings. Backups and previous downloads remain.')
  }
  const phrase='DELETE '+list.length
  popup('<h2>'+esc(btn.textContent)+'</h2><form><strong>'+esc(ownerLabel(owner))+'</strong>'+msg[op]+
    (list.length?'<b>'+list.length+t(' partituren · ',' scores · ')+list.reduce((v,r)=>v+r.files,0)+t(' bestanden',' files')+'</b><div class="ownedList">'+list.map((r,i)=>line(r,i,false)).join('')+'</div>':'')+
    (op==='assign'?'<select id="target" required>'+ownerOptions(accounts,data.blocked,null)+'</select>':'')+
    (op==='delete'?'<label>'+t('Typ ','Type ')+phrase+'<input autocomplete="off" required id="phrase" pattern="'+phrase+'"></label>':'')+
    '<small role="alert"></small><div class="row"><button class="ghost" type="button" id="cancelOp">'+t('Terug','Back')+'</button><button class="primary '+(op==='delete'?'erase':'')+'">'+t('Bevestigen','Confirm')+'</button></div></form>')
  $('#cancelOp').onclick=()=>ownership(owner,archived)
  $('dialog form').onsubmit=async e=>{
   e.preventDefault();const submit=e.target.querySelector('.primary');submit.disabled=true
   try{
    const result=await api('inventory',{action:op,owner,selection:list.map(r=>[r.id,r.revision]),target:$('#target')?.value.slice(1),confirm:$('#phrase')?.value})
    await refresh();render()
    await ownership(owner,['depart','disable','delete'].includes(op),result.pending?t('Bestanden wachten op verwijdering.','File deletion pending.'):t('Wijzigingen opgeslagen.','Changes saved.'))
   }catch{e.target.querySelector('small[role=alert]').textContent=t('Controleer de lijst opnieuw. De gegevens kunnen gewijzigd zijn.','Reopen the list and check for changes.')}
  }
 }
}
