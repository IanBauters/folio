const samples=['Morgenlicht','Petite valse','De overkant','Nocturne in D','Rain on Glass','Samen op weg','Intermezzo','Onder de linde'].map((title,i)=>({title,author:'Folio · '+['Op. 1','Op. 2','Op. 3','Op. 4','Op. 5','Op. 6','Op. 7','Op. 8'][i],id:-i-1,parts:[
[['Piano','2.2','2']], [['Piano','2.2','4'],['Piano','2.3','4']], [['Zang','2.2',''],['Piano','3.1','2']], [['Viool','3.2',''],['Piano','2.2','2']], [['Piano','2.3','2']], [['Piano','2.2','4'],['Piano','2.2','4']], [['Fluit','2.1',''],['Piano','2.2','2']], [['Piano','3.1','2']]][i],files:[]}))
// Draw the same short treble-clef exercises for the thumbnail and PDF.
function exercise(s,pdf=false){
 let svg='',cmd='0.12 0.15 0.2 rg 0.12 0.15 0.2 RG\n'
 function line(x,y,a,b,w=1){svg+='<path stroke="currentColor" stroke-width="'+w+'" d="M'+x+' '+y+' L'+a+' '+b+'"/>';cmd+=w+' w '+x+' '+(842-y)+' m '+a+' '+(842-b)+' l S\n'}
 function label(x,y,t,z){svg+='<text x="'+x+'" y="'+y+'" font-size="'+z+'" font-family="Georgia,serif">'+t+'</text>';cmd+='BT /F '+z+' Tf '+x+' '+(842-y)+' Td ('+t+') Tj ET\n'}
 label(48,69,s.title,31);label(48,96,'Folio   /   Study '+(-s.id),14)
 for(let row=0;row<3;row++)s.parts.forEach(([name],j)=>{
 let y=152+row*222+j*90
 label(48,y-10,name+(s.parts[0][2]=='4'?(j?' II':' I'):''),12)
 for(let k=0;k<5;k++)line(48,y+k*8,547,y+k*8,.75)
 for(let k=0;k<5;k++)line(k?83+k*116:48,y,k?83+k*116:48,y+32)
 label(53,y+24,'G',24);label(78,y+14,'4',15);label(78,y+30,'4',15)
 for(let n=0;n<16;n++){
 let step=Math.round(4+3*Math.sin((n+row*16)*(.31-s.id*.06)+j*2+s.id))
 let x=101+29*n,b=y+32-step*4,d=step>4?-1:1
 svg+='<ellipse cx="'+x+'" cy="'+b+'" rx="5.1" ry="3.7" transform="rotate(-20 '+x+' '+b+')"/>'
 cmd+='q 5 1 -1 3.6 '+x+' '+(842-b)+' cm 1 0 m 1 .55 .55 1 0 1 c -.55 1 -1 .55 -1 0 c -1 -.55 -.55 -1 0 -1 c .55 -1 1 -.55 1 0 c f Q\n'
 line(x+d*4.5,b,x+d*4.5,b-25*d,1.3)
 }
 })
 if(!pdf)return '<svg viewBox="0 0 595 842" aria-hidden="true">'+svg+'</svg>'
 let out='%PDF-1.4\n',offsets=[]
 ;['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>','<< /Length '+cmd.length+' >>\nstream\n'+cmd+'endstream'].forEach((v,i)=>{offsets.push(out.length);out+=(i+1)+' 0 obj\n'+v+'\nendobj\n'})
 let pos=out.length;out+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF'
 return URL.createObjectURL(new Blob([out],{type:'application/pdf'}))
}
;[['Avondlied',['Cello']],['Twee stemmen',['Cello','Trompet']],['Fanfare',['Trompet']],['Berceuse',['Cello','Piano']],['In de tuin',['Cello','Viool']]].forEach(([title,n],i)=>samples.push({title,author:'Folio · Op. '+(9+i),id:-9-i,parts:n.map((x,j)=>[x,j?'3.1':['2.1','2.2','2.3','2.2','3.1'][i],x=='Piano'?'2':'']),files:[]}))
