'use strict'
// Only replace complete recognized clauses. Preserve qualifiers and unknown wording.
function professional(text,skills=false){
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim()
 const rules=[
  [/^atend(?:ia|i|o|er) (?:os |as |o )?(?:clientes|pessoas|publico)$/,'Atendimento ao público'],
  [/^atend(?:ia|i|o|er) (?:os )?clientes por telefone$/,'Atendimento telefônico a clientes'],
  [/^(?:arrumava|arrumei|arrumo|arrumar|organizava|organizei|organizo|organizar) (?:as )?prateleiras$/,'Organização de prateleiras'],
  [/^(?:repunha|repus|reponho|repor) (?:as |os )?(?:mercadorias|produtos)(?: nas prateleiras)?$/,'Reposição de mercadorias'],
  [/^(?:mexia no|trabalhava no|operava o|operei o|opero o|operar o) caixa$/,'Operação de caixa'],
  [/^(?:ajudava|ajudei|ajudo|ajudar) (?:na limpeza|a limpar)$/,'Apoio na limpeza'],
  [/^(?:ajudava|ajudei|ajudo|ajudar) no caixa$/,'Apoio no caixa'],
  [/^(?:fazia|fiz|faco|fazer) (?:a )?limpeza$/,'Limpeza'],
  [/^(?:organizava|organizei|organizo|organizar) (?:o )?estoque$/,'Organização de estoque'],
  [/^(?:cuidava|cuidei|cuido|cuidar) de criancas$/,'Cuidado de crianças'],
  [/^(?:preparava|preparei|preparo|preparar) (?:as )?refeicoes$/,'Preparo de refeições'],
  [/^(?:fazia|fiz|faco|fazer) entregas$/,'Realização de entregas'],
  [/^(?:anotava|anotei|anoto|anotar) (?:os )?pedidos$/,'Registro de pedidos'],
  [/^(?:lavava|lavei|lavo|lavar) (?:a )?louca$/,'Lavagem de louça'],
  [/^(?:atendia|atendi|atendo|atender) (?:o )?telefone$/,'Atendimento telefônico']
 ]
 const norm=clean(text)
 // Do not promote the second task in “ajudava a lavar e passar” to solo work.
 if(/\b(?:ajudava|ajudei|ajudo|auxiliava|auxiliei|auxilio) a [^\n]+(?: e |[,;] *)(?:[a-z]+[aei]r )/.test(norm))return null
 if(vocabulary.map.has(norm.replace(/^eu /,"").replace(/\.$/,"")))return "• "+vocabulary.map.get(norm.replace(/^eu /,"").replace(/\.$/,""))
 if(/[?!“”"]|\b(nao|nunca|nem|jamais|sem|so|apenas|menos|queria|gostaria|quero|aprendendo|aprendi|talvez|se|mas|vezes|raramente|preciso|ainda|exceto|ele|ela|eles|elas|gente|meu|minha|quem|disse|dizia|exemplo|sonho|pretendo|posso|acho)\b/.test(norm))return null
 let changed=false
 const lines=[]
 for(const line of text.trim().split(/\n+/)){
  const parts=vocabulary.lookup(clean(line).replace(/^eu /,"").replace(/\.$/,""))?[line.replace(/\.$/,"")]:line.replace(/\.$/,'').split(/\s*[,;]\s*|\s+e\s+|\.\s+/i)
  const converted=[]
  for(const part of parts){
   let key=clean(part).replace(/^eu /,'')
   if(skills)key=key.replace(/^sei /,'')
   const entry=vocabulary.lookup(key)
   const match=rules.find(([re])=>re.test(key))
   if(entry)converted.push('• '+entry)
   else if(match)converted.push('• '+match[1])
   else if(!skills&&/^(trabalhei|trabalhava|trabalho) (numa?|em uma?|na|no|num|em) (padaria|loja|mercado|supermercado|restaurante|farmacia|lanchonete|salao|escola|fabrica)( (por|durante|ha) [a-z0-9]+ (anos?|meses|mes))?$/.test(key)){
    const s=part.trim().replace(/^eu\s+/i,'')
    converted.push(s[0].toUpperCase()+s.slice(1)+'.')
   }else{converted.length=0;break}
  }
  if(converted.some(s=>s.startsWith('• '))){
   changed=true
   lines.push(...converted)
  }else lines.push(line)
 }
 return changed?lines.join('\n'):null
}

// Prepare an editable draft. Flag uncertain fragments rather than guessing missing facts.
function reviewSpeech(raw,field){
 const text=raw.trim()
 if(text.startsWith("•")&&!/\n(?:eu |já )/i.test(text))return null
 if(field===3&&fala.structured(text))return null
 const neat=fala.draft(text,field)
 if(neat)return neat
 const warnings=[],items=[]
 const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const push=s=>{if(s&&!items.includes(s))items.push(s)}
 const flag=s=>warnings.push(s)
 const spoken=/\b(eu|trabalhei|trabalhava|fiz|tenho|cursando|atuei|sou|quero)\b|\bjá\s|\b(de|da|do|em|com|para|e)\s*$/i.test(text)
 if(!text)return null
 if(field===3||field===5){
  const simple=professional(text,field===5)
  if(simple&&!simple.includes('• •')&&!simple.split('\n').some(x=>/^eu /i.test(x)))return {draft:simple,warnings,auto:spoken}
 }
 if(/[?“”"]|\b(nao|nunca|nem|jamais|apenas|pretendo|gostaria|talvez|queria|desisti|tranquei|incompleto|incompleta|interrompi|ainda|falta|quase|sem|mas|ela|ele)\b/.test(norm(text))){
  return null
 }
 const tidy=s=>s.replace(/^(?:eu\s+)?(?:já\s+)?/i,'').replace(/\s+/g,' ').trim()
 const incomplete=s=>/\b(?:de|da|do|dos|das|em|com|para|e|na|no|como)$/i.test(s)
 if(field===4){
  const degree='(?:doutorado|mestrado|mba|especialização|pós[- ]graduação|graduação|bacharelado|licenciatura|ensino médio|ensino fundamental|curso técnico)'
  const source=tidy(text).replace(/^(?:tenho|concluí|fiz)\s+/i,'')
  const parts=source.split(new RegExp('(?:[,;.]?\\s+(?:e\\s+)?)(?='+degree+'(?:\\s|$))','i'))
  for(let part of parts){
   part=part.replace(/[,;.]$/,'')
   if(!new RegExp('^'+degree+'(?:\\s|$)','i').test(part)||incomplete(part)){
    flag('Confira a formação e indique se foi concluída ou está em andamento.')
    return {draft:text,warnings,auto:spoken}
   }
   push(cap(part).replace(/^mba\b/i,'MBA').replace(/^(.*? em )(.+)$/i,(_,a,b)=>a+b.split(' ').map((w,j)=>j&&/^(de|do|da|dos|das|e|em|para)$/i.test(w)?w:cap(w)).join(' ')))
  }
 }else if(field===6){
  if(!/\bfiz\s+(?:um\s+)?cursos?\b/i.test(text))return spoken?{draft:text,warnings:['Revise o nome dos cursos e projetos.'],auto:true}:null
  const parts=text.replace(/(?:eu\s+)?(?:já\s+)?fiz\s+(?:um\s+)?cursos?\s+(?:(?:de|em)\s+)*/gi,'\n').split(/[\n;,]+/)
  for(let part of parts){
   part=part.trim().replace(/[.]$/,'')
   if(!part)continue
   if(incomplete(part)){flag('A fala termina em “'+part.split(' ').pop()+'”. Faltou algum curso?');part=part.replace(/\s+\S+$/,'')}
   for(const course of part.split(/\s+(?:e |de )(?=(?:r|python|excel|sql|power bi|java|tableau|javascript|word|html|css)(?:\s|$))/i)){
    if(/^tabl[oô]$/i.test(course)){flag('Ouvi “'+course+'”. Se era Tableau, acrescente o nome correto.');continue}
    if(course)push(cap(course))
   }
  }
 }else if(field===3||field===5){
  const parts=text.replace(/\beu\s+(?=já\s+(?:trabalhei|atuei))/gi,"").replace(/\s+(?=já\s+(?:trabalhei|atuei)\b)/gi,'\n').split(/\n+|\.\s+/)
  for(const rawPart of parts){
   const s=tidy(rawPart).replace(/[.,;]$/,'')
   if(!s)continue
   const known=professional(s,field===5)
   if(known){push(known.replace(/^• /,''));continue}
   const job=s.replace(/^(?:trabalhei|atuei|trabalhava)\s+(?:também\s+)?/i,'')
   if(job===s){push(rawPart.trim());if(spoken)flag('Confira o trecho “'+s.slice(0,65)+'”.');continue}
   const location=job.match(/^(na|no|em) (.+?) como (.+)$/i)
   if(location&&!/vários lugares/i.test(job)&&!incomplete(job)){
    push('Atuação como '+location[3]+' '+location[1]+' '+location[2]);continue
   }
   const roles=job.replace(/^em (?:vários|diversos) lugares /i,'').split(/ (?:e )?(?=como (?!por exemplo))/i)
   for(const role of roles){
    if(incomplete(role)){flag('Complete o trecho “'+role+'” antes de incluí-lo.');continue}
    if(/^como /i.test(role))push('Atuação '+role)
    else if(/^com /i.test(role))push(cap(role.slice(4).replace(/\s+como por exemplo\s+/i,', incluindo ').replace(/\s+e também\s+/gi,' e ').replace(/\s+e coisas desse tipo$/i,'')))
    else if(/^(na|no|em) /i.test(role)&&!/vários lugares/i.test(role))push('Experiência '+role)
    else {push(rawPart.trim());flag('Confira a descrição desta experiência.')}
   }
  }
 }else return null
 const filtered=items.filter(s=>!/^Experiência (na|no|em) /.test(s)||!items.some(other=>other.startsWith("Atuação como ")&&norm(other).endsWith(" "+norm(s.replace(/^Experiência /,'')))))
 const draft=filtered.length?filtered.map(s=>'• '+s.replace(/^• /,'')).join('\n'):text
 if(!warnings.length&&draft===text)return null
 return {draft,warnings,auto:spoken||warnings.length>0||field===4&&items.length>1}
}


