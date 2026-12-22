// Páginas de entrada para quem chega pelo Google. Edite o texto aqui e rode: node paginas.mjs
import fs from 'node:fs'
const SITE='https://danimaciel.github.io/folio-pdf/'
const pages=[
{slug:'curriculo-por-voz',link:'Fazer currículo falando',title:'Fazer currículo falando, grátis e sem cadastro | VozAlta',
 h1:'Faça seu currículo falando',description:'Responda às perguntas por voz ou texto e baixe seu currículo em PDF. Grátis, sem cadastro, no celular ou no computador.',
 lead:'Você responde às perguntas do seu jeito, falando ou escrevendo. O VozAlta organiza as respostas e você baixa o currículo em PDF. É grátis e não precisa de cadastro.',
 go:'../curriculo/',button:'Começar meu currículo',
 body:`<h2>Como funciona</h2>
<ol><li>Toque em <b>Começar meu currículo</b>.</li><li>Responda uma pergunta por vez: nome, contato, trabalho que procura, experiências, estudos e cursos.</li><li>Confira o texto. Você pode corrigir qualquer parte.</li><li>Escolha um dos oito modelos e baixe o PDF.</li></ol>
<h2>Não precisa falar bonito</h2>
<p>Fale como você conta para alguém: “trabalhei na padaria dois anos, atendia no balcão e fazia a limpeza”. O VozAlta separa os lugares, as datas e as tarefas. Se faltar alguma coisa, como a função ou o período, ele pergunta.</p>
<p>Quando não entende um trecho, ele deixa como você falou e pede para conferir. Ele não inventa experiência.</p>
<h2>O que vale colocar</h2>
<ul><li>Trabalho com carteira assinada, bico, diária e trabalho por conta própria.</li><li>Ajuda em negócio da família e trabalho voluntário.</li><li>Cursos rápidos, mesmo sem certificado, desde que você diga isso.</li></ul>
<p>Não coloque CPF, RG nem endereço completo. Cidade, telefone e e-mail bastam para a empresa falar com você.</p>`,
 faq:[['É grátis mesmo?','Sim. Você cria, corrige e baixa o PDF sem pagar e sem criar conta.'],
 ['Funciona no celular?','Sim. A voz depende do navegador. Se ela falhar, use o microfone do teclado ou escreva.'],
 ['Para onde vai o que eu falo?','O navegador pode enviar sua voz ao serviço de reconhecimento do fabricante para virar texto. O VozAlta não guarda a gravação. As respostas ficam salvas só no seu aparelho, por até 15 dias.'],
 ['Estou usando o celular de outra pessoa. E agora?','No fim, toque em Limpar currículo. Isso apaga as respostas do aparelho.']]},
{slug:'curriculo-primeiro-emprego',link:'Currículo para o primeiro emprego',title:'Currículo para primeiro emprego: o que colocar | VozAlta',
 h1:'Currículo para o primeiro emprego',description:'O que colocar no currículo quando você nunca trabalhou, com exemplos simples. Monte o seu grátis, por voz ou texto, e baixe em PDF.',
 lead:'Nunca trabalhou com carteira assinada? Dá para fazer um bom currículo mesmo assim. Veja o que colocar e monte o seu, grátis e sem cadastro.',
 go:'../curriculo/',button:'Montar meu currículo',
 body:`<h2>O que colocar quando não há experiência</h2>
<ul><li><b>Contato:</b> nome, telefone com DDD, e-mail e cidade.</li><li><b>Objetivo:</b> a vaga que você procura, como atendente de loja ou auxiliar de cozinha.</li><li><b>Estudos:</b> até onde estudou, a escola e se já terminou ou ainda está cursando.</li><li><b>O que você sabe fazer:</b> atender pessoas, usar o computador, cozinhar, organizar, cuidar de crianças.</li><li><b>Cursos e projetos:</b> cursos rápidos, trabalho voluntário, projetos da escola ou da igreja.</li></ul>
<h2>Experiência também é o que você já fez sem carteira</h2>
<p>Vender doces, ajudar na loja da família, cuidar de uma criança da vizinha ou fazer bicos mostra responsabilidade. Diga o que você fazia e por quanto tempo. Por exemplo:</p>
<blockquote>Venda de bolos por conta própria<br>Período: 2024 a 2025<br>Preparo, atendimento a clientes e entrega</blockquote>
<h2>O que evitar</h2>
<ul><li>Inventar emprego ou curso. A empresa pode perguntar na entrevista.</li><li>Colocar CPF, RG ou endereço completo.</li><li>Passar de uma página. Para o primeiro emprego, uma costuma bastar.</li><li>Deixar telefone errado. Confira número por número.</li></ul>
<h2>Não sabe dizer no que é bom?</h2>
<p>No VozAlta, toque em <b>Descubra suas habilidades</b>. São perguntas sobre a sua rotina que você responde com “sim” ou “não”. No fim, você escolhe o que quer incluir.</p>`,
 faq:[['Posso pular a parte de experiência?','Pode. O currículo sai só com as partes que você preencher.'],
 ['Preciso colocar foto?','Só se a vaga pedir ou se você quiser. No VozAlta, a foto é opcional.'],
 ['Preciso pagar para baixar?','Não. O PDF é grátis e não precisa de cadastro.']]},
{slug:'comparar-pdf',link:'Comparar dois PDFs',title:'Comparar dois PDFs e ver o que mudou, grátis | VozAlta',
 h1:'Compare dois PDFs e veja o que mudou',description:'Escolha duas versões de um contrato, edital ou currículo e veja o que entrou, saiu ou mudou. Grátis, sem cadastro e sem enviar o arquivo.',
 lead:'Escolha a versão antiga e a nova. O VozAlta mostra, parte por parte, o que entrou, o que saiu e o que mudou. O arquivo não sai do seu aparelho.',
 go:'../#comparar',button:'Comparar dois PDFs',
 body:`<h2>Como comparar</h2>
<ol><li>Toque em <b>Comparar dois PDFs</b> e escolha os dois arquivos. Se só conseguir escolher um, abra o segundo em <b>Adicionar PDFs</b>.</li><li>Confira qual é a versão antiga e qual é a nova. Dá para inverter com um toque.</li><li>Leia o resumo e toque em uma mudança para abrir a página.</li></ol>
<h2>Bom para contratos</h2>
<p>Recebeu uma nova versão para assinar? O VozAlta destaca trocas de valor, porcentagem, data e prazo. Por exemplo: “Valor: de R$ 1.200,00 para R$ 1.350,00”. Ele também avisa quando entra ou sai uma palavra como “não”, que pode inverter o sentido de uma frase.</p>
<p>Você pode perguntar “o que saiu?”, “mudou o prazo?” ou “mudou o valor?”. A resposta vem da comparação, sem baixar nada.</p>
<h2>O que ele não faz</h2>
<ul><li>Não diz se a mudança é boa ou ruim para você. Em caso de dúvida sobre um contrato, procure orientação jurídica. A Defensoria Pública atende de graça quem não pode pagar.</li><li>Pode separar mal o texto de tabelas e de páginas muito enfeitadas.</li><li>Em PDF escaneado, é preciso reconhecer o texto antes. O VozAlta também faz isso, mas pode errar letras e números.</li></ul>`,
 faq:[['Meu arquivo é enviado para algum lugar?','Não. A comparação acontece no seu navegador.'],
 ['E se o visual do documento mudou?','O VozAlta compara o texto por assunto, mesmo que a ordem ou o modelo seja outro. Também mostra a primeira página das duas versões lado a lado.'],
 ['Serve para arquivo do Word?','Só para PDF. No Word, salve os dois arquivos como PDF antes.']]},
{slug:'texto-de-pdf-escaneado',link:'Tirar texto de PDF escaneado',title:'Tirar texto de PDF escaneado em português, grátis | VozAlta',
 h1:'Tire o texto de um PDF escaneado',description:'Reconheça o texto de um PDF feito com foto ou scanner e copie o resultado. OCR em português, grátis, sem cadastro e sem enviar o arquivo.',
 lead:'Quando o PDF é uma foto ou foi escaneado, não dá para copiar nem pesquisar o texto. O VozAlta lê a imagem em português e mostra o texto para você copiar.',
 go:'../#texto',button:'Escolher PDF escaneado',
 body:`<h2>Como fazer</h2>
<ol><li>Escolha o PDF. O VozAlta avisa quando encontra páginas sem texto.</li><li>Toque em <b>Reconhecer páginas sem texto</b> e espere. Documentos longos demoram mais.</li><li>Abra <b>Conferir texto reconhecido</b>, abaixo da página, e copie o que precisar.</li></ol>
<h2>Para acertar mais</h2>
<ul><li>Use uma imagem reta, clara e sem sombra.</li><li>Fotografe uma página por vez, sem cortar as bordas.</li><li>Letra de mão costuma dar errado. O reconhecimento funciona melhor com texto impresso.</li></ul>
<h2>Confira sempre</h2>
<p>O reconhecimento pode trocar letras e números parecidos, como 0 e O ou 1 e 7. Antes de usar um valor, uma data ou o número de um documento, compare com a imagem.</p>
<h2>O que ele não faz</h2>
<p>O texto reconhecido vale só enquanto a página estiver aberta. Ele não é gravado dentro do PDF que você baixa. Copie o texto antes de fechar.</p>`,
 faq:[['O que é OCR?','É o nome técnico de reconhecer letras em uma imagem e transformá-las em texto.'],
 ['Meu documento vai para a internet?','Não. O programa de leitura é baixado para o navegador, e o documento é lido no seu aparelho.'],
 ['Funciona com foto JPG?','Só com PDF. Muitos celulares conseguem salvar uma foto como PDF pela opção de imprimir.']]},
{slug:'juntar-pdf',link:'Juntar PDFs',title:'Juntar PDF grátis, sem enviar os arquivos | VozAlta',
 h1:'Junte vários PDFs em um só',description:'Junte PDFs, mude a ordem das páginas, gire e apague o que não precisa. Grátis, sem cadastro e sem enviar seus documentos.',
 lead:'Junte documentos em um arquivo só, na ordem que você quiser. Seus arquivos não saem do aparelho.',
 go:'../#juntar',button:'Escolher os PDFs',
 body:`<h2>Como juntar</h2>
<ol><li>Escolha os PDFs. Para incluir outro depois, toque em <b>Adicionar PDFs</b>.</li><li>Use <b>Subir</b> e <b>Descer</b> para mudar a ordem das páginas.</li><li>Gire a página que estiver virada e remova a que não precisa.</li><li>Toque em <b>Baixar páginas reunidas</b>.</li></ol>
<h2>Quando isso ajuda</h2>
<ul><li>Mandar todos os documentos de uma inscrição ou matrícula em um arquivo só.</li><li>Reunir comprovantes de pagamento do mês.</li><li>Tirar uma página em branco ou repetida antes de enviar.</li><li>Separar uma única página, com o botão <b>Baixar página</b>.</li></ul>
<h2>Cuidado com documentos pessoais</h2>
<p>RG, CPF e comprovante de residência têm dados que golpistas procuram. No VozAlta, os arquivos são reunidos no seu navegador e não são enviados. Se o computador for de outra pessoa, apague da pasta de downloads o arquivo que você baixou.</p>
<h2>O que ele não faz</h2>
<p>O VozAlta não diminui o tamanho do arquivo e não abre PDF protegido por senha.</p>`,
 faq:[['Existe limite de arquivos?','O VozAlta não define um limite. Arquivos muito grandes dependem da memória do seu aparelho.'],
 ['Os originais são alterados?','Não. O VozAlta cria um arquivo novo.'],
 ['Coloca marca-d’água?','Não.']]}
]
const attr=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;')
for(const p of pages){
 const url=SITE+p.slug+'/'
 fs.mkdirSync(new URL(p.slug+'/',import.meta.url),{recursive:true})
 fs.writeFileSync(new URL(p.slug+'/index.html',import.meta.url),`<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${p.title}</title>
<meta name="description" content="${attr(p.description)}">
<link rel="icon" href="../icone.svg" type="image/svg+xml"><link rel="icon" href="../icone-96.png" sizes="96x96" type="image/png"><link rel="apple-touch-icon" href="../icone-180.png">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="VozAlta">
<meta property="og:title" content="${attr(p.h1)}"><meta property="og:description" content="${attr(p.description)}"><meta property="og:url" content="${url}">
<link rel="stylesheet" href="../paginas.css?v=2"><link rel="stylesheet" href="../marca.css?v=1"></head>
<body><header><a class="brand" href="../"><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="9" fill="#1c1a4a"/><g stroke="#ffc62e" stroke-width="3.4" stroke-linecap="round"><path d="M9.5 17v6M15 12v16M20.5 16v8M26 14h5.5M26 20h5.5M26 26h3"/></g></svg>VozAlta</a></header>
<main><div class="hero"><h1>${p.h1}</h1>
<p class="lead">${p.lead}</p>
<a class="go" href="${p.go}">${p.button}</a></div>
${p.body}
<h2>Perguntas comuns</h2>
${p.faq.map(([q,a])=>`<h3>${q}</h3>\n<p>${a}</p>`).join('\n')}
<a class="go" href="${p.go}">${p.button}</a>
</main>
<footer><b>Também no VozAlta</b><ul>${pages.filter(x=>x!==p).map(x=>`<li><a href="../${x.slug}/">${x.link}</a></li>`).join('')}</ul></footer></body></html>
`)
}
fs.writeFileSync(new URL('sitemap.xml',import.meta.url),`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['','curriculo/',...pages.map(p=>p.slug+'/')].map(s=>` <url><loc>${SITE+s}</loc></url>`).join('\n')}
</urlset>
`)
// Links in the home page, so people and search engines find every page.
const home=new URL('index.html',import.meta.url),html=fs.readFileSync(home,'utf8')
const list=`<!-- guias --><nav id="guides" aria-label="Guias"><b>Guias rápidos</b>${pages.map(p=>`<a href="./${p.slug}/">${p.link}</a>`).join('')}</nav><!-- /guias -->`
if(!/<!-- guias -->/.test(html))throw Error('Marcação dos guias não encontrada na página inicial')
fs.writeFileSync(home,html.replace(/<!-- guias -->[\s\S]*?<!-- \/guias -->|<!-- guias -->/,()=>list))
console.log(pages.map(p=>p.slug+' · título '+p.title.length+' · descrição '+p.description.length+' · '+(p.lead+p.body+p.faq.flat().join(' ')).replace(/<[^>]+>/g,' ').split(/\s+/).length+' palavras').join('\n'))
