// textos.js — o que as pessoas da praça dizem. Cada lista tem versões; a semente da partida escolhe qual aparece (ver variar() em dados/falas.js).
export const PATROCINADORA = {
  abre: [
    ['Ah, você é tributo deste ano! Que bom, eu queria mesmo ver alguém de perto antes de começar.', 'Eu sou patrocinadora. Durante a Vigília, mando comida e remédio para os meus preferidos.'],
    ['Venha cá, deixe eu ver esse traje! Eu sou Tarsila Opala, patrocinadora há onze anos.', 'Todo ano escolho alguns tributos e mando presentes para eles na arena. Ainda não decidi os deste ano.'],
    ['Com licença, meu motorista disse que você era tributo. Ele acertou!', 'Eu pago boa parte dos presentes que caem na arena. Por isso gosto de conversar antes de gastar.'],
  ],
  primeira: [
    { fala: 'Já conversei com vários tributos hoje e todos falaram a mesma coisa. Por que eu deveria escolher você?', op: [['Porque a senhora é a pessoa mais elegante da praça.', 0, 'Obrigada, mas elogio eu ouço o dia inteiro.'], ['Porque eu presto atenção. Seu anel está ao contrário, por exemplo.', 2, 'Nossa, está mesmo! Passei a tarde toda assim e ninguém me avisou.'], ['Porque eu vou vencer.', 1, 'Todo mundo me diz isso. Mas gostei da confiança.']] },
    { fala: 'No ano passado, o tributo que eu escolhi desistiu no segundo dia. Você vai desistir também?', op: [['Não. E, se eu cair, vou cair tentando levantar.', 2, 'Ai, me arrepiei! É esse tipo de coisa que eu gosto de ouvir.'], ['Espero que não.', 1, 'Esperar é pouco, mas pelo menos é verdade.'], ['Isso depende dos seus presentes.', 0, 'Que cobrança! Eu nem abri a bolsa ainda.']] },
    { fala: 'Meus amigos vão assistir comigo. Se eu disser que torço por você, o que conto para eles?', op: [['Conta que eu aprendi a trabalhar cedo e não sei parar.', 2, 'Que história boa! Eles vão adorar repetir isso no jantar.'], ['Conta que eu tenho o traje mais bonito.', 1, 'Seu traje é lindo mesmo. Mas o de Fiandar também é.'], ['Não precisa contar nada.', 0, 'Então como eles vão torcer? Assim fica difícil.']] },
    { fala: 'Um dos tributos me fez chorar hoje, e outro me fez rir. E você, vai me fazer o quê?', op: [['Ficar sem dormir, para ver se eu volto.', 2, 'Ah, essa foi ótima! Já estou nervosa.'], ['Rir. Eu sei uma piada de galinha.', 1, 'De galinha? Conte para o meu marido depois, ele ri de qualquer coisa.'], ['Nada. Eu só estava passando.', 0, 'Bom, pelo menos não perdi muito tempo.']] },
  ],
  segunda: [
    { fala: 'Me diga outra coisa. Se eu mandar um presente para a arena, o que você faz com ele?', op: [['Divido com quem estiver do meu lado.', 1], ['Guardo para a pior hora e uso na frente das câmeras.', 2], ['Prefiro não usar. Não quero ficar devendo nada.', 0]] },
    { fala: 'E o que eu devo mandar primeiro, se você estiver mal?', op: [['Remédio, com um bilhete para todo mundo ver.', 2], ['Qualquer coisa ajuda.', 1], ['Nada. Eu me viro.', 0]] },
    { fala: 'Agora uma pergunta difícil. O que você vai fazer quando perceber que a câmera está em você?', op: [['Olhar para ela e falar com quem está em casa.', 2], ['Continuar o que eu estiver fazendo.', 1], ['Virar de costas.', 0]] },
    { fala: 'Só mais uma. Se ganhar, você volta aqui para me ver?', op: [['Volto, e conto tudo que a câmera não mostrou.', 2], ['Volto, se me convidarem.', 1], ['Não. Eu nunca mais quero ver esta cidade.', 0]] },
  ],
  fim: {
    alto: ['Ai, isso vai ficar lindo na transmissão! Vou anotar seu nome. Se você estiver mal, eu mando ajuda.', 'Pronto, já escolhi! Quando você precisar, olhe para o céu, que vai ter coisa minha caindo.', 'Gostei muito de você. Amanhã cedo falo com o seu mentor e deixo um presente pago.'],
    medio: ['Hum, não vou prometer nada. Mas gostei de você, vou acompanhar.', 'Vou pensar com carinho. Me surpreenda no primeiro dia e a gente conversa.', 'Você está na minha lista. Não no topo, mas está.'],
    baixo: ['Que pena, acho que você não faz o meu tipo de tributo. Boa sorte, de verdade.', 'Bom, a gente não combinou muito. Mas eu desejo que você volte para casa.', 'Acho que vou torcer por outra pessoa este ano. Não me leve a mal.'],
  },
};
export const REPORTER = {
  abre: [
    ['Oi! Fagulha Dinis, do programa "A Faísca da Noite". Posso fazer três perguntas rápidas, ao vivo?', 'Uma dica: escolha um jeito só e mantenha nas três respostas. Simpatia, ameaça ou mistério. O público adora.'],
    ['Parou, parou! É tributo, né? Eu sou Fagulha Dinis, da "Faísca da Noite". São três perguntas, um minutinho só!', 'Meu conselho: decida se você quer parecer simpatia, perigo ou mistério, e fique nisso até o fim.'],
    ['Entro no ar em instantes e meu convidado sumiu! Você me salva? São só três perguntas.', 'O público gosta de quem tem um jeito só. Pode ser gentil, pode dar medo ou pode fazer segredo. Só não misture.'],
  ],
  /* [pergunta, [simpatia, ameaça, mistério]] */
  perguntas: [
    ['Você está com saudade de casa?', ['Muita. Mas todo mundo aqui me recebeu bem', 'Não. Vim para lutar', 'Prefiro não falar disso']],
    ['O que achou dos outros vinte e três?', ['Gente boa. Queria fazer amizade', 'Eu ganho de qualquer um', 'Tem alguém mentindo, mas não digo quem']],
    ['Quer mandar um recado para o público?', ['Agradeço o carinho, amo vocês', 'Quem me enfrentar vai se arrepender', 'Tenho uma surpresa guardada']],
    ['O que você fez hoje de manhã?', ['Tomei café e conversei com todo mundo da cozinha', 'Treinei até a mão doer', 'Fui a um lugar que não posso contar']],
    ['Quem você levaria para jantar aqui na capital?', ['Minha família inteira. Eles iam amar', 'Ninguém. Não vim aqui para jantar', 'Uma pessoa que está nesta praça agora']],
    ['O que você achou do seu traje?', ['Lindo! Quem fez merece um abraço', 'Serve. Mas eu luto melhor sem ele', 'Repare bem, tem uma coisa escondida nele']],
    ['Qual é o seu maior talento?', ['Fazer as pessoas rirem', 'Eu nunca perdi uma briga', 'Você vai descobrir na arena']],
    ['Dizem que a arena deste ano é a mais difícil. Está com medo?', ['Um pouco, mas a torcida de vocês ajuda', 'Os outros é que deviam ter medo', 'Eu sei uma coisa sobre a arena, mas não vou contar']],
    ['O que você tem no bolso agora?', ['Uma bala que uma criança me deu', 'Nada. Minhas mãos bastam', 'Isso é segredo']],
    ['O que você quer que lembrem de você?', ['Que eu tratei todo mundo bem', 'Que ninguém conseguiu me parar', 'Quando acabar, vocês vão entender']],
  ],
  manchete: [['O tributo mais querido da Vigília', 'A capital se apaixona por um tributo', 'Um sorriso que conquistou a praça'], ['Este tributo dá medo', 'Cuidado: tributo avisa que não vai ter pena', 'Vinte e três rivais têm motivo para tremer'], ['O que este tributo esconde?', 'O segredo que ninguém descobriu', 'Um tributo misterioso na praça']],
  perfeito: ['Perfeito, já tenho a manchete: "{m}". Vai ser um sucesso!', 'Era isso que eu queria! Amanhã no jornal: "{m}". Pode comprar!', 'Que entrevista! Já estou vendo a capa: "{m}".'],
  quase: ['Foi bem! Só uma das respostas saiu diferente das outras. Na entrevista do teatro, tente manter o mesmo jeito.', 'Duas respostas combinaram, e uma não. No teatro, escolha um jeito e fique nele. Mas eu gostei!', 'Quase perfeito! Você mudou de jeito em uma das perguntas, e o público repara nisso.'],
  misto: ['Cada resposta foi de um jeito, então o público não vai saber o que esperar de você. Pode até ajudar.', 'Nossa, foram três pessoas diferentes em três respostas! Vão ficar tentando entender você.', 'Eu não sei que manchete colocar. Você mudou de jeito o tempo todo! Vai dar o que falar.'],
};
export const RIVAL = {
  olho: ['Encarar para intimidar.', 'Chegar perto e não desviar os olhos.', 'Cruzar os braços e encarar em silêncio.'],
  /* [o que você diz, o que o rival responde] */
  papo: [['A vista daqui é bonita, né?', 'É, sim. Queria que o pessoal lá de casa pudesse ver.'], ['Eu não quero briga. Só vim conversar um pouco.', 'Tá. Faz dias que ninguém conversa comigo sem querer alguma coisa.'], ['Como é o lugar de onde você veio?', 'Bem mais quieto do que aqui. Eu sinto falta disso.'], ['Você também acha esta festa estranha?', 'Muito. Estão comemorando uma coisa que me dá medo.']],
  fama: ['Eles vivem falando de mim: "{n} {f}". Acho que é verdade.', 'Na minha vila todo mundo me conhece por isso: "{n} {f}". Eu nem discuto mais.', 'Sabe o que falaram de mim na TV? "{n} {f}". O pior é que acertaram.'],
  ir: ['Ir embora sem responder.', 'Fingir que não ouviu e sair.', 'Dar meia-volta e ir embora.'],
  venceu: ['Tá, tá bom. Você venceu. Vou ficar ali do outro lado.', 'Para de me olhar assim! Eu já estou saindo.', 'Eu não quero problema com você. Fica com este canto.'],
  perdeu: ['Isso era para me assustar? Vai precisar de mais do que isso.', 'Já terminou? Seu olho está até lacrimejando.', 'Minha avó encara melhor do que você.'],
};
export const APRENDIZ = {
  abre: [['Ei, você não pode ver isso! Essa é a maquete da arena.', 'Tá, eu trabalho com os Arquitetos, o pessoal que controla a arena. Minha chefe volta já. Dá tempo de duas perguntas.'], ['Ai, que susto! Achei que fosse a minha chefe. Tributo não pode chegar perto desta maquete!', 'Eu sou aprendiz dos Arquitetos, quem manda na arena. Olha, faz duas perguntas rápidas e finge que nunca me viu.'], ['Não encosta, a cola ainda está molhada! Espera... você é tributo? Isto aqui é a arena!', 'Eu ajudo os Arquitetos a montar tudo. Não é justo você entrar sem saber nada. Pode fazer duas perguntas.']],
  pede: ['O que você quer saber?', 'Pergunta logo, antes que ela volte.', 'Vai, qual é a primeira?'], mais: ['Dá tempo de mais uma. O que mais?', 'Ela ainda não voltou. Mais uma, rápido.', 'Só mais uma pergunta, tá?'],
  fim: ['Minha chefe está voltando, é melhor você ir. E não conta para ninguém que eu falei, por favor.', 'Ouvi o salto dela! Vai, vai! E boa sorte lá dentro.', 'Chega, já falei demais. Se perguntarem, você só parou para amarrar a bota.'],
  bioma: {
    floresta: ['Olha, encomendaram quarenta mil mudas de árvore. Deve ser uma floresta enorme.', 'Eu passei o mês inteiro colando folhinha na maquete. É tudo árvore, uma floresta fechada.', 'É uma floresta. Tem tanto mato que os cinegrafistas reclamam que não enxergam nada.'],
    gelo: ['Testaram tudo a vinte graus negativos. Vai ter neve e muito frio, então se prepare.', 'Meu casaco de trabalho é de pele, e mesmo assim eu tremo lá. É tudo neve e gelo.', 'Gelo para todo lado. A máquina de neve é maior do que este teatro.'],
    deserto: ['Os caminhões saem daqui cheios de areia há semanas. É um deserto.', 'Lá tem areia até dentro da minha bota. É deserto, com pouca água, então beba quando achar.', 'É um deserto. De dia o termômetro da oficina estourou.'],
    pantano: ['Todo mundo que trabalha lá volta com lama até o joelho. É um pântano.', 'Já perdi duas botas naquela lama. É um pântano, cheio de água parada e mosquito.', 'Pântano. O cheiro fica na roupa por três dias.'],
    ilhas: ['Os cinegrafistas tiveram que fazer aula de natação. São ilhas, tem água por todo lado.', 'A gente vai para o trabalho de barco. São várias ilhas, com mar em volta.', 'São ilhas. Se você não sabe nadar bem, aprende hoje.'],
    ruinas: ['Construíram uma cidade inteira e depois derrubaram metade. Você vai andar no meio de ruínas.', 'Eu desenhei casas lindas, e mandaram quebrar todas. São ruínas, com parede caída por todo lado.', 'É uma cidade destruída. Tem muito canto para se esconder, para você e para os outros.'],
  },
  /* além da pergunta sobre a arena, três destas aparecem por partida. dica null: melhora o carisma */
  perguntas: [
    { texto: 'Dá para saber quando vem um perigo?', valor: 'p', r: 'Dá. Os Arquitetos sempre avisam antes, com um som ou uma luz. Quando perceber, saia de onde está na hora.', dica: 'Os perigos da arena sempre avisam antes, com som ou luz. No primeiro sinal, é melhor sair do lugar.' },
    { texto: 'Onde ficam as melhores caixas?', valor: 'c', r: 'No centro da arena, que a gente chama de Coroa. Só que todo mundo corre para lá. Nas bordas tem menos coisa, mas é mais seguro.', dica: 'As melhores caixas ficam na Coroa, o centro da arena. Mas é onde tem mais briga.' },
    { texto: 'Por que vocês mandam perigos para cima da gente?', valor: 'q', r: 'Quando fica tudo parado, o público reclama. Aí mandam um perigo para fazer os tributos se mexerem.', dica: 'Quando a arena fica parada demais, os Arquitetos mandam perigos.' },
    { texto: 'E de noite, muda alguma coisa?', valor: 'e', r: 'Esfria bastante e fica difícil de enxergar. Eu ia querer estar perto de um fogo ou em um abrigo.', dica: 'De noite a arena esfria muito. É melhor já ter fogo ou abrigo.' },
    { texto: 'Você não se sente mal fazendo isso?', valor: 'n', r: 'Às vezes, sim. Eu estudei para desenhar pontes, e me chamaram para isso. Não soube dizer não.', dica: null },
    { texto: 'Para quem você vai torcer?', valor: 't', r: 'A gente não pode torcer, é regra. Mas acho que este ano eu vou quebrar essa regra.', dica: null },
    { texto: 'Sua família sabe no que você trabalha?', valor: 'f', r: 'Falei que faço maquetes de parque. Minha mãe acha lindo. Eu não tive coragem de explicar.', dica: null },
  ],
  arena: ['Como é a arena deste ano?', 'O que essa maquete mostra? Como é o lugar?', 'Em que tipo de lugar a gente vai entrar?'],
};
export const CONTERRANEO = {
  perto: [['Olha essas roupas. Acho que minha família nem vai me reconhecer na transmissão.', 'E a gente, continua do mesmo lado?'], ['Que bom que eu achei você. No meio dessa gente toda, eu me perco.', 'A nossa conversa do trem ainda vale, né?'], ['Já me pediram autógrafo cinco vezes. Eu nem sabia que tinha que ter assinatura.', 'Me diz uma coisa: a gente vai se ajudar mesmo lá dentro?']],
  longe: [['Seu traje ficou bonito. O meu coça demais.', 'E aí, a gente se ajuda ou é cada um por si?'], ['Oi. A gente quase não conversou desde que saiu de casa.', 'Eu queria saber como vai ser entre nós lá na arena.'], ['Todo mundo me pergunta se a gente é uma dupla. Eu não sei o que responder.', 'O que eu digo para eles?']],
  op: { sim: ['A gente se ajuda. Pode contar comigo.', 'Estamos do mesmo lado. Eu vou cuidar de você também.', 'Somos uma dupla, sim. Pode falar para todo mundo.'], publico: ['Hoje eu só quero agradar ao público.', 'Depois a gente vê isso. Agora vamos sorrir para as câmeras.', 'Deixa o público curioso. Isso ajuda a gente.'], nao: ['Melhor cada um por si.', 'Acho que não. Cada um cuida da própria vida.', 'Não conta comigo lá dentro.'] },
  r: { sim: ['Que bom. Eu estava com medo de você ter mudado de ideia.', 'Ufa. Agora eu consigo respirar melhor.', 'Então está combinado. Hoje eu vou conseguir dormir.'], publico: ['Faz sentido, são eles que mandam os presentes. Só tenta parecer natural.', 'Tá bom. Mas depois a gente precisa conversar sério.', 'Você aprende rápido como funciona aqui. Vou sorrir também.'], nao: ['Tá. Pelo menos agora eu sei.', 'Eu esperava outra resposta. Mas tudo bem.', 'Entendi. Então a gente se vê lá dentro.'] },
};
export const ATELIE = [
  ['Oi, pode subir aqui no círculo. Eu vou fazer o seu traje para o desfile e a entrevista de hoje.', 'Me diga como você quer que o público te veja: com simpatia, com medo ou com curiosidade. Meu ouro é pouco, então escolha bem.'],
  ['Entra, entra! Fica em pé no círculo e não se mexe, que tem alfinete por todo lado.', 'Este traje vai com você no desfile e na entrevista. Ele pode fazer o público gostar de você, ter medo ou ficar curioso. Escolha bem, porque só tenho seis fios de ouro.'],
  ['Você é o meu quinto traje de hoje, mas prometo caprichar. Sobe ali no círculo.', 'A roupa fala antes de você. Quer que ela mostre simpatia, dê medo ou faça segredo? Só não dá para ter tudo, que o ouro é pouco.'],
];
