(()=>{
'use strict'
const talk=$('talk'),reply=$('reply')
let verbatim=[]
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
 $('dictate').textContent='Falar resposta'
}
function resetInterview(){
 quiet()
 if(waiting)shutDown('Redação interrompida. Você pode reativar a IA.')
 waiting=false;verbatim=[];story='';extras=[];queue=[];current=null
 reply.value='';$('history').textContent='';$('agree').checked=false
}
function exitTalk(){resetInterview();talk.close()}
$('leave').onclick=exitTalk
talk.oncancel=e=>{e.preventDefault();exitTalk()}
window.addEventListener('pagehide',()=>{if(talk.open)exitTalk()})
function say(){
 quiet()
 if(!window.speechSynthesis)return
 const speech=new SpeechSynthesisUtterance($('promptTitle').textContent+' '+(phase==='review'?reply.value:$('instruction').textContent))
 speech.lang='pt-BR'
 speechSynthesis.speak(speech)
}
$('readPrompt').onclick=say
function screen(title,hint,value=''){
 quiet()
 const review=phase==='review'
 $('topic').textContent=fields[i][0]+' · '+(modelReady?'Qwen local':'Entrevista guiada')
 $('promptTitle').textContent=title
 $('instruction').textContent=hint
 $('talkStatus').textContent=''
 $('history').textContent=verbatim.join('\n')
 $('readPrompt').hidden=!window.speechSynthesis||waiting
 $('dictate').hidden=!Speech||review||waiting
 $('submitReply').hidden=reply.hidden=waiting
 $('omit').hidden=phase!=='follow'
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
 screen(fields[i][1],['','','Diga o cargo ou a área que procura.','Conte uma experiência por vez, inclusive bicos ou ajuda em casa.','Diga o que estudou. Pode incluir mais de uma formação.','Conte quais tarefas você sabe fazer.','Conte que cursos ou projetos fez.'][i]+' Confira a resposta antes de enviar.'+(modelReady?'':' Sem o Qwen ativo, vou usar regras locais.'),input.value)
}
function dictateAnswer(){
 quiet()
 const r=new Speech()
 recording=r;r.lang='pt-BR';r.interimResults=false;r.continuous=false
 reply.readOnly=true
 $('dictate').textContent='Parar de ouvir'
 $('talkStatus').textContent='Ouvindo…'
 const fail=()=>{
  if(recording!==r)return
  quiet();$('talkStatus').textContent='Não registrei uma fala. Tente de novo ou use o teclado.'
 }
 r.onerror=r.onend=fail
 r.onresult=e=>{
  if(recording!==r)return
  const value=[reply.value.trim(),e.results[e.resultIndex][0].transcript.trim()].filter(Boolean).join(' ')
  quiet()
  if(value.length>input.maxLength){$('talkStatus').textContent='A resposta ficou longa. Tente uma frase menor.';return}
  reply.value=value
  $('talkStatus').textContent='Confira o que ouvi e toque em Responder.'
 }
 try{r.start()}catch{fail()}
}
$('dictate').onclick=()=>{
 if(recording)return recording.stop()
 quiet()
 if(!allowed)return $('permission').showModal()
 dictateAnswer()
}
function gaps(){
 const s=plain(story),q=[]
 if(/\b(nao|nunca|jamais|nenhuma)\b/.test(s))return []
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
 if(i===4){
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
  screen(current[1],current[2])
  return
 }
 phase='writing'
 // Keep follow-up details separate so the model cannot attach dates to the wrong employer.
 if(!modelReady||new TextEncoder().encode(story).length>2100)return preview('')
 waiting=true
 screen('Organizando seu relato…','Processamento local. Você pode cancelar sem mudar o currículo.')
 writer.postMessage({section:fields[i][0],text:story})
}
$('omit').onclick=advance
$('agree').onchange=()=>{$('talkStatus').textContent=''}
reply.oninput=()=>{$('agree').checked=false}
$('submitReply').onclick=()=>{
 if(recording){recording.stop();return}
 const value=reply.value.trim()
 if(!value){$('talkStatus').textContent='Fale ou escreva sua resposta.';return}
 if(phase==='review'){
  if(!$('agree').checked){$('talkStatus').textContent='Confira a sugestão e marque a confirmação para usar.';return}
  if(value.length>input.maxLength){$('talkStatus').textContent='Reduza o texto para '+input.maxLength+' caracteres.';return}
  originals.set(i,input.value||story)
  input.value=value;checkedText.set(i,value);update();exitTalk()
  $('status').textContent='Texto confirmado. Confira a seção e continue.'
  return
 }
 if(phase==='first'){verbatim.push(value);story=value;queue=gaps()}
 else if(!/^(pular|pule|nao sei|nao lembro|nao|sim|prefiro nao responder)[.!]?$/i.test(plain(value))){
  verbatim.push(current[0]+': '+value)
  if(current[3]==='replace')story=value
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
 const activity=label==='Atividades'&&professional(value)
 if(activity)return activity
 if(label==='Período')value=value.replace(/^(?:eu )?(?:trabalhei |fiquei )?(?:por |durante )/i,'')
 if(label==='Função')value=value.replace(/^(?:eu )?(?:(?:trabalhava|trabalhei|atuava) como |era )/i,'')
 if(label==='Instituição')value=value.replace(/^(?:eu )?estudei (?:na |no |em )/i,'')
 return label+': '+value
}
function preview(generated){
 waiting=false;phase='review'
 const sensitive=/\b(nao|nem|nunca|so|apenas|nada|ainda|sem|ajudava|ajudei|auxiliava|cursando|incompleto|pretendo|quero|gostaria|talvez|quase|as vezes|aprendendo|desisti|parei|tranquei|interrompi)\b/.test(plain(story))
 const base=i>=3&&!sensitive?reviewSpeech(story,i):null
 const safe=!sensitive&&generated&&supported(story,generated)&&!base?.warnings?.length
 const target=i===2&&story.replace(/^(?:eu )?(?:quero|gostaria de|pretendo) (?:trabalhar|atuar) como (.+)$/i,(_,role)=>role[0].toUpperCase()+role.slice(1))
 const draft=safe?generated.trim():target||(!sensitive&&i===3&&refine(story))||base?.draft||story
 let note=safe?'Sugestão do Qwen. Confira se nenhum fato foi alterado.':generated?'A IA pode ter alterado detalhes. Usei a revisão por regras ou mantive sua fala.':'Revisão por regras locais. Confira os dados.'
 if(base?.warnings?.length)note+=' '+base.warnings.join(' ')
 screen('Confira antes de incluir',note,[draft,...extras].join('\n'))
}

Object.assign(window,{dictateAnswer,resetInterview})
})()




