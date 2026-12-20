import * as pdf from './vendor/pdf.min.mjs'
pdf.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.mjs'
const $=id=>document.getElementById(id)
const {PDFDocument,degrees}=window.PDFLib
let pages=[], index=0, busy=false, version=0
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function listing(){
 const q=normalize($('search').value.trim()), list=$('list')
 list.replaceChildren()
 pages.forEach(({name,n,text},i)=>{
  const pos=normalize(text).indexOf(q)
  if(pos<0 && !normalize(name).includes(q))return
  const btn=document.createElement('button')
  btn.textContent=(i+1)+'. '+name+' · pág. '+n+(pages[i].ocr?' · OCR':'')
  if(q && pos>=0){
   const excerpt=document.createElement('em')
   excerpt.textContent=text.slice(Math.max(0,pos-32),pos+q.length+65)
   btn.append(excerpt)
  }
  if(i===index)btn.className='active'
  btn.onclick=()=>{index=i;refresh()}
  list.append(btn)
 })
 if(!list.children.length)list.textContent='Nenhum resultado. Páginas digitalizadas podem exigir OCR.'
}
async function refresh(){
 updateScan();const ticket=++version, p=pages[index]
 $('welcome').hidden=!!p
 $('work').hidden=!p
 listing()
 if(!p)return
 $('count').textContent='Páginas · '+pages.length
 $('up').disabled=index===0
 $('down').disabled=index===pages.length-1
 const canvas=document.querySelector('canvas')
 canvas.hidden=true
 try{
 const page=await p.reader.getPage(p.n)
 const rotation=(page.rotate+p.turn)%360
 const base=page.getViewport({scale:1,rotation})
 const viewport=page.getViewport({rotation,scale:1800/Math.max(base.width,base.height)})
 const temp=document.createElement('canvas')
 temp.width=viewport.width;temp.height=viewport.height
 await page.render({canvasContext:temp.getContext('2d'),viewport}).promise
 if(ticket===version){temp.hidden=false;canvas.replaceWith(temp)}
 }catch{if(ticket===version)$('status').textContent='Não foi possível exibir esta página.'}
}
async function run(action){
 if(busy)return
 busy=true
 $('welcome').inert=$('work').inert=true
 $('status').textContent='Processando…'
 try{await action();$('status').textContent=''}
 catch(e){$('status').textContent=e.message}
 finally{busy=false;$('welcome').inert=$('work').inert=false}
}
function load(files){
 if(!files.length)return
 run(async()=>{
 const errors=[]
 const start=pages.length
 for(const file of files){
 try{
 const bytes=await file.arrayBuffer()
 const doc=await PDFDocument.load(bytes)
 const reader=await pdf.getDocument({data:bytes.slice(0),isEvalSupported:false}).promise
 const batch=[]
 for(let n=1;n<=reader.numPages;n++){
 $('status').textContent=file.name+' · '+n+' / '+reader.numPages
 const page=await reader.getPage(n)
 const content=await page.getTextContent()
 batch.push({doc,reader,n,name:file.name,turn:0,text:content.items.map(x=>x.str).join(' ').replace(/\s+/g,' ')})
 }
 pages=pages.concat(batch)
 }catch{errors.push(file.name)}
 }
 if(pages.length>start){index=start;$("result").textContent="";resetAnswer();$('search').value='';await refresh()}
 if(errors.length)throw Error('Confira se os PDFs estão válidos e sem senha. Falha ao abrir '+errors.join(', '))
 })
}
$('add').onclick=$('open').onclick=()=>$('files').click()
$('files').onchange=e=>{load([...e.target.files]);e.target.value=''}
document.ondragover=e=>{e.preventDefault();document.body.classList.add('over')}
document.ondragleave=()=>document.body.classList.remove('over')
document.ondrop=e=>{e.preventDefault();document.ondragleave();load([...e.dataTransfer.files])}
$('search').oninput=listing
function move(delta){
 const target=index+delta
 pages.splice(target,0,pages.splice(index,1)[0])
 index=target;refresh()
}
$('up').onclick=()=>move(-1)
$('down').onclick=()=>move(1)
$('rotate').onclick=()=>{pages[index].turn+=90;refresh()}
$('remove').onclick=()=>{
 $("result").textContent="";resetAnswer();const [p]=pages.splice(index,1)
 if(!pages.some(x=>x.reader===p.reader))p.reader.destroy()
 index=Math.max(0,Math.min(index,pages.length-1));refresh()
}
$('clear').onclick=()=>{
 if(!confirm('Descartar as alterações e fechar todos os documentos?'))return
 for(const reader of new Set(pages.map(p=>p.reader)))reader.destroy()
 pages=[];$("result").textContent="";resetAnswer();index=0;$('status').textContent='';refresh()
}
function save(single){
 run(async()=>{
 const out=await PDFDocument.create()
 for(const p of single?[pages[index]]:pages){
 const [copy]=await out.copyPages(p.doc,[p.n-1])
 copy.setRotation(degrees((copy.getRotation().angle+p.turn)%360))
 out.addPage(copy)
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await out.save()],{type:'application/pdf'}))
 a.download=single?'pagina.pdf':'folio.pdf';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 })
}
$('save').onclick=()=>save(false)
$('single').onclick=()=>save(true)
$('demo').onclick=async()=>{
 const doc=await PDFDocument.create()
 ;['Planejamento','Execução','Avaliação'].forEach((title,i)=>{
 const page=doc.addPage([540,680])
 const color=PDFLib.rgb(.36,.25,.8)
 page.drawRectangle({x:0,y:460,width:540,height:220,color})
 page.drawText('FÓLIO    /    PROJETO EXEMPLO                                      0'+(i+1),{x:38,y:620,size:13,color:PDFLib.rgb(1,1,1)})
 page.drawText(title,{x:38,y:510,size:42,color:PDFLib.rgb(1,1,1)})
 page.drawText(['Definir objetivos e distribuir as tarefas.','Realizar as oficinas com a equipe.','Analisar resultados e publicar o relatório.'][i],{x:38,y:394,size:20})
 page.drawText('Prazo: '+[10,18,28][i]+' de março',{x:38,y:340,size:17,color})
 })
 load([new File([await doc.save()],'Exemplo.pdf')])
}

let worker, ready=false, generating=false
function stopAI(message){
 if(generating)$("coverage").append(" · Análise interrompida. Resultado parcial.")
 worker?.terminate()
 worker=null
 ready=generating=false; $("options").hidden=$("fullSummary").hidden=true
 $('enable').textContent='Ativar IA local'
 $('send').textContent='Buscar trechos'
 $('notice').textContent=message
}
function resetAnswer(){
 if(generating || !pages.length)stopAI('Ative a IA para gerar respostas no navegador. Download inicial de cerca de 1 GB. Requer WebGPU.')
 clearReport()
 $('answer').replaceChildren()
 $('sources').replaceChildren()
 $('question').value=''
}
$('enable').onclick=async()=>{
 if(worker)return stopAI('IA desligada. A busca por trechos continua disponível.')
 if(!navigator.gpu || !await navigator.gpu.requestAdapter().catch(()=>null)){
  $('notice').textContent='WebGPU indisponível. Tente Chrome ou Edge atualizado com aceleração gráfica. A busca por trechos continua disponível.'
  return
 }
 $('notice').textContent='Preparando o modelo…'
 $('enable').textContent='Cancelar download'
 worker=new Worker(new URL('./worker.js?v=3',import.meta.url),{type:'module'})
 worker.onerror=()=>stopAI('Falha ao iniciar a IA. Verifique a conexão e a disponibilidade de memória gráfica.')
 worker.onmessage=({data})=>{
  if(data.error)return stopAI('Não foi possível concluir a operação. Verifique a conexão e a memória gráfica. Os trechos continuam disponíveis.')
  if(data.text)$('notice').textContent='Carregando Qwen · '+Math.round(data.progress*100)+'% · '+data.text
  if(data.ready){
   ready=true; $("options").hidden=$("fullSummary").hidden=false
   $('send').textContent='Perguntar'
  }
  if(data.stage)$("notice").textContent=data.stage
  if(data.limited)$("coverage").append(" · Um resultado atingiu o limite de geração.")
  if(data.note){
   $("notes").hidden=false
   const el=document.createElement("div")
   el.textContent="Bloco "+(data.i+1)+" · "+data.note
   $("notes").append(el)
  }
  if(data.token)$('answer').append(data.token)
  if(data.ready||data.done){
   generating=false
   $('enable').textContent='Desligar IA'
   $('notice').textContent='Qwen ativo neste dispositivo. Confira as fontes antes de usar.'
   if(data.done && $("coverage").textContent)$("coverage").prepend("Análise concluída · ")
   if(data.done&&!$('answer').textContent)$('answer').textContent='O modelo não gerou uma resposta.'
  }
 }
 worker.postMessage({init:true})
}
function terms(text){
 return normalize(text).match(/[a-z0-9]+/g)?.filter(t=>!('a o os as e um uma uns umas de do da dos das para por que qual quais quem em no na nos nas como quando sao esta este esse essa ao com se sobre ha tem foram foi pdf documento'.split(' ').includes(t))).map(t=>t.length>4?t.replace(/s$/,''):t)||[]
}
function retrieve(question,summary){
 const keys=[...new Set(terms(question))]
 const chunks=[]
 for(const page of summary?[pages[index]]:pages){
  for(let i=0;i<page.text.length;i+=540){
   const text=page.text.slice(i,i+620).trim()
   if(!text)continue
   const words=new Set(terms(text))
   const score=keys.filter(k=>words.has(k)).length
   if(summary||score||!keys.length)chunks.push({page,text,score})
   if(i+620>=page.text.length)break
  }
 }
 return chunks.sort((a,b)=>b.score-a.score).slice(0,4)
}
import {collect} from './collect.mjs'
function clearReport(){
 $('coverage').textContent=''
 $('notes').hidden=$('refs').hidden=true
 $('notes').querySelectorAll('div').forEach(el=>el.remove())
}
function ask(summary,all=false){
 if(generating)return
 const question=all?'Resuma os documentos em tópicos, incluindo os pontos principais, decisões e prazos.':summary?'Resuma esta página em tópicos.':$('question').value.trim()
 if(!question)return
 clearReport()
 const selected=summary?[pages[index]]:pages
 const complete=ready&&(all||summary||$('whole').checked)
 const {hits,blocks}=complete?collect(selected):{hits:retrieve(question,summary)}
 if(complete){
  const skipped=selected.filter(p=>!p.text.trim())
  $('coverage').textContent=(selected.length-skipped.length)+' de '+selected.length+' páginas com texto · '+blocks.length+' blocos'+(skipped.length?' · Sem texto reconhecido: '+skipped.map(p=>p.name+' p. '+p.n).join(', '):'')
 }
 $('refs').hidden=!hits.length
 $('refs').open=hits.length<=6
 $('sources').replaceChildren()
 $('answer').textContent=''
 if(!hits.length){
  $('answer').textContent='Nenhum trecho encontrado. Tente outras palavras ou use o OCR nas páginas digitalizadas.'
  return
 }
 hits.forEach(({page,text},i)=>{
  const b=document.createElement('button'), snippet=document.createElement('em')
  b.textContent='['+(i+1)+'] '+page.name+' · pág. '+page.n+(page.ocr?' · OCR':'')
  snippet.textContent=text
  b.append(snippet)
  b.onclick=()=>{index=pages.indexOf(page);$('search').value='';refresh();$('viewer').scrollIntoView({block:'nearest'})}
  $('sources').append(b)
 })
 if(!ready){
  $('answer').textContent=summary?'Ative a IA e clique novamente para resumir.':'Trechos encontrados por palavras-chave. Ative a IA para gerar uma resposta.'
  return
 }
 generating=true
 $('enable').textContent='Interromper IA'
 $('notice').textContent='Gerando resposta localmente…'
 worker.postMessage({question,summarize:summary||all,blocks:blocks||[hits.map(({text},i)=>'['+(i+1)+'] '+text).join('\n')]})
}
$('ask').onsubmit=e=>{e.preventDefault();ask(false)}
$('summary').onclick=()=>ask(true)


$("fullSummary").onclick=()=>ask(false,true)



function updateScan(){
 const missing=pages.filter(p=>!p.text.trim()).length
 const page=pages[index]
 $('scan').hidden=!missing&&!$('result').textContent
 $('batch').hidden=!missing
 $('missing').textContent=missing?'Páginas sem texto detectável: '+missing+'. ':''
 $('review').hidden=!page?.ocr
 $('transcript').textContent=page?.ocr?page.text:''
}
async function recognize(targets){
 if(busy||!targets.length)return
 if(generating){$('result').textContent='Aguarde a resposta da IA ou interrompa a análise antes do OCR.';$('scan').hidden=false;return}
 busy=true
 let engine,stopped=false,done=0,failed=0
 const question=$('question').value
 const cancel=()=>{stopped=true;$('cancelScan').disabled=true}
 $('cancelScan').disabled=false
 $('cancelScan').onclick=cancel
 $('scanning').oncancel=e=>{e.preventDefault();cancel()}
 $('meter').max=targets.length
 $('meter').value=0
 $('step').textContent='Preparando o OCR em português…'
 $('scanning').showModal()
 try{
  await import('./ocr/tesseract.min.js')
  const base=new URL('./ocr/',import.meta.url).href
  engine=await window.Tesseract.createWorker('por',1,{
   workerPath:base+'worker.min.js',workerBlobURL:false,
   corePath:base.slice(0,-1),langPath:base.slice(0,-1),
   errorHandler:err=>console.warn(err),
   logger:m=>{if(m.status==='recognizing text')$('meter').value=done+failed+m.progress}
  })
  await engine.setParameters({tessedit_pageseg_mode:'3'})
  for(const [i,p] of targets.entries()){
   if(stopped)break
   $('step').textContent=(i+1)+' de '+targets.length+' · '+p.name+' · pág. '+p.n
   const surface=document.createElement('canvas')
   try{
    const page=await p.reader.getPage(p.n)
    const rotation=(page.rotate+p.turn)%360
    const {width,height}=page.getViewport({scale:1,rotation})
    const viewport=page.getViewport({scale:2600/Math.max(width,height),rotation})
    surface.width=Math.ceil(viewport.width)
    surface.height=Math.ceil(viewport.height)
    await page.render({canvasContext:surface.getContext('2d'),viewport,background:'white'}).promise
    let {data}=await engine.recognize(surface)
    if(!data.text.trim()){
     await engine.setParameters({tessedit_pageseg_mode:'6'})
     try{data=(await engine.recognize(surface)).data}
     finally{await engine.setParameters({tessedit_pageseg_mode:'3'})}
    }
    const text=data.text.trim().replace(/\s+/g,' ')
    if(!text){failed++;continue}
    p.text=text
    p.ocr=true
    done++
   }catch{failed++}
   finally{surface.width=surface.height=0;$('meter').value=i+1}
  }
  $('result').textContent=(stopped?'OCR interrompido. ':'')+'Páginas reconhecidas: '+done+'. Sem resultado: '+failed+'. Confira o texto abaixo da imagem. O OCR vale apenas nesta sessão e não altera o PDF baixado.'
 }catch{
  $('result').textContent='Não foi possível iniciar o OCR. Confira a conexão e recarregue a página.'
 }finally{
  engine?.terminate()
  if(done){resetAnswer();$('question').value=question}
  busy=false
  $('scanning').close()
  listing()
  updateScan()
 }
}
$('batch').onclick=()=>recognize(pages.filter(p=>!p.text.trim()))
$('one').onclick=()=>{
 const p=pages[index]
 if(!p.text.trim()||confirm('Substituir o texto desta página pelo resultado do OCR apenas nesta sessão?'))recognize([p])
}


