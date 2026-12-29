// falas.js — conversas do trem. Cada resposta tem um tom; o efeito depende de quem ouve. doTrem() escolhe o que aparece nesta partida.
import { sorteador } from '../../core/util.js';
export const AFINIDADE = {
  cacador: { firme: 1, franco: 1, riso: 0, cuidado: -1, generoso: 0 }, sobrevivente: { cuidado: 1, generoso: 1, franco: 0, riso: 0, firme: -1 }, oportunista: { riso: 1, cuidado: 1, franco: 0, firme: 0, generoso: -1 },
  leal: { generoso: 1, franco: 1, cuidado: 0, riso: 0, firme: -1 }, impulsivo: { riso: 1, firme: 1, franco: 0, generoso: 0, cuidado: -1 }, estrategista: { cuidado: 1, franco: 1, firme: 0, generoso: 0, riso: -1 },
};
/** tema: fala do parceiro e três respostas. Os três tons sempre incluem pelo menos um que agrada a cada personalidade. */
const T = (fala, ...op) => ({ fala, op: op.map(([tom, texto]) => ({ texto, tom })) });
export const PARCEIRO = {
  abre: {
    cacador: [['Ah, é você. Vou falar logo: eu vim para ganhar.', 'Mas a gente é do mesmo distrito, então podemos conversar.'], ['Entra. Eu estava treinando uns socos no ar.', 'Este vagão é apertado demais para isso.'], ['Você também não conseguiu ficar no quarto?', 'Eu fico andando de um lado para o outro. Quero que comece logo.']],
    sobrevivente: [['Oi. Desculpa, eu ainda estou tremendo um pouco.', 'Guardei uns pães do jantar. Quer um?'], ['Ah, é você. Eu ouvi passos e quase me escondi embaixo da mesa.', 'Fica aqui um pouco. Com alguém de casa eu tenho menos medo.'], ['Já contei as portas deste trem. São seis.', 'Eu sei que não dá para fugir. Contar só me acalma.']],
    oportunista: [['Que bom que é você! Pelo menos é alguém de casa.', 'A gente podia se ajudar, né? Bom para mim, bom para você.'], ['Olha quanta coisa tem neste vagão! Já guardei três colheres de prata.', 'Se quiser, eu divido. Uma mão lava a outra.'], ['Senta. Eu conversei com o cozinheiro e já consegui sobremesa em dobro.', 'Viu? É bom ficar perto de mim.']],
    leal: [['Oi. Minha mãe me pediu para cuidar de quem viesse comigo.', 'Então, se precisar de alguma coisa, me fala.'], ['Eu estava esperando você. Não queria jantar sem companhia.', 'Vi sua família na estação. Eles acenaram até o trem sumir.'], ['Como você está? De verdade.', 'Se quiser chorar, pode. Eu já chorei a minha parte.']],
    impulsivo: [['Finalmente! Eu não aguento mais ficar aqui sem fazer nada.', 'Senta aí, conversa comigo.'], ['Você viu? Dá para abrir a janela e colocar a cabeça para fora!', 'Já brigaram comigo por isso. Duas vezes.'], ['Apertei todos os botões deste vagão. Um deles fez a cama subir!', 'Vem, me conta alguma coisa antes que eu quebre algo.']],
    estrategista: [['Oi. Eu estava pensando em como a gente escapa disso.', 'Queria saber o que você acha.'], ['Bom te ver. Eu fiz uma lista do que a gente sabe sobre a arena.', 'Por enquanto só tem duas linhas. Talvez você ajude.'], ['Eu reparei que você observa bastante antes de falar.', 'Gosto disso. Senta aqui, vamos trocar umas ideias.']],
  },
  puxa: ['A viagem é longa. Quer conversar um pouco?', 'Ainda faltam horas para chegar. Vamos conversar?', 'Eu tenho umas perguntas para fazer. Pode ser agora?', 'Este silêncio está me matando. Fala comigo um pouco?'],
  temas: [
    T('Quando chamaram o seu nome na cerimônia, o que você sentiu?', ['franco', 'Medo. Ainda estou com medo.'], ['firme', 'Raiva. E vou usar essa raiva lá.'], ['cuidado', 'Prefiro saber primeiro o que você sentiu.']),
    T('Tem um monte de caixas no meio da arena. Você vai correr para lá quando começar?', ['firme', 'Vou. Quero pegar uma arma boa logo.'], ['cuidado', 'Não. Vou para longe, é mais seguro.'], ['generoso', 'Se você for, eu vou junto para ajudar.']),
    T('E se no final sobrar só nós dois?', ['cuidado', 'Prefiro não pensar nisso agora.'], ['franco', 'Não sei. Mas não vou mentir para você.'], ['firme', 'Aí eu vou lutar para ganhar.']),
    T('Do que você vai sentir mais falta de casa?', ['franco', 'Da minha família. Já estou com saudade.'], ['generoso', 'Do pessoal da vila. Queria poder ajudar daqui.'], ['riso', 'Da minha cama velha. Esta é tão macia que eu afundo!']),
    T('Você acha que o pessoal de casa vai assistir à gente?', ['generoso', 'Vai. Por isso eu quero que vejam a gente se ajudando.'], ['franco', 'Vai, e isso me dá vergonha.'], ['riso', 'Vai. Minha tia já deve estar brigando com a tela!']),
    T('Eu nunca comi tanto na vida. Você acha errado aproveitar esta comida toda?', ['cuidado', 'Não. A gente precisa de força para depois.'], ['franco', 'Um pouco. Lá em casa hoje só teve sopa.'], ['riso', 'Errado é sobrar bolo. Passa mais um pedaço!']),
    T('Se um dos fortes vier atrás de mim lá dentro, o que eu faço?', ['firme', 'Bate primeiro e bate forte.'], ['cuidado', 'Corre para o mato e se esconde até passar.'], ['generoso', 'Grita o meu nome. Eu vou até você.']),
    T('Você acha que o nosso mentor fala a verdade para a gente?', ['franco', 'Acho que sim, mas esconde a parte ruim.'], ['cuidado', 'Eu escuto tudo, mas confiro depois.'], ['firme', 'Tanto faz. Quem vai lutar sou eu.']),
    T('Amanhã vão tirar foto da gente o dia todo. Como você quer aparecer?', ['firme', 'Quero que todo mundo tenha medo de mim.'], ['cuidado', 'Com cara de quem não é perigo para ninguém.'], ['franco', 'Do jeito que eu sou. Não sei fingir.']),
    T('Qual foi a última coisa que você fez antes da cerimônia?', ['franco', 'Fiquei em casa, sem conseguir falar nada.'], ['generoso', 'Ajudei uns vizinhos com o trabalho.'], ['riso', 'Procurei minha bota. Ela estava no meu pé!']),
    T('Se você ganhar, o que vai fazer com o prêmio?', ['generoso', 'Dividir com a vila. E com a sua família também.'], ['franco', 'Não sei. Nem consigo imaginar voltar.'], ['riso', 'Comprar uma cadeira bem grande e nunca mais levantar!']),
    T('Você já machucou alguém de verdade?', ['franco', 'Não. E tenho medo de como vai ser.'], ['firme', 'Já, em uma briga. Se precisar, faço de novo.'], ['cuidado', 'Não. Vou evitar isso enquanto der.']),
    T('Eu ronco e falo dormindo. Isso vai ser um problema lá na arena, né?', ['riso', 'Ótimo! Vão achar que tem um bicho enorme na caverna!'], ['cuidado', 'É só dormir longe da trilha, em lugar fechado.'], ['franco', 'Vai. É melhor você saber disso agora.']),
    T('Eles vestem a gente, dão comida boa e depois mandam para a arena. O que você acha disso?', ['firme', 'Eu odeio. E um dia eles vão pagar por isso.'], ['franco', 'Acho cruel. Mas não sei como mudar.'], ['cuidado', 'Fala baixo. Pode ter alguém escutando.']),
    T('Tem algum tributo de outro distrito que assustou você?', ['firme', 'Nenhum. Eles é que deviam ter medo.'], ['cuidado', 'Vários. Quero ver as gravações para saber quem evitar.'], ['generoso', 'Alguns. Mas, se um deles for atrás de você, eu ajudo.']),
    T('Meu irmão pequeno me deu um botão para dar sorte. Você trouxe alguma coisa?', ['generoso', 'Trouxe. Se você perder o botão, eu divido a minha sorte.'], ['franco', 'Trouxe, mas não acredito muito em sorte.'], ['riso', 'Trouxe uma meia furada. Azar ela já me deu!']),
    T('Se você pudesse descer do trem agora, descia?', ['firme', 'Não. Se eu vim até aqui, vou até o fim.'], ['cuidado', 'Não. Eles iam atrás das nossas famílias.'], ['franco', 'Descia. Penso nisso desde que a gente saiu.']),
    T('O que você sabe fazer bem? Eu preciso saber com quem estou viajando.', ['firme', 'Sei lutar. Isso basta.'], ['cuidado', 'Sei observar. Percebo as coisas antes dos outros.'], ['franco', 'Trabalhar. Fora isso, não sei muita coisa.']),
  ],
  /* as reações às respostas ficam em dados/falas/viagem.js: trem.reacao.* */
  pacto: ['Vamos combinar uma coisa? Se a gente se encontrar na arena, ninguém ataca. A gente conversa primeiro.', 'Eu confio em você. Lá na arena, quando a gente se vir, vamos conversar antes de qualquer coisa. Combinado?', 'Decidi uma coisa: eu não vou atacar você. Se a gente se encontrar lá, me chama e a gente conversa.'],
  frio: ['Olha, acho melhor cada um cuidar de si lá dentro.', 'Foi bom conversar, mas eu ainda não sei se confio em você.', 'A gente pensa muito diferente. Lá dentro, vou seguir o meu caminho.'],
  morno: ['Eu não vou atrás de você na arena. Isso eu prometo.', 'Não sei se a gente vai ficar do mesmo lado. Mas briga com você eu não quero.', 'Gostei de conversar. Amanhã a gente fala mais sobre a arena, tá?'],
};
const V = 'verdade', E = 'erro', N = 'nada';
export const MENTOR = {
  abre: (m, d, i = 0) => [
    [`Oi, senta aqui. Eu sou ${m.nome} e vou ser seu mentor.`, `Eu também sou de ${d.nome}. Anos atrás fui para a arena e consegui voltar. Agora vou tentar fazer você voltar também.`],
    [`Meu nome é ${m.nome}. Lá em ${d.nome} você já deve ter ouvido falar de mim.`, 'Eu venci uma Vigília faz tempo. Desde então, todo ano viajo neste trem com os nossos tributos. Vou ajudar você em tudo que eu puder.'],
    ['Pode sentar, a sopa ainda está quente. Come enquanto a gente conversa.', `Eu sou ${m.nome}. Já estive na arena e voltei. Do lado de fora, sou eu que vou conseguir os seus presentes.`],
    [`Então é você. Eu sou ${m.nome}, seu mentor, também de ${d.nome}.`, 'Eu não vou mentir: vai ser difícil. Mas eu já passei por isso e sei muita coisa que pode ajudar.'],
  ][i % 4],
  /* a primeira pergunta: uma por partida. Cada resposta tem o próprio retorno */
  perguntas: [
    { fala: 'Antes de começar: o que você espera de mim?', op: [
      { texto: 'Quero saber se eu tenho chance.', valor: V, q: .14, r: 'Tem, sim. Quem ganha quase nunca é o mais forte. É quem bebe água, acha um bom esconderijo e não entra em briga à toa.' },
      { texto: 'Me conta os erros que você cometeu lá.', valor: E, q: .2, r: 'Boa pergunta. No segundo dia eu bebi água suja e quase morri de febre. Sempre ferva a água antes de beber.', dica: 'Ferver a água antes de beber. Água suja dá febre.' },
      { texto: 'Nada. Eu me viro sem ajuda.', valor: N, q: -.04, r: 'Tudo bem, você está com raiva. Mas eu estou do seu lado, e lá na arena sou eu que mando os presentes.' }] },
    { fala: 'Me diz uma coisa: do que você tem mais medo na arena?', op: [
      { texto: 'De morrer nos primeiros minutos.', valor: V, q: .14, r: 'É um medo justo. O começo é o pior momento. Se você passar por ele, o resto fica menos difícil.' },
      { texto: 'Do escuro. Como foi a sua primeira noite?', valor: E, q: .2, r: 'Horrível. Eu deixei a fogueira acesa, e três pessoas me acharam por causa da luz. Apague o fogo antes de dormir.', dica: 'Apagar a fogueira antes de dormir. De noite a luz chama os rivais.' },
      { texto: 'De nada. Não quero falar disso.', valor: N, q: -.04, r: 'Todo mundo tem medo de alguma coisa. Quando quiser falar, eu escuto.' }] },
    { fala: 'Se eu pudesse te ensinar só uma coisa hoje, o que você ia querer aprender?', op: [
      { texto: 'O que quase todo mundo esquece lá.', valor: E, q: .2, r: 'De descansar. Eu passei dois dias sem dormir e não consegui nem levantar a arma. Durma um pouco sempre que der.', dica: 'Dormir sempre que der. Quem não descansa luta mal.' },
      { texto: 'O que eu tenho que fazer para voltar para casa.', valor: V, q: .14, r: 'Cuidar de você todo dia: água, comida, calor e sono. Parece pouco, mas é assim que se volta.' },
      { texto: 'Nada hoje. Estou sem cabeça para isso.', valor: N, q: -.04, r: 'Eu entendo. Só não deixa para a última hora, porque o tempo aqui passa rápido.' }] },
    { fala: 'Já vi muita gente sentar nesta cadeira. Por que eu devo apostar em você?', op: [
      { texto: 'Porque eu quero aprender com quem já voltou. O que você faria diferente?', valor: E, q: .2, r: 'Eu guardaria as faixas para a hora certa. Usei todas em arranhões, e quando me feri feio não tinha mais nenhuma.', dica: 'Guardar faixas e remédios para os ferimentos sérios.' },
      { texto: 'Porque tem gente me esperando em casa.', valor: V, q: .14, r: 'É um bom motivo. Quando pensar em desistir, lembre do rosto deles. Comigo funcionou.' },
      { texto: 'Não precisa apostar. Eu não pedi nada.', valor: N, q: -.04, r: 'Não pediu mesmo. Mas eu vou apostar assim mesmo, porque é o meu trabalho.' }] },
    { fala: 'Como foi a despedida da sua família?', op: [
      { texto: 'Difícil. Prometi que ia voltar.', valor: V, q: .14, r: 'Eu fiz a mesma promessa. Ela pesa, mas ajuda a levantar de manhã.' },
      { texto: 'Triste. E a sua, como foi?', valor: E, q: .2, r: 'Meu pai me deu um conselho: come antes de sentir fome. Eu não escutei, e no terceiro dia mal conseguia andar.', dica: 'Comer antes que a fome aperte. Com muita fome, a força acaba.' },
      { texto: 'Isso é assunto meu.', valor: N, q: -.04, r: 'Tudo bem, não vou insistir. Vamos falar só da arena, então.' }] },
    { fala: 'Vamos começar pelo mais importante: você quer ganhar ou só não quer morrer?', op: [
      { texto: 'Só não quero morrer.', valor: V, q: .14, r: 'Então a gente pensa igual. Quem só quer ficar vivo toma menos riscos, e isso dá certo.' },
      { texto: 'O que você queria, na sua vez?', valor: E, q: .2, r: 'Eu queria ganhar bonito. Corri para o centro, levei um corte na perna e manquei até o fim. Não seja como eu.', dica: 'Não brigar no centro só para se mostrar. Um corte cedo atrapalha até o fim.' },
      { texto: 'Isso importa? Ninguém me perguntou antes.', valor: N, q: -.04, r: 'Importa para mim. E você tem razão, alguém devia ter perguntado antes.' }] },
    { fala: 'Você já dormiu fora, no mato, sem ninguém por perto?', op: [
      { texto: 'Nunca. Isso é muito ruim?', valor: V, q: .14, r: 'Não é bom, mas dá para aprender. Procure um lugar coberto e chegue nele antes de escurecer.' },
      { texto: 'Poucas vezes. O que deu errado com você?', valor: E, q: .2, r: 'Dormi na beira do rio, porque achei prático. Todo mundo vai beber ali, e me acharam de manhã. Durma longe da água.', dica: 'Não dormir na beira da água. Todo mundo passa por lá para beber.' },
      { texto: 'Não preciso de aula sobre dormir.', valor: N, q: -.04, r: 'Lá dentro você vai mudar de ideia. Mas tudo bem, cada um aprende no seu tempo.' }] },
    { fala: 'Os patrocinadores vão me perguntar sobre você. O que eu digo para eles?', op: [
      { texto: 'Diz a verdade: que eu estou com medo, mas vou tentar.', valor: V, q: .14, r: 'Gostei. Verdade é mais fácil de lembrar do que mentira. Vou dizer exatamente isso.' },
      { texto: 'O que disseram de você, na sua vez?', valor: E, q: .2, r: 'Que eu tinha mau humor. Eu ignorei as câmeras, e meu primeiro presente só chegou no quarto dia. Lembre que o público está vendo.', dica: 'O público vê tudo na arena. Agradar às câmeras traz presentes.' },
      { texto: 'Diz o que quiser. Não ligo.', valor: N, q: -.04, r: 'Um dia você pode precisar de um remédio e vai ligar. Eu invento alguma coisa boa, então.' }] },
  ],
  convite: (n, i = 0) => (n === 2 ? ['Temos pouco tempo antes de chegar. Dá para falar de dois assuntos. Qual você quer primeiro?', 'Posso explicar duas coisas hoje. Por qual a gente começa?', 'Escolhe dois assuntos, que é o tempo que a gente tem. Qual é o primeiro?'] : ['Dá tempo de mais um. O que mais você quer saber?', 'Ainda cabe uma pergunta. Qual vai ser?', 'Só mais um assunto, e depois você descansa. O que você escolhe?'])[i % 3],
  /* cada assunto ensina uma habilidade e rende uma anotação; r: jeitos diferentes de explicar a mesma coisa */
  assuntos: [
    { id: 'luta', texto: 'Como eu ganho uma luta?', hab: 'laminas', r: [['Não saia batendo sem parar. Espere o outro atacar, desvie e bata logo depois.', 'E repare no fôlego do outro. Quem bate muito cansa, e aí é a sua hora. Só guarda um pouco do seu pra desviar e correr.'], ['Paciência. Quem ataca primeiro abre a guarda, e é aí que você bate.', 'Também não gaste todo o seu fôlego. Se você cansar antes do outro, não vai conseguir nem desviar.']], dica: 'Na luta: esperar o ataque, desviar e bater logo depois. Rival cansado não ataca.' },
    { id: 'sobreviver', texto: 'Como eu não morro de fome e de frio?', hab: 'tempera', r: [['Primeiro ache água. Depois comida. E antes de escurecer, tenha fogo ou um abrigo.', 'O frio da noite mata mais gente do que as brigas.'], ['Siga sempre a mesma ordem: água de manhã, comida de tarde, fogo ou abrigo antes da noite.', 'Se pular uma dessas coisas, no dia seguinte você já sente a diferença.']], dica: 'Prioridade na arena: água, comida e, antes de escurecer, fogo ou abrigo.' },
    { id: 'caixas', texto: 'Vale a pena ir para as caixas do centro?', hab: 'agilidade', r: [['As melhores armas ficam lá, mas todo mundo sabe disso.', 'Se você for, pegue uma coisa só e saia correndo. Não fique escolhendo.'], ['Vale para quem corre bem. Para quem demora, é onde tudo acaba.', 'Olhe a caixa mais perto, pegue o que tiver e vá embora. Tem outras caixas espalhadas pela arena.']], dica: 'As melhores caixas ficam no centro. Pegar uma coisa e sair logo.' },
    { id: 'perigos', texto: 'O que os Arquitetos podem fazer comigo?', hab: 'folego', r: [['Eles controlam a arena. Mandam fogo, tempestade, bichos, o que quiserem.', 'Mas sempre tem um aviso antes: um som ou uma luz. Quando perceber, saia de onde está.'], ['Quando a transmissão fica parada, eles inventam um perigo para juntar os tributos.', 'Preste atenção em som estranho e em luz que não estava ali. É o aviso para você correr.']], dica: 'Os perigos dos Arquitetos sempre avisam antes, com som ou luz. Sair do lugar na hora.' },
    { id: 'esconder', texto: 'Como eu me escondo dos outros?', hab: 'furtividade', r: [['Ande sem correr e fique no meio do mato alto. Correr faz barulho.', 'E cuidado com a fogueira: de longe dá para ver a fumaça. Cozinhe, apague e mude de lugar.'], ['Devagar e abaixado. Quase todo mundo é descoberto pelo barulho dos próprios pés.', 'Use o mato alto. E, depois de cozinhar, apague o fogo e saia dali.']], dica: 'Para me esconder: andar agachado, ficar no mato e apagar a fogueira depois de usar.' },
    { id: 'feridas', texto: 'O que eu faço se me machucar?', hab: 'medicina', r: [['Saia de perto da briga antes de qualquer coisa. Depois pare o sangue com uma faixa.', 'Machucado que sangra não melhora com o tempo. Cuide dele na hora.'], ['Não continue lutando com sangue escorrendo. Se afaste, enrole uma faixa e só depois pense no resto.', 'Eu já vi gente forte cair por causa de um corte pequeno que ninguém cuidou.']], dica: 'Se eu sangrar: sair da briga e usar uma faixa logo.' },
    { id: 'aliados', texto: 'Devo fazer alianças?', hab: 'tempera', r: [['Eu faria. Quem tem companhia pode dormir enquanto o outro vigia.', 'Mas cuide bem dos aliados. Se você nunca ajudar, um dia eles vão embora.'], ['Pense em quem você quer do seu lado de noite, no escuro. É essa pessoa que você deve chamar.', 'E lembre que aliança é troca. Divida o que tiver e apareça quando pedirem ajuda.']], dica: 'Aliado precisa de ajuda e atenção. Quem é deixado de lado vai embora.' },
    { id: 'comida', texto: 'Como eu sei o que dá para comer?', hab: 'forrageio', r: [['Na dúvida, não coma. Fruta de cor muito forte e cogumelo estranho costumam fazer mal.', 'Carne precisa ir ao fogo. Crua, ela derruba qualquer um.'], ['Comece pelo que você já conhece de casa. O resto, só se alguém ensinar.', 'E asse toda carne antes de comer, mesmo com pressa. Dor de barriga lá dentro é coisa séria.']], dica: 'Assar a carne antes de comer e não arriscar com planta desconhecida.' },
  ],
  fim: ['Por hoje é isso. Descansa um pouco. Lá na arena eu vou estar tentando te mandar ajuda.', 'Chega por hoje, sua cabeça já está cheia. Amanhã a capital vai cansar você.', 'Você escuta bem, isso é bom. Agora vai deitar, que eu fico mais um pouco por aqui.', 'Pronto, já falei bastante. Se lembrar de metade disso lá dentro, já ajuda muito.'],
};
export const ARQUIVISTA = {
  nome: 'Perpétua Salgueiro',
  abre: [
    ['Oi, pode entrar. Eu sou Perpétua, eu cuido das gravações das cerimônias.', 'Hoje sortearam os tributos dos doze distritos, e foi tudo filmado. Aqui você pode ver quem são os outros 23.', 'Até a gente chegar, dá tempo de assistir a cinco gravações. Eu assisto com você e te falo o que eu reparar.'],
    ['Cuidado com os rolos de filme no chão! Desculpa a bagunça. Meu nome é Perpétua.', 'Estas são as cerimônias de hoje, dos doze distritos. Todos os outros tributos estão aqui.', 'A gente consegue ver cinco gravações antes de chegar. Escolha bem, que eu comento o que notar.'],
    ['Ah, visita! Quase ninguém vem até o último vagão. Eu sou Perpétua, do arquivo.', 'Chegaram agora as gravações dos sorteios. Os outros 23 tributos aparecem nelas.', 'Dá tempo de ver cinco. Eu já trabalho com isso há anos e posso mostrar o ponto fraco de cada um.'],
  ],
  volta: 'O projetor está ligado. Escolhe quem você quer ver.',
  antes: ['Quer me perguntar alguma coisa antes?', 'Antes de eu ligar o projetor, quer saber de alguma coisa?', 'Tem alguma pergunta? Eu gosto quando perguntam.'],
  op: [
    { texto: 'Por que você trabalha com isso?', valor: 'por', r: ['Eu também já fui tributo, faz muito tempo. Conheci gente boa lá que não voltou.', 'Eu guardo as gravações para que alguém se lembre deles.'], q: .06 },
    { texto: 'Como eu escolho quem assistir?', valor: 'como', r: ['Eu começaria pelos que parecem mais perigosos.', 'Se você souber o ponto fraco deles, fica muito mais fácil se defender.'], q: .03 },
    { texto: 'Você já sabe quem vai ganhar?', valor: 'quem', r: ['Não. Eu sempre erro. Já vi gente pequena e quieta voltar para casa.', 'Por isso eu não desisto de ninguém antes da hora.'], q: .03 },
    { texto: 'Qual foi o tributo que você nunca esqueceu?', valor: 'nunca', r: ['Um rapaz de Gélida que dividiu o casaco com uma desconhecida. Os dois passaram aquela noite por causa disso.', 'Guardo essa gravação em uma caixa separada.'], q: .06 },
    { texto: 'Você também tem uma gravação minha?', valor: 'minha', r: ['Tenho. Você não chorou na hora, mas apertou a mão com muita força.', 'Os outros tributos vão reparar nisso. Tente deixar as mãos soltas.'], q: .04 },
    { texto: 'Como era a sua arena?', valor: 'arena', r: ['Era um campo de pedras, sem uma árvore. De dia queimava, de noite congelava.', 'Quem dividiu o cobertor aguentou mais tempo. Eu dividi o meu.'], q: .05 },
    { texto: 'Alguém já fugiu deste trem?', valor: 'fugiu', r: ['Uma vez tentaram. Eu não gosto de contar o fim dessa história.', 'Não tente, por favor. Use este tempo para se preparar.'], q: .03 },
  ],
  so: { texto: 'Só quero ver as gravações.', valor: 'ver', r: ['Claro. É só usar o projetor.'], q: 0 },
};
/** Bento, da cozinha: um pedido de cada tipo por partida. */
export const BENTO = {
  abre: [['Boa noite! Está com fome? Aqui é tudo de graça.', 'Tem sopa quente e tem bolo. O que você quer?'], ['Opa, chegou bem na hora! Acabei de tirar o bolo do forno.', 'E a sopa está no fogo. Qual dos dois vai ser?'], ['Você não jantou, eu reparei. Aqui ninguém dorme de barriga vazia.', 'Posso servir sopa ou bolo. O que você prefere?'], ['Oi! Eu sou o Bento. Qual é o seu nome mesmo? Ah, já sei, ouvi na cerimônia.', 'Vou preparar um prato para você. Sopa ou bolo?']],
  sopa: ['Boa escolha. Sopa quente dá força, você vai precisar.', 'Toma devagar, que está fervendo. Tem raiz, cevada e um pouco de carne.', 'Minha avó dizia que sopa cura quase tudo. Come até o fim.'],
  bolo: ['Aqui está! Aproveita, eu que fiz.', 'Peguei o pedaço maior para você. Não conta para ninguém.', 'É de mel, receita da minha família. Se quiser mais, é só pedir.'],
  dica: [
    { r: ['Raiz assada! Lá em casa a gente colhia no mato.', 'Se um dia você precisar: se a casca sai fácil, é boa. Se amargar, cospe.'], dica: 'Raiz com casca que sai fácil dá para comer. Se amargar, cuspir.' },
    { r: ['Peixe na brasa, sem dúvida! É rápido e enche a barriga.', 'Quando a carne solta da espinha, está pronto. Antes disso, deixa mais um pouco.'], dica: 'Peixe na brasa está pronto quando a carne solta da espinha.' },
    { r: ['Um chá bem quente e um pedaço de pão. Parece pouco, mas segura a noite inteira.', 'No mato, ferva a água do mesmo jeito que eu faço aqui. Nunca beba direto do chão.'], dica: 'Ferver a água do mato, igual ao chá, antes de beber.' },
  ],
};
/** O que aparece nesta partida, sempre igual para a mesma semente. */
export function doTrem(semente, personalidade) {
  const r = sorteador(`${semente}-falas-trem`), n = () => r.int(0, 999), de = (l) => l[n() % l.length], P = PARCEIRO.abre[personalidade] ?? PARCEIRO.abre.leal;
  return {
    parceiro: { abre: de(P), puxa: de(PARCEIRO.puxa), temas: r.embaralhar(PARCEIRO.temas).slice(0, 3).map((t) => ({ ...t, op: r.embaralhar(t.op) })), pacto: de(PARCEIRO.pacto), morno: de(PARCEIRO.morno), frio: de(PARCEIRO.frio) },
    mentor: { abre: n(), pergunta: (({ fala, op }) => ({ fala, op: r.embaralhar(op) }))(de(MENTOR.perguntas)), convite: n(), assuntos: r.embaralhar(MENTOR.assuntos).slice(0, 5).map((a) => ({ ...a, r: de(a.r) })), fim: de(MENTOR.fim) },
    arquivista: { abre: de(ARQUIVISTA.abre), antes: de(ARQUIVISTA.antes), op: [...r.embaralhar(ARQUIVISTA.op).slice(0, 3), ARQUIVISTA.so] },
    bento: { abre: de(BENTO.abre), sopa: de(BENTO.sopa), bolo: de(BENTO.bolo), dica: de(BENTO.dica) },
  };
}
