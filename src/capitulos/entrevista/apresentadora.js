// apresentadora.js — as falas fixas de Benvinda e da descida, com versões. A semente da partida escolhe qual aparece (ver variar() em dados/falas.js).
export const FALAS_BENVINDA = {
  abre: ['Boa noite, Auréola! Que plateia linda! Vieram conhecer os tributos deste ano?', 'Boa noite, Meridara! Quem está em casa, chegue mais perto da tela. Hoje vai ser bom!', 'Casa cheia! Tem gente até na escada! Boa noite, meus queridos!', 'Boa noite, boa noite! Podem sentar, que esta conversa vai dar o que falar!'],
  explica: ['Eu sou Benvinda Arremate, e hoje vocês escolhem quem vão ajudar na arena. Podem separar o dinheiro!', 'Para quem não me conhece, eu sou Benvinda Arremate. Escutem bem cada tributo, porque os presentes da arena saem do bolso de vocês!', 'Aqui é Benvinda Arremate, e vocês já sabem como funciona: gostou do tributo, manda presente. Preparados?'],
  chama: ['E agora, direto de {distrito}, recebam com muitas palmas: {nome}!', 'De {distrito} para o nosso palco: {nome}! Quero ouvir essas palmas!', 'Quem vem aí viajou a noite inteira, lá de {distrito}. Com vocês, {nome}!', 'Agora é a vez de {distrito}. Palmas para {nome}, por favor!'],
  regra: ['É simples: eu faço três perguntas e você tem poucos segundos para responder cada uma. Não me deixe sem resposta, hein?', 'Fique à vontade. São três perguntas, e o relógio não espera ninguém. Pode ser?', 'Vou fazer três perguntas. Responda rápido, porque o público detesta silêncio. Vamos?'],
  pontes: [
    ['Vamos à primeira pergunta.', 'Para começar, uma pergunta fácil. Ou quase.', 'Primeira pergunta. Respire fundo!', 'Estou curiosa desde cedo para perguntar isto.'],
    ['Segunda pergunta. Já passou o nervosismo?', 'Você está indo bem. Vamos para a próxima.', 'Agora quero saber outra coisa.', 'Mais uma. E esta o público pediu!'],
    ['Agora a última. É dela que o público vai se lembrar.', 'Última pergunta. Capriche!', 'Falta só uma, e eu guardei a melhor para o fim.', 'Para terminar, quero uma resposta de verdade.'],
  ],
  silencio: [['Acabou o tempo! E você não disse nada.', 'Tem gente achando que é nervoso, tem gente ficando com medo. Vamos em frente.'], ['O relógio parou, e eu continuo esperando.', 'Esse silêncio deixou a plateia sem saber o que pensar. Vamos para a próxima parte.'], ['Nada? Nem uma palavrinha?', 'Bom, tem quem ache isso misterioso. Eu acho que foi susto. Continuando!']],
  silencio2: [['De novo sem resposta? Então eu respondo por você: "Não tenho nada a dizer."', 'Que pena. A plateia queria conhecer você, e assim fica difícil.'], ['Outra vez em silêncio! Vou responder no seu lugar: "Prefiro ficar sem falar."', 'Assim ninguém consegue torcer, meu bem.']],
  fim: ['Acabou o nosso tempo! Palmas para {nome}, de {distrito}! Boa sorte amanhã, meu bem.', 'E o nosso tempo voou! Mais palmas para {nome}! Durma bem hoje, viu?', 'Era o que eu queria ouvir! {nome}, de {distrito}, pessoal! Até logo, meu bem.', 'Por hoje é só. Guardem este nome: {nome}, de {distrito}! Boa sorte!'],
};
export const DESCIDA = {
  parceiro: {
    carisma: ['Eles gostaram de você. Tomara que mandem comida pra gente lá na arena.', 'Você fez aquela gente toda rir. Eu vi de trás da cortina.', 'Tinha gente gritando o seu nome quando eu passei. Isso é bom, né?'],
    intimidacao: ['Até eu fiquei com medo de você, e olha que eu te conheço. Só não assusta quem pode ajudar a gente amanhã.', 'Ninguém respirava enquanto você falava. Os outros tributos ficaram bem quietos.', 'Você viu a cara deles? Agora vão pensar duas vezes antes de mexer com você.'],
    astucia: ['Você percebeu tudo que ela tentou fazer. Fica de olho assim amanhã também.', 'Ela tentou te enrolar e não conseguiu. Eu teria caído.', 'Você pensa rápido. Na arena isso vai ajudar mais do que força.'],
  },
  perto: ['Amanhã tem a exibição. Me procura lá, que eu quero conversar sobre a arena.', 'Amanhã, na exibição, fica perto de mim. A gente precisa combinar umas coisas.', 'Dorme um pouco. Amanhã a gente conversa com calma na Sala de Exibição.'],
  longe: ['Amanhã tem a exibição. Eu ainda não sei se a gente vai ficar do mesmo lado. Boa noite.', 'Amanhã é a exibição, e eu preciso pensar no que vou fazer. Boa noite.', 'A gente se vê amanhã na exibição. Até lá, eu decido de que lado eu fico.'],
  bilhete: ['Come bem e dorme. Amanhã, na exibição, escolhe bem com quem você anda.', 'Eu assisti a tudo. Descansa hoje. Amanhã, repara no que cada tributo sabe fazer.', 'A parte das câmeras já foi. Amanhã, conversa com os outros antes de escolher aliados.', 'Tem comida no quarto, come tudo. Amanhã os Arquitetos dão as notas, então dorme cedo.'],
};
