(()=>{
'use strict'
const talk=$('talk'),reply=$('reply')
const topics=[
 ['Competências técnicas','Que técnica ou conhecimento você usou nesse trabalho?','Descreva algo que você sabia fazer na prática. Não precisa ter certificado.'],
 ['Ferramentas','Que ferramentas você usava nesse trabalho?','Podem ser programas, equipamentos ou ferramentas manuais. Cite só o que usou.'],
 ['Projetos','De qual projeto ou iniciativa você participou nesse trabalho?','Conte qual foi a sua parte. Se não participou, pode pular.'],
 ['Resultados','O que mudou com a sua participação nesse trabalho?','Pode ser uma mudança que você observou. Só informe números que conhece. Se não souber, pule.']
]
let jobs=[],jobId=-1,details=new Map(),oldDetails=0
const splitJobs=()=>input.value.trim().split(/\n[ \t]*\n+/).map(s=>s.trim()).filter(Boolean)
function refreshJobs(){
 const select=$('jobIndex'),had=Array.from(select.options).some(o=>o.value==='all'),prior=select.value
 select.replaceChildren()
 splitJobs().forEach((s,n)=>select.add(new Option((n+1)+' · '+s.split('\n')[0].slice(0,80),String(n))))
 // Workplaces told in a row still need role, dates and tasks: go through all of them.
 const all=splitJobs().length>1&&fala.incomplete(input.value)
 if(all)select.prepend(new Option('Completar todos os trabalhos','all'))
 select.add(new Option('+ Adicionar nova experiência','-1'))
 select.value=all&&!had?'all':prior!=="-1"&&prior&&Array.from(select.options).some(o=>o.value===prior)?prior:(select.options[0].value)
}
function readDetails(block){
 const lines=[]
 for(const line of block.split('\n')){
  const topic=topics.find(([label])=>line.startsWith(label+': '))
  if(topic&&!details.has(topic[0]))details.set(topic[0],line.slice(topic[0].length+2))
  else lines.push(line)
 }
 return lines.join('\n')
}
function checklist(){
 const box=$('evidence')
 box.hidden=!details.size
 box.replaceChildren()
 if(!details.size)return
 const heading=document.createElement('b')
 heading.textContent='Marque cada informação que quer incluir neste trabalho. Itens desmarcados ficam de fora.'
 box.append(heading)
 for(const [key,value] of details){
  const label=document.createElement('label'),check=document.createElement('input'),editor=document.createElement('textarea')
  check.type='checkbox';check.value=key
  label.append(check,' '+key)
  editor.rows=2;editor.value=value;editor.setAttribute('aria-label',key)
  check.onchange=()=>{$('agree').checked=false}
  editor.oninput=()=>{check.checked=false;$('agree').checked=false}
  box.append(label,editor)
 }
}
function combineJob(text){
 const lines=[text.replace(/\n\s*\n/g,'\n')]
 for(const check of $('evidence').querySelectorAll('input:checked')){
  const value=check.parentElement.nextElementSibling.value.trim().replace(/\s+/g,' ')
  if(value)lines.push(check.value+': '+value)
 }
 const result=jobs.slice()
 // Several new jobs keep the blank line that separates them.
 if(told?.length>1)return [...result,text].join('\n\n')
 result[jobId<0?result.length:jobId]=lines.join('\n')
 return result.join('\n\n')
}

let verbatim=[]
// Jobs named in one answer. Each one gets its own role, dates and tasks.
let told=null
// Words that were probably misheard and how they were read, to check at the end.
let fixes=[]
// Each course of study, with its own status and school.
let studied=null
function studyQuestions(){
 const q=[]
 studied.list.forEach((x,n)=>{
  if(!x.status)q.push(['Situação',x.label+': você terminou ou ainda está cursando?','Diga “terminei”, “estou cursando” ou “parei”.','study',n])
  if(!x.where)q.push(['Instituição',x.label+': onde você estudou?',(n?'Se foi no mesmo lugar, diga “igual”. ':'')+'Se preferir, pule esta pergunta.','study',n])
 })
 return q
}
function answerStudy(value){
 const [label,,,,n]=current,item=studied.list[n],s=plain(value).replace(/[.!]+$/,'')
 verbatim.push(item.label+' · '+label+': '+value)
 const more=fala.studies(value)
 if(more){
  // One answer may cover several courses. Put each fact in its own line.
  for(const x of more.list){
   const known=studied.list.find(y=>plain(y.label)===plain(x.label))
   if(!known)studied.list.push(x)
   else{known.status=x.status||known.status;known.where=x.where||known.where}
  }
  studied.extra.push(...more.extra)
  queue=studyQuestions().filter(q=>q[4]>n||q[4]===n&&q[0]==='Instituição'&&label==='Situação')
  return
 }
 if(label==='Situação'){
  const state=fala.status(value)||(/^nao$/.test(s)?'não concluído':'')
  if(!state)studied.extra.push(item.label+': '+value)
  else if(/\b(tod[ao]s|tudo|ambos|os dois|as duas)\b/.test(s)){for(const x of studied.list)x.status=x.status||state;queue=queue.filter(q=>q[0]!=='Situação')}
  else item.status=state
 }else item.where=n&&/^(foi )?(no |na )?(igual|mesm[ao])( .{0,20})?$/.test(s)?studied.list[n-1].where:value.replace(/^(?:eu )?(?:(?:estudei|estudo|fiz|faço|foi)\s+)?(?:na |no |em )/i,'').replace(/[.]$/,'')
}
function jobQuestions(){
 const q=[]
 if(told.length>1)q.push(['Lugares','Você trabalhou em '+told.length+' lugares. Está certo?',told.map(j=>j.name?j.name+(j.role?' ('+j.role.toLowerCase()+')':''):j.role+' (falta o lugar)').join(', ')+'. Se estiver certo, toque em Responder. Se não, corrija a lista, um lugar por linha.','places'])
 return q.concat(perJob())
}
const another=()=>['Outro lugar','Você trabalhou em mais algum lugar?','Diga só o nome do lugar. Se não trabalhou em outro, toque em Não.','more']
const blank=name=>({name,role:'',period:'',tasks:[],unknown:[]})
function perJob(){
 const q=[]
 told.forEach((job,n)=>{
  const same=n?' Se foi igual ao anterior, diga “igual”.':''
  const at=(job.name||job.role)+': '
  if(!job.name)q.push(['Lugar',at+'onde você fez esse trabalho?','Diga o nome da empresa ou o tipo de lugar. Se foi por conta própria, diga isso.','job',n])
  if(!job.role)q.push(['Função',at+'qual era sua função?','Por exemplo, caixa ou vendedora.'+same,'job',n])
  if(!job.period)q.push(['Período',at+'quando começou e quando saiu?','Por exemplo, janeiro de 2022 a março de 2023. Se ainda trabalha lá, diga “até hoje”.','job',n])
  if(!job.tasks.length)q.push(['Atividades',at+'o que você fazia no dia a dia?','Conte suas tarefas do seu jeito.'+same,'job',n])
 })
 return q
}
function answerJob(value){
 const [label,,,kind,n]=current
 if(kind==='places'){
  const names=value.replace(/[\s.]+(?:sim|está certo|certo)[.]?$/i,'').split(/\s*[\n,;]\s*/).map(s=>fala.clean(s)).filter(Boolean)
  if(!/^(sim|certo|está certo|isso)[.!]?$/i.test(value)&&names.join('|')!==told.map(j=>j.name||j.role).join('|')){
   told=names.map(name=>told.find(j=>(j.name||j.role)===name)||blank(name))
   queue=[...perJob(),another()]
  }
  return
 }
 if(kind==='more'){
  if(/^(nao|nenhum|nenhuma|so (?:isso|esse|esses|essa|essas|la)|acabou|terminei|e so)\b/.test(plain(value))){
   if(told.length===1&&$('jobIndex').value!=='all')queue=topics.map(t=>[...t,'detail'])
   return
  }
  const name=value.replace(/^(?:sim|trabalhei sim)[\s,.!]*/i,'')
  if(!name){queue=[['Outro lugar','Qual é o nome do outro lugar?','Diga só o nome. Se não lembrar, toque em Não.','more']];return}
  const before=told.length
  told.push(...(fala.story(name)||fala.employers(name).map(blank)).filter(j=>!told.some(t=>j.name&&plain(t.name)===plain(j.name))))
  verbatim.push('Outro lugar: '+name)
  // Ask only about the new places: what was skipped before stays skipped.
  queue=told.length>before?[...perJob().filter(q=>q[4]>=before),another()]:[another()]
  return
 }
 const job=told[n],s=plain(value).replace(/[.!]+$/,'')
 if(label!=='Período')fixes.push(...fala.repair(value).fixes)
 verbatim.push((job.name||job.role)+' · '+label+': '+value)
 const field={Lugar:'name',Função:'role',Período:'period',Atividades:'tasks'}[label]
 if(n&&/^(foi |era |fazia )?(o |a )?(igual|mesm[ao]|mesma coisa|mesma funcao)( .{0,20})?$/.test(s)){job[field]=told[n-1][field];return}
 if(label==='Lugar')job.name=fala.places('trabalhei '+value)[0]?.name||fala.employers(value)[0]||value
 // "de 2020 a 2021 como caixa": keep the other facts given in the same answer.
 // Two roles in one answer are not tasks: the question about tasks must still be asked.
 const twoRoles=label==='Função'&&/\S\s+(?:e |também )+(?:eu )?(?:também )?(?:era|fui)\b/i.test(value)
 const also=!twoRoles&&/^(Função|Período)$/.test(label)&&fala.story('trabalhei na Empresa '+(label==='Função'?'como ':'')+value.replace(/^(?:eu )?(?:era|fui|trabalhei|como|de(?!\s*\d))\s+(?:como |de (?!\d))?/i,''))
 const more=also&&also.length===1&&!also[0].unknown.length?also[0]:null
 if(more&&label==='Função'&&more.role&&(more.period||more.tasks.length)){
  job.role=more.role;job.period=job.period||more.period
  if(!job.tasks.length)job.tasks=more.tasks
  queue=queue.filter(q=>q[4]!==n||!job[{Função:'role',Período:'period',Atividades:'tasks'}[q[0]]]?.length)
  return
 }
 if(more&&label==='Período'&&more.role&&!job.role)job.role=more.role
 if(label==='Função')job.role=fala.role(value)
 if(label==='Atividades')job.tasks=fala.tasks(value).lines
 if(label==='Período'){
  const all=fala.splitPeriods(value,told.map(j=>j.name))
  if(all.size>1){
   all.forEach((when,k)=>{told[k].period=when})
   queue=queue.filter(q=>!(q[0]==='Período'&&told[q[4]]?.period))
  }else job.period=fala.period(value)
 }
}
let writer,modelReady=false,waiting=false,recording,phase,story,extras,queue,current
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function shutDown(message){
 writer?.terminate()
 writer=null
 modelReady=false
 $('power').textContent='Ativar IA gratuita'
 $('modelStatus').textContent=message
}
function failed(){
 shutDown('IA indisponível. Confira a conexão e a memória gráfica. A entrevista continua com regras locais.')
 if(waiting)preview('')
}
$('power').onclick=async()=>{
 if(writer)return shutDown('IA desligada. Você pode continuar a entrevista com regras locais.')
 if(!navigator.gpu||!await navigator.gpu.requestAdapter().catch(()=>null)){
  shutDown('WebGPU indisponível. A entrevista funciona com regras locais neste aparelho.')
  return
 }
 if(writer)return
 $('power').textContent='Cancelar download'
 $('modelStatus').textContent='Iniciando Qwen…'
 const w=new Worker('./redator.js',{type:'module'})
 writer=w
 w.onerror=()=>{if(writer===w)failed()}
 w.onmessage=({data})=>{
  if(writer!==w)return
  if(data.error)return failed()
  if(data.progress!=null)$('modelStatus').textContent='Preparando Qwen · '+Math.round(data.progress*100)+'%'
  if(data.ready){
   modelReady=true
   $('power').textContent='Desligar IA'
   $('modelStatus').textContent='Qwen ativo. A entrevista usa perguntas guiadas e redação local. Confira a sugestão antes de aceitar.'
  }
  if(waiting&&typeof data.answer==='string')preview(data.answer)
 }
 w.postMessage({init:true})
}
function quiet(){
 window.speechSynthesis?.cancel()
 if(recording){const r=recording;recording=null;r.abort()}
 reply.readOnly=false
 $('dictateLabel').textContent='Toque para falar';$('dictate').classList.remove('on')
}
function resetInterview(){
 jobs=[];jobId=-1;oldDetails=0;details.clear();checklist();$("jobContext").textContent=""
 quiet()
 if(waiting)shutDown('Redação interrompida. Você pode reativar a IA.')
 told=null;fixes=[];studied=null;waiting=false;verbatim=[];story='';extras=[];queue=[];current=null
 reply.value='';$('history').textContent='';$('agree').checked=false
}
function exitTalk(){resetInterview();talk.close()}
$('leave').onclick=exitTalk
talk.oncancel=e=>{e.preventDefault();exitTalk()}
window.addEventListener('pagehide',()=>{if(talk.open)exitTalk()})
function say(){
 quiet()
 if(!window.speechSynthesis)return
 const speech=new SpeechSynthesisUtterance($('promptTitle').textContent+' '+(phase==='review'?[reply.value,...Array.from(document.querySelectorAll('#evidence textarea'),el=>el.getAttribute('aria-label')+': '+el.value),details.size?'Marque as informações que deseja incluir.':''].join('. '):$('instruction').textContent))
 speech.lang='pt-BR'
 speechSynthesis.speak(speech)
}
$('readPrompt').onclick=say
function screen(title,hint,value=''){
 quiet()
 $("jobContext").hidden=i!==3
 if(i===3)$("jobContext").textContent="Trabalho "+(jobId<0?jobs.length+1:jobId+1)+(story?" · "+story.slice(0,64):"")
 const review=phase==='review'
 $('topic').textContent=fields[i][0]+' · '+(modelReady?'Qwen local':'Entrevista guiada')
 $('promptTitle').textContent=title
 $('instruction').textContent=hint
 $('talkStatus').textContent=''
 $('history').replaceChildren(...verbatim.map(line=>{const p=document.createElement('p');p.textContent=line;return p}))
 $('history').scrollTop=1e6
 $('readPrompt').hidden=!window.speechSynthesis||waiting
 $('dictate').hidden=!Speech||review||waiting
 $('submitReply').hidden=reply.hidden=waiting
 $('omit').hidden=phase!=='follow'
 $('omit').textContent=phase==='follow'&&current?.[3]==='more'?'Não':'Pular'
 $('approval').hidden=!review
 $('agree').checked=false
 $('submitReply').textContent=review?'Confirmar e usar':'Responder'
 reply.maxLength=input.maxLength
 reply.rows=review?7:4
 reply.value=value
 talk.scrollTop=0
 $('promptTitle').focus({preventScroll:true})
 if(!waiting&&autoRead.checked)say()
}
$('interview').onclick=()=>{
 stop();closeProposal();resetInterview()
 talk.showModal()
 phase='first'
 let initial=input.value
 if(i===3){
  jobs=splitJobs()
  if($('jobIndex').value==='all'){
   told=fala.incomplete(input.value);jobs=[];story=input.value
   queue=[...perJob(),another()];advance()
   return
  }
  jobId=Number($("jobIndex").value)
  initial=jobId<0?'':readDetails(jobs[jobId])
  oldDetails=details.size
 }
 const fresh=i===3&&jobId<0
 screen(fresh?'Qual foi o último lugar onde você trabalhou?':fields[i][1],fresh?'Diga só o nome do lugar. Pode ser bico, casa de família ou por conta própria. Depois eu pergunto o que você fazia.':['','','Diga o cargo ou a área que procura.','Conte uma experiência por vez, inclusive bicos ou ajuda em casa.','Diga o que estudou. Pode incluir mais de uma formação.','Conte quais tarefas você sabe fazer.','Conte que cursos ou projetos fez.'][i]+' Confira a resposta antes de enviar.',initial)
}
function dictateAnswer(){
 quiet()
 const before=reply.value,max=input.maxLength
 let full=false
 reply.readOnly=true
 $('dictateLabel').textContent='Terminei de falar';$('dictate').classList.add('on')
 $('talkStatus').textContent='Ouvindo… Pode fazer pausas.'
 const r=startDictation({
  onText(text){
   if(recording!==r||full)return
   const next=fitDictation(before,text,' ',max)
   full=next.full
   reply.value=next.text
   if(full)r.stop()
  },
  onEnd(reason,text){
   if(recording&&recording!==r)return
   quiet()
   $('talkStatus').textContent=dictationMessage(full?'limit':reason,text)||'Confira o que ouvi e toque em Responder.'
  }
 })
 recording=r
}
$('dictate').onclick=()=>{
 if(recording)return recording.stop()
 quiet()
 if(!allowed)return $('permission').showModal()
 dictateAnswer()
}
function gaps(){
 const s=plain(story),q=[]
 if(told)return jobId<0?[...jobQuestions(),another()]:jobQuestions().concat(topics.map(t=>[...t,'detail']))
 if(/\b(nao|nunca|jamais|nenhuma)\b/.test(s))return i===3&&!/nunca trabalhei|nao (tenho|tive) experiencia/.test(s)?topics.map(t=>[...t,'detail']):[]
 if(i===3){
  if(/supervisor[a]?\b/.test(s)&&!/supervisor[a]? (?:de |da |do |na |no |em )(?:area de )?[a-z]{3,}/.test(s.replace(/area de\s*$/,'')))
   q.push(['Supervisão','Qual era a área de supervisão?','Diga também onde foi, se quiser.'])
  else if(/\b(de|da|do|com|na|em|como)\s*[.,]?$/i.test(s))
   q.push(['Complemento','A frase ficou incompleta. Como ela termina?','Repita a parte que faltou.'])
  if(!/\b(como|cargo|funcao|ajudante|supervisor[a]?)\b/.test(s))q.push(['Função','Qual era sua função, se havia uma?','Se não tinha um cargo, pode pular.'])
  if(!/\b(na|no|numa?|em|por conta|autonom[ao])\b/.test(s))q.push(['Local','Onde você fazia esse trabalho?','Pode ser por conta própria ou em casa.'])
  if(!/\b(anos?|meses|mes|dias?|semanas?|19\d\d|20\d\d|desde)\b/.test(s))q.push(['Período','Quando foi ou por quanto tempo?','Se foram várias experiências, diga a qual delas se refere.'])
  if(!/\b(fazia|cuidei|vendia|organizava|atendia|preparava|ajudava|responsavel|indexacao|entregava)\b/.test(s))q.push(['Atividades','Que tarefas você realizava no dia a dia?','Cite só atividades que realmente fez.'])
 }
 if(i===3)q.push(...topics.map(t=>[...t,"detail"]))
 if(i===4&&!fala.education(story)&&(studied=fala.studies(story)))return studyQuestions()
 if(i===4){
  if(/\b(supletivo|eja|encceja)\b/.test(s)&&!/\b(medio|fundamental)\b/.test(s))q.push(['Nível','Foi do ensino fundamental ou do ensino médio?','Se não souber, pode pular.','level'])
  if(!/\b(conclui|concluido|completo|cursando|andamento|incompleto|terminei|formad[ao])\b/.test(s))q.push(['Situação','Você terminou os estudos ou ainda está cursando?','Se citou vários cursos, indique a situação de cada um.'])
  if(!/\b(escola|faculdade|universidade|instituto|senai|senac)\b/.test(s))q.push(['Instituição','Onde você estudou?','Se preferir, pule esta pergunta.'])
 }
 if(i===6&&/\btablo\b|\b(de|da|em|e)\s*$/.test(s))q.push(['Cursos','Pode repetir o nome completo dos cursos?','Confira a grafia no texto. Esta resposta substituirá a lista anterior.','replace'])
 if(i===5&&s.split(/\s+/).length<5)q.push(['Exemplo','Como você usa essa habilidade?','Dê um exemplo real ou pule.'])
 return q
}
function advance(){
 quiet()
 current=queue.shift()
 if(current){
  phase='follow'
  screen(current[1],current[2]+(details.has(current[0])?" Revise a resposta anterior. Pular remove este detalhe da nova versão.":""),details.get(current[0])||(current[3]==='places'?told.map(j=>j.name||j.role).join('\n'):''))
  return
 }
 phase='writing'
 // Keep follow-up details separate so the model cannot attach dates to the wrong employer.
 if(!modelReady||told||studied||fala.draft(story,i)||new TextEncoder().encode(story).length>2100)return preview('')
 waiting=true
 screen('Organizando seu relato…','Processamento local. Você pode cancelar sem mudar o currículo.')
 writer.postMessage({section:fields[i][0],text:story})
}
$('omit').onclick=()=>{if(current?.[3]==="detail")details.delete(current[0]);if(current?.[3]==='more')answerJob('não');advance()}
$('agree').onchange=()=>{$('talkStatus').textContent=''}
reply.oninput=()=>{$('agree').checked=false}
$('submitReply').onclick=()=>{
 if(recording){recording.stop();return}
 const value=reply.value.trim()
 if(!value){$('talkStatus').textContent='Fale ou escreva sua resposta.';return}
 if(phase==='review'){
  if(!$('agree').checked){$('talkStatus').textContent='Confira a sugestão e marque a confirmação para usar.';return}
  if(value.length>input.maxLength){$('talkStatus').textContent='Reduza o texto para '+input.maxLength+' caracteres.';return}
  const combined=i===3?combineJob(value):value
  if(combined.length>input.maxLength){$("talkStatus").textContent="O conjunto das experiências passa do limite. Reduza o texto antes de confirmar.";return}
  originals.set(i,input.value||story)
  input.value=combined;checkedText.set(i,combined);update();exitTalk()
  if(i===3)$("jobIndex").value="-1"
  $('status').textContent='Texto confirmado. Confira a seção e continue.'
  return
 }
 if(phase==='first'){
  if(i===3&&/\n\s*\n/.test(value)){$("talkStatus").textContent='Registre um trabalho por vez. Para outro trabalho, confirme o primeiro e adicione uma nova experiência.';return}
  verbatim.push(value);story=value
  if(i===3){
   const known=jobId<0?null:fala.parse(value)
   told=known?[known]:jobId<0?fala.story(value):null
   // A short answer that is not a task is the name of the place.
   if(!told&&jobId<0&&!/\b(nunca|nao)\b/.test(plain(value))&&value.split(/\s+/).length<=14){
    const work=fala.tasks(value)
    if(fala.branded(value)||work.unknown.length===work.lines.length&&!/\b(cuid|ajud|fazia|faco|fiz|vend|limp|lav)/.test(plain(value)))told=fala.employers(value).map(blank)
    if(told&&!told.length)told=null
   }
  }
  queue=gaps()
 }
 else if(current[3]==='places')answerJob(value)
 else if(current[3]==='detail'){
  const key=current[0],s=plain(value).replace(/[.!?]+$/,'')
  if(/^(sim|talvez|acho que sim|nao tenho certeza)$/.test(s)){
   $('talkStatus').textContent='Descreva o que você fez ou toque em Pular.'
   return
  }
  if(!/^(pular|pule|nao|nao sei|nao lembro|nao se aplica|nenhum|nenhuma|nada|prefiro nao responder|nao participei|nao usei|nao tive|nao fiz)( |$)/.test(s)){
   verbatim.push(key+': '+value)
   details.set(key,value.replace(/\s+/g,' '))
  }else details.delete(key)
 }
 else if(current[3]==='more')answerJob(value)
 else if(!/^(pular|pule|nao sei|nao lembro|nao|sim|prefiro nao responder)[.!]?$/i.test(plain(value))||current[0]==='Situação'&&/^(sim|nao)[.!]?$/i.test(plain(value))){
  verbatim.push(current[0]+': '+value)
  if(current[3]==='job'){verbatim.pop();answerJob(value)}
  else if(current[3]==='study'){verbatim.pop();answerStudy(value)}
  else if(current[3]==='replace')story=value
  else if(current[3]==='level'){const level=plain(value).match(/medio|fundamental/);if(level)story+=' do ensino '+level[0].replace('medio','médio')}
  else if(current[0]==='Situação'&&fala.education(story)&&fala.status(value))story+=' '+{concluído:'terminei',incompleto:'incompleto','em andamento':'cursando'}[fala.status(value)]
  else extras.push(detail(current[0],value))
 }
 advance()
}
// A conservative vocabulary check, not a proof of factual equivalence.
function supported(source,draft){
 const tokens=s=>plain(s).match(/[a-z]+|\d+/g)||[]
 if(!draft.trim()||/revisar|[?]|https?:|\b(eu|meu|minha)\b/i.test(draft))return false
 const a=tokens(source),b=tokens(draft)
 if(/\b(nao|nunca|sem|nem|talvez|apenas|eventual|informal|temporario|temporaria|bico|bicos|pontual|voluntario|voluntaria|ajudante)\b/.test(plain(source)))return false
 if(a.filter(x=>/^\d/.test(x)).join()!==b.filter(x=>/^\d/.test(x)).join())return false
 const skip=new Set('a o as os de em da das dos do e para por no nos na nas ao aos como com um uma atuacao experiencia trabalho atividades atividade eu ja tambem trabalhava trabalhei atuei fazia fiz faco tenho sou sei'.split(' '))
 const variants=[
 ['cliente','clientes'],['pedido','pedidos'],['prateleira','prateleiras'],['atendia','atendendo','atender','atendimento','atendi'],['organizava','organizacao','organizei','organizo','organizar'],
 ['recebia','recebimento','receber','recebi'],['telefone','telefonico','telefonica'],
 ['vendia','venda','vendas','vendi'],['entregava','entrega','entregas'],['preparava','preparo','preparacao'],
 ['cuidava','cuidados','cuidado'],['ajudava','ajudei','ajuda','apoio','auxilio'],['limpava','limpeza'],
 ['supervisora','supervisor','supervisao'],['avaliador','avaliadora','avaliacao'],['indexava','indexacao'],
 ['editava','edicao'],['criava','criacao'],['operava','operacao'],['auxiliava','apoio','auxilio']
 ]
 const key=w=>variants.find(g=>g.includes(w))?.[0]||w
 const facts=words=>words.filter(w=>!skip.has(w)).map(key)
 const before=facts(a),after=facts(b)
 return before.length>0&&before.every(x=>after.includes(x))&&after.every(x=>before.includes(x))
}
function refine(sentence){
 const match=sentence.match(/^(?:eu )?(?:já )?(?:trabalhava|trabalhei|atuei) ((?:na|no|em) .+?) como (.+?)(?: e |, )(.+)$/i)
 if(!match)return null
 const tasks=professional(match[3])
 if(!tasks)return null
 return 'Atuação como '+match[2]+' '+match[1]+'\n'+tasks
}
function detail(label,value){
 if(label==='Atividades')return fala.tasks(value).lines.join('\n')
 if(label==='Função')return 'Função: '+fala.role(value)
 if(label==='Período')return 'Período: '+fala.period(value)
 if(label==='Situação')return 'Situação: '+(fala.status(value)||value)
 if(label==='Instituição')value=value.replace(/^(?:eu )?estudei (?:na |no |em )/i,'')
 return label+': '+value
}
function preview(generated){
 waiting=false;phase='review'
 const sensitive=/\b(nao|nem|nunca|so|apenas|nada|ainda|sem|ajudava|ajudei|auxiliava|cursando|incompleto|pretendo|quero|gostaria|talvez|quase|as vezes|aprendendo|desisti|parei|tranquei|interrompi)\b/.test(plain(story))
 const neat=told?{draft:fala.compose(told),warnings:told.some(j=>j.unknown?.length)?['Confira os trechos que mantive como você falou.']:[]}:studied?{draft:fala.composeStudies(studied),warnings:studied.extra.length?['Confira os trechos que mantive como você falou.']:[]}:i>=3?fala.draft(story,i):null
 const base=neat||(i>=3&&!sensitive?reviewSpeech(story,i):null)
 const safe=!sensitive&&generated&&supported(story,generated)&&!base?.warnings?.length
 const target=i===2&&fala.goal(story)
 const draft=safe?generated.trim():target||neat?.draft||(!sensitive&&i===3&&refine(story))||base?.draft||story
 let note=safe?'Sugestão do Qwen. Confira se nenhum fato foi alterado.':generated?'A IA pode ter alterado detalhes. Usei a revisão por regras ou mantive sua fala.':'Revisão por regras locais. Confira os dados.'
 if(oldDetails)note+=" Esta edição substituirá os detalhes anteriores. Marque novamente tudo o que deseja manter."
 if(base?.warnings?.length)note+=' '+base.warnings.join(' ')
 if(fixes.length)note+=' '+fala.heard(fixes)+' Confira.'
 checklist()
 screen('Confira antes de incluir',note,[draft,...extras].join('\n'))
}

Object.assign(window,{dictateAnswer,resetInterview,refreshJobs})
})()







