// Documentos inventados. Rodar: node testes/comparar.test.mjs
import {compareDocs,answer,sentence,headline,words,facts} from '../comparar.mjs'
let bad=0,n=0
const eq=(label,got,want)=>{n++;if(JSON.stringify(got)!==JSON.stringify(want)){bad++;console.log('FALHA',label,'\n  veio    ',JSON.stringify(got),'\n  esperado',JSON.stringify(want))}}
// Quebra o texto em linhas de uma página, como o PDF faz. "# " marca título.
const page=(text,width=60,size=11)=>{
 const out=[];let y=800
 for(const p of text.split('\n')){
  const big=p.startsWith('# '),z=big?size*1.4:size;let line=''
  const flush=()=>{if(line){out.push({text:line,x:50,y,size:z,right:50+line.length*5});y-=z*1.3;line=''}}
  for(const w of p.replace('# ','').split(' ')){if((line+' '+w).length>width)flush();line=(line+' '+w).trim()}
  flush();y-=8
 }
 return out
}
const say=r=>r.changes.map(sentence)
const contract=(value,day,extra='',term='O contrato dura 12 meses.')=>'# Do objeto\nA contratada fará a limpeza do prédio da empresa três vezes por semana, sempre no período da manhã.\n# Do pagamento\nO valor mensal é de R$ '+value+', pago até o dia '+day+' de março de cada ano por depósito em conta.\n'+extra+'# Do prazo\n'+term
let r=compareDocs([page(contract('1.200,00','5'))],[page(contract('1.200,00','5'),38)])
eq('quebra de linha não conta',headline(r),'O texto é igual nas duas versões.')
r=compareDocs([page(contract('1.200,00','5'))],[page(contract('1.350,00','10'),44)])
eq('valor e data',say(r),['Valor: de R$ 1.200,00 para R$ 1.350,00. Data: de 5 de março para 10 de março'])
eq('parte certa',r.changes[0].section,'Do pagamento')
eq('partes iguais',r.untouched,['Do objeto','Do prazo'])
r=compareDocs([page(contract('1.200,00','5'))],[page(contract('1.200,00','5','# Da multa\nO atraso gera multa de 2% ao mês.\n','O contrato não dura 12 meses.'))])
eq('cláusula nova',say(r),['Entrou: O atraso gera multa de 2% ao mês.','Acrescentou “não”'])
eq('avisa a negação',r.changes[1].negation,true)
const ask=q=>answer(q,r).changes.map(sentence)
eq('o que entrou',ask('o que entrou de novo?').length,2)
eq('o que saiu',ask('o que saiu?'),[])
eq('pergunta geral',answer('o que mudou entre as versões?',r).general,true)
eq('cláusula só mudou de número',compareDocs([page('# Cláusula 1 - Do objeto\nLimpeza do prédio.\n# Cláusula 2 - Da rescisão\nCancelamento livre.')],[page('# Cláusula 1 - Do objeto\nLimpeza do prédio.\n# Cláusula 2 - Do reajuste\nReajuste anual.\n# Cláusula 3 - Da rescisão\nCancelamento proibido.')]).untouched,['Cláusula 1 - Do objeto'])
eq('multa',ask('mudou alguma coisa na multa?'),['Entrou: O atraso gera multa de 2% ao mês.'])
eq('sem resposta não inventa',ask('mudou o foro?'),[])
// Mesmos blocos em outra ordem, com outro modelo.
const cv=(goal,jobs,extra='')=>'# CONTATO\n(11) 90000-0000\n# EXPERIÊNCIA PROFISSIONAL\n'+jobs+'\n# FORMAÇÃO ACADÊMICA\nEnsino médio, concluído'+extra
const A=[[{text:'Maria Exemplo',x:50,y:820,size:26,right:200},{text:'Faxineira',x:50,y:800,size:15,right:120},{text:'(11) 90000-0000',x:50,y:785,size:11,right:150},...page('# Formação acadêmica\nEnsino médio, concluído\n# Experiência profissional\nCasas Exemplo\nMercado Modelo')]]
const B=[[{text:'Maria Exemplo',x:50,y:820,size:30,right:200},{text:'Atendente de loja',x:50,y:800,size:15,right:160},...page(cv('','Casas Exemplo\nPadaria Modelo'))]]
r=compareDocs(A,B)
eq('currículo reconhecido',r.cv,true)
eq('currículo em outro modelo',r.changes.map(c=>[c.section,!!c.old,!!c.next]),[['Objetivo',true,true],['Experiência profissional',true,true]])
eq('objetivo',answer('mudou o objetivo?',r).changes[0].next.text,'Atendente de loja')
eq('documento sem relação',compareDocs([page('Receita de bolo.\nBata os ovos.\nPeneire a farinha.\nAsse por uma hora.\nDeixe esfriar.\nSirva com café.\nGuarde na geladeira.')],[page('Ata da reunião.\nPresentes os sócios.\nLida a pauta.\nVotada a proposta.\nMarcado novo encontro.\nEncerrada a sessão.\nAssinaram todos.')]).unrelated,true)
eq('fatos',facts('R$ 10,50 em 3 dias, 5%').map(f=>f.kind),['valor','porcentagem','prazo'])
eq('palavras',words('taxa de vinte reais','taxa de trinta reais').map(w=>w.op),[0,-1,1,0])
// Documento longo termina rápido.
const long=k=>Array.from({length:60},(_,i)=>page(Array.from({length:25},(_,j)=>'Item '+i+' ponto '+j+' trata do assunto '+(i*31+j*7)%97+' com detalhe '+(j===3&&i%10===0?k:'comum')+' e segue adiante.').join('\n')))
const t=Date.now();r=compareDocs(long('antigo'),long('novo'));eq('60 páginas',r.changes.length,6);eq('tempo',Date.now()-t<5000,true)
console.log(n-bad+' de '+n+' certas · 60 páginas em '+(Date.now()-t)+' ms');process.exit(bad?1:0)
