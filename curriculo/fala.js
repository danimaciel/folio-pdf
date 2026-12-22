'use strict'
// Turn unpunctuated speech into short resume lines. Rules only, no AI.
// Anything not understood is kept as spoken: never drop or invent facts.
const fala=(()=>{
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
 const words=s=>s.trim().split(/\s+/).filter(Boolean)
 // Remove hesitations and stuttered words ("na na", "de de").
 function clean(text){
  let s=text.replace(/(^|[\s,])(?:né|ah+|hum+|ahn+|hã+|tipo assim|sabe)(?=[\s,.!?]|$)/gi,'$1').replace(/\s+([,.;])/g,'$1').replace(/,(?:\s*,)+/g,',').replace(/\s+/g,' ').trim()
  s=s.replace(/\s+(?:e\s+)?(?:eu\s+)?sa[ií](?:\s+de\s+lá)?\s+em\s+(?=(?:19|20)\d\d|[a-zç]+ de)/gi,' a ').replace(/\bfui\s+(?:pro|pra|para [oa])\s+(?=[A-ZÀ-Ú])/g,'na ')
  const out=[]
  for(const w of words(s)){
   const a=norm(w),b=out.length?norm(out[out.length-1]):''
   if(a===b&&/^(a|o|as|os|e|de|da|do|das|dos|na|no|nas|nos|em|com|para|por|eu|que|um|uma)$/.test(a))continue
   // "na no Mercado": the person corrected the preposition. Keep the last one.
   if(/^(na|no|nas|nos)$/.test(a)&&/^(na|no|nas|nos|em)$/.test(b))out.pop()
   out.push(w)
  }
  return out.join(' ').replace(/^[\s,.;]+/,'')
 }

 // ---- Misheard phrases: "tem dente de telemarketing" sounds like "atendente de telemarketing".
 // Only a near match with a known phrase, split into words differently, is repaired.
 const common='Atendimento ao público|Atendimento a clientes|Atendimento telefônico|Atendente de telemarketing|Operador de telemarketing|Operadora de telemarketing|Atendente de loja|Atendente de farmácia|Operador de caixa|Operadora de caixa|Auxiliar de limpeza|Auxiliar de cozinha|Auxiliar administrativo|Auxiliar administrativa|Auxiliar de serviços gerais|Assistente administrativo|Assistente administrativa|Recepcionista|Repositor de mercadorias|Reposição de mercadorias|Empregada doméstica|Cuidadora de idosos|Cuidador de idosos'.split('|')
 const glue=s=>norm(s).replace(/[^a-z0-9]/g,'')
 const commonKeys=new Set(common.map(glue))
 const edge=/^(e|eu|a|o|as|os|de|da|do|em|na|no|sei|sou|era|fui|foi|ja|tambem|que|com|como|para|um|uma|cuidar|cuidava|cuido|cuidei)$/
 let phrases
 function distance(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1
  let row=Array.from({length:b.length+1},(_,n)=>n)
  for(let i=1;i<=a.length;i++){
   const next=[i]
   for(let j=1;j<=b.length;j++)next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1))
   if(Math.min(...next)>max)return max+1
   row=next
  }
  return row[b.length]
 }
 function repair(text){
  phrases??=[...new Set([...common,...(typeof vocabulary==='undefined'?[]:vocabulary.roles.values())])].map(x=>({text:x.toLowerCase(),key:glue(x),size:words(x).length})).filter(x=>x.key.length>=11)
  const exact=new Set(phrases.map(x=>x.key)),list=words(text),fixes=[],out=[]
  for(let n=0;n<list.length;){
   let best=null
   for(let k=Math.min(6,list.length-n);k>=1;k--){
    const part=list.slice(n,n+k).join(' ').replace(/[.,;]$/,''),key=glue(part)
    if(key.length<9||/[,;.]/.test(part))continue
    const right=phrases.find(x=>x.key===key)
    // The right letters in too many pieces: "opera dor de caixa".
    if(right){best=right.size<k?{k,d:0,text:right.text,fix:part}:{k,text:list.slice(n,n+k).join(' ')};break}
    // Leave alone what starts or ends in a loose word, or already holds a right phrase.
    const w=part.split(' ')
    if(edge.test(norm(w[0]))||edge.test(norm(w[k-1]))||w.some((_,i)=>w.some((_,j)=>j>=i&&exact.has(glue(w.slice(i,j+1).join(' '))))))continue
    for(const x of phrases){
     // The same number of words means a different phrase, not a misheard one.
     if(x.size===k)continue
     const max=Math.floor(x.key.length*.2),d=distance(key,x.key,max)
     if(d&&d<=max&&(!best||best.fix&&d<best.d))best={k,d,text:x.text,fix:part}
    }
   }
   if(best){
    if(best.fix){fixes.push([best.fix,best.text]);if(/^eu$/i.test(out[out.length-1]||''))out.pop();if(out.length>1&&/^e$/i.test(out[out.length-1])){out.pop();out[out.length-1]+=','}}
    out.push(best.text);n+=best.k
   }else out.push(list[n++])
  }
  return {text:out.join(' '),fixes}
 }
 const heard=fixes=>fixes.map(([from,to])=>'Ouvi “'+from+'” e entendi “'+to+'”.').join(' ')

 // ---- Employers people name in a row, without "na" or commas.
 const brands='Casas Bahia|Riachuelo|Magazine Luiza|Magalu|Renner|C&A|Marisa|Pernambucanas|Havan|Lojas Americanas|Americanas|Carrefour|Assaí|Atacadão|Extra|Pão de Açúcar|Sam\'s Club|McDonald\'s|Burger King|Habib\'s|Bob\'s|Subway|Correios|iFood|Uber|Atento|Teleperformance|Contax|Drogasil|Droga Raia|Drogaria São Paulo|Pague Menos|Leroy Merlin|Ponto Frio|Samsung|Embrapa|Natura|Avon|Ambev|Sadia|Seara|JBS|Bradesco|Itaú|Santander|Banco do Brasil|Caixa Econômica Federal'.split('|').map(x=>({text:x,key:glue(x)})).sort((a,b)=>b.key.length-a.key.length)
 // Names of workplaces in a short answer. The rest of the answer is kept as a name too.
 function employers(text){
  const out=[],s=clean(text).replace(/[.]$/,'').replace(/^(?:(?:eu|já|ja|também|foi|foram|trabalhei|trabalhava|trabalho)\s+)+/i,'')
  for(const piece of s.split(/\s*[,;\n]\s*|\s+(?:e|também|depois)\s+(?=(?:na|no|nas|nos|em|[A-ZÀ-Ú]))|\s+(?=(?:na|no|nas|nos)\s+[A-ZÀ-Ú])/)){
   const list=words(piece);let loose=[]
   const flush=()=>{const t=loose.join(' ').replace(/^(?:(?:e|na|no|nas|nos|em|também|numa?|uma?|lá)\s+)+/i,'').replace(/\s+(?:e|na|no|nas|nos|em|também|de)$/i,'').trim();if(t&&!/^(e|na|no|nas|nos|em|também|de|lá)$/i.test(t))out.push(cap(t));loose=[]}
   for(let n=0;n<list.length;){
    let hit=null
    for(let k=Math.min(4,list.length-n);k&&!hit;k--){
     const key=glue(list.slice(n,n+k).join(' '))
     const b=brands.find(b=>b.key===key||b.key.length>=8&&words(b.text).length===k&&distance(key,b.key,1)<=1)
     if(b&&(b.key.length>5||/^[A-Z]/.test(list[n])))hit=[b.text,k]
    }
    if(hit){flush();out.push(hit[0]);n+=hit[1]}else loose.push(list[n++])
   }
   flush()
  }
  return [...new Set(out)]
 }
 const branded=text=>employers(text).filter(x=>brands.some(b=>b.text===x)).length

 // ---- Tasks and skills
 const nouns={digitar:'Digitação',preparar:'Preparo',organizar:'Organização',arrumar:'Organização',vender:'Venda',limpar:'Limpeza',varrer:'Limpeza',lavar:'Lavagem',cuidar:'Cuidado',entregar:'Entrega',dirigir:'Condução',carregar:'Carregamento',descarregar:'Descarga',montar:'Montagem',consertar:'Conserto',pintar:'Pintura',costurar:'Costura',plantar:'Plantio',colher:'Colheita',capinar:'Capina',ensinar:'Ensino',cobrar:'Cobrança',receber:'Recebimento',pagar:'Pagamento',conferir:'Conferência',separar:'Separação',embalar:'Embalagem',agendar:'Agendamento',marcar:'Agendamento',controlar:'Controle',anotar:'Registro',registrar:'Registro',preencher:'Preenchimento',operar:'Operação',comprar:'Compra',editar:'Edição',criar:'Criação',cadastrar:'Cadastro',instalar:'Instalação',divulgar:'Divulgação',negociar:'Negociação',emitir:'Emissão',abastecer:'Abastecimento',supervisionar:'Supervisão',treinar:'Treinamento',coordenar:'Coordenação',assentar:'Assentamento',atender:'Atendimento',cozinhar:'Preparo de refeições',passar:'Passadoria',repor:'Reposição',fazer:'',realizar:'',ajudar:'Apoio',auxiliar:'Apoio',mexer:'',servir:'',buscar:'',levar:'',responder:'',trabalhar:'',tirar:'',fechar:'Fechamento'}
 const forms=new Map()
 for(const inf of Object.keys(nouns)){
  const root=inf.slice(0,-2),add=f=>forms.set(f,inf)
  add(inf)
  if(inf.endsWith('ar')){
   add(root+'ava');add(root+'o')
   add(root.replace(/c$/,'qu').replace(/g$/,'gu')+'ei')
  }else if(inf!=='repor'){add(root+'ia');add(root+'i');add(root+'o')}
 }
 for(const [f,inf] of Object.entries({fiz:'fazer',faco:'fazer',repunha:'repor',repus:'repor',reponho:'repor',dirijo:'dirigir',sirvo:'servir',confiro:'conferir'}))forms.set(f,inf)
 for(const f of ['fazo','fazi','auxiliar','trabalho','passo','marco','registro','controlo','cobro','compro'])forms.delete(f)
 const infinitive=w=>w in nouns
 // Past habits outside the list still mark where a new task starts.
 const habit=w=>/^[a-z]{1,}ava$/.test(w)&&!/^(palavra|trava|brava|fava|oitava|escrava|estava|trabalhava|gostava|precisava|chamava)$/.test(w)||/^(servia|abria|fechava|mexia|escrevia|corrigia|recolhia|trazia|punha|dei|fiquei|tirei|usei|levei)$/.test(w)
 const opens=w=>forms.has(w)||habit(w)
 const lead=/^(?:(?:e|eu|ai|entao|tambem|ja|la|a gente|sei|sabia|consigo|consegui|gosto de|gostava de|sempre|minhas? (?:funcao|funcoes|atividades?) (?:era|eram)|que)\s+)+/
 const other=/^(ele|ela|eles|elas|quem|nao|nunca|nem|so|apenas|quase|queria|quero|pretendo)$/
 function clauses(text){
  const result=[]
  for(const part of clean(text).split(/\s*[,;\n]\s*|\.\s+|\.$/)){
   let list=words(part),start=0
   for(let n=1;n<list.length;n++){
    const w=norm(list[n]),before=norm(list[n-1])
    if(/^(sei|sabia|consigo)$/.test(w)&&infinitive(norm(list[n+1]||''))&&norm(list.slice(start,n).join(' ')+' ').replace(lead,'').trim()){
     result.push(list.slice(start,/^e$/.test(before)?n-1:n).join(' '));start=n;continue
    }
    if(!opens(w))continue
    if(infinitive(w)&&/^(a|ao|de|para|pra|por|sem|sei|sabia|consigo|precisava|podia|tinha|vou|ia|e?r|nao)$/.test(before))continue
    // Someone else's action ("minha patroa atendia") must not become the person's.
    const head=norm(list.slice(start,n).join(' ')+' ').replace(lead,'').trim()
    if(!head||!opens(head.split(' ')[0])&&!/^(trabalh|sou |era |fui )/.test(head))continue
    let cut=n
    while(cut>start+1&&(/^(e|eu|tambem|ja|ai|depois|que)$/.test(norm(list[cut-1]))||other.test(norm(list[cut-1]))))cut--
    result.push(list.slice(start,cut).join(' '));start=cut
   }
   result.push(list.slice(start).join(' '))
  }
  // "tirar sangue a casa": a verb was not heard. Keep the loose piece apart.
  return result.map(s=>s.replace(/(?:\s+(?:e|eu|também|que))+$/i,'')).flatMap(s=>{
   const m=s.match(/^((?:\S+\s+){1,2}?\S+)\s+((?:a|o|as|os)\s+(?!noite|tarde|domic)\S+)$/i)
   return m&&infinitive(norm(words(s)[0]))&&!/\s(?:e|a|o|as|os|de|da|do|com|em|na|no|para)$/i.test(m[1])?[m[1],m[2]]:[s]
  }).map(s=>s.replace(/\s+e$/i,'').trim()).filter(Boolean)
 }
 const people=/^(clientes?|pessoas?|publico|fregues(?:es)?|consumidor(?:es)?|pacientes?|alunos?)$/
 function objectOf(list){
  if(!list.length)return ''
  const first=norm(list[0]),second=norm(list[1]||'')
  if(/^(de|do|da|dos|das|no|na|nos|nas|em|com|para|por|ao|aos)$/.test(first))return ' '+list.join(' ')
  if(/^(o|a)$/.test(first)&&second&&!/s$/.test(second))return ' d'+first+' '+list.slice(1).join(' ')
  if(/^(o|a|os|as|uns|umas|um|uma|alguns|algumas)$/.test(first))return ' de '+list.slice(1).join(' ')
  return ' de '+list.join(' ')
 }
 const action=/(mento|mentos|cao|coes|cobrancas?|vendas?|entregas?|limpeza|faxinas?|compras|relatorios?|pesquisas?|visitas?|reservas?|inventario|manutencao)$/
 // Returns a resume line, or null when the clause is not understood.
 function task(clause,support=false){
  let list=words(clause)
  let key=norm(list.join(' '))
  const m=(key+' ').match(lead)
  if(m)list=list.slice(words(m[0]).length)
  if(!list.length||list.length>12)return null
  key=norm(list.join(' ')).replace(/[.!]$/,'')
  if(/\b(nao|nunca|nem|sem|so|apenas|menos|quase|talvez|queria|quero|pretendo|vezes|ele|ela|eles|elas|quem|aprendendo)\b/.test(key))return null
  const verb=forms.get(norm(list[0])),rest=list.slice(1),obj=norm(rest.join(' ')),bare=obj.replace(/^(?:o|a|os|as|um|uma|uns|umas) /,'')
  if(!verb){
   if(typeof vocabulary==='undefined')return null
   const since=key.match(/^(.+?) (desde .+|ha .+)$/),known=vocabulary.lookup(key)
   if(known||!since)return known
   const job=vocabulary.lookup(since[1])
   return job&&job+', '+list.slice(words(since[1]).length).join(' ')
  }
  if(!support&&typeof vocabulary!=='undefined'){
   const known=vocabulary.lookup(key)||vocabulary.lookup(norm(list[0])+' '+bare)
   if(known)return known
  }
  if(verb==='ajudar'||verb==='auxiliar'){
   if(/^a [a-z]+[aei]r\b/.test(obj)){const inner=task(rest.slice(1).join(' '),true);return inner&&'Apoio em '+inner.charAt(0).toLowerCase()+inner.slice(1)}
   return /^(na|no|nas|nos|em|com) /.test(obj)?'Apoio '+rest.join(' '):null
  }
  if(verb==='atender'){
   if(/^(telefone|telefonemas|ligacoes|telefonicos?)$/.test(bare))return 'Atendimento telefônico'
   if(/^(pessoas|publico|gente)$/.test(bare)||!bare)return 'Atendimento ao público'
   if(/^(cliente|paciente|aluno)$/.test(bare))return 'Atendimento a '+bare+'s'
   if(people.test(bare.split(' ')[0]))return 'Atendimento a '+rest.slice(rest.length-words(bare).length).join(' ')
   return /^(na|no|nas|nos|em) /.test(obj)?'Atendimento '+rest.join(' '):null
  }
  if(verb==='fazer'||verb==='realizar'){
   if(!bare||/^(tudo|de tudo|coisas?|isso|nada)\b/.test(bare))return null
   const text=rest.slice(rest.length-words(bare).length).join(' ')
   return action.test(bare.split(' ')[0])?cap(text):verb==='fazer'?'Produção de '+text:null
  }
  if(verb==='fechar')return /^caixas?$/.test(bare)?'Fechamento de caixa':'Fechamento'+(obj?objectOf(rest):'')
  if(verb==='tirar')return /^sangue$/.test(bare)?'Coleta de sangue':null
  if(verb==='mexer')return /^(no|na|com|em) (o )?(computador|excel|word|internet|planilhas?)/.test(obj)?'Uso de '+rest.slice(1).join(' ').replace(/^o /,''):/^(no|com|com o) caixa$/.test(obj)?'Operação de caixa':null
  if(verb==='passar')return /^roupas?$/.test(bare)?'Passadoria de roupas':null
  if(verb==='marcar')return /^(consultas?|horarios?|reunioes|visitas?|exames?)/.test(bare)?'Agendamento'+objectOf(rest):null
  if(verb==='receber'&&people.test(bare.split(' ')[0]))return 'Recepção'+objectOf(rest)
  if(verb==='cozinhar')return bare?null:'Preparo de refeições'
  if(/\b(coisas?|tudo|isso)\b/.test(bare))return verb==='vender'?'Vendas':null
  if(!nouns[verb])return null
  if(!obj&&/^(vender|cuidar|receber|pagar|separar|controlar|preparar)$/.test(verb))return verb==='vender'?'Vendas':null
  return nouns[verb]+objectOf(rest)
 }
 // List every task. Unknown clauses stay as spoken, flagged for review.
 function tasks(text){
  const lines=[],unknown=[],mended=repair(text)
  text=mended.text
  let support=false
  for(const c of clauses(text)){
   const start=norm(c).replace(lead,'')
   let line
   // "ajudava a lavar e passar": the second verb is still help, not solo work.
   if(support&&/^[a-z]+[aei]r\b/.test(start)){line=task(c,true);line=line?'Apoio em '+line.charAt(0).toLowerCase()+line.slice(1):'Ajudava a '+start}
   else{support=/^(ajud|auxili)[a-z]+ a [a-z]+[aei]r\b/.test(start);line=task(c)}
   if(!line){line=cap(c.replace(/^(?:e|eu|aí|então)\s+/i,'').replace(/[.]$/,''));if(!commonKeys.has(glue(line)))unknown.push(line)}
   if(!lines.some(x=>norm(x)===norm(line)))lines.push(line)
  }
  return {lines,unknown,fixes:mended.fixes}
 }

 // ---- Dates
 const monthNames='janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ')
 const month='(?:'+monthNames.join('|').replace('março','mar[cç]o')+')'
 const point='(?:'+month+'(?:\\s+(?:de|do ano de))?\\s+)?(?:19|20)\\d\\d'
 const now=/\b(atualmente|atual|ate hoje|ate agora|ate o momento|(?:onde|que) (?:eu )?(?:estou|trabalho)|estou (?:la|ate)|ainda (?:estou|trabalho))\b/
 function period(text){
  const s=clean(text).replace(/[.,;]$/,'')
  const range=s.match(new RegExp('('+point+')\\s+(?:a|à|até|ate)\\s+('+point+')','i'))
  const tidy=p=>p.toLowerCase().replace(/marco/,'março').replace(/\s+do ano de\s+/,' de ').replace(new RegExp('^('+month+')\\s+(?=\\d)'),'$1 de ')
  if(range)return tidy(range[1])+' a '+tidy(range[2])
  const one=s.match(new RegExp(point,'i'))
  if(now.test(norm(s)))return one?'desde '+tidy(one[0]):'atual'
  if(one&&/\bdesde\b/i.test(s))return 'desde '+tidy(one[0])
  return cap(s.replace(/^(?:eu\s+)?(?:trabalhei|fiquei|foi|foram)?\s*(?:lá\s+)?(?:por|durante|uns|umas)?\s*/i,'')||s)
 }
 function order(p){
  if(/^(atual|desde)/i.test(p))return 1e6
  const found=[...p.matchAll(new RegExp('(?:('+month+') de )?((?:19|20)\\d\\d)','g'))].pop()
  return found?Number(found[2])*12+Math.max(0,monthNames.indexOf(found[1])):null
 }

 // ---- Places of work
 const kinds='padaria|lojas?|mercado|mercearia|supermercado|restaurante|lanchonete|farmacia|escola|creche|hospital|hotel|pousada|fabrica|salao|oficina|obras?|fazenda|sitio|posto|clinica|escritorio|igreja|prefeitura|acougue|bar|pizzaria|sorveteria|feira|casa de (?:familia|uma|um|idosos)|industria|empresa|transportadora|construtora|call center|telemarketing|papelaria|academia|condominio|shopping|banco|roca'
 const regions=/^(brasil|bahia|parana|para|ceara|piaui|amazonas|acre|tocantins|maranhao|rio|espirito santo|mato grosso|paraiba|centro|bairro|interior|zona|cidade|rua|avenida|periodo|ano|tempo|comeco|inicio|final|horario|turno|area|setor|parte|funcao|cargo)\b/
 // Does this text name an occupation? Known roles, or common endings and areas.
 function isRole(text){
  const s=norm(text)
  if(!s||words(s).length>4)return false
  if(typeof vocabulary!=='undefined'&&vocabulary.roles.has(s))return true
  return /^(telemarketing|limpeza|faxina|servicos gerais|cozinha|caixa|recepcao|vendas|entregas|seguranca|portaria|domestica|diarista|baba|auxiliar|ajudante|assistente|atendente|operador[a]?|garcom|garconete|motoboy)\b/.test(s)||/^[a-z]{3,}(eir[oa]|dor|dora|ista)$/.test(s)
 }
 function places(text){
  // A sentence cut by the microphone may end in a loose "na".
  const s=clean(text).replace(/(?:\s+(?:e|de|da|do|em|na|no|nas|nos|numa?|com|como))+[.,]?$/i,'')
  const found=s.match(/\b(?:entrei|trabalhei|trabalhava|trabalho|atuei|atuava|já passei|fui (?:funcion[aá]ri[ao]|empregad[ao]))\b/i)
  if(!found||/\b(nao|nunca)\b/.test(norm(s)))return []
  const list=words(s.slice(found.index+found[0].length)),segments=[],before=[]
  for(let n=0;n<list.length;n++){
   const w=norm(list[n]),next=norm(list.slice(n+1).join(' ')),upper=/^[A-ZÀ-Ú0-9]/.test(list[n+1]||'')
   const opens=/^(na|no|nas|nos|numa|num)$/.test(w)&&!regions.test(next)&&(upper||new RegExp('^(?:uma? )?(?:'+kinds+')\\b').test(next))||w==='em'&&new RegExp('^(?:uma? )?(?:'+kinds+')\\b').test(next)
   if(opens){segments.push([]);continue}
   if(segments.length)segments[segments.length-1].push(list[n])
   else before.push(list[n])
  }
  const head=before.join(' '),headRole=head.match(/^(?:como|de)\s+(.+)$/i)
  // "de faxineira na Embrapa de telemarketing na Atento": the role comes before its
  // place, so the last role in each stretch belongs to the next place.
  const nextRole=[]
  if(headRole&&isRole(headRole[1].split(/\s+(?:por|durante|em|de (?=\d))/)[0]))segments.forEach((seg,n)=>{
   for(let k=seg.length-1;k>0;k--){
    if(!/^(de|como)$/.test(norm(seg[k])))continue
    const role=seg.slice(k+1).join(' ').replace(/[\s,.]+(?:e)?$/i,'')
    if(!/^[a-zà-ú]/.test(role)||!isRole(role))continue
    nextRole[n+1]=cleanRole(role)
    segments[n]=seg.slice(0,k)
    while(segments[n].length>1&&/^(e|tambem|depois|ja|trabalhei),?$/.test(norm(segments[n][segments[n].length-1])))segments[n].pop()
    break
   }
  })
  const jobs=segments.map((seg,index)=>{
   const all=seg.join(' ')
   const stop=all.search(new RegExp('\\s(?:como|em(?=\\s(?:19|20)\\d\\d)|de '+month+'|desde|por|durante|onde|que|eu|lá|a vida|entre|há|fazendo|e|também|depois|até|de (?:19|20)\\d\\d|'+month+'|(?:19|20)\\d\\d|\\d+)(?=\\s|$)|[,.;]','i'))
   let name=(stop<0?all:all.slice(0,stop)).trim(),rest=stop<0?'':all.slice(stop).trim()
   const list=words(name),verb=list.findIndex((w,n)=>n&&opens(norm(w))&&/^[a-z]/.test(w))
   if(verb>0){rest=(list.slice(verb).join(' ')+' '+rest).trim();name=list.slice(0,verb).join(' ')}
   name=cap(name.replace(/^uma?\s+/i,''))
   const as=rest.match(new RegExp('(?:^|\\s)como\\s+(.+?)(?=\\s+(?:de(?=\\s(?:\\d|'+month+'))|desde|por|durante|e|eu|onde|lá|(?:uma|duas|três|[2-9]) vez(?:es)?)\\s|\\s+(?:19|20)\\d\\d|[,.;]|$)','i'))
   let role=as&&!/^por exemplo/i.test(as[1])?cleanRole(as[1]):''
   if(!role&&nextRole[index])role=nextRole[index]
   if(!index&&head){if(headRole&&!role)role=cleanRole(headRole[1]);else if(/^(?:por )?\S+ (?:anos?|m[eê]s|meses)$/i.test(head))rest=(rest+' , por '+head.replace(/^por /i,'')).trim();else rest=(rest+' , '+head).trim()}
   const dated=new RegExp(point,'i').test(rest)||now.test(norm(rest))?period(rest):''
   return {name,role,period:dated,rest:(as?rest.replace(as[0],' '):rest).trim()}
  }).filter(p=>p.name)
  // A role whose place was not heard: keep it, the interview asks where it was.
  if(nextRole[segments.length])jobs.push({name:'',role:nextRole[segments.length],period:'',rest:''})
  return jobs
 }
 function cleanRole(text){
  const start=/^(?:(?:eu|era|fui|sou|trabalhava|trabalhei|atuava|minha|meu|função|cargo|como|de|a|o|uma?|lá|na|foi)\s+)+/i
  return cap(clean(repair(clean(text)).text).replace(/[.]$/,'').replace(start,'').replace(/\s*,?\s+(?:e\s+)?(?:eu\s+)?(?:também\s+)?(?:eu\s+)?(?:era|fui|trabalhava como|fazia)\s+(?:também\s+)?(?:como\s+)?/gi,' e '))
 }
 // One answer may date every job: "Loja A de 2020 a 2021 Loja B de 2022 até hoje".
 function splitPeriods(text,names){
  const s=clean(text),key=norm(s)
  const marks=names.map((name,n)=>({n,at:key.indexOf(norm(name)),size:name.length})).filter(m=>m.at>=0).sort((a,b)=>a.at-b.at)
  const result=new Map()
  marks.forEach((m,j)=>{
   const part=s.slice(m.at+m.size,marks[j+1]?.at??s.length)
   if(new RegExp(point,'i').test(part)||now.test(norm(part)))result.set(m.n,period(part))
  })
  return result
 }
 function compose(list){
  const jobs=list.map((job,n)=>({n,when:order(job.period||''),text:[[job.role,job.name].filter(Boolean).join(' · '),job.period&&'Período: '+job.period,...(job.tasks||[])].filter(Boolean).join('\n')}))
  // Most recent first, only when every job has a date.
  if(jobs.every(j=>j.when!==null))jobs.sort((a,b)=>b.when-a.when||b.n-a.n)
  return jobs.map(j=>j.text).join('\n\n')
 }
 // A whole account of one or more jobs. Null when it does not name a workplace.
 function story(text){
  const s=clean(text),jobs=places(s)
  if(!jobs.length)return null
  const start=s.search(/\b(?:entrei|trabalhei|trabalhava|trabalho|atuei|atuava|já passei|fui (?:funcion|empregad))/i)
  if(norm(s.slice(0,start)).replace(/\b(eu|ja|bom|entao|olha|e|ai|primeiro|tambem|la)\b|[\s,.]/g,''))return null
  return jobs.map(job=>{
   let rest=job.rest
   if(job.period)rest=rest.replace(new RegExp('(?:\\b(?:de|desde|entre|em)\\s+)?'+point+'(?:\\s+(?:a|à|até|ate|e)\\s+(?:'+point+'|hoje|agora))?','gi'),' ').replace(/\b(?:é\s+)?(?:onde|que)\s+(?:eu\s+)?(?:estou|trabalho)(?:\s+(?:atualmente|hoje|agora))?|\batualmente\b|\baté (?:hoje|agora|o momento)\b/gi,' ')
   const long=rest.match(/\b(?:por|durante|há)\s+((?:uns\s+|umas\s+)?\S+\s+(?:anos?|m[eê]s|meses|semanas?|dias?)(?:\s+e meio)?)/i)
   const life=rest.match(/\ba vida (?:toda|inteira)\b/i)
   if(life)rest=rest.replace(life[0],' ')
   if(long&&!job.period)rest=rest.replace(long[0],' ')
   rest=rest.replace(/^(?:[\s,.;]|(?:e|também|depois|até|que|eu|lá)(?=\s|$))+/i,'').replace(/(?:[\s,.;]|\s(?:e|também|depois))+$/i,'')
   if(/^(e|também|depois|até|que|eu|lá)$/i.test(rest))rest=''
   const work=rest?tasks(rest):{lines:[],unknown:[]}
   return {name:job.name,role:job.role,period:job.period||(long?cap(long[1]):life?'A vida toda':''),tasks:work.lines,unknown:work.unknown}
  })
 }
 // Read back a block written by compose().
 function parse(block){
  const lines=block.trim().split('\n').map(s=>s.replace(/^•\s*/,'').trim()).filter(Boolean)
  const head=lines.shift()||'',cut=head.indexOf(' · ')
  if(cut<0&&(words(head).length>5||/^(Atuação|Experiência|Trabalh|Apoio|Atendimento)/.test(head)||tasks(head).unknown.length===0||!/^[A-ZÀ-Ú]/.test(head)))return null
  const when=lines.find(s=>/^Período: /.test(s))
  return {name:cut<0?head:head.slice(cut+3),role:cut<0?'':head.slice(0,cut),period:when?when.slice(9):'',tasks:lines.filter(s=>s!==when),unknown:[]}
 }
 // Jobs written as blocks that still miss the role, dates or tasks.
 function incomplete(text){
  const blocks=text.trim().split(/\n\s*\n/).map(b=>parse(b))
  return blocks.every(Boolean)&&blocks.some(j=>!j.role||!j.period||!j.tasks.length)?blocks:null
 }
 const structured=text=>/^Período: /m.test(text)||/^[^\n•]+ · [^\n]+/.test(text.trim())

 // ---- Other sections
 function name(text){
  const s=clean(text).replace(/^(?:(?:o\s+)?meu nome (?:completo\s+)?é|eu me chamo|me chamo|eu sou|sou)\s+(?:[ao]\s+)?/i,'').replace(/[.]$/,'')
  return s===s.toLowerCase()?s.split(' ').map(w=>/^(de|da|do|das|dos|e)$/.test(w)?w:cap(w)).join(' '):s
 }
 function contact(text){
  const found=[]
  let s=text.replace(/\s+/g,' ').trim()
  // "maria ponto silva p arroba": the lone letters belong to the same address.
  s=s.replace(/((?:^|\s)[a-z0-9]+(?:\s+(?:ponto|underline|traço)\s+[a-z0-9]+)+)((?:\s+[a-z0-9]{1,3}){1,3})(?=\s*(?:@|arroba))/gi,(_,a,b)=>a+b.replace(/\s/g,''))
  s=s.replace(/([a-z0-9._%+-]+(?:\s+(?:ponto|underline|traço)\s+[a-z0-9]+)*)\s*(?:arroba|@)\s*([a-z0-9-]+(?:(?:\s+ponto\s+|\.)[a-z]+)+)/gi,(_,user,host)=>{
   const fix=t=>t.replace(/\s+ponto\s+/gi,'.').replace(/\s+underline\s+/gi,'_').replace(/\s+traço\s+/gi,'-').replace(/\s/g,'')
   found.push((fix(user)+'@'+fix(host)).toLowerCase());return ' | '
  })
  s=s.replace(/(\d)\s+de\s+(?=\d)/gi,'$1 ')
  s=s.replace(/(?:\+?55[\s-]*)?\(?\b0?(\d{2})\)?[\s-]*(9[\s-]?\d{4}|[2-5]\d{3})[\s-]*(\d{4})\b/g,(_,ddd,a,b)=>{found.push('('+ddd+') '+a.replace(/\D/g,'')+'-'+b);return ' | '})
  if(!found.length)return text.trim()
  const filler=/^(?:(?:olha|bom|então|e|o|a|é|meu|meus|minha|por|pelo|no|ou|também|pode|podem|falar comigo|comigo|chamar|ligar|telefone|celular|número|whatsapp|zap|e-mail|email|contato|moro|em|de|cidade)(?=[\s:,.]|$)[\s:,.]*)+/i
  for(const part of s.split(/[|\n]/)){
   const extra=/^(me|podem?|contatar|contato|entrar|em|pelo|por|no|na|chama|chamar|liga|ligar|falar|fala|comigo|e|o|a|é|ou|meu|minha|esse|número|numero|telefone|celular|whatsapp|zap|email|e-mail|só|aqui|está|tá)[,.:]?$/i
   if(words(part).every(w=>extra.test(w)))continue
   const rest=part.trim().replace(/^(?:(?:podem?\s+)?(?:me\s+)?(?:contatar|chamar|ligar|chama|liga)\s+)/i,'').replace(filler,'').replace(/(?:[\s,]+(?:e|o|meu|é|ou|telefone|celular|e-mail|email|whatsapp|número))+$/i,'').replace(/^[\s,.:]+|[\s,.:]+$/g,'')
   if(rest)found.push(cap(rest))
  }
  return found.join('\n')
 }
 // How many digits an incomplete phone has. Zero when nothing looks wrong.
 function shortPhone(text){
  const rest=contact(text).replace(/\(\d\d\) \d{4,5}-\d{4}|\S+@\S+/g,'|')
  for(const m of rest.matchAll(/\d(?:[\s().-]|de(?=\s*\d)|\d)*/g)){
   const size=m[0].replace(/\D/g,'').length
   if(size>=6&&!/^\d{5}-?\d{3}\s*$/.test(m[0]))return size
  }
  return 0
 }
 // Several occupations said in a row. Null unless every word is accounted for.
 function goals(text){
  const list=words(goalText(text).replace(/[,;.]/g,' ')),found=[]
  for(let n=0;n<list.length;){
   let size=0
   for(let k=Math.min(4,list.length-n);k&&!size;k--){
    const part=list.slice(n,n+k).join(' '),s=norm(part)
    if(typeof vocabulary!=='undefined'&&vocabulary.roles.has(s)||k===1&&/^[a-z]{3,}(eir[oa]|dor|dora|ista)$|^(domestica|baba|garcom|motoboy)$/.test(s)||k===3&&/^(auxiliar|ajudante|assistente|atendente|operador|operadora) (de|do|da) [a-z]{4,}$/.test(s))size=k
   }
   if(size){found.push(list.slice(n,n+size).join(' '));n+=size;continue}
   // Loose words between occupations, often misheard hesitations ("ele é").
   if(/^(e|ou|de|como|tambem|ele|ela|eh|pode|ser|ate)$/.test(norm(list[n]))){n++;continue}
   return null
  }
  const unique=found.filter((x,n)=>found.findIndex(y=>norm(y)===norm(x))===n)
  return unique.length>1?unique:null
 }
 function goal(text){
  const list=goals(text)
  if(!list)return goalText(text)
  const low=list.map(x=>x.charAt(0).toLowerCase()+x.slice(1))
  return cap(low.slice(0,-1).join(', ')+' ou '+low[low.length-1])
 }
 function goalText(text){
  return cap(clean(text).replace(/^(?:eu\s+)?(?:(?:quero|queria|gostaria de|pretendo|procuro|busco|(?:estou|tô|to) (?:procurando|buscando|atrás de))\s+)(?:trabalhar\s+)?(?:(?:um\s+|uma\s+)?(?:emprego|trabalho|serviço|vaga)\s+)?(?:(?:como|de|na área de|com)\s+)?/i,'').replace(/[.]$/,''))
 }
 function status(text){
  const s=norm(text)
  if(/\b(incomplet[ao]|nao (?:terminei|conclui|completei)|parei|desisti|tranquei|larguei)\b/.test(s))return 'incompleto'
  if(/\b(cursando|andamento|estou (?:fazendo|estudando|terminando)|ainda estudo|faco)\b/.test(s))return 'em andamento'
  if(/\b(terminei|conclui|concluido|completei|complet[ao]|me formei|formad[ao]|sim)\b/.test(s))return 'concluído'
  return ''
 }
 // Each course of study said in one breath: "fiz fundamental e médio e estou fazendo
 // técnico em enfermagem". Words that do not fit are returned in extra, never dropped.
 const degree=/\b(?:(?:ensino )?fundamental e (?:o )?(?:ensino )?medio|ensino fundamental|ensino medio|(?<=\b(?:o|no|estudei|fiz|terminei) )(?:fundamental|medio)|primeiro grau|segundo grau|(?:curso )?tecnico(?= (?:de|em)\b)|faculdade(?= (?:de|em)\b)|pos[- ]graduacao|graduacao|bacharelado|licenciatura|tecnologo|especializacao|mestrado|doutorado|mba|supletivo d[oe] (?:ensino )?(?:medio|fundamental)|supletivo|eja|encceja|magisterio)\b/g
 const labels={'ensino fundamental':'Ensino fundamental',fundamental:'Ensino fundamental','primeiro grau':'Ensino fundamental','ensino medio':'Ensino médio',medio:'Ensino médio','segundo grau':'Ensino médio',tecnico:'Técnico','curso tecnico':'Técnico',mba:'MBA',eja:'EJA'}
 const join='e|eu|já|ja|também|depois|agora|aí|fiz|faço|fazendo|estou|tô|to|terminei|concluí|conclui|completei|cursando|comecei|tenho|estudei|no|na|o|a|um|uma|curso'
 const next='(?:eu|estou|tô|terminei|fiz|parei|ainda|não|depois|já|conclu|completei|faço|agora|hoje|estudei|também)'
 const ends='\\s(?:e\\s+(?='+next+')|na\\s|no\\s|pela\\s|pelo\\s|a\\s|o\\s|mas\\s|que\\s|eu\\s|incomplet|complet|conclu|cursando|em andamento|em\\s+(?=(?:19|20)\\d\\d)|terminei|parei|desisti|tranquei|ainda|não|estou|estudei|falta)|[,.;]'
 function studies(text){
  const s=clean(text.normalize('NFC')).replace(/[.]$/,''),key=norm(s)
  if(/\b(nunca|queria|quero|pretendo|gostaria|sonho|nao (?!terminei|conclui|completei)[a-z]+)\b/.test(key))return null
  const marks=[...key.matchAll(degree)]
  if(!marks.length||key.length!==s.length)return null
  const starts=marks.map(m=>{
   let at=m.index
   for(;;){
    const back=s.slice(0,at).match(new RegExp('(?:^|\\s)('+join+')\\s+$','i'))
    if(!back)return at
    at-=back[0].trimStart().length
    if(/^e$/i.test(back[1]))return at
   }
  })
  const extra=[],list=marks.map((m,n)=>{
   const lead=s.slice(starts[n],m.index),kind=m[0]
   let rest=s.slice(m.index+kind.length,starts[n+1]??s.length)
   let label=/ e /.test(kind)?'Ensino fundamental e médio':/^supletivo d/.test(kind)?'Supletivo do ensino '+(/medio/.test(kind)?'médio':'fundamental'):labels[kind]||cap(s.slice(m.index,m.index+kind.length).toLowerCase())
   const about=rest.match(new RegExp('^\\s+(de|do|em)\\s+(?!(?:19|20)\\d\\d)(.+?)(?='+ends+'|$)','i'))
   if(about){label+=' '+(label==='Técnico'?'em':about[1].toLowerCase())+' '+about[2].trim();rest=rest.slice(about[0].length)}
   let where=''
   rest=rest.replace(new RegExp('(?:^|\\s)(?:[Nn]a|[Nn]o|[Pp]ela|[Pp]elo)\\s+((?:escola|colégio|instituto|faculdade|universidade|[A-ZÀ-Ú]).*?)(?=\\s(?:e\\s+'+next+'|mas\\s|que\\s|eu\\s|incomplet|complet|conclu|cursando|terminei|parei|ainda|não|estou|faculdade d)|\\s(?:a|o)\\s|[,;]|$)'),(_,w)=>{where=w.trim();return ' '})
   let state=status(lead+' '+rest)
   if(state==='concluído')rest=rest.replace(/\s*\bem\s+((?:19|20)\d\d)\b/i,(_,y)=>{state+=' em '+y;return ' '})
   const loose=rest.replace(/\b(?:em andamento|não\s+(?:terminei|concluí|conclui|completei)|incomplet[ao]s?|complet[ao]s?|conclu[ií]d[ao]s?|desisti|tranquei|parei|ainda|terminando)(?=\s|$|[,.;])/gi,' ').replace(new RegExp('(^|[\\s,.;])(?:(?:'+join+'|de|em|mas|só que)(?=[\\s,.;]|$)[\\s,.;]*)+','gi'),'$1').replace(/^[\s,.;]+|[\s,.;]+$/g,'')
   if(loose)extra.push(cap(rest.trim().replace(/^[\s,.;]+/,'')))
   return {label,status:state,where}
  })
  const before=s.slice(0,starts[0]).replace(/[\s,]+$/,'')
  if(before&&!new RegExp('^(?:(?:'+join+'|bom|olha|então)\\s*)+$','i').test(before))extra.unshift(education(before)||cap(before))
  return {list,extra}
 }
 function composeStudies({list,extra}){
  const lines=[...list.map(x=>[x.label,x.status,x.where].filter(Boolean).join(', ')),...extra]
  return lines.length>1?lines.map(x=>'• '+x).join('\n'):lines[0]
 }
 function education(text){
  const s=clean(text).replace(/[.]$/,'')
  if(/fundamental e (?:o )?(?:ensino )?medio/.test(norm(s)))return null
  const m=norm(s).match(/\b(supletivo|eja|encceja|ensino medio|ensino fundamental|segundo grau|primeiro grau|magisterio|(?:primeira|segunda|terceira|quarta|quinta|sexta|setima|oitava|nona|[1-9][ªa]?) serie|(?:primeiro|segundo|terceiro|quarto|quinto|sexto|setimo|oitavo|nono|[1-9][ºo]?) ano)\b/g)
  if(!m||m.length>2||words(s).length>16||/\b(faculdade|graduacao|tecnico|mestrado|doutorado|superior|bacharelado|licenciatura)\b/.test(norm(s)))return null
  const names={supletivo:'Supletivo',eja:'EJA',encceja:'Encceja','ensino medio':'Ensino médio','ensino fundamental':'Ensino fundamental','segundo grau':'Ensino médio','primeiro grau':'Ensino fundamental',magisterio:'Magistério'}
  const level=m.map(k=>names[k]).filter(Boolean),step=m.find(k=>!names[k])
  const where=s.match(/\s((?:na|no)\s+(?:escola|colégio|instituto|[A-ZÀ-Ú]).*?)(?=\s(?:o|a|e|mas)\s|$)/)
  const st=status(s)
  let line=/^(Supletivo|EJA)/.test(level[0]||'')&&level[1]?level[0]+' do '+level[1].toLowerCase():level.join(', ')
  if(step){
   const spoken=s.match(/(\S+)\s+(série|serie|ano)\b/i)
   line=(line?line+', ':'')+'até '+(/ano/i.test(spoken[2])?'o ':'a ')+spoken[1].toLowerCase()+' '+(/ano/i.test(spoken[2])?'ano':'série')
  }
  const out=cap(line)+(st?', '+st:'')+(where?', '+where[1].replace(/^(?:na|no)\s+/i,''):'')
  // Never drop a fact in silence: when a word has no place here, let studies() keep it.
  const used=new Set(norm(out).match(/[a-z0-9]+/g))
  const loose=norm(s).match(/[a-z0-9]+/g).filter(w=>!used.has(w)&&!/^(e|eu|o|a|os|as|na|no|do|da|de|em|um|uma|ja|so|ate|la|foi|fui|bom|olha|entao|depois|tambem|com|pelo|pela|estudei|estudo|estudando|estou|fiz|faco|fazendo|tenho|tive|ensino|grau|primeiro|segundo|parei|desisti|tranquei|larguei|nao|terminei|terminando|conclui|completei|formei|formad[ao]|me|complet[ao]|incomplet[ao]|cursando|andamento|ainda|serie|ano|curso|sim)$/.test(w))
  return loose.length?null:out
 }
 const heads='atendimento|informatica|computacao|excel|word|planilhas?|ingles|espanhol|libras|culinaria|confeitaria|panificacao|salgados|bolos|costura|corte e costura|manicure|unhas?|maquiagem|depilacao|barbearia|cabelos?|eletrica|hidraulica|mecanica|solda|seguranca|vigilante|primeiros socorros|cuidador(?:a)?|enfermagem|administracao|logistica|vendas|telemarketing|recepcao|estetica|hotelaria|barbeiro|cabeleireir[oa]|gastronomia|garcom|farmacia|radiologia|contabilidade|recursos humanos|departamento pessoal|robotica|programacao|eletricista|recepcionista|marketing|fotografia|design|empilhadeira|direcao|empreendedorismo|jardinagem|pintura|artesanato|python|power bi|tableau|sql'
 function courses(text){
  const s=clean(text)
  const pieces=s.split(/\s*[,;]\s*|\s+e\s+/i),known=x=>new RegExp('^(?:'+heads+')\\b').test(norm(x))||isRole(x)
  if(/\b(nao|nunca)\b/.test(norm(s))||!/\b(curso|cursos|fiz|aprendi)\b/i.test(s)&&!(pieces.length>1&&pieces.every(known)))return null
  const plural=/\bcursos\b/i.test(s),pair=/^(corte e costura|hotelaria e turismo|saude e seguranca|higiene e seguranca|unhas? e cabelos?|cama e mesa|carga e descarga|compra e venda|portaria e )/
  const body=s.replace(/\s+e\s+(?:um|uma|outr[oa])\s+(?:curso\s+)?(?:de|em)\s+/gi,'\n').replace(/\b(?:e\s+)?(?:(?:eu\s+)?(?:também\s+)?(?:já\s+)?fiz\s+(?:também\s+)?(?:(?:um|uns|o|os|alguns)\s+)?(?:cursos?\s*)?|(?:um\s+|o\s+)?cursos?\s+)(?:(?:de|em|a|o|para)\s+)?/gi,'\n')
  const out=[]
  for(const part of body.split(/[\n,;]+|\.\s+/)){
   let list=words(part.replace(/[.]$/,'')),start=0
   for(let n=1;n<list.length;n++){
    const w=norm(list[n])
    if(w!=='e'&&w!=='de'&&w!=='tambem')continue
    let to=n
    while(/^(e|de|tambem|em|outro)$/.test(norm(list[to]||'')))to++
    const after=norm(list.slice(to).join(' ')),before=norm(list.slice(start,n).join(' '))
    const starts=new RegExp('^(?:'+heads+')\\b').test(after)||typeof vocabulary!=='undefined'&&[...vocabulary.roles.keys()].some(r=>after===r||after.startsWith(r+' '))
    const role=typeof vocabulary!=='undefined'&&vocabulary.roles.has(before)
    // "de" joins words ("atendimento de vendas") unless a full course came before it.
    if(pair.test(norm(list.slice(start).join(' '))))continue
    if((starts||w==='e'&&(plural||isRole(before)))&&(w!=='de'||role||new RegExp('^(?:'+heads+')$').test(before)&&!/^(atendimento|vendas|seguranca|administracao|cuidador|cuidadora)$/.test(before))){
     out.push(list.slice(start,n).join(' '));start=to;n=to
    }
   }
   out.push(list.slice(start).join(' '))
  }
  const lines=[...new Set(out.map(x=>cap(x.replace(/\s+(?:e|de|em)$/i,'').trim())).filter(Boolean))]
  return lines.length?lines:null
 }
 // Draft for one section, in the shape reviewSpeech returns. Null when rules do not apply.
 function draft(text,field){
  const warnings=[]
  let result=null
  if(field===3){
   const jobs=story(text)||(branded(text)&&tasks(text).unknown.length?employers(text).map(name=>({name,role:'',period:'',tasks:[],unknown:[]})):null)
   if(jobs){
    result=compose(jobs)
    if(jobs.length>1)warnings.push('Entendi '+jobs.length+' trabalhos. Use a entrevista para dizer a função e o período de cada um.')
    if(jobs.some(j=>j.unknown.length))warnings.push('Confira os trechos que mantive como você falou.')
   }
  }
  if(!result&&(field===3||field===5)){
   // "Sem organizar" at the start of a list of skills is a misheard "sei organizar".
   const first=text.match(/^\s*(?:eu\s+)?sem\s+(\S+)/i),misheard=field===5&&first&&infinitive(norm(first[1]))
   if(misheard)warnings.push('Ouvi “sem '+first[1]+'” e entendi “sei '+first[1]+'”. Confira.')
   const work=tasks(misheard?text.replace(/\bsem\b/i,'sei'):text)
   if(work.fixes.length)warnings.push(heard(work.fixes)+' Confira.')
   if(work.unknown.length<work.lines.length){
    result=work.lines.map(s=>'• '+s).join('\n')
    if(work.unknown.length)warnings.push('Confira o que mantive como você falou: “'+work.unknown.join('”, “').slice(0,160)+'”.')
   }
  }
  if(field===4){
   result=education(text)
   const all=result?null:studies(text)
   if(all){
    result=composeStudies(all)
    if(all.list.some(x=>!x.status))warnings.push('Diga se terminou ou ainda está cursando.')
    if(all.extra.length)warnings.push('Confira o que mantive como você falou: “'+all.extra.join('”, “').slice(0,160)+'”.')
   }
  }
  if(field===6&&!/\btabl[oô]\b/i.test(text)){const list=courses(text);if(list){
   result=list.map(s=>'• '+s).join('\n')
   const both=list.find(x=>/\se\s/.test(x)&&!/corte e costura/i.test(x))
   if(both)warnings.push('Se “'+both+'” são dois cursos, coloque um em cada linha.')
  }}
  if(!result)return null
  const same=s=>norm(s).replace(/[•\s]+/g,' ').trim()
  return same(result)===same(text)&&!warnings.length?null:{draft:result,warnings,auto:true}
 }
 return {draft,story,parse,clean,tasks,places,period,splitPeriods,role:cleanRole,compose,structured,name,contact,shortPhone,goal,goals,status,education,studies,composeStudies,courses,incomplete,employers,branded,repair,heard,norm}
})()
