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
 if(pages.length>start){index=start;filesChanged();$("result").textContent="";
 if(!start)resetAnswer()
 else{
  if(generating)stopAI('Análise interrompida ao adicionar documentos. Ative a IA novamente.')
  if(mode==='chat')$('notice').textContent='Arquivo adicionado. As próximas perguntas consultam todos os documentos. Selecione um arquivo para iniciar outra conversa.'
 }
 $('search').value='';await refresh()}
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
 index=target;groups=groups.map(g=>pages.filter(p=>p.doc===g[0].doc));if(mode==='diff')compare();refresh()
}
$('up').onclick=()=>move(-1)
$('down').onclick=()=>move(1)
$('rotate').onclick=()=>{pages[index].turn+=90;refresh()}
$('remove').onclick=()=>{
 $("result").textContent="";resetAnswer();const [p]=pages.splice(index,1)
 if(!pages.some(x=>x.reader===p.reader))p.reader.destroy()
 index=Math.max(0,Math.min(index,pages.length-1));filesChanged();refresh()
}
$('clear').onclick=()=>{
 if(!confirm('Descartar as alterações e fechar todos os documentos?'))return
 for(const reader of new Set(pages.map(p=>p.reader)))reader.destroy()
 pages=[];mode='chat';filesChanged();$('changes').replaceChildren();$('result').textContent="";resetAnswer();index=0;$('status').textContent='';refresh()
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
$('demo').onclick=async()=>{mode='chat';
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
 controls(false);$('summary').hidden=true
 ready=generating=false; $("options").hidden=$("fullSummary").hidden=true
 $('enable').textContent='Ativar IA local'
 $('send').textContent='Buscar trechos'
 $('notice').textContent=message
}
function resetAnswer(){
 resetThread()
 if(generating || !pages.length)stopAI('Ative a IA para gerar respostas no navegador. Escolha o modelo leve ou completo antes do download.')
 clearReport()
 $('answer').replaceChildren()
 $('sources').replaceChildren()
 $('question').value=''
}
$('enable').onclick=async()=>{
 if(worker)return stopAI('IA desligada. A busca por trechos continua disponível.')
 const cpu=$('engine').value==='cpu'
 if(!cpu&&(!navigator.gpu || !await navigator.gpu.requestAdapter().catch(()=>null))){
  $('notice').textContent='WebGPU indisponível. Escolha o modelo Leve e ative a IA de novo. A busca por trechos continua disponível.'
  return
 }
 if(worker||!pages.length)return
 $('notice').textContent='Preparando o modelo…'
 $('enable').textContent='Cancelar download'
 worker=new Worker(new URL('./worker.js?v=10',import.meta.url),{type:'module'})
 worker.onerror=()=>stopAI('Falha ao iniciar a IA. Verifique a conexão e a disponibilidade de memória gráfica.')
 worker.onmessage=({data})=>{
  if(data.error)return stopAI('Não foi possível concluir a operação. Verifique a conexão e a memória gráfica. Os trechos continuam disponíveis.')
  if(data.text)$('notice').textContent='Preparando Qwen · '+Math.round(data.progress*100)+'% · Aguarde antes de perguntar.'
  if(data.ready){
   ready=true; $("summary").hidden=false; $("options").hidden=$("fullSummary").hidden=false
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
   generating=false;controls(false)
   if(data.done)turns.push({question:$('asked').textContent,answer:$('answer').textContent})
   $('enable').textContent='Desligar IA'
   $('notice').textContent='IA ativa. As últimas duas trocas ajudam a interpretar a próxima pergunta. Confira as fontes.'
   if(data.done && $("coverage").textContent)$("coverage").prepend("Análise concluída · ")
   if(data.done&&!$('answer').textContent)$('answer').textContent='O modelo não gerou uma resposta.'
  }
 }
 controls(true);worker.postMessage({init:true,cpu})
}
function terms(text){
 return normalize(text).match(/[a-z0-9]+/g)?.filter(t=>!('a o os as e um uma uns umas de do da dos das para por que qual quais quem em no na nos nas como quando sao esta este esse essa ao com se sobre ha tem foram foi pdf documento'.split(' ').includes(t))).map(t=>t.length>4?t.replace(/s$/,''):t)||[]
}
function retrieve(question,summary,selected){
 const keys=[...new Set(terms(question))]
 const chunks=[]
 for(const page of selected){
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
 if(!summary&&!all&&/^(?:por favor,? )?(?:(?:compare|comparar|mostre as diferencas|ver diferencas)(?: os| as| dois| estes| esses| arquivos| versoes| documentos| pdfs| entre| ambos| essas| duas)*|(?:o que mudou|quais (?:sao )?as diferencas)(?: entre (?:eles|os (?:dois )?(?:pdfs|documentos)|as (?:duas )?versoes))?)[?.! ]*$/.test(normalize(question))){
  setMode('diff');$('question').value='';return
 }
 archive()
 $('asked').textContent=question;$('asked').hidden=false
 if(ready&&!summary&&!all)$('question').value=''
 clearReport()
 const scope=$('scope').value
 const selected=summary?[pages[index]]:scope==='all'?pages:groups[scope]
 const complete=ready&&(all||summary||$('whole').checked)
 const {hits,blocks}=complete?collect(selected):{hits:retrieve(question,summary,selected)}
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
  $('refs').open=true
  $('answer').textContent=summary?'Ative a IA e clique novamente para resumir.':'Busca por palavras-chave. Para conversar, toque em Ativar IA local e envie sua pergunta novamente.'
  return
 }
 generating=true;controls(true)
 const memory=turns.slice(-2).map(t=>'Pergunta anterior: '+t.question.slice(0,140)+' / Resposta anterior: '+t.answer.slice(0,230)).join('\n')
 const prompt=memory&&!summary&&!all?'Histórico apenas para entender referências, não é fonte.\n'+memory+'\nPergunta atual: '+question:question
 $('enable').textContent='Interromper IA'
 $('notice').textContent='Gerando resposta localmente…'
 const chunks=blocks||[hits.map(({text},i)=>'['+(i+1)+'] '+text).join('\n')]
 let id=0
 const labeled=chunks.map(block=>block.replace(/^\[(\d+)\] /gm,(match,n)=>{
  if(Number(n)!==id+1||!hits[id])return match
  const page=hits[id++].page
  return match+'(PDF '+(groups.findIndex(g=>g[0].doc===page.doc)+1)+', página '+page.n+') '
 }))
 worker.postMessage({question:prompt,summarize:summary||all,blocks:labeled})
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
  if(done){filesChanged();resetAnswer();$('question').value=question}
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



let mode='chat',groups=[],diffWorker=null,turns=[]
function jump(p){
 if(!pages.includes(p))return
 index=pages.indexOf(p);$('search').value='';refresh()
 $('viewer').scrollIntoView({block:'start'})
}
function filesChanged(){
 const byDoc=new Map()
 for(const p of pages){
  if(!byDoc.has(p.doc))byDoc.set(p.doc,[])
  byDoc.get(p.doc).push(p)
 }
 groups=[...byDoc.values()]
 for(const id of ['old','new','scope']){
  const s=$(id)
  s.replaceChildren()
  if(id==='scope')s.add(new Option('Todos os documentos','all'))
  groups.forEach((g,n)=>s.add(new Option((n+1)+' · '+g[0].name,String(n))))
 }
 $('new').selectedIndex=Math.min(1,groups.length-1)
 setMode(mode)
}
function setMode(next){
 mode=next
 $('assistant').hidden=mode!=='chat'
 $('compare').hidden=mode!=='diff'
 for(const [id,name] of [['chatTab','chat'],['diffTab','diff'],['pageTab','page']]){
  $(id).classList.toggle('primary',mode===name)
  $(id).onclick=()=>setMode(name)
 }
 diffWorker?.terminate();diffWorker=null
 if(mode==='diff')compare()
 else $('changes').replaceChildren()
}
for(const [id,name] of [['open','chat'],['pair','diff'],['editHome','page']]){
 $(id).onclick=()=>{mode=name;$('files').click()}
}
$('demoCompare').onclick=async()=>{
 const files=[]
 for(const newer of [false,true]){
  const doc=await PDFDocument.create()
  const page=doc.addPage()
  page.drawText('Edital de oficinas\n\nInscrições até '+(newer?'27':'12')+' de março.\nTotal de vagas: '+(newer?'45':'30')+'.\n'+(newer?'Entrada gratuita.':'Taxa de inscrição: R$ 20.'),{x:42,y:735,size:19})
  files.push(new File([await doc.save()],newer?'Edital novo.pdf':'Edital anterior.pdf'))
 }
 mode='diff';load(files)
}
function compare(){
 diffWorker?.terminate();diffWorker=null
 $('changes').replaceChildren();$('more').hidden=true
 const a=groups[$('old').value],b=groups[$('new').value]
 if(!a||!b||a===b){
  $('stats').textContent=groups.length<2?'Use “Adicionar PDFs” para abrir a segunda versão.':'Selecione dois arquivos diferentes.'
  return
 }
 const missing=[...a,...b].filter(p=>!p.text.trim()).length
 const warn=missing?' Atenção! '+missing+' página(s) sem texto ficaram fora. Use o OCR para tentar incluí-las.':''
 if(!a.some(p=>p.text.trim())||!b.some(p=>p.text.trim())){
  $('stats').textContent='Não há texto suficiente nas duas versões. Reconheça as páginas com OCR.'
  return
 }
 $('stats').textContent='Comparando…'
 const worker=diffWorker=new Worker(new URL('diff.js',import.meta.url),{type:'module'})
 worker.onerror=()=>{$('stats').textContent='Não foi possível comparar estes arquivos.'}
 worker.onmessage=({data:{changes,rough}})=>{
  if(worker!==diffWorker)return
  worker.terminate()
  $('stats').textContent=(rough?'Muitas alterações. Exibindo páginas diferentes na ordem atual.':changes.length?changes.length+' diferenças no texto.':'Nenhuma diferença no texto extraído.')+warn
  let cursor=0
  function more(){
   for(const item of changes.slice(cursor,cursor+25)){
    const el=document.createElement('article'),title=document.createElement('b')
    title.textContent=rough?'Página diferente':item.old&&item.next?'Alteração':item.old?'Remoção':'Inclusão'
    el.append(title)
    for(const [entry,group,label,tag] of [[item.old,a,'Antes','del'],[item.next,b,'Depois','ins']]){
     if(!entry)continue
     const p=group[entry.page],button=document.createElement('button'),mark=document.createElement(tag)
     mark.textContent=entry.text
     button.append(label+' · '+p.name+' · pág. '+p.n+(entry.last>entry.page?' a '+group[entry.last].n:'')+'  ↗',document.createElement('br'),(entry.lead||'')+' ',mark,' '+(entry.tail||''))
     button.onclick=()=>jump(p);el.append(button)
    }
    $('changes').append(el)
   }
   cursor+=25;$('more').hidden=cursor>=changes.length
  }
  $('more').onclick=more;more()
 }
 worker.postMessage([a,b].map(g=>g.map(p=>p.text)))
}
$('compareNow').onclick=$('old').onchange=$('new').onchange=compare
$('swap').onclick=()=>{const n=$('old').value;$('old').value=$('new').value;$('new').value=n;compare()}
function resetThread(){
 turns=[];$('thread').replaceChildren();$('asked').hidden=true;$('asked').textContent=''
}
function archive(){
 if(!$('asked').textContent)return
 const el=document.createElement('section'),q=document.createElement('div')
 q.className='bubble';q.textContent=$('asked').textContent
 el.append(q,$('answer').textContent)
 if($('sources').children.length){
  const sources=document.createElement('details'),head=document.createElement('summary')
  head.textContent='Fontes desta resposta';sources.append(head,...Array.from($('sources').children));el.append(sources)
 }
 $('thread').append(el);$('thread').scrollTop=$('thread').scrollHeight
}
function controls(lock){
 for(const id of ['scope','send','summary','fullSummary','newChat'])$(id).disabled=lock
 $('engine').disabled=!!worker
}
$('scope').onchange=$('newChat').onclick=()=>resetAnswer()

