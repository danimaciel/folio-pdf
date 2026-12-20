'use strict'
// Each question is paired with exactly one statement the person can approve.
const areas=[
 ['Cuidados com familiares e idosos',
 ['Você preparava refeições?','Preparo de refeições'],
 ['Acompanhava a pessoa em consultas?','Acompanhamento em consultas'],
 ['Organizava os horários dos medicamentos?','Organização de horários de medicamentos'],
 ['Ajudava na higiene pessoal?','Apoio na higiene pessoal'],
 ['Fazia compras para a pessoa?','Compras para outra pessoa']],
 ['Crianças e educação',
 ['Você cuidava de crianças?','Cuidado de crianças'],
 ['Ajudava nas tarefas da escola?','Apoio nas tarefas escolares'],
 ['Organizava brincadeiras?','Organização de brincadeiras'],
 ['Levava crianças à escola?','Acompanhamento de crianças até a escola']],
 ['Casa, faxina e organização',
 ['Você fazia faxina em casas?','Limpeza de residências'],
 ['Lavava roupas?','Lavagem de roupas'],
 ['Passava roupas?','Passadoria de roupas'],
 ['Organizava armários?','Organização de armários']],
 ['Cozinha e venda de alimentos',
 ['Você preparava marmitas?','Preparo de marmitas'],
 ['Fazia doces?','Preparo de doces'],
 ['Anotava encomendas?','Registro de encomendas'],
 ['Embalava alimentos?','Embalagem de alimentos'],
 ['Vendia alimentos?','Venda de alimentos']],
 ['Vendas, feira e atendimento',
 ['Você atendia clientes?','Atendimento a clientes'],
 ['Respondia a clientes pelo WhatsApp?','Atendimento a clientes pelo WhatsApp'],
 ['Organizava mercadorias?','Organização de mercadorias'],
 ['Conferia pedidos?','Conferência de pedidos'],
 ['Calculava o troco?','Cálculo de troco']],
 ['Obras, reparos e mudanças',
 ['Você ajudava o pedreiro?','Apoio ao pedreiro'],
 ['Carregava materiais de construção?','Carregamento de materiais de construção'],
 ['Pintava paredes?','Pintura de paredes'],
 ['Montava móveis?','Montagem de móveis'],
 ['Ajudava em mudanças?','Apoio em mudanças']],
 ['Entregas e transporte',
 ['Você separava encomendas?','Separação de encomendas'],
 ['Planejava rotas de entrega?','Planejamento de rotas de entrega'],
 ['Fazia entregas?','Realização de entregas'],
 ['Ajudava a descarregar mercadorias?','Apoio na descarga de mercadorias']],
 ['Roça, jardinagem e animais',
 ['Você plantava hortaliças?','Plantio de hortaliças'],
 ['Ajudava na colheita?','Apoio na colheita'],
 ['Capinava terrenos?','Capina de terrenos'],
 ['Cuidava de jardins?','Cuidados com jardins'],
 ['Alimentava animais?','Alimentação de animais']],
 ['Beleza, costura e artesanato',
 ['Você fazia tranças?','Produção de tranças'],
 ['Cuidava das unhas de outras pessoas?','Cuidados com unhas de outras pessoas'],
 ['Fazia ajustes em roupas?','Ajustes em roupas'],
 ['Produzia peças de artesanato?','Produção de artesanato']],
 ['Escola, projetos e voluntariado',
 ['Você organizava atividades em grupo?','Organização de atividades em grupo'],
 ['Ajudava na organização de eventos?','Apoio na organização de eventos'],
 ['Separava doações?','Separação de doações'],
 ['Preparava apresentações?','Preparo de apresentações']],
 ['Computador, celular e escritório',
 ['Você digitava documentos?','Digitação de documentos'],
 ['Preenchia planilhas?','Preenchimento de planilhas'],
 ['Agendava horários?','Agendamento de horários'],
 ['Editava vídeos?','Edição de vídeos'],
 ['Criava publicações para redes sociais?','Criação de publicações para redes sociais']]
]
const quiz=$('quiz')
let tasks=[],responses=[],position=-1,listener
function silence(){
 window.speechSynthesis?.cancel()
 if(listener){const r=listener;listener=null;r.abort()}
 $('voice').textContent='Falar resposta'
}
function drawQuestion(){
 silence()
 const area=position<0, review=position===tasks.length
 const box=$('choices')
 box.replaceChildren()
 $('feedback').textContent=''
 $('respond').hidden=area||review
 $('voice').hidden=!Speech
 $('hear').hidden=!window.speechSynthesis
 $('prev').hidden=area
 $('finish').hidden=!review
 $('qs').textContent=area?'Descubra suas habilidades':review?'Revisão':(position+1)+' de '+tasks.length
 if(area){
  $('qt').textContent='O que já fez no dia a dia?'
  $('guide').textContent='Escolha uma área. Vale o que você fez em casa, em bicos ou sem receber. Pode voltar para explorar outras áreas.'
  for(const [title,...items] of areas){
   const b=document.createElement('button')
   b.textContent=title
   b.onclick=()=>{tasks=items;responses=[];position=0;drawQuestion()}
   box.append(b)
  }
 }else if(review){
  $('qt').textContent='O que deseja incluir?'
  $('guide').textContent='Marque apenas as atividades que você confirma. Elas entram em Habilidades, sem indicar emprego ou formação.'
  $('finish').disabled=true
  tasks.forEach(([,skill],j)=>{
   if(responses[j]!=='Sim')return
   const label=document.createElement('label'),check=document.createElement('input')
   check.type='checkbox';check.value=skill
   check.onchange=()=>{$('finish').disabled=!box.querySelector(':checked')}
   label.append(check,skill);box.append(label)
  })
  if(!box.children.length)$('guide').textContent='Nenhum sim registrado. Nada foi adicionado. Volte para revisar ou saia para preencher à mão.'
 }else{
  $('qt').textContent=tasks[position][0]
  $('guide').textContent=Speech?'Diga “sim”, “não” ou “pular”, ou toque em uma opção.':'Toque em uma opção. A voz não está disponível neste navegador.'
  if(responses[position])$('feedback').textContent='Resposta anterior: '+responses[position]
 }
 quiz.scrollTop=0
 $('qt').focus({preventScroll:true})
}
function reply(value){
 responses[position]=value
 position++
 drawQuestion()
 $('feedback').textContent='Resposta registrada: '+value+'.'
}
$('discover').onclick=()=>{stop();closeProposal();position=-1;quiz.showModal();drawQuestion()}
$('exitQuiz').onclick=()=>quiz.close()
quiz.onclose=()=>{if(quiz.open)return;silence();tasks=[];responses=[];$('choices').replaceChildren()}
window.addEventListener('pagehide',silence)
$('prev').onclick=()=>{position--;drawQuestion()}
$('yes').onclick=()=>reply('Sim')
$('no').onclick=()=>reply('Não')
$('skip').onclick=()=>reply('Pular')
$('hear').onclick=()=>{
 silence()
 const phrase=[$('qt').textContent,$('guide').textContent,...Array.from($('choices').children,x=>x.textContent)].join('. ')
 const msg=new SpeechSynthesisUtterance(phrase)
 msg.lang='pt-BR';speechSynthesis.speak(msg)
}
$('voice').onclick=()=>{
 if(listener)return listener.stop()
 if(!allowed)return $('permission').showModal()
 startQuizVoice()
}
function startQuizVoice(){
 silence()
 const r=new Speech()
 listener=r;r.lang='pt-BR';r.continuous=false;r.interimResults=false
 $('voice').textContent='Parar de ouvir'
 $('feedback').textContent='Ouvindo…'
 const fail=()=>{
  if(listener!==r)return
  silence()
  $('feedback').textContent='Não registrei resposta. Tente de novo ou toque em uma opção.'
 }
 r.onerror=r.onend=fail
 r.onresult=e=>{
  if(listener!==r)return
  const heard=e.results[e.resultIndex][0].transcript.trim().toLowerCase().replace(/[.!]$/,'')
  silence()
  if(heard==='sim')reply('Sim')
  else if(['não','nao'].includes(heard))reply('Não')
  else if(heard==='pular')reply('Pular')
  else $('feedback').textContent='Não registrei resposta. Diga apenas “sim”, “não” ou “pular”.'
 }
 try{r.start()}catch{fail()}
}
$('finish').onclick=()=>{
 const lines=input.value.split('\n').map(s=>s.replace(/^\s*•\s*/,'').trim().toLowerCase())
 const selected=Array.from($('choices').querySelectorAll(':checked'),el=>el.value)
 const added=selected.filter(s=>!lines.includes(s.toLowerCase()))
 const result=[input.value,...added.map(s=>'• '+s)].filter(Boolean).join('\n')
 if(result.length>input.maxLength){$('feedback').textContent='O texto ultrapassa o limite. Marque menos itens.';return}
 input.value=result
 update();quiz.close()
 $('status').textContent=added.length?'Habilidades incluídas: '+added.length+'. Confira o texto abaixo do microfone.':'Essas habilidades já estão na lista.'
}

