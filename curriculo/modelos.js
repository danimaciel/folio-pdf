'use strict'
window.designer=(()=>{
 const models=['Essencial','Clássico','Moderno','Criativo','Primeira oportunidade','Profissional autônomo']
 const colors={Preto:'#171717',Azul:'#183c69',Verde:'#116259',Roxo:'#573b99',Vinho:'#87294a',Marrom:'#804424'}
 const defaults=[0,1,2,4,3,5]
 const ui=id=>document.getElementById(id)
 const notice=s=>ui('noticePDF').textContent=s
 let model=-1,color=0,size=11.5,photo=null,version=0,view=0,reader,pageNo=1,file,recognizer,active=false,photoVersion=0
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 function suggested(){
  if(!answers[3].trim())return 4
  return /\b(autonom[oa]|bicos?|freelancer|conta propria|diarista|trabalhos pontuais)\b/.test(normalize(answers[3]))?5:0
 }
 async function build(m,c,pt,picture,values){
  const {PDFDocument,StandardFonts:F,rgb}=PDFLib
  const doc=await PDFDocument.create()
  const font=await doc.embedFont(m===1?F.TimesRoman:F.Helvetica)
  const bold=await doc.embedFont(m===1?F.TimesRomanBold:F.HelveticaBold)
  const img=picture?await doc.embedJpg(picture):null
  const channels=Object.values(colors)[c].slice(1).match(/../g).map(h=>parseInt(h,16)/255)
  const accent=rgb(...channels),pale=rgb(...channels.map(x=>.92+x*.08))
  const ink=c?rgb(.1,.13,.19):rgb(0,0,0),white=rgb(1,1,1)
  let page,y
  const rect=(x,top,width,height,col)=>page.drawRectangle({x,y:842-top-height,width,height,color:col})
  const draw=(t,x,top,f,n,col)=>page.drawText(t,{x,y:842-top-n,font:f,size:n,color:col})
  const left=m===3?88:47,right=548
  function wrap(text,f,n,width){
   const lines=[]
   for(const paragraph of text.split(/\n/)){
    if(!paragraph.trim()){lines.push('');continue}
    let line=''
    for(const w of paragraph.trim().split(/\s+/)){
     const test=line?line+' '+w:w
     if(f.widthOfTextAtSize(test,n)<=width){line=test;continue}
     if(line)lines.push(line)
     line=''
     for(const ch of w){
      if(f.widthOfTextAtSize(line+ch,n)>width){lines.push(line);line=''}
      line+=ch
     }
    }
    if(line)lines.push(line)
   }
   return lines
  }
  function fresh(){
   page=doc.addPage([595,842]);y=48
   if(m===3){rect(0,0,56,842,pale);rect(0,0,9,842,accent)}
   if(m===4)rect(0,0,595,8,accent)
   if(m===5)rect(47,32,501,4,accent)
   if(doc.getPageCount()>1){
    draw(wrap(values[0],bold,10,420)[0],left,22,bold,10,accent)
    draw(String(doc.getPageCount()),530,22,font,10,ink)
    y=59
   }
  }
  fresh()
  const end=right-(img?92:0),width=end-left
  const nameSize=[25,29,28,30,26,27][m],contactSize=pt*.94
  const names=wrap(values[0],bold,nameSize,width),contacts=wrap(values[1],font,contactSize,width)
  const height=Math.max(img?78:0,names.length*nameSize*1.2+9+contacts.length*contactSize*1.36)
  if(m===2){y=36;rect(0,0,595,height+72,accent)}
  if(m===1)rect(left,30,right-left,1,accent)
  if(m===3)rect(left,31,44,5,accent)
  if(m===4)rect(32,32,531,height+34,pale)
  if(img)page.drawImage(img,{x:472,y:842-y-76,width:76,height:76})
  const start=y
  function heading(lines,f,n,col,spacing){
   for(const s of lines){
    const x=m===1?left+(width-f.widthOfTextAtSize(s,n))/2:left
    draw(s,x,y,f,n,col);y+=n*spacing
   }
  }
  heading(names,bold,nameSize,m===2?white:accent,1.2);y+=9
  heading(contacts,font,contactSize,m===2?white:ink,1.36)
  y=start+height+14
  if([0,1,5].includes(m))rect(left,y,right-left,m===1?1.3:.7,accent)
  if(m===2)y+=28
  if(m===4)y+=13
  const order=[[2,3,4,5,6],[2,3,4,6,5],[2,5,3,4,6],[2,3,5,6,4],[2,4,5,6,3],[2,5,3,6,4]][m]
  let count=0
  for(const j of order){
   if(!values[j])continue
   const label=fields[j][0]
   const x=m===5?187:left
   let lines
   try{lines=wrap(values[j],font,pt,right-x-3)}catch{throw Error('Confira os caracteres no campo '+label+'. A fonte não aceita alguns símbolos ou emojis.')}
   const lead=pt*1.42
   y+=pt*1.65
   if(y+32+lead*Math.min(2,lines.length)>797)fresh()
   count++
   if(m===5){
    draw(label.toUpperCase(),left,y+1,bold,10,accent)
    rect(173,y+2,2,12,accent)
   }else{
    if(m===3)draw(String(count).padStart(2,'0'),20,y,bold,12,accent)
    if(m===2)rect(left,y+2,4,13,accent)
    if(m===4)rect(left,y+1,10,10,accent)
    const n=m===1?14:11
    const title=m===1?label:label.toUpperCase()
    const tx=m===1?left+(right-left-bold.widthOfTextAtSize(title,n))/2:left+(m===2||m===4?17:0)
    draw(title,tx,y,bold,n,accent)
    if(m===0)rect(left,y+17,right-left,.4,accent)
    y+=n+12
   }
   for(const line of lines){
    if(!line){y+=lead*.55;continue}
    if(y+lead>800)fresh()
    draw(line,x,y,font,pt,ink);y+=lead
   }
  }
  doc.setTitle('Currículo de '+values[0])
  return {bytes:await doc.save(),pages:doc.getPageCount()}
 }
 function choose(n){
  model=n;color=defaults[n];refresh()
 }
 const glyphs=['M9 10h24v4H9zM9 20h35v1H9z','M12 8h28v1H12zM16 12h20v4H16zM12 19h28v1H12z','M0 0h52v21H0z','M0 0h7v66H0zM12 10h25v5H12z','M0 0h52v4H0zM8 9h36v10H8z','M6 6h40v2H6zM6 12h25v4H6zM6 24h8v30H6z']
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
 }
 ui('getPDF').onclick=download
 ui('share').onclick=async()=>{
  try{await navigator.share({files:[file],title:'Currículo'})}
  catch(e){if(e.name!=='AbortError')notice('Baixe o PDF e compartilhe pelo aplicativo de sua preferência.')}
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
  if(/(remover|tirar|tira|sem|excluir) (a )?foto/.test(cmd))return ui('removePhoto').click()
  if(/foto/.test(cmd)){notice('Toque em Adicionar foto ou Trocar foto e escolha uma imagem no aparelho.');ui('addPhoto').focus();return}
  if(/uma pagina|1 pagina/.test(cmd))return refresh(true)
  if(/proxima pagina/.test(cmd))return ui('nextPage').click()
  if(/pagina anterior/.test(cmd))return ui('prevPage').click()
  let changed=false
  const index=models.findIndex(m=>cmd.includes(normalize(m)))
  if(index>=0||/simples|economico|autonomo|primeiro emprego|outro modelo|outra opcao|proximo modelo|mais bonito/.test(cmd)){
   model=index>=0?index:/autonomo/.test(cmd)?5:/primeiro emprego/.test(cmd)?4:/simples|economico/.test(cmd)?0:/mais bonito/.test(cmd)?2:(model+1)%6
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
   ui('advice').textContent='Sugestão: '+models[recModel]+(recModel===4?' destaca formação e habilidades.':recModel===5?' destaca serviços e habilidades.':' oferece leitura simples em uma coluna.')
   if(model<0)choose(recModel);else refresh()
  },
  clear(){photo=null;model=-1;size=11.5;photoVersion++},
  download,listen
 }
})()


