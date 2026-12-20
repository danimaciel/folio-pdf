const $=id=>document.getElementById(id)
const fields=[
 ['Nome','Como você se chama?','Diga seu nome como quer que apareça no currículo.',100],
 ['Contato','Como podem falar com você?','Informe telefone com DDD ou e-mail. Você também pode incluir sua cidade e estado.',220],
 ['Objetivo','Que trabalho você procura?','Por exemplo, atendente de loja ou auxiliar de cozinha.',250],
 ['Experiência','Onde você já trabalhou?','Bicos e trabalhos informais também contam. Diga uma tarefa por vez, como “fazia faxina” ou “ajudava na obra”. Toque em Sugerir texto profissional e confira. Se for seu primeiro emprego, pode pular.',4000],
 ['Formação','Até onde você estudou?','Informe o curso, a escola e se já terminou ou ainda está estudando.',1000],
 ['Habilidades','O que você sabe fazer?','Responda por conta própria ou descubra suas habilidades com perguntas sobre a sua rotina.',1200],
 ['Cursos e projetos','Quer incluir cursos ou projetos?','Vale mencionar cursos livres, trabalho voluntário ou projetos da escola.',1500]
]
const answers=fields.map(()=>'')
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
let previous, i=0,editing=false,allowed=false,rec=null,url
const input=$('value')
function stop(){
 window.speechSynthesis?.cancel()
 if(rec){const r=rec;rec=null;r.abort()}
 input.readOnly=false
 $('mic').classList.remove('on')
 $('label').textContent='Falar resposta'
}
const originals=new Map()
let priorOriginal
function closeProposal(){
 $('proposal').hidden=true
 $('next').disabled=false
 $('suggest').hidden=false
}
const checkedText=new Map()
function propose(auto=false){
 const result=reviewSpeech(input.value,i)
 if(!result||auto&&!result.auto){
  if(!auto)$('status').textContent='Não encontrei uma reformulação segura. Você pode editar sua resposta acima.'
  return false
 }
 $('status').textContent=''
 $('warning').textContent=result.warnings.join(' ')
 $('suggestion').value=result.draft
 $('suggestion').maxLength=input.maxLength
 $('proposal').hidden=false
 $('suggest').hidden=true
 $('next').disabled=true
 $('proposal').scrollIntoView({block:'center'})
 return true
}
$('suggest').onclick=()=>{
 if(rec){rec.stop();return}
 propose()
}
$('apply').onclick=()=>{
 const draft=$('suggestion').value.trim()
 if(!draft||draft.length>input.maxLength){$('warning').textContent='Confira se há texto e respeite o limite de '+input.maxLength+' caracteres.';return}
 originals.set(i,input.value)
 input.value=draft
 checkedText.set(i,draft)
 update()
 $('status').textContent='Texto atualizado. Confira antes de continuar.'
}
$('keep').onclick=()=>{checkedText.set(i,input.value);closeProposal();input.focus()}
$('undo').onclick=()=>{
 if(rec)stop()
 input.value=originals.get(i)
 originals.delete(i)
 update()
 $('status').textContent='Resposta original restaurada.'
}
function update(){
 $("status").textContent=''
 closeProposal()
 $("rewrite").hidden=![3,4,5,6].includes(i)
 $("suggest").disabled=!input.value.trim()
 $("undo").hidden=!originals.has(i)

 answers[i]=input.value
 $('count').textContent=input.value.length+' / '+fields[i][3]
 $('next').textContent=editing?'Salvar e revisar':!input.value.trim()&&i>1?'Pular':i===fields.length-1?'Revisar':'Continuar →'
}
function show(n){closeProposal()
 stop()
 i=n
 $("back").textContent=editing?"Cancelar":"Voltar"
 if(url){URL.revokeObjectURL(url);url=null}
 $('download').hidden=true
 $('status').textContent=''
 $("discover").hidden=i!==5
 $("interview").hidden=i<2
 $("aiBar").hidden=i<2
 const review=i===fields.length
 $('entry').hidden=review
 $('fields').replaceChildren()
 $('back').hidden=!i&&!editing
 $('step').textContent=review?'Currículo · Revisão':'Currículo · '+(i+1)+' de '+fields.length
 $('bar').max=fields.length
 $('bar').value=Math.min(i+1,fields.length)
 $('listen').hidden=!window.speechSynthesis
 if(review){
  $('title').textContent='Confira seu currículo'
  $('hint').textContent='Confira os textos aprovados e os dados de contato. Campos vazios ficam de fora.'
  fields.forEach(([label],j)=>{
   const row=document.createElement('div'),p=document.createElement('p'),b=document.createElement('b'),btn=document.createElement('button')
   b.textContent=label
   p.append(b,answers[j].trim()||'Não informado')
   btn.textContent='Editar';btn.className='edit';btn.setAttribute('aria-label','Editar '+label)
   btn.onclick=()=>{priorOriginal=originals.get(j);previous=answers[j];editing=true;show(j)}
   row.append(p,btn);$('fields').append(row)
  })
  $('next').textContent='Baixar PDF'
 }else{
  const [,question,hint,max]=fields[i]
  $('title').textContent=question
  $('hint').textContent=hint
  input.maxLength=max;input.value=answers[i]
  input.rows=i<3?3:5
  $('mic').hidden=!Speech
  $('disclosure').textContent=Speech?'Fale como quer que o texto apareça. Toque de novo para parar.':'Use o microfone do teclado do celular ou digite sua resposta.'
  update()
 }
 $('title').focus({preventScroll:true})
 window.scrollTo(0,0)
}
input.oninput=update
$('erase').onclick=()=>{stop();input.value='';update();input.focus()}
$('back').onclick=()=>{
 if(editing){if(priorOriginal===undefined)originals.delete(i);else originals.set(i,priorOriginal);answers[i]=previous;editing=false;show(fields.length)}
 else show(i-1)
}
$('clear').onclick=()=>{if(confirm('Apagar todas as respostas desta aba?')){answers.fill('');resetInterview();previous=priorOriginal=null;originals.clear();checkedText.clear();$("suggestion").value="";$("warning").textContent="";editing=allowed=false;show(0)}}
$('listen').onclick=()=>{
 stop()
 const message=new SpeechSynthesisUtterance($('title').textContent+'. '+$('hint').textContent)
 message.lang='pt-BR';speechSynthesis.speak(message)
}
function speak(){closeProposal()
 stop()
 const r=new Speech()
 rec=r;r.lang='pt-BR';r.interimResults=false;r.continuous=false
 input.readOnly=true
 $('mic').classList.add('on');$('label').textContent='Parar de ouvir'
 $('status').textContent='Ouvindo…'
 const fail=()=>{
  if(rec!==r)return
  stop()
  $('status').textContent='Não consegui ouvir. Confira a permissão do microfone ou use o ditado do teclado.'
 }
 r.onerror=fail
 r.onresult=e=>{
  if(rec!==r)return
  const phrase=e.results[e.resultIndex][0].transcript.trim()
  const value=[input.value.trim(),phrase].filter(Boolean).join(i===3?'\n':' ')
  if(value.length>input.maxLength){$('status').textContent='A fala passou do limite. Tente uma frase menor.';return}
  input.value=value;update()
  $('status').textContent='Confira o texto antes de continuar.'
 }
 r.onend=()=>{if(rec===r){stop();if($('status').textContent==='Ouvindo…')$('status').textContent='Não ouvi uma resposta. Tente de novo.'}}
 try{r.start()}catch{fail()}
}
$('mic').onclick=()=>{
 if(rec)return rec.stop()
 if(!allowed)return $('permission').showModal()
 speak()
}
$('cancel').onclick=()=>$('permission').close()
$('accept').onclick=()=>{$('permission').close();allowed=true;if($("talk").open)dictateAnswer();else if($("quiz").open)startQuizVoice();else speak()}
window.addEventListener('pagehide',stop)
$('next').onclick=async()=>{
 if(rec){rec.stop();$('status').textContent='Confira a transcrição e toque novamente para continuar.';return}
 if(i<fields.length){
  update()
  if(i<2&&!answers[i].trim()){$('status').textContent='Preencha este campo para continuar.';input.focus();return}
  if(i>=3&&input.value.trim()&&checkedText.get(i)!==input.value&&propose(true))return
  const n=editing?fields.length:i+1
  editing=false;show(n);return
 }
 const missing=answers.findIndex((s,j)=>j<2&&!s.trim())
 if(missing>=0){previous=answers[missing];editing=true;show(missing);return}
 if(!answers.slice(2).some(s=>s.trim())){$('status').textContent='Inclua pelo menos um objetivo, experiência, formação, habilidade ou curso.';return}
 $('next').disabled=true
 try{
  const bytes=await build(answers.map(s=>s.trim().normalize('NFC')))
  if(url)URL.revokeObjectURL(url)
  url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
  const a=$('download');a.href=url;a.hidden=false;a.click()
  $('status').textContent='PDF pronto. Se abrir uma prévia, use Compartilhar ou Salvar em Arquivos.'
 }catch(e){$('status').textContent=e.message}
 finally{$('next').disabled=false}
}
show(0)
async function build(values){
 const {PDFDocument,StandardFonts,rgb}=PDFLib
 const doc=await PDFDocument.create()
 const normal=await doc.embedFont(StandardFonts.Helvetica)
 const bold=await doc.embedFont(StandardFonts.HelveticaBold)
 const ink=rgb(.12,.16,.24),accent=rgb(.28,.2,.65)
 let page,y
 function fresh(){
  page=doc.addPage([595,842]);y=765
  page.drawRectangle({x:50,y:796,width:64,height:4,color:accent})
  page.drawText(String(doc.getPageCount()),{x:535,y:28,size:9,font:normal,color:ink})
 }
 function write(text,font,size,color){
  for(const paragraph of text.split(/\n+/)){
   let line=''
   function flush(){
    if(y<56)fresh()
    page.drawText(line,{x:50,y,font,size,color})
    y-=size*1.5;line=''
   }
   for(const word of paragraph.trim().split(/\s+/)){
    const next=line?line+' '+word:word
    if(font.widthOfTextAtSize(next,size)<=492){line=next;continue}
    if(line)flush()
    for(const char of word){
     if(font.widthOfTextAtSize(line+char,size)>492)flush()
     line+=char
    }
   }
   if(line)flush()
  }
 }
 fresh()
 values.forEach((s,j)=>{
  if(!s)return
  try{
   if(j>1){
    y-=20
    if(y<98)fresh()
    write(fields[j][0].toUpperCase(),bold,11,accent)
    y-=4
   }
   write(s,j?normal:bold,j?12:24,ink)
  }catch{throw Error('Confira o campo '+fields[j][0]+'. Remova emojis ou caracteres especiais que a fonte do PDF não suporta.')}
 })
 return doc.save()
}







