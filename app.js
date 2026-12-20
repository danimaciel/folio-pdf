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
  btn.onclick=()=>jump(pages[i])
  list.append(btn)
 })
 if(!list.children.length)list.textContent='Nenhum resultado. Páginas digitalizadas podem exigir OCR.'
}
async function refresh(){
 docInfo();updateScan();const ticket=++version, p=pages[index]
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
 pending=queued=''
 if(generating)$("coverage").append(" · Análise interrompida. Resultado parcial.")
 worker?.terminate()
 worker=null
 controls(false);$('summary').hidden=true
 ready=generating=false; $("options").hidden=$("fullSummary").hidden=true
 $('enable').textContent='Ativar IA local'
 $('send').textContent=mode==='diff'?'Analisar':'Buscar trechos'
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
 worker=new Worker(new URL('./worker.js?v=11',import.meta.url),{type:'module'})
 worker.onerror=()=>stopAI('Falha ao iniciar a IA. Verifique a conexão e a disponibilidade de memória gráfica.')
 worker.onmessage=({data})=>{
  if(data.error)return stopAI('Não foi possível concluir a operação. Verifique a conexão e a memória gráfica. Os trechos continuam disponíveis.')
  if(data.text)$('notice').textContent='Preparando Qwen · '+Math.round(data.progress*100)+'% · Aguarde antes de perguntar.'
  if(data.ready){
   ready=true; $('summary').hidden=$('options').hidden=$('fullSummary').hidden=mode==='diff'
   $('send').textContent=mode==='diff'?'Analisar':'Perguntar'
  }
  if(data.stage)$("notice").textContent=data.stage
  if(data.limited)$("coverage").append(" · Um resultado atingiu o limite de geração.")
  if(data.note){
   $("notes").hidden=false
   const el=document.createElement("div")
   el.textContent="Bloco "+(data.i+1)+" · "+data.note
   $("notes").append(el)
  }
  if(data.part!=null)groupAnswer(data.part)
  if(data.token)(output||$('answer')).append(data.token)
  if(data.ready||data.done){
   generating=false;controls(false)
   if(data.done){
    turns.push({question:$('asked').textContent,answer:$('answer').textContent})
    if(!output)linkCitations()
   }
   $('enable').textContent='Desligar IA'
   $('notice').textContent='IA ativa. As últimas duas trocas ajudam a interpretar a próxima pergunta. Confira as fontes.'
   if(data.done && $("coverage").textContent)$("coverage").prepend("Análise concluída · ")
   if(data.ready&&pending){const q=pending;pending='';requestAnalysis(q)}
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
 output=null;analysisRefs=[]
 $('coverage').textContent=''
 $('notes').hidden=$('refs').hidden=true
 $('notes').querySelectorAll('div').forEach(el=>el.remove())
}
function ask(summary,all=false){
 if(generating)return
 const question=all?'Resuma os documentos em tópicos, incluindo os pontos principais, decisões e prazos.':summary?'Resuma esta página em tópicos.':$('question').value.trim()
 if(!question)return
 if(!summary&&!all&&(mode==='diff'||groups.length>1&&/\b(diferencas?|mudou|mudancas?|alteracoes|alterado|comparar|compare|comparacao|divergencias?)\b/.test(normalize(question)))){requestAnalysis(question);return}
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
  b.dataset.page=page.n;b.dataset.file=page.name
  b.textContent='['+(i+1)+'] '+page.name+' · pág. '+page.n+(page.ocr?' · OCR':'')
  snippet.textContent=text
  b.append(snippet)
  b.onclick=()=>jump(page)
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
 panel('viewer');$('sheet').scrollTo(0,0)
}
function filesChanged(){
 differences=null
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
 queued=pending='';mode=next
 $('assistant').hidden=false
 $('tools').open=mode==='page'
 panel(mode==='page'?'viewer':'assistant')
 $('compare').hidden=mode!=='diff'
 $('scope').parentElement.hidden=mode==='diff'
 $('question').placeholder=mode==='diff'?'O que mudou entre as versões?':'Pergunte sobre os PDFs…'
 $('send').textContent=mode==='diff'?'Analisar':ready?'Perguntar':'Buscar trechos'
 $('options').hidden=$('fullSummary').hidden=$('summary').hidden=mode==='diff'||!ready
 for(const [id,name] of [['chatTab','chat'],['diffTab','diff']]){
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
 differences=null;queued=pending=''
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
  differences={a,b,changes,rough,warn}
  if(queued){const ask=queued;queued='';requestAnalysis(ask)}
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
 pending=queued=''
 turns=[];$('thread').replaceChildren();$('asked').hidden=true;$('asked').textContent=''
}
function archive(){
 if(!$('asked').textContent)return
 const el=document.createElement('section'),q=document.createElement('div')
 q.className='bubble';q.textContent=$('asked').textContent
 el.append(q,...Array.from($('answer').childNodes))
 if($('sources').children.length){
  const sources=document.createElement('details'),head=document.createElement('summary')
  head.textContent='Fontes desta resposta';sources.append(head,...Array.from($('sources').children));el.append(sources)
 }
 $('thread').append(el);$('thread').scrollTop=$('thread').scrollHeight
}
function controls(lock){
 for(const id of ['scope','send','summary','fullSummary','newChat','old','new','swap','compareNow','analyze','chatTab','diffTab','remove','up','down'])$(id).disabled=lock
 $('engine').disabled=!!worker
}
$('scope').onchange=$('newChat').onclick=()=>resetAnswer()


let differences=null,queued='',pending='',analysisRefs=[],output=null
function panel(name){
 for(const el of document.querySelectorAll('#layout > *'))el.classList.toggle('shown',el.id===name)
 for(const el of document.querySelectorAll('#mobile button'))el.classList.toggle('primary',el.dataset.show===name)
 if(matchMedia('(max-width:970px)').matches)$('mobile').scrollIntoView({block:'start'})
}
for(const b of document.querySelectorAll('#mobile button'))b.onclick=()=>panel(b.dataset.show)
$('prevPage').onclick=()=>jump(pages[index-1])
$('nextPage').onclick=()=>jump(pages[index+1])
$('zoom').onclick=()=>{$('zoom').textContent=$('sheet').classList.toggle('wide')?'Reduzir':'Ampliar'}
function docInfo(){
 const p=pages[index]
 if(!p)return
 $('current').textContent=(groups.findIndex(g=>g[0].doc===p.doc)+1)+' · '+p.name+' · pág. '+p.n
 $('prevPage').disabled=!index
 $('nextPage').disabled=index===pages.length-1
 $('docsList').replaceChildren()
 groups.forEach((g,j)=>{
  const b=document.createElement('button')
  b.textContent=(j+1)+' · '+g[0].name+' ('+g.length+' pág.)'
  b.classList.toggle('selected',g[0].doc===p.doc)
  b.onclick=()=>jump(g[0])
  $('docsList').append(b)
 })
}
function requestAnalysis(question){
 if(generating)return
 if(mode!=='diff'){
  setMode('diff')
  if(groups.length>2){$('old').focus();return}
 }
 if(groups.length<2||$('old').value===$('new').value)return
 if(!differences){queued=question;return}
 if(!differences.changes.length){$('stats').scrollIntoView({block:'nearest'});return}
 if(!ready){
  pending=question
  $('notice').textContent='Ative a IA local para analisar as diferenças. O modelo leve baixa cerca de 400 MB. A comparação textual já está disponível.'
  $('enable').focus();$('enable').scrollIntoView({block:'center'})
  return
 }
 const {changes,a,b,warn,rough}=differences
 archive();clearReport()
 $('answer').replaceChildren();$('sources').replaceChildren()
 $('asked').hidden=false;$('asked').textContent=question
 $('question').value=''
 const blocks=[]
 analysisRefs=[]
 // Bind every generated paragraph to the real pages from the diff, never to model-generated page numbers.
 const encoder=new TextEncoder()
 let chunk='',refs=[]
 function flush(){
  if(!chunk)return
  blocks.push(chunk);analysisRefs.push({refs,chunk})
  chunk='';refs=[]
 }
 for(const change of changes){
  const sources=[],lines=[]
  for(const [part,g,role] of [[change.old,a,'Antes'],[change.next,b,'Depois']]){
   if(!part)continue
   for(let p=part.page;p<=(part.last??part.page);p++)sources.push({p:g[p],role})
   lines.push(role+': '+(part.lead||'')+' «'+part.text+'» '+(part.tail||''))
  }
  const text=lines.join('\n')+'\n'
  if(encoder.encode(chunk+text).length>1700)flush()
  if(encoder.encode(text).length>1700){
   let segment=''
   for(const char of text){
    if(segment.length>=650){segment+='\n';chunk=segment;refs=sources;flush();segment=''}
    segment+=char
   }
   chunk=segment;refs=sources;flush()
  }else{
   chunk+=text
   for(const ref of sources)if(!refs.some(r=>r.p===ref.p))refs.push(ref)
  }
 }
 flush()
 $('coverage').textContent=(rough?'Comparação por páginas':'Comparação textual')+' · '+blocks.length+' bloco(s). Confira as alterações destacadas.'+warn
 generating=true;controls(true)
 $('enable').textContent='Interromper IA'
 $('notice').textContent='Analisando as alterações…'
 worker.postMessage({comparison:true,blocks,question})
 $('asked').scrollIntoView({block:'start'})
}
function groupAnswer(n){
 const wrap=document.createElement('div'),head=document.createElement('b')
 wrap.className='analysisPart'
 head.textContent='Análise '+(n+1)+' · Fontes'
 wrap.append(head)
 const exact=document.createElement('details'),label=document.createElement('summary'),body=document.createElement('div')
 label.textContent='Texto comparado'
 body.textContent=analysisRefs[n].chunk
 exact.append(label,body)
 exact.open=analysisRefs.length===1&&analysisRefs[n].chunk.length<650
 for(const {p,role} of analysisRefs[n].refs.slice().sort((x,y)=>x.role.localeCompare(y.role))){
  const b=document.createElement('button')
  b.className='cite'
  b.textContent=role+' · '+p.name+' · pág. '+p.n+' ↗'
  b.onclick=()=>jump(p);wrap.append(b)
 }
 wrap.append(exact);output=document.createElement('div');output.className='interpretation';wrap.append(output);$('answer').append(wrap)
}
$('analyze').onclick=()=>requestAnalysis($('question').value.trim()||'Explique as principais diferenças entre as versões.')

function linkCitations(){
 const el=$('answer'),text=el.textContent
 const refs=Array.from($('sources').children)
 if(!refs.length)return
 el.replaceChildren()
 let offset=0
 for(const m of text.matchAll(/\[(\d+)\]/g)){
  const source=refs[Number(m[1])-1]
  el.append(text.slice(offset,m.index))
  if(source){
   const link=document.createElement('button')
   link.className='cite'
   link.textContent=m[0]+' '+source.dataset.file+' · pág. '+source.dataset.page+' ↗'
   link.onclick=source.onclick
   el.append(link)
  }else el.append('(referência não localizada)')
  offset=m.index+m[0].length
 }
 el.append(text.slice(offset))
}
