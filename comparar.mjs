// Compare two PDFs by subject, not by word position. Rules only, no AI.
export const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const key=s=>norm(s).replace(/^[\s•●▪·*–-]+/,'').replace(/[^\p{L}\d%$@]+/gu,' ').trim()
const count=s=>s.split(/\s+/).filter(Boolean).length

// ---- From a PDF page to lines. pdf.js returns pieces in drawing order, which keeps columns apart.
export function toLines(items){
 const lines=[]
 let line=null
 for(const {str,transform,width} of items){
  if(!str.trim()){if(line&&str)line.text+=' ';continue}
  const size=Math.hypot(transform[2],transform[3])||10,x=transform[4],y=transform[5]
  const gap=line?x-line.right:0
  if(line&&Math.abs(y-line.y)<line.size*.5&&gap>-line.size&&gap<line.size*2.2){
   line.text+=(gap>size*.18&&!/\s$/.test(line.text)?' ':'')+str;line.right=x+width
  }else lines.push(line={text:str,x,y,size,right:x+width})
 }
 return lines.map(l=>({...l,text:l.text.replace(/\s+/g,' ').trim()}))
}

// ---- From lines to subjects
const resume=[
 [/^(experiencias?( profissiona(l|is))?|historico profissional)$/,'Experiência profissional'],
 [/^(formacao( academica)?|escolaridade|educacao)$/,'Formação'],
 [/^(habilidades|competencias)( .*)?$/,'Habilidades'],
 [/^(cursos?( .*)?|projetos)$/,'Cursos e projetos'],
 [/^(contatos?|dados pessoais)$/,'Contato'],
 [/^objetivos?( profissiona(l|is))?$/,'Objetivo'],
 [/^idiomas$/,'Idiomas']
]
const bullet=/^\s*[•●▪*–-]\s+/
const starts=/^\s*(?:[•●▪*–-]\s|\(?[a-z\d]{1,3}[).]\s|\d+(?:\.\d+)+\s|§|art(?:igo)?\.?\s*\d|cláusula|parágrafo|[A-ZÀ-Ú][\p{L} ]{2,28}:\s)/iu
// Running headers and footers live in the first and last lines of a page.
const edge=(lines,n)=>n<2||n>=lines.length-2
export function units(pages){
 const sizes=new Map(),seen=new Map()
 pages.forEach(lines=>{
  for(const l of lines){const z=Math.round((l.size||10)*2)/2;sizes.set(z,(sizes.get(z)||0)+l.text.length)}
  for(const t of new Set(lines.filter((l,n)=>edge(lines,n)).map(l=>key(l.text).replace(/\d+/g,'#'))))seen.set(t,(seen.get(t)||0)+1)
 })
 const body=[...sizes].sort((a,b)=>b[1]-a[1])[0]?.[0]||10
 const style=l=>Math.round((l.size||10)*2)/2+(l.text===l.text.toUpperCase()?'A':'a')
 const short=l=>l.text.length<=80&&count(l.text)<=11&&!/[.,;]$/.test(l.text)&&/\p{L}{3}/u.test(l.text)&&!bullet.test(l.text)
 const known=l=>short(l)&&resume.find(([re])=>re.test(key(l.text)))?.[1]
 const numbered=l=>short(l)&&/^(cláusula|capítulo|seção|título|anexo)\b/i.test(l.text)
 const looks=l=>short(l)&&((l.size||10)>body*1.12||l.text===l.text.toUpperCase()&&/\p{L}{4}/u.test(l.text)&&count(l.text)<9)
 const styles=new Map()
 for(const l of pages.flat())if(looks(l))styles.set(style(l),(styles.get(style(l))||0)+1)
 const cv=new Set(pages.flat().map(known).filter(Boolean)).size>1
 // A heading style must repeat. Otherwise it is a title or a highlighted line.
 const heading=l=>(cv||looks(l))&&known(l)||(numbered(l)||!cv&&looks(l)&&styles.get(style(l))>1?l.text.replace(/:$/,''):'')
 const paragraphs=[],repeated=new Set()
 let section='',open=null
 pages.forEach((lines,page)=>{
  const widest=new Map()
  for(const l of lines){const c=Math.round((l.x||0)/12);widest.set(c,Math.max(widest.get(c)||0,l.right||0))}
  let before=null
  for(const [n,l] of lines.entries()){
   const k=key(l.text),mask=k.replace(/\d+/g,'#')
   if(!k||/^(pagina )?#( (de )?#)?$/.test(mask)&&!/[$%]/.test(l.text)&&k.length<18&&(l.y<60||/pag/.test(k)))continue
   // Running headers and footers count once.
   if(pages.length>2&&edge(lines,n)&&l.text.length<90&&seen.get(mask)>=Math.max(3,pages.length*.6)){if(repeated.has(mask))continue;repeated.add(mask)}
   const title=heading(l)
   if(title){
    section=title;open=null;before=l
    if(!cv)paragraphs.push({text:l.text,page,last:page,section,size:l.size||10,heading:true})
    continue
   }
   const full=before&&(before.right===undefined?before.text.length>60:before.right>=Math.min(widest.get(Math.round((before.x||0)/12))||0,before.right+1)-before.size*7)
   const near=before&&(l.y===undefined||before.y-l.y>0&&before.y-l.y<before.size*1.9&&Math.abs(before.size-l.size)<.6)
   const across=open&&!before&&/[\p{Ll},]$/u.test(open.text)&&/^\p{Ll}/u.test(l.text)
   if(open&&!starts.test(l.text)&&(across||near&&full&&!/[.;:!?]$/.test(open.text)||near&&/^\p{Ll}/u.test(l.text)&&full)){
    open.text=/\p{L}-$/u.test(open.text)&&/^\p{Ll}/u.test(l.text)?open.text.slice(0,-1)+l.text:open.text+' '+l.text
    open.last=page
   }else paragraphs.push(open={text:l.text,page,last:page,section,size:l.size||10})
   before=l
  }
 })
 const list=[]
 for(const p of paragraphs){
  if(p.heading){list.push(p);continue}
  const text=p.text.replace(bullet,'')
  // One sentence per unit, so a change in a long clause points to its sentence.
  for(const s of text.split(/(?<=[\p{Ll}\d)][.;!?])\s+(?=[\p{Lu}(])/u))if(key(s))list.push({...p,text:s.trim()})
 }
 if(cv){
  const top=list.filter(u=>!u.section),largest=Math.max(...top.map(u=>u.size))
  for(const u of top)u.section=/@|\d{4}[\s-]*\d{4}/.test(u.text)?'Contato':u.size===largest?'Nome':'Objetivo'
 }
 return {list,cv}
}

// ---- Facts that matter most when they change
const months='janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro'
const kinds=[
 ['valor',/(?:R\$|US\$|€)\s?\d[\d.]*(?:,\d+)?(?:\s(?:mil|milh(?:ão|ões)|bilh(?:ão|ões)))?/g],
 ['porcentagem',/\d+(?:[.,]\d+)?\s?%/g],
 ['data',new RegExp('\\b\\d{1,2}º?\\s+de\\s+(?:'+months+')(?:\\s+de\\s+\\d{4})?|\\b\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\b|\\b(?:'+months+')\\s+(?:de\\s+)?\\d{4}','gi')],
 ['prazo',/\b\d+\s*(?:\([^)]*\)\s*)?(?:dias?(?:\s+(?:úteis|corridos))?|meses|m[eê]s|anos?|horas?|semanas?)\b/gi],
 ['telefone',/\(?\d{2}\)?\s?9?\d{4}[\s-]*\d{4}\b/g],
 ['número',/\b\d+(?:[.,]\d+)*\b/g]
]
export function facts(text){
 const found=[]
 let rest=text
 for(const [kind,re] of kinds)rest=rest.replace(re,m=>{found.push({kind,text:m.trim()});return ' # '})
 return found
}
// Word by word, only inside one pair of sentences.
export function words(a,b){
 const cut=s=>s.match(/\S+/g)||[],x=cut(a),y=cut(b),same=(p,q)=>key(p)===key(q)&&(key(p)||p===q)
 if(x.length*y.length>4e5)return [{text:a,op:-1},{text:b,op:1}]
 const t=Array.from({length:x.length+1},()=>new Uint16Array(y.length+1))
 for(let i=x.length-1;i>=0;i--)for(let j=y.length-1;j>=0;j--)t[i][j]=same(x[i],y[j])?t[i+1][j+1]+1:Math.max(t[i+1][j],t[i][j+1])
 const out=[],push=(text,op)=>{const l=out[out.length-1];l&&l.op===op?l.text+=' '+text:out.push({text,op})}
 let i=0,j=0
 while(i<x.length||j<y.length){
  if(i<x.length&&j<y.length&&same(x[i],y[j])){push(y[j],0);i++;j++}
  else if(j>=y.length||i<x.length&&t[i+1][j]>=t[i][j+1])push(x[i++],-1)
  else push(y[j++],1)
 }
 return out
}
function describe(old,next){
 const a=facts(old.text),b=facts(next.text),notes=[]
 for(const kind of new Set([...a,...b].map(f=>f.kind))){
  const only=(m,n)=>m.filter(f=>f.kind===kind&&!n.some(g=>g.kind===kind&&key(g.text)===key(f.text))).map(f=>f.text)
  const gone=only(a,b),came=only(b,a)
  if(gone.length&&came.length)notes.push({kind,from:gone.join(', '),to:came.join(', ')})
 }
 const no=s=>(norm(s).match(/\b(nao|nunca|vedad[oa]|proibid[oa]|exceto|salvo)\b/g)||[]).sort().join()
 return {notes,negation:no(old.text)!==no(next.text)}
}
const merge=list=>({...list[0],text:list.map(u=>u.text).join(' · '),last:list[list.length-1].last})

// ---- Main
export function compareDocs(pagesA,pagesB){
 const A=units(pagesA),B=units(pagesB),a=A.list,b=B.list
 for(const u of [...a,...b]){u.key=key(u.text);u.words=new Set(u.key.split(' '));u.sec=key(u.section).replace(/^(clausula|capitulo|secao|titulo|anexo)?\s*(\d+[ao]?|[ivxl]+|primeira|segunda|terceira|quarta|quinta|sexta|setima|oitava|nona|decima)?\s+(?=\S)/,'');if(u.heading)u.key='titulo '+u.sec}
 const pairs=[],link=(x,y,same)=>{x.pair=y;y.pair=x;pairs.push({old:x,next:y,same})}
 let moved=0
 // 1. Same text. Prefer the same subject, accept anywhere.
 const index=new Map()
 for(const y of b){if(!index.has(y.key))index.set(y.key,[]);index.get(y.key).push(y)}
 for(const strict of [true,false])for(const x of a){
  if(x.pair)continue
  const y=index.get(x.key)?.find(y=>!y.pair&&(!strict||y.sec===x.sec))
  if(y){link(x,y,true);if(!strict)moved++}
 }
 const left=()=>[a.filter(x=>!x.pair&&!x.used),b.filter(y=>!y.pair&&!y.used)]
 // 2. Same wording with something changed.
 let [ra,rb]=left()
 const rare=new Map()
 rb.forEach((y,n)=>{for(const w of y.words){if(!rare.has(w))rare.set(w,[]);rare.get(w).push(n)}})
 const scores=[],label=u=>u.text.match(/^([\p{L} ]{3,30}):\s/u)?.[1]
 for(const x of ra){
  const hits=new Map()
  for(const w of x.words){const at=rare.get(w);if(at&&(at.length<60||rb.length<300))for(const n of at)hits.set(n,(hits.get(n)||0)+1)}
  for(const [n,c] of hits){
   const y=rb[n],near=x.sec===y.sec,named=near&&label(x)&&key(label(x))===key(label(y)||'')
   const s=2*c/(x.words.size+y.words.size)+(near?.12:0)+(named?.4:0)
   if(s>=.55)scores.push([s,x,y])
  }
 }
 for(const [,x,y] of scores.sort((p,q)=>q[0]-p[0]))if(!x.pair&&!y.pair)link(x,y,false)
 const changes=[]
 const add=(old,next,extra)=>changes.push({section:next?.section||old?.section||'',old:old&&{text:old.text,page:old.page,last:old.last},next:next&&{text:next.text,page:next.page,last:next.last},...extra,at:next?b.indexOf(next.first||next):a.indexOf(old.first||old)})
 for(const {old,next,same} of pairs)if(!same){
  const d=describe(old,next)
  add(old,next,{...d,words:words(old.text,next.text)})
 }
 // 3. One text broken into pieces, or pieces joined into one.
 ;[ra,rb]=left()
 for(const [big,small,flip] of [[ra,rb,false],[rb,ra,true]])for(const x of big){
  if(x.used||x.words.size<4)continue
  const inside=small.filter(y=>!y.used&&y.sec===x.sec&&y.key.length>3&&(' '+x.key+' ').includes(' '+y.key+' '))
  if(!inside.length)continue
  x.used=true;inside.forEach(y=>{y.used=true})
  const joined={...merge(inside),first:inside[0]}
  if(inside.map(y=>y.key).join(' ')===x.key)continue
  add(...(flip?[joined,x]:[x,joined]),{notes:[],rewritten:true})
 }
 // 4. Subjects that hold a single answer: show before and after together.
 ;[ra,rb]=left()
 for(const s of ['Nome','Objetivo','Contato']){
  const x=ra.filter(u=>u.section===s),y=rb.filter(u=>u.section===s)
  if(!x.length||!y.length)continue
  ;[...x,...y].forEach(u=>{u.used=true})
  const m={...merge(x),first:x[0]},n={...merge(y),first:y[0]}
  add(m,n,{notes:describe(m,n).notes,replaced:true})
 }
 ;[ra,rb]=left()
 // The title of a new or removed part goes without saying when its text is listed.
 const plain=list=>list.filter(u=>!u.heading||!list.some(v=>!v.heading&&v.section===u.section))
 for(const x of plain(ra))add(x,null,{notes:[]})
 for(const y of plain(rb))add(null,y,{notes:[]})
 const order=[...new Set([...b,...a].map(u=>u.section))]
 changes.sort((p,q)=>order.indexOf(p.section)-order.indexOf(q.section)||(p.next?0:1)-(q.next?0:1)||p.at-q.at)
 const equal=pairs.filter(p=>p.same).length,total=Math.max(a.length,b.length)
 const near=pairs.length/Math.max(1,Math.min(a.length,b.length))
 return {changes,equal,total,moved,cv:A.cv&&B.cv,unrelated:!(A.cv&&B.cv)&&total>5&&near<.12,sections:order,untouched:[...new Set(b.map(u=>u.section))].filter(s=>{
  // Compare without the number: a clause may only have moved down.
  const sec=b.find(u=>u.section===s).sec
  return s&&a.some(u=>u.sec===sec)&&![...a,...b].some(u=>u.sec===sec&&changes.some(c=>c.section===u.section))
 })}
}

// ---- Plain words
const clip=(s,n=90)=>s.length>n?s.slice(0,n).replace(/\s+\S*$/,'')+'…':s
const names={valor:'Valor',porcentagem:'Porcentagem',data:'Data',prazo:'Prazo',telefone:'Telefone','número':'Número'}
export function sentence(c){
 if(!c.old)return 'Entrou: '+clip(c.next.text)
 if(!c.next)return 'Saiu: '+clip(c.old.text)
 if(c.notes?.length)return c.notes.map(n=>names[n.kind]+': de '+n.from+' para '+n.to).join('. ')
 if(c.words&&!c.rewritten){
  const gone=c.words.filter(w=>w.op<0).map(w=>w.text).join(' … '),came=c.words.filter(w=>w.op>0).map(w=>w.text).join(' … ')
  if(gone&&came)return 'Trocou “'+clip(gone,60)+'” por “'+clip(came,60)+'”'
  if(came)return 'Acrescentou “'+clip(came)+'”'
  if(gone)return 'Tirou “'+clip(gone)+'”'
  return 'Mudou só a pontuação'
 }
 return 'Antes: “'+clip(c.old.text,70)+'”. Agora: “'+clip(c.next.text,70)+'”'
}
export function weight(c){
 return (c.negation?8:0)+(c.notes||[]).reduce((n,f)=>n+({valor:6,porcentagem:5,data:5,prazo:5,telefone:4}[f.kind]||2),0)+(c.replaced?4:0)+(!c.old||!c.next?1:0)
}
export function headline(r){
 if(!r.changes.length)return 'O texto é igual nas duas versões.'
 const parts=new Set(r.changes.map(c=>c.section).filter(Boolean)),n=r.changes.length
 const size=r.unrelated?'Os documentos são muito diferentes. Confira se são versões do mesmo arquivo.':n===1?'Encontrei 1 mudança no texto.':'Encontrei '+n+' mudanças no texto'+(parts.size>1?', em '+parts.size+' partes.':'.')
 return size
}
// Answer a question from the comparison. Never guesses: it filters what was found.
const subjects=[
 ['valor',/\b(valor|valores|preco|precos|custo|custa|reais|dinheiro|taxa|multa|pagar|pagamento|mensalidade|aluguel|salario)\b/,c=>c.notes.some(n=>n.kind==='valor'||n.kind==='porcentagem')||(!c.old||!c.next)&&facts((c.old||c.next).text).some(f=>f.kind==='valor')],
 ['data ou prazo',/\b(datas?|prazos?|quando|dias?|periodos?|vencimento|vence|vigencia)\b/,c=>c.notes.some(n=>n.kind==='data'||n.kind==='prazo')||(!c.old||!c.next)&&facts((c.old||c.next).text).some(f=>f.kind==='data'||f.kind==='prazo')]
]
const empty=new Set('a o as os e um uma de do da dos das para por que qual quais quem em no na nos nas como quando com se sobre ha tem foi foram isso este esta entre ao mais me fala diga houve algo alguma algum versao versoes documento documentos pdf pdfs arquivo arquivos curriculo curriculos contrato texto novo nova antigo antiga anterior mudou mudaram mudanca mudancas mudar diferenca diferencas diferente alteracao alteracoes alterado alterou comparar compare explique mostre principais resumo resuma dois duas outro outra'.split(' '))
export function answer(question,r){
 const q=norm(question)
 if(/\b(visual|cor|cores|template|layout|aparencia|foto|fotos|imagem|imagens|design|letra|formato)\b/.test(q))return {title:'Sobre o visual',visual:true,changes:[]}
 if(/\b(saiu|sairam|removid|remov|tirou|tiraram|retirad|apag|sumiu|excluid|faltando)/.test(q))return {title:'O que saiu',changes:r.changes.filter(c=>!c.next||c.words?.some(w=>w.op<0)&&!c.words.some(w=>w.op>0))}
 if(/\b(entrou|entraram|incluid|inclui|acrescent|adicion|apareceu)|\btem de novo\b|\bo que (?:ha|e) (?:de )?novo\b/.test(q))return {title:'O que entrou',changes:r.changes.filter(c=>!c.old||c.words?.some(w=>w.op>0)&&!c.words.some(w=>w.op<0))}
 const terms=(q.match(/[a-z0-9]+/g)||[]).filter(w=>w.length>2&&!empty.has(w)).map(w=>w.replace(/s$/,''))
 const bySection=r.sections.filter(s=>s&&terms.some(t=>key(s).split(' ').some(w=>w.replace(/s$/,'')===t||t.length>5&&w.startsWith(t.slice(0,6)))))
 if(bySection.length)return {title:bySection.join(' e '),changes:r.changes.filter(c=>bySection.includes(c.section))}
 for(const [name,re,test] of subjects)if(re.test(q))return {title:'Mudanças de '+name,changes:r.changes.filter(test)}
 if(!terms.length)return {title:'',general:true,changes:r.changes}
 return {title:'Sobre “'+terms.join(' ')+'”',search:true,changes:r.changes.filter(c=>{const t=key((c.old?.text||'')+' '+(c.next?.text||''));return terms.some(w=>t.includes(w))})}
}
