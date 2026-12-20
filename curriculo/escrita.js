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
