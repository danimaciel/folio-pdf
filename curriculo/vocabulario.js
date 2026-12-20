'use strict'
const vocabulary=(()=>{
 const map=new Map()
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim()
 const add=(key,value)=>map.set(norm(key),value)
 // Infinitivo, presente, passado habitual e passado pontual.
 function task(verbs,label,objects){
  for(const verb of verbs.split(' ')){
   const root=verb.slice(0,-2)
   const forms={
    distribuir:['distribuo','distribuía','distribuí'],conferir:['confiro','conferia','conferi'],dar:['dou','dava','dei'],organizar:['organizo','organizava','organizei'],passear:['passeio','passeava','passeei'],fazer:['faço','fazia','fiz'],vender:['vendo','vendia','vendi'],pôr:['ponho','punha','pus'],
    dirigir:['dirijo','dirigia','dirigi'],produzir:['produzo','produzia','produzi'],
    descarregar:['descarrego','descarregava','descarreguei'],entregar:['entrego','entregava','entreguei'],carregar:['carrego','carregava','carreguei'],
    buscar:['busco','buscava','busquei'],trocar:['troco','trocava','troquei'],
    aplicar:['aplico','aplicava','apliquei'],colocar:['coloco','colocava','coloquei'],
    cozinhar:['cozinho','cozinhava','cozinhei']
   }[verb]||[root+'o',root+(verb.endsWith('ar')?'ava':'ia'),root+(verb.endsWith('ar')?'ei':'i')]
   for(const item of objects.split('|')){
    const [object,display=object]=item.split('=')
    for(const form of [verb,...forms]){
     const result=label.replace('@',display)
     add(form+' '+object,result)
     if(!/^(de |no |na |em |com |para |pra |o |a |do |da |por |pelo |as )/.test(object)){
      const article=object.endsWith('as')?'as':object.endsWith('os')?'os':object.endsWith('a')?'a':object.endsWith('o')?'o':''
      if(article)add(form+' '+article+' '+object,result)
     }
    }
   }
  }
 }
 task('fazer','@','faxina=Faxina|faxinas=Faxinas|diárias de limpeza=Limpeza por diária|faxina em casas=Limpeza de residências|faxina em apartamentos=Limpeza de apartamentos|faxina em escritórios=Limpeza de escritórios|limpeza de piscina=Limpeza de piscina|limpeza pós obra=Limpeza pós-obra|limpeza pós-obra=Limpeza pós-obra|mudanças=Serviços de mudança|fretes=Serviços de frete|carretos=Carretos|pequenos reparos=Pequenos reparos|consertos de roupa=Consertos de roupas|bainhas=Bainhas|unha=Cuidados com as unhas|unhas=Cuidados com as unhas|as unhas=Cuidados com as unhas|escova=Escova de cabelo|tranças=Tranças|maquiagem=Maquiagem|sobrancelhas=Cuidados com sobrancelhas|depilação=Depilação|massagem=Massagem|tatuagens=Tatuagens|crochê=Crochê|tricô=Tricô|bordado=Bordado|artesanato=Artesanato|decoração de festas=Decoração de festas|panfletagem=Panfletagem|entregas de moto=Entregas de moto|entregas de bicicleta=Entregas de bicicleta|entregas de bike=Entregas de bicicleta|entregas por aplicativo=Entregas por aplicativo|corridas por aplicativo=Transporte por aplicativo|corridas de aplicativo=Transporte por aplicativo|orçamentos=Elaboração de orçamentos|cobranças=Cobranças|agendamentos=Agendamentos|cadastros=Cadastros|planilhas=Elaboração de planilhas|digitação=Digitação|posts=Criação de publicações|vídeos=Produção de vídeos|lives=Transmissões ao vivo|logotipos=Criação de logotipos|sites=Criação de sites|manutenção de computadores=Manutenção de computadores|solda=Soldagem|massa na obra=Preparo de massa em obra|massa de cimento=Preparo de massa de cimento|reboco=Reboco|pintura de casas=Pintura de casas|jardinagem=Jardinagem|capina=Capina|roçada=Roçada|reciclagem=Reciclagem|companhia para idosos=Companhia a pessoas idosas')
 task('limpar','Limpeza de @','casas|apartamentos|escritórios|lojas|vidros|janelas|banheiros|quintais|terrenos|piscinas|condomínios|escolas|salas|prédios|cozinhas|o chão=pisos|a casa=residência')
 task('lavar','Lavagem de @','roupa|roupas|louça|louças|pratos|panelas|carros|motos|tapetes|sofás|estofados|cabelo|cabelos|quintais')
 task('passar','Passadoria de roupas','roupa|roupas')
 task('arrumar organizar','Organização de @','casas|quartos|camas|armários|guarda-roupas|mesas|salas|arquivos|documentos|pedidos|mercadorias|eventos|festas|agendas|vitrines|estoque|estoques')
 task('cuidar','Cuidados com @','de idosos=idosos|de idoso=pessoa idosa|de uma idosa=uma pessoa idosa|de pessoas idosas=pessoas idosas|de crianças=crianças|de criança=criança|de bebês=bebês|de bebê=bebê|de uma criança=uma criança|dos filhos da vizinha=filhos da vizinha|de animais=animais|de pets=animais de estimação|de cachorros=cães|de gatos=gatos|de plantas=plantas|do jardim=jardim|da casa=casa|da horta=horta|do gado=gado')
 task('acompanhar','Acompanhamento de @','idosos|crianças|pacientes em consultas|idosos em consultas')
 task('passear','Passeios com cães','com cachorros|com cães')
 task('dar','@','aulas=Aulas|aulas particulares=Aulas particulares|aula particular=Aulas particulares|reforço escolar=Reforço escolar|aulas de inglês=Aulas de inglês|aulas de matemática=Aulas de matemática|banho em cachorros=Banho em cães')
 const food='bolos|bolo|bolos de pote|bolo de pote|doces|docinhos|brigadeiros|trufas|salgados|salgadinhos|coxinhas|pastéis|pães|pão caseiro|marmitas|marmitex|quentinhas|lanches|sanduíches|hambúrgueres|pizzas|tapioca|comida|comida caseira|café|sucos|açaí|churrasco|espetinhos|geladinho|geladinhos|sacolé|picolés|ovos de páscoa|biscoitos|sopas|almoço|jantar|refeições'
 task('fazer preparar','Preparo de @',food)
 task('vender','Venda de @',food+'|roupas|roupa|sapatos|calçados|perfumes|cosméticos|produtos de beleza|bijuterias|semijoias|artesanato|frutas|verduras|legumes|peixe|água|água no sinal|balas|bebidas|produtos pela internet|roupas pela internet|roupas no brechó|produtos de porta em porta|rifas|recargas|peças|celulares|acessórios')
 task('fazer preparar','Preparo de @ para venda',food.split('|').map(x=>x+' pra vender='+x+'|'+x+' para vender='+x).join('|'))
 task('cozinhar','Preparo de refeições @','para fora|pra fora=para fora|em restaurante|em casa|para famílias|para eventos')
 task('servir','Serviço de @','mesas|bebidas|refeições|café|comida')
 task('atender','Atendimento @','mesas=às mesas|no balcão=de balcão|no caixa|pelo whatsapp=via WhatsApp|clientes pelo whatsapp=a clientes via WhatsApp|por telefone=telefônico|no salão|na feira')
 task('embalar','Embalagem de @','produtos|pedidos|compras|mercadorias|alimentos|presentes')
 task('separar','Separação de @','produtos|pedidos|mercadorias|encomendas|materiais recicláveis|recicláveis')
 task('conferir','Conferência de @','pedidos|mercadorias|estoque|notas fiscais|produtos')
 task('receber','Recebimento de @','pagamentos|mercadorias|encomendas|clientes')
 task('entregar','Entrega de @','comida|lanches|marmitas|pizzas|encomendas|mercadorias|pacotes|compras|panfletos|água|gás|pedidos')
 task('dirigir','Condução de @','carro|caminhão|van|ônibus|trator|para aplicativo=veículo por aplicativo|por aplicativo=veículo por aplicativo')
 task('carregar','Carregamento de @','caixas|mercadorias|caminhões|móveis|material de construção|sacos|tijolos')
 task('descarregar','Descarregamento de @','caminhões|mercadorias|caixas|materiais')
 task('montar','Montagem de @','móveis|andaimes|palcos|barracas|estruturas|computadores|pedidos|lanches|cestas|peças')
 task('pintar','Pintura de @','casas|paredes|portões|móveis|apartamentos|fachadas|unhas|cabelos|carros')
 task('assentar','Assentamento de @','piso|pisos|azulejos|tijolos|blocos|cerâmica|porcelanato')
 task('instalar','Instalação de @','pisos|portas|janelas|chuveiros|tomadas|ventiladores|ar condicionado=ar-condicionado|câmeras|internet|antenas|programas|redes')
 task('consertar','Conserto de @','bicicletas|motos|carros|celulares|computadores|eletrodomésticos|roupas|sapatos|móveis|telhados|vazamentos')
 task('trocar','Troca de @','pneus|óleo|lâmpadas|telas de celular|fraldas')
 task('cortar','Corte de @','cabelo|cabelos|grama|tecido|tecidos|carne|carnes|madeira|lenha|cana')
 task('costurar','Costura de @','roupas|peças|uniformes|bolsas|vestidos')
 const crops='café|milho|feijão|mandioca|cana|frutas|verduras|hortaliças|tomate|laranja|uva|morango|algodão|arroz'
 task('plantar','Plantio de @',crops)
 task('colher','Colheita de @',crops)
 task('capinar','Capina de @','lotes|terrenos|quintais|roça')
 task('podar','Poda de @','árvores|plantas|jardins')
 task('tirar','@','leite=Ordenha|fotos=Fotografia')
 task('catar coletar','Coleta de @','latinhas|papelão|recicláveis|material reciclável|lixo')
 task('editar','Edição de @','fotos|vídeos|textos|imagens|áudio')
 task('criar','Criação de @','artes|posts|vídeos|sites|conteúdo|conteúdo para redes sociais|logotipos|planilhas')
 task('digitar','Digitação de @','textos|dados|documentos')
 task('preencher','Preenchimento de @','planilhas|cadastros|formulários')
 task('agendar','Agendamento de @','consultas|horários|reuniões')
 task('emitir','Emissão de @','notas fiscais|boletos')
 task('controlar','Controle de @','estoque|acesso|entrada e saída de pessoas|pagamentos')
 task('ajudar auxiliar','Apoio @','na cozinha|na obra|em obras|na construção|na roça|na colheita|na feira|na loja|no balcão|na padaria|no salão|na pintura|na faxina|nas entregas|nas vendas|no atendimento|na montagem de móveis|no estoque|na organização|o pedreiro=ao pedreiro|o eletricista=ao eletricista|o mecânico=ao mecânico|o cozinheiro=ao cozinheiro')
 task('fazer','@','bicos em obras=Trabalhos pontuais em obras|bicos em festas=Trabalhos pontuais em festas|bicos em eventos=Trabalhos pontuais em eventos|bicos em restaurantes=Trabalhos pontuais em restaurantes|bico em obra=Trabalho pontual em obra|bico em festa=Trabalho pontual em festa|faxina por diária=Limpeza por diária|faxina por dia=Limpeza por diária|faxina em casa de família=Limpeza em residência familiar|faxina em casas de família=Limpeza de residências familiares|comida pra fora=Preparo de refeições para terceiros|doces por encomenda=Preparo de doces por encomenda|bolos por encomenda=Preparo de bolos por encomenda|unhas em domicílio=Cuidados com as unhas em domicílio|entrega de moto=Entrega de moto|entrega de bicicleta=Entrega de bicicleta|entrega de bike=Entrega de bicicleta|entrega por aplicativo=Entrega por aplicativo|entregas pelo ifood=Entregas pelo iFood|entregas de aplicativo=Entregas por aplicativo|frete=Serviço de frete|carreto=Carreto|barra de calça=Ajuste de barra de calça|bainha=Bainha|ajustes em roupas=Ajustes em roupas|arte no canva=Criação de arte no Canva|artes no canva=Criação de artes no Canva|divulgação nas redes sociais=Divulgação em redes sociais|bicos de limpeza=Trabalhos pontuais de limpeza')
 task('vender','Venda de @','na feira=produtos na feira|na rua=produtos na rua|pela internet=produtos pela internet|pelo whatsapp=produtos pelo WhatsApp|de porta em porta=produtos de porta em porta|roupa usada|roupas usadas|água no semáforo|água na praia|doces na rua|bala no sinal|bolo no pote|dindim|chup-chup|churrasquinho|cachorro-quente|salgado|pamonha|acarajé|milho|peixes|queijo|queijos|legumes na feira|frutas na feira|verduras na feira')
 task('revender','Revenda de @','produtos|roupas|cosméticos|perfumes|maquiagem|produtos de beleza|bijuterias|semijoias')
 task('distribuir','Distribuição de @','panfletos|folhetos|amostras')
 task('lavar','Lavagem de @','louça em restaurante|roupa pra fora=roupa para terceiros|roupa para fora=roupa para terceiros')
 task('ajudar auxiliar','Apoio @','em casa|no comércio|na banca da feira|no restaurante|na lanchonete|na barraca|na construção civil|em mudanças|em festas|em eventos|na horta|na lavoura|no plantio|na pesca|no cuidado de idosos|na limpeza de casas|no preparo de alimentos|na cozinha de restaurante')
 task('trabalhar','Trabalho @','por conta própria|por conta|por diária|por dia|na feira|na construção civil|em obras|na obra|em casa de família|em casas de família|na lavoura|na colheita|com reciclagem|com vendas|com entregas|com faxina|com costura|com artesanato|em festas|em eventos|na praia|no sinal|como freelancer|como autônomo|como autônoma')
 for(const [key,value] of Object.entries({
  'lavo e passo roupa':'Lavagem e passadoria de roupas','lavava e passava roupa':'Lavagem e passadoria de roupas','lavava e passava roupas':'Lavagem e passadoria de roupas','lavo e passo roupas':'Lavagem e passadoria de roupas',
  'batia massa':'Preparo de massa','capinava lote':'Capina de lote','tomava conta de criança':'Cuidado de criança','tomava conta de crianças':'Cuidado de crianças','olhava crianças':'Cuidado de crianças','olhava criança':'Cuidado de criança','olhava os filhos da vizinha':'Cuidado dos filhos da vizinha','fazia uber':'Transporte pelo aplicativo Uber','trabalhava de uber':'Transporte pelo aplicativo Uber','fazia unha em casa':'Cuidados com as unhas em casa','ajudava meu pai na obra':'Apoio ao pai em obra','ajudava minha mãe na feira':'Apoio à mãe na feira'
 }))add(key,value)
 const jobs='pipoqueiro|pipoqueira|sorveteiro|sorveteira|vendedor de rua|vendedora de rua|baiana de acarajé|tapioqueira|pamonheiro|pamonheira|pasteleiro|padeira|padeiro auxiliar|açougueiro|açougueira|peixeiro|peixeira|sushiman|barista|confeiteiro|salgadeiro|cozinheira de eventos|marmiteira|auxiliar de padaria|auxiliar de açougue|feirante|atendente de lanchonete|lavador de pratos|lavadora de pratos|copeiro|frentista|flanelinha|guardador de carros|baleiro|gari|catador|catadora|reciclador|recicladora|ajudante geral|auxiliar de carga e descarga|chapa|ajudante de motorista|motogirl|ciclista entregador|entregador de aplicativo|entregadora de aplicativo|taxista|caminhoneiro|tratorista|operador de máquinas|borracheira|ajudante de mecânico|lavador de motos|calheiro|telhadista|vidraceiro|alpinista industrial|ajudante de eletricista|auxiliar de eletricista|ajudante de pintura|ajudante de pintor|ajudante de marceneiro|meio oficial de pedreiro|armador|rejuntador|ladrilheiro|marmorista|instalador de ar condicionado|montador|montadora|estofador|tapeceiro|chaveiro|caseira|jardineira|roçador|piscineiro|porteira|zeladora|vigia noturno|cuidadora de crianças|cuidador de crianças|acompanhante hospitalar|cuidadora de animais|cuidador de animais|banhista de pet shop|tosador|tosadora|adestrador|depilador|designer de unhas|nail designer|extensionista de cílios|maquiador|massagista|tatuador|tatuadora|esteticista|alfaiate|modelista|crocheteira|rendeira|ceramista|oleiro|florista|produtora rural|produtor rural|lavrador|lavradora|colhedor de café|apanhador de café|vaqueira|tirador de leite|ordenhador|horticultor|pescadora|barqueiro|marinheiro|artista de rua|mágico|palhaço|instrumentista|bailarina|dançarino|artista plástico|pintor de paredes|decoradora|decorador|cerimonialista|promotor de eventos|promotora de eventos|recepcionista de eventos|fotógrafo de eventos|operador de som|operador de áudio|técnico de som|montador de palco|panfleteira|promotor de vendas|revendedora|revendedor|consultora de beleza|sacoleiro|atendente de telemarketing|operador de caixa|operadora de caixa|repositora|empacotador|empacotadora|auxiliar de produção|auxiliar de logística|conferente|secretário|auxiliar de escritório|assistente administrativo|professora de reforço|professor de reforço|instrutor|instrutora|tradutor|tradutora|revisor|revisora|redator|redatora|ilustrador|ilustradora|designer gráfico|designer gráfica|programador|programadora|desenvolvedor|desenvolvedora|técnico de informática|técnica de informática|editor de vídeos|editora de vídeos|videomaker|criador de conteúdo|criadora de conteúdo|diarista|faxineira|faxineiro|doméstica|empregada doméstica|babá|cuidadora|cuidador|cuidadora de idosos|cuidador de idosos|acompanhante de idosos|folguista|passadeira|lavadeira|cozinheira|cozinheiro|merendeira|auxiliar de cozinha|ajudante de cozinha|chapeiro|pizzaiolo|confeiteira|boleira|salgadeira|doceira|churrasqueiro|padeiro|garçom|garçonete|copeira|barman|balconista|caixa|atendente|vendedor|vendedora|vendedora ambulante|vendedor ambulante|ambulante|feirante|sacoleira|camelô|repositor|estoquista|promotora de vendas|panfleteiro|motoboy|entregador|entregadora|mototaxista|motorista|motorista de aplicativo|motorista particular|freteiro|carregador|ajudante de mudança|ajudante de caminhão|manobrista|lavador de carros|mecânico|borracheiro|pedreiro|servente|servente de pedreiro|servente de obras|ajudante de pedreiro|ajudante de obra|ajudante de obras|pintor|pintora|eletricista|encanador|bombeiro hidráulico|gesseiro|azulejista|marceneiro|carpinteiro|serralheiro|soldador|montador de móveis|jardineiro|caseiro|porteiro|zelador|vigia|controlador de acesso|auxiliar de limpeza|auxiliar de serviços gerais|manicure|pedicure|cabeleireira|cabeleireiro|barbeiro|trancista|maquiadora|depiladora|designer de sobrancelhas|costureira|bordadeira|artesã|artesão|sapateiro|agricultor|agricultora|trabalhador rural|trabalhadora rural|boia-fria|vaqueiro|pescador|marisqueira|catador de recicláveis|catadora de recicláveis|professora particular|professor particular|explicadora|monitor|monitora|recreador|recreadora|recepcionista|digitador|digitadora|secretária|auxiliar administrativo|assistente virtual|fotógrafo|fotógrafa|designer|editor de vídeo|social media|músico|cantor|cantora|animador de festas|DJ|pet sitter|passeador de cães|freelancer'
 const roles=new Map(jobs.split('|').map(job=>[norm(job),job]))
 function lookup(key){
   if(map.has(key))return map.get(key)
  const period=key.match(/^(.+?) ((?:por|durante|ha) (?:\d+|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez) (?:anos?|mes|meses|dias?|semanas?)|aos fins de semana|aos finais de semana|nos fins de semana|nos finais de semana|aos sabados|aos domingos|de vez em quando)$/)
  if(period){
   const value=lookup(period[1])
   if(value)return value+' '+period[2].replace(/^ha /,'há ').replace('tres','três').replace('sabados','sábados').replace(/mes$/,'mês')
  }
  const support=key.match(/^(?:ajudava|ajudei|ajudo|auxiliei|auxiliava|auxilio) a (.+)$/)
  if(support&&map.has(support[1])&&/^[a-z]+[aei]r /.test(support[1]))return 'Apoio em '+map.get(support[1]).replace(/^./,c=>c.toLowerCase())
  const role=key.match(/^(?:fazia|fiz|faco|pego|pegava|peguei|dou|dava|dei) (?:uns? |alguns )?(?:bicos?|biscates?|freelas?|extras?) (?:de|como) (.+)$/)
  if(role&&roles.has(role[1]))return 'Trabalhos pontuais como '+roles.get(role[1])
  const regular=key.match(/^(?:sou|era|fui|trabalho|trabalhei|trabalhava|atuo|atuei|atuava) (?:como |de )?(.+)$/)
  if(regular&&roles.has(regular[1]))return 'Atuação como '+roles.get(regular[1])
  if(/^(fazia|fiz|faco|pegava|pego|peguei) (umas? )?diarias?$/.test(key))return 'Trabalho por diária'
  if(/^(trabalho|trabalhava|trabalhei) (na roca|no campo)$/.test(key))return 'Trabalho rural'
  const side=key.match(/^(?:fazia|fiz|faco|pegava|pego|peguei) (?:uns? |alguns )?(?:bicos?|biscates?|freelas?) (?:de|com|na|no) (faxina|limpeza|pintura|obra|cozinha|jardinagem|costura|entrega|entregas|construcao|mudanca|mudancas|vendas|fotografia|garcom|manutencao)$/)
  if(side)return 'Trabalhos pontuais em '+({construcao:'construção',mudanca:'mudança',mudancas:'mudanças',manutencao:'manutenção'}[side[1]]||side[1])
  const care=key.match(/^cuid(?:ei|o|ava|ar) de (uma|duas|tres|quatro|cinco|[1-9]) (criancas?|idosos?|bebes?)$/)
  if(care)return 'Cuidado de '+care[1].replace('tres','três')+' '+care[2].replace('crianca','criança').replace('bebe','bebê')
  return null
 }
 return {lookup,map,norm,roles}
})()



