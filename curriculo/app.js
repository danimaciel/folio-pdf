const $=id=>document.getElementById(id)
const fields=[
 ['Nome','Como você se chama?','Diga seu nome como quer que apareça no currículo.',100],
 ['Contato','Como podem falar com você?','Informe telefone com DDD ou e-mail. Você também pode incluir sua cidade e estado.',220],
 ['Objetivo','Que trabalho você procura?','Por exemplo, atendente de loja ou auxiliar de cozinha.',250],
 ['Experiência','Onde você já trabalhou?','Toque em Entrevistar e responda uma pergunta por vez. Se busca o primeiro emprego, pode pular.',12000],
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
 if(i===3&&(/\n\s*\n/.test(input.value)||/^(Competências técnicas|Ferramentas|Projetos|Resultados):/m.test(input.value))){
  if(!auto)$("status").textContent="Escolha o trabalho acima e use a entrevista para revisar sem misturar experiências."
  return false
 }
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
// A workplace alone says little. Offer the questions once before moving on.
let askedJobs=''
function askJobs(){
 const list=i===3&&fala.incomplete(input.value)
 if(!list||askedJobs===input.value)return false
 askedJobs=input.value
 $('jobIndex').value=list.length>1?'all':'0'
 $('status').textContent='Falta dizer o que você fazia e quando em: '+list.filter(j=>!j.role||!j.period||!j.tasks.length).map(j=>j.name||j.role).join(', ')+'. Toque em Entrevistar, acima, ou em Continuar para deixar assim.'
 $('interview').scrollIntoView({block:'center'})
 return true
}
$('apply').onclick=()=>{
 const draft=$('suggestion').value.trim()
 if(!draft||draft.length>input.maxLength){$('warning').textContent='Confira se há texto e respeite o limite de '+input.maxLength+' caracteres.';return}
 originals.set(i,input.value)
 input.value=draft
 checkedText.set(i,draft)
 update()
 $('status').textContent='Texto atualizado. Confira antes de continuar.'
 askJobs()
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
 window.saveDraft?.()
 if(i===3&&window.refreshJobs)refreshJobs()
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
 $("jobPicker").hidden=i!==3
 $("interview").textContent=i===3?"Entrevistar sobre este trabalho":"Conversar sobre esta seção"
 $("aiBar").hidden=i<2
 const review=i===fields.length
 if(review)window.saveDraft?.()
 if(window.designer)designer.show(review)
 $('entry').hidden=review
 $('fields').replaceChildren()
 $('back').hidden=!i&&!editing
 $('step').textContent=review?'Currículo · Revisão':'Currículo · '+(i+1)+' de '+fields.length
 $('bar').max=fields.length
 $('bar').value=Math.min(i+1,fields.length)
 $('listen').hidden=!window.speechSynthesis
 if(review){
  $('title').textContent='Escolha o modelo'
  $('hint').textContent='Veja o PDF, personalize o visual e revise os dados abaixo.'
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
  $('disclosure').textContent=Speech?'Fale com calma, pode fazer pausas. Toque em “Terminei de falar” quando acabar. Se sair alguma palavra errada, corrija no texto ou peça para alguém ajudar você.':'Use o microfone do teclado do celular ou digite sua resposta.'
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
$('clear').onclick=()=>{if(confirm('Apagar todas as respostas e o rascunho salvo neste aparelho?')){answers.fill('');resetInterview();designer.clear();previous=priorOriginal=null;originals.clear();checkedText.clear();$("suggestion").value="";$("warning").textContent="";editing=allowed=false;show(0)}}
$('listen').onclick=()=>{
 stop()
 const message=new SpeechSynthesisUtterance($('title').textContent+'. '+$('hint').textContent)
 message.lang='pt-BR';speechSynthesis.speak(message)
}
function speak(){closeProposal()
 stop()
 const before=input.value,separator=i===3?'\n':' ',max=input.maxLength
 let full=false
 input.readOnly=true
 $('mic').classList.add('on');$('label').textContent='Terminei de falar'
 $('status').textContent='Ouvindo… Pode fazer pausas.'
 const r=startDictation({
  onText(text){
   if(rec!==r||full)return
   const next=fitDictation(before,text,separator,max)
   full=next.full
   input.value=next.text;update()
   $('status').textContent='Ouvindo… Pode fazer pausas.'
   if(full)r.stop()
  },
  onEnd(reason,text){
   if(rec&&rec!==r)return
   stop()
   $('status').textContent=dictationMessage(full?'limit':reason,text)||'Confira o texto antes de continuar.'
  }
 })
 rec=r
}
$('mic').onclick=()=>{
 if(rec)return rec.stop()
 if(!allowed)return $('permission').showModal()
 speak()
}
$('cancel').onclick=()=>$('permission').close()
$('accept').onclick=()=>{$('permission').close();allowed=true;if(i===fields.length)designer.listen();else if($("talk").open)dictateAnswer();else if($("quiz").open)startQuizVoice();else speak()}
window.addEventListener('pagehide',stop)
$('next').onclick=async()=>{
 if(rec){rec.stop();$('status').textContent='Confira a transcrição e toque novamente para continuar.';return}
 if(i<fields.length){
  update()
  if(i<3&&input.value.trim()){
   const before=input.value.trim(),several=i===2&&fala.goals(input.value)
   const tidy=[fala.name,fala.contact,fala.goal][i](input.value)
   if(tidy&&tidy.length<=input.maxLength){input.value=tidy;update()}
   // Ask once. A second tap on Continue accepts the text as it is.
   if(checkedText.get(i)!==input.value){
    const digits=i===1?fala.shortPhone(input.value):0
    if(digits||several&&tidy!==before){
     checkedText.set(i,input.value)
     $('status').textContent=digits?'Confira o telefone. Celular com DDD tem 11 números e aqui há '+digits+'. Corrija ou toque de novo em '+$('next').textContent.replace(' →','')+'.':'Entendi '+several.length+' trabalhos. Confira e toque de novo em '+$('next').textContent.replace(' →','')+'.'
     return
    }
   }
  }
  if(i<2&&!answers[i].trim()){$('status').textContent='Preencha este campo para continuar.';input.focus();return}
  if(i>=3&&input.value.trim()&&checkedText.get(i)!==input.value&&propose(true))return
  if(i===3&&askJobs())return
  const n=editing?fields.length:i+1
  editing=false;show(n);return
 }
 const missing=answers.findIndex((s,j)=>j<2&&!s.trim())
 if(missing>=0){previous=answers[missing];editing=true;show(missing);return}
 if(!answers.slice(2).some(s=>s.trim())){$('status').textContent='Inclua pelo menos um objetivo, experiência, formação, habilidade ou curso.';return}
 designer.download()
}
show(0)


