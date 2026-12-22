'use strict'
// Long dictation. The browser may end a session at every pause, so keep listening
// until the person says they are done. Returns stop() to finish and abort() to cancel.
function startDictation({onText,onEnd}){
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
 // Chrome on Android repeats earlier phrases in continuous mode. Restart sessions there instead.
 const continuous=!/android/i.test(navigator.userAgent)
 const SILENCE=60000
 let done=false,finishing=false,saved='',live='',session=null,timer,closing,failures=0,lastSpeech=Date.now()
 const join=(...parts)=>parts.map(s=>s.trim()).filter(Boolean).join(' ')
 function close(reason){
  if(done)return
  done=true
  clearTimeout(timer);clearTimeout(closing);clearInterval(watch)
  document.removeEventListener('visibilitychange',hidden)
  const r=session
  session=null
  try{r?.abort()}catch{}
  if(reason!=='abort')onEnd(reason,join(saved,live))
 }
 function finish(){
  if(done||finishing)return
  finishing=true
  clearTimeout(timer)
  if(!session)return close('done')
  // Give the browser time to deliver the last words.
  closing=setTimeout(()=>close('done'),2000)
  try{session.stop()}catch{close('done')}
 }
 function open(){
  if(done)return
  const r=new Recognition(),started=Date.now()
  let heard=false,fatal=''
  session=r
  r.lang='pt-BR';r.interimResults=true;r.continuous=continuous
  r.onresult=e=>{
   if(done||session!==r)return
   heard=true;failures=0;lastSpeech=Date.now()
   live=join(...Array.from(e.results,x=>x[0].transcript))
   onText(join(saved,live))
  }
  r.onerror=e=>{
   if(['not-allowed','service-not-allowed','audio-capture','language-not-supported','network'].includes(e.error))fatal=e.error
  }
  r.onend=()=>{
   if(done||session!==r)return
   session=null
   // Some browsers end without marking the last words as final. Keep them.
   saved=join(saved,live);live=''
   if(finishing)return close('done')
   if(fatal)return close(fatal)
   if(!heard&&Date.now()-started<700&&++failures>=4)return close('unavailable')
   timer=setTimeout(open,200)
  }
  try{r.start()}catch{setTimeout(()=>close('unavailable'))}
 }
 // Do not leave the microphone on when the person walks away or changes apps.
 const watch=setInterval(()=>{if(!finishing&&Date.now()-lastSpeech>SILENCE)close('silence')},1000)
 const hidden=()=>{if(document.hidden)close('hidden')}
 document.addEventListener('visibilitychange',hidden)
 open()
 return {stop:finish,abort:()=>close('abort')}
}
function dictationMessage(reason,text){
 if(['not-allowed','service-not-allowed'].includes(reason))return 'O microfone está bloqueado. Libere nas permissões do navegador ou use o ditado do teclado.'
 if(reason==='audio-capture')return 'Não encontrei um microfone neste aparelho. Escreva sua resposta.'
 if(reason==='network')return 'A conexão falhou.'+(text?' Guardei o que ouvi até aqui.':'')+' Tente de novo ou escreva sua resposta.'
 if(['unavailable','language-not-supported'].includes(reason))return 'A voz não funcionou neste navegador.'+(text?' Guardei o que ouvi até aqui.':'')+' Use o ditado do teclado ou escreva.'
 if(!text)return 'Não ouvi uma resposta. Tente de novo.'
 if(reason==='limit')return 'O texto chegou ao limite deste campo. Confira o final.'
 if(reason==='silence')return 'Parei de ouvir após um minuto de silêncio. Confira o texto ou continue falando.'
 if(reason==='hidden')return 'Parei de ouvir quando você saiu da tela. Confira o texto ou continue falando.'
 return ''
}
// Attach dictated text to what was already written, without passing the field limit.
function fitDictation(before,spoken,separator,max){
 const text=[before.trim(),spoken].filter(Boolean).join(separator)
 if(text.length<=max)return {text,full:false}
 const cut=text.slice(0,max),space=cut.lastIndexOf(' ')
 return {text:space>before.trim().length?cut.slice(0,space):cut,full:true}
}
