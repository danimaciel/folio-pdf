'use strict'
window.designer=(()=>{
 const models=['Essencial','Clássico','Moderno','Criativo','Primeira oportunidade','Profissional autônomo','Executivo','Acadêmico']
 const colors={Preto:'#171717',Azul:'#183c69',Verde:'#116259',Roxo:'#573b99',Vinho:'#87294a',Marrom:'#804424'}
 const defaults=[0,1,2,4,3,5,1,2]
 const ui=id=>document.getElementById(id)
 const notice=s=>ui('noticePDF').textContent=s
 let model=-1,color=0,size=11.5,photo=null,version=0,view=0,reader,pageNo=1,file,recognizer,active=false,photoVersion=0
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 function suggested(){
  if(/mestrado|doutorado/i.test(answers[4]))return 7
  if(/gerente|diretor|executiv|sênior/i.test(answers[2]))return 6
  if(!answers[3].trim())return 4
  return /\b(autonom[oa]|bicos?|freelancer|conta propria|diarista|trabalhos pontuais)\b/.test(normalize(answers[3]))?5:0
 }
 async function build(m,c,pt,picture,values){
  const {PDFDocument,StandardFonts:F,rgb}=PDFLib
  const doc=await PDFDocument.create()
  const [sans,strong,roman,serif,italic]=await Promise.all([F.Helvetica,F.HelveticaBold,F.TimesRoman,F.TimesRomanBold,F.TimesRomanItalic].map(f=>doc.embedFont(f)))
  const img=picture?await doc.embedJpg(picture):null
  const ch=Object.values(colors)[c].slice(1).match(/../g).map(h=>parseInt(h,16)/255)
  const accent=rgb(...ch),pale=rgb(...ch.map(x=>.91+x*.09)),white=rgb(1,1,1)
  const ink=c?rgb(.09,.14,.21):rgb(.06,.06,.06),soft=c?rgb(.32,.38,.45):ink
  const gold=c?rgb(.79,.62,.34):rgb(.57,.57,.57)
  let page
  function rect(x,t,w,h,col){page.drawRectangle({x,y:842-t-h,width:w,height:h,color:col})}
  function dot(x,t,size,col){page.drawCircle({x,y:842-t,size,color:col})}
  function draw(s,x,t,f,n,col){page.drawText(s,{x,y:842-t-n,font:f,size:n,color:col})}
  const width=(s,f,n)=>f.widthOfTextAtSize(s,n)
  function wrap(s,f,n,w){
   const result=[]
   for(const part of s.split(/\n+/)){
    let l=''
    for(const word of part.trim().split(/\s+/)){
     const next=l?l+' '+word:word
     if(width(next,f,n)<w-2){l=next;continue}
     if(l)result.push(l)
     l=''
     for(const letter of word){
      if(width(l+letter,f,n)>w-2){result.push(l);l=''}
      l+=letter
     }
    }
    if(l)result.push(l)
   }
   return result
  }
  for(const [k,v] of values.entries()){
   try{sans.encodeText(v.replace(/\s/g,' '))}catch{throw Error('Confira os caracteres em '+fields[k][0]+'. Remova emojis e símbolos incompatíveis.')}
  }
  const labels=['','Contato','Objetivo','Experiência profissional','Formação acadêmica','Habilidades','Cursos e projetos']
  const margin=45, side=[2,3].includes(m)
  const left=m===2?225:margin,right=m===3?370:550
  const initials=values[0].split(/\s+/).filter((v,j,a)=>!j||j===a.length-1).map(x=>x[0]).join('').toUpperCase()
  const topColor=m===6?white:ink
  let y=m===6?38:47
  const titleFont=[1,6,7].includes(m)?serif:strong
  const titleSize=[32,37,33,36,32,31,37,36][m]
  const hLeft=m===5&&!img?130:margin
  const hRight=img?449:550
  const head=[]
  function addHeader(s,f,n,col,gap){
   if(!s)return
   for(const line of wrap(s,f,n,hRight-hLeft)){
    head.push([line,m===1?hLeft+(hRight-hLeft-width(line,f,n))/2:hLeft,y,f,n,col]);y+=n*1.2
   }
   y+=gap
  }
  addHeader(values[0].replace(/\s+/g," "),titleFont,titleSize,topColor,8)
  const longGoal=values[2].length>100||values[2].split(/\n/).length>3
  if(!longGoal)addHeader(values[2],m===1?italic:strong,15,m===6?white:accent,11)
  if(!side)addHeader(values[1].replace(/\s*\n\s*/g," | "),sans,11.5,m===6?white:soft,2)
  y=Math.max(y,img||m===5?132:0)+23
  page=doc.addPage([595,842])
  if(m===0){rect(45,29,62,4,ink);rect(45,y-3,505,2,accent)}
  if(m===1){rect(45,29,505,1,accent);rect(45,y,505,1,accent);rect(45,y+4,505,.4,accent)}
  if(m===2){rect(0,0,595,y,pale);rect(0,0,14,y,accent);rect(0,y,195,842-y,accent)}
  if(m===3){rect(0,0,595,y,white);rect(393,y,202,842-y,pale);rect(393,y,202,6,accent);rect(45,y,325,1,ink)}
  if(m===4){rect(0,0,595,y,pale);rect(0,0,595,8,accent)}
  if(m===5){
   rect(0,0,595,12,accent);rect(45,y,505,1,accent)
   if(!img){dot(77,83,34,accent);draw(initials,77-width(initials,strong,22)/2,70,strong,22,white)}
  }
  if(m===6){rect(0,0,595,y,accent);rect(0,y,595,4,gold);rect(45,23,50,2,gold)}
  if(m===7){rect(45,24,505,3,accent);rect(45,y-6,505,.6,accent)}
  for(const args of head)draw(...args)
  if(img)page.drawImage(img,{x:468,y:842-39-82,width:82,height:82})
  const first=page
  const orders=[[3,4,5,6],[3,4,6,5],[3,4],[3,4],[4,5,6,3],[5,3,6,4],[3,4,5,6],[4,3,6,5]]
  let main=orders[m].filter(k=>values[k])
  if(longGoal)main.unshift(2)
  let rail=side?[1,5,6].filter(k=>values[k]):[]
  if(side&&!main.length&&rail.length>1)main.push(rail.splice(1,1)[0])
  function flow(keys,sidebar){
   const x=sidebar?(m===2?24:413):left
   const w=sidebar?(m===2?148:158):right-x
   const light=sidebar&&m===2
   const textCol=light?white:ink,titleCol=light?white:accent
   const body=(!sidebar&&[1,7].includes(m))?roman:sans
   const short=keys.reduce((n,k)=>n+values[k].length,0)<430
   const fontSize=pt+(sidebar?0:body===roman?2:1)+(short&&side?1.4:0)
   const lead=fontSize*(side&&short?1.65:1.45)
   const labelColumn=m===5?145:m===7?131:0
   const indent=sidebar?0:m===4?28:labelColumn
   const start=x+indent
   const parts=keys.map((k,j)=>{
    const rows=[]
    const grouped=k===3&&(fala.structured(values[k])||/\n\s*\n/.test(values[k])||/^(Competências técnicas|Ferramentas|Projetos|Resultados):/m.test(values[k]))
    const paragraphs=values[k].split(/\n/)
    for(const [n,line] of paragraphs.entries()){
     if(!line.trim())continue
     const job=grouped&&(!n||!paragraphs[n-1].trim())
     const detail=grouped&&/^(Competências técnicas|Ferramentas|Projetos|Resultados|Função|Local|Período|Atividades):/.test(line)
     const bullet=!job&&!detail&&!sidebar&&[3,4].includes(k)&&[0,2,3,4,6].includes(m)&&!/^\s*•/.test(line)
     const offset=bullet?14:0
     const f=job?strong:k===4&&m===7?serif:body
     for(const [z,s] of wrap(line,f,fontSize,w-indent-offset).entries()){
      rows.push({s,f,offset,job,mark:bullet&&!z,space:n&&!z?pt*(job?1.45:detail?.35:side&&short?1.35:.7):0})
     }
    }
    const h=labelColumn?0:31
    return {k,j,rows,h,total:h+rows.reduce((a,r)=>a+r.space+lead,0)}
   })
   const room=789-y-parts.reduce((a,r)=>a+r.total,0)
   const gap=Math.min(side?76:labelColumn?65:54,Math.max(pt<=10?15:21,room/(parts.length+.55)))
   let t=y+gap
   function more(){
    page=doc.addPage([595,842])
    if(side&&sidebar)rect(m===2?0:393,0,m===2?195:202,842,m===2?accent:pale)
    draw(wrap(values[0],strong,10,w-35)[0],x,22,strong,10,titleCol)
    draw(String(doc.getPageCount()),x+w-21,22,sans,10,titleCol)
    t=56
   }
   for(const {k,j,rows,h} of parts){
    if(t+h+lead*Math.min(2,rows.length)>797)more()
    let label=labels[k]
    if(labelColumn)label=fields[k][0]
    if(m===7&&k===4)label='Formação'
    if(side&&sidebar){
     draw(label.toUpperCase(),x,t,strong,10,titleCol);rect(x,t+18,w,.65,titleCol)
    }else if(m===1){
     const len=width(label,serif,17)
     draw(label,x+(w-len)/2,t-3,serif,17,titleCol)
     rect(x,t+8,(w-len)/2-13,.5,titleCol);rect(x+(w+len)/2+13,t+8,(w-len)/2-13,.5,titleCol)
    }else if(m===4){
     dot(x+6,t+9,6,accent);dot(x+6,t+9,2.5,white)
     draw(label,start,t-1,strong,15,titleCol)
    }else if(m===3){
     draw(String(j+1).padStart(2,'0'),x,t-5,italic,22,accent);draw(label,x+36,t,strong,14,ink)
    }else if(labelColumn){
     if(m===7){draw(label,x,t,italic,15,accent);rect(start-14,t+2,1,15,accent)}
     else{draw(label.toUpperCase(),x,t+1,strong,10,accent);rect(x,t-12,w,.55,accent)}
    }else{
     const s=label.toUpperCase(),n=m===2?12:11
     draw(s,x,t,strong,n,titleCol)
     const len=width(s,strong,n)+12
     rect(x+len,t+6,w-len,m===6?1.5:.75,m===6?gold:accent)
    }
    t+=h
    for(const row of rows){
     t+=row.space
     if(t+lead*(row.job?2:1)>800)more()
     if(row.mark)dot(start+3,t+fontSize*.62,2.1,accent)
     draw(row.s,start+row.offset,t,row.f,fontSize,row.job?titleCol:textCol)
     t+=lead
    }
    t+=gap
   }
  }
  flow(main,false)
  if(side){page=first;flow(rail,true)}
  doc.setTitle('Currículo de '+values[0])
  return {bytes:await doc.save(),pages:doc.getPageCount()}
 }
 function choose(n){
  model=n;color=defaults[n];refresh()
 }
 const glyphs=['M9 10h24v4H9zM9 20h35v1H9z','M12 8h28v1H12zM16 12h20v4H16zM12 19h28v1H12z','M0 20h16v46H0zM6 8h31v5H6z','M37 21h15v45H37zM12 10h25v5H12z','M0 0h52v4H0zM8 9h36v10H8z','M6 6h40v2H6zM6 12h25v4H6zM6 24h8v30H6z','M0 0h52v21H0z','M6 6h40v2H6zM6 12h30v4H6zM6 25h4v29H6z']
 models.forEach((name,j)=>{
  const b=document.createElement('button')
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 52 66"><path fill="white" d="M0 0h52v66H0z"/><path fill="'+Object.values(colors)[defaults[j]]+'" d="'+glyphs[j]+'"/><path stroke="#85879b" stroke-width="2" d="M'+(j===5?18:12)+' 26H43M'+(j===5?18:12)+' 31H39M'+(j===5?18:12)+' 42H43M'+(j===5?18:12)+' 47H40M'+(j===5?18:12)+' 52H36"/></svg>'
  b.append(name);b.onclick=()=>choose(j);ui('gallery').append(b)
 })
 Object.entries(colors).forEach(([name,hex],j)=>{
  const b=document.createElement('button')
  b.setAttribute('aria-label',name);b.style.background=hex
  b.onclick=()=>{color=j;refresh()}
  ui('colors').append(b)
 })
 function dispose(){
  version++;view++
  reader?.destroy();reader=null;file=null
  ui('paper').replaceChildren()
  if(url)URL.revokeObjectURL(url)
  url=null;ui('download').removeAttribute('href');ui('download').hidden=true
  ui('sendHint').textContent='';ui('invite').replaceChildren()
 }
 function lock(b){
  for(const k of ['getPDF','next','share'])ui(k).disabled=b
 }
 async function paint(n){
  const id=++view
  pageNo=n
  ui('prevPage').disabled=n===1
  ui('nextPage').disabled=n===reader.numPages
  ui('pageInfo').textContent='Página '+n+' de '+reader.numPages
  const p=await reader.getPage(n)
  const canvas=document.createElement('canvas')
  const viewport=p.getViewport({scale:2})
  canvas.width=viewport.width;canvas.height=viewport.height
  canvas.setAttribute('aria-label','Página '+n+' do currículo. Texto completo após os controles.')
  await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise
  if(id===view){ui('paper').replaceChildren(canvas);ui('paper').scrollTo(0,0)}
 }
 async function refresh(fit=false){
  if(!active)return
  dispose();lock(true)
  const id=version
  ui('share').hidden=true
  ui('status').textContent=''
  ui('paging').hidden=true
  ui('removePhoto').hidden=!photo
  ui('addPhoto').textContent=photo?'Trocar foto':'Adicionar foto'
  ui('typeSize').value=size
  for(const [k,n] of [['gallery',model],['colors',color]]){
   Array.from(ui(k).children).forEach((b,j)=>{
    b.setAttribute('aria-pressed',String(n===j))
    if(k==='colors')b.textContent=n===j?'✓':''
   })
  }
  const values=answers.map(t=>t.trim().normalize('NFC'))
  if(!values[0]||!values[1]||!values.slice(2).some(Boolean)){
   notice('Complete nome, contato e pelo menos uma seção abaixo.');ui('next').disabled=false;return
  }
  notice('Preparando PDF…')
  try{
   let result=await build(model,color,size,photo,values)
   if(id!==version)return
   if(fit&&result.pages>1&&size>10){
    for(const smaller of [11.5,10]){
     if(smaller>=size)continue
     const candidate=await build(model,color,smaller,photo,values)
     if(id!==version)return
     if(candidate.pages<result.pages){result=candidate;size=smaller;ui('typeSize').value=size}
     if(result.pages===1)break
    }
   }
   const filename='Curriculo_'+values[0].replace(/[^\p{L}\p{N}]+/gu,'_')+'.pdf'
   file=new File([result.bytes],filename,{type:'application/pdf'})
   url=URL.createObjectURL(file)
   const link=ui('download');link.href=url;link.download=filename
   try{ui('share').hidden=!navigator.canShare?.({files:[file]})}catch{ui('share').hidden=true}
   ui('sendHint').textContent=(ui('share').hidden?'Para enviar, baixe o PDF e anexe na conversa ou no e-mail.':'Pelo WhatsApp, e-mail ou outro aplicativo.')+' Seu currículo tem seus dados: mande só para a vaga ou para quem você confia.'
   lock(false)
   const pdf=await import('../vendor/pdf.min.mjs')
   if(id!==version)return
   pdf.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdf.worker.min.mjs',location.href).href
   const doc=await pdf.getDocument({data:result.bytes,isEvalSupported:false}).promise
   if(id!==version){doc.destroy();return}
   reader=doc
   await paint(1)
   if(id!==version)return
   ui('paging').hidden=false
   notice(models[model]+' · '+Object.keys(colors)[color]+(fit&&result.pages>1?' · Mantive todas as informações. O conteúdo exige mais de uma página.':''))
  }catch(e){
   if(id!==version)return
   notice(file?'A prévia não abriu. Você ainda pode baixar o PDF.':e.message.startsWith('Confira')?e.message:'Não consegui gerar o PDF. Confira se há emojis ou símbolos especiais.')
  }
 }
 function download(){
  if(!file)return notice('Aguarde o PDF ficar pronto.')
  ui('download').hidden=false;ui('download').click()
  notice('Se abrir uma prévia, use Compartilhar ou Salvar em Arquivos.')
  invite()
 }
 // Sends only the site address, never the résumé.
 function invite(){
  const box=ui('invite')
  if(!box.childElementCount){
   const title=document.createElement('b'),text=document.createElement('p'),btn=document.createElement('button')
   title.textContent='Deu certo?'
   text.textContent='Conte para alguém que também precisa. Vai só o link do site, não o seu currículo.'
   btn.textContent='Indicar o VozAlta'
   btn.onclick=async()=>{
    const url='https://vozalta.com.br/',words='Olha este site que ajuda a fazer currículo falando. É grátis e sem cadastro:'
    if(navigator.share)try{return await navigator.share({text:words,url})}catch(e){if(e.name==='AbortError')return}
    window.open('https://wa.me/?text='+encodeURIComponent(words+' '+url),'_blank','noopener')
   }
   box.append(title,text,btn)
  }
  box.scrollIntoView({block:'nearest'})
 }
 ui('getPDF').onclick=download
 ui('share').onclick=async()=>{
  const sent=file
  try{await navigator.share({files:[sent],title:'Currículo'});if(sent===file){ui('sendHint').textContent='';invite()}}
  catch(e){if(e.name!=='AbortError')ui('sendHint').textContent='Não consegui enviar daqui. Baixe o PDF e anexe na conversa ou no e-mail.'}
 }
 ui('typeSize').onchange=e=>{size=+e.target.value;refresh()}
 ui('fit').onclick=()=>refresh(true)
 ui('zoom').onclick=()=>{ui('zoom').textContent=ui('paper').classList.toggle('large')?'Reduzir':'Ampliar'}
 for(const [k,delta] of [['prevPage',-1],['nextPage',1]]){
  ui(k).onclick=()=>{if(reader)paint(pageNo+delta).catch(()=>{})}
 }
 ui('addPhoto').onclick=()=>ui('portrait').click()
 ui('removePhoto').onclick=()=>{photoVersion++;photo=null;refresh()}
 ui('portrait').onchange=async e=>{
  const source=e.target.files[0]
  e.target.value=''
  if(!source)return
  const id=++photoVersion
  const src=URL.createObjectURL(source)
  try{
   const image=new Image();image.src=src;await image.decode()
   const canvas=document.createElement('canvas');canvas.width=canvas.height=480
   const ctx=canvas.getContext('2d'),w=image.naturalWidth,h=image.naturalHeight,d=Math.min(w,h)
   ctx.fillStyle='white';ctx.fillRect(0,0,480,480)
   ctx.drawImage(image,(w-d)/2,(h-d)/2,d,d,0,0,480,480)
   if(id===photoVersion&&active){photo=canvas.toDataURL('image/jpeg',.9);refresh()}
  }catch{notice('Não consegui ler a foto. Tente uma imagem JPG ou PNG.')}
  finally{URL.revokeObjectURL(src)}
 }
 function action(phrase){
  const cmd=normalize(phrase).replace(/[.!?]+$/,'').trim()
  if(/\b(nao|sem|nunca)\b/.test(cmd)&&cmd!=='sem foto')return notice('Diga uma mudança por vez, por exemplo “remover foto”.')
  if(/^(baixar|baixar pdf|baixar curriculo|salvar pdf)$/.test(cmd))return download()
  if(/^(enviar|compartilhar|mandar)\b/.test(cmd)){
   const target=ui(ui('share').hidden?'getPDF':'share')
   notice('Toque em '+target.textContent+'.');target.focus();return
  }
  if(/(remover|tirar|tira|sem|excluir) (a )?foto/.test(cmd))return ui('removePhoto').click()
  if(/foto/.test(cmd)){notice('Toque em Adicionar foto ou Trocar foto e escolha uma imagem no aparelho.');ui('addPhoto').focus();return}
  if(/uma pagina|1 pagina/.test(cmd))return refresh(true)
  if(/proxima pagina/.test(cmd))return ui('nextPage').click()
  if(/pagina anterior/.test(cmd))return ui('prevPage').click()
  let changed=false
  const index=models.findIndex(m=>cmd.includes(normalize(m)))
  if(index>=0||/simples|economico|autonomo|primeiro emprego|outro modelo|outra opcao|proximo modelo|mais bonito/.test(cmd)){
   model=index>=0?index:/autonomo/.test(cmd)?5:/primeiro emprego/.test(cmd)?4:/simples|economico/.test(cmd)?0:/mais bonito/.test(cmd)?2:(model+1)%models.length
   color=defaults[model];changed=true
  }
  const col=Object.keys(colors).findIndex(k=>cmd.includes(normalize(k)))
  if(col>=0){color=col;changed=true}
  if(/preto e branco/.test(cmd)){model=0;color=0;changed=true}
  if(/aument|maior|grande|diminu|menor|compact|normal/.test(cmd)){
   size=/diminu|menor|compact/.test(cmd)?10:/normal/.test(cmd)?11.5:13;changed=true
  }
  if(changed)refresh()
  else notice('Não reconheci a mudança. Tente “modelo clássico”, “verde” ou “letra maior”.')
 }
 function silence(){
  if(recognizer){const r=recognizer;recognizer=null;r.abort()}
  ui('command').textContent='🎙 Personalizar por voz'
 }
 function listen(){
  stop();silence()
  const r=new Speech();recognizer=r;r.lang='pt-BR';r.continuous=false;r.interimResults=false
  ui('command').textContent='Parar de ouvir'
  notice('Ouvindo…')
  r.onend=r.onerror=()=>{if(recognizer===r){silence();notice('Não ouvi o comando. Você pode usar os botões.')}} 
  r.onresult=e=>{
   if(recognizer!==r)return
   const phrase=e.results[e.resultIndex][0].transcript
   silence();action(phrase)
  }
  try{r.start()}catch{r.onerror()}
 }
 ui('command').hidden=ui('tips').hidden=!Speech
 if(!Speech)ui('advice').setAttribute('aria-live','polite')
 ui('command').onclick=()=>{
  if(recognizer)return recognizer.stop()
  if(!allowed)return ui('permission').showModal()
  listen()
 }
 window.addEventListener('pagehide',silence)
 return {
  show(visible){
   silence();active=visible;ui('layout').hidden=!visible
   if(!visible){dispose();photoVersion++;lock(false);return}
   const recModel=suggested()
   ui('advice').textContent='Sugestão: '+models[recModel]+(recModel===7?' destaca sua formação acadêmica.':recModel===6?' destaca sua experiência profissional.':recModel===4?' destaca formação e habilidades.':recModel===5?' destaca serviços e habilidades.':' oferece leitura simples em uma coluna.')
   if(model<0)choose(recModel);else refresh()
  },
  clear(){photo=null;model=-1;size=11.5;photoVersion++},
  download,listen
 }
})()





