// falas.js — conversas do trem. Cada resposta tem um tom; o efeito depende de quem ouve.
export const AFINIDADE = {
  cacador: { firme: 1, franco: 1, riso: 0, cuidado: -1, generoso: 0 }, sobrevivente: { cuidado: 1, generoso: 1, franco: 0, riso: 0, firme: -1 }, oportunista: { riso: 1, cuidado: 1, franco: 0, firme: 0, generoso: -1 },
  leal: { generoso: 1, franco: 1, cuidado: 0, riso: 0, firme: -1 }, impulsivo: { riso: 1, firme: 1, franco: 0, generoso: 0, cuidado: -1 }, estrategista: { cuidado: 1, franco: 1, firme: 0, generoso: 0, riso: -1 },
};
export const PARCEIRO = {
  abre: {
    cacador: ['Ah, é você. Vou falar logo: eu vim para ganhar.', 'Mas a gente é do mesmo distrito, então podemos conversar.'], sobrevivente: ['Oi. Desculpa, eu ainda estou tremendo um pouco.', 'Guardei uns pães do jantar. Quer um?'],
    oportunista: ['Que bom que é você! Pelo menos é alguém de casa.', 'A gente podia se ajudar, né? Bom para mim, bom para você.'], leal: ['Oi. Minha mãe me pediu para cuidar de quem viesse comigo.', 'Então, se precisar de alguma coisa, me fala.'],
    impulsivo: ['Finalmente! Eu não aguento mais ficar aqui sem fazer nada.', 'Senta aí, conversa comigo.'], estrategista: ['Oi. Eu estava pensando em como a gente sai vivo disso.', 'Queria saber o que você acha.'],
  },
  temas: [
    { fala: 'Quando chamaram o seu nome na cerimônia, o que você sentiu?', op: [
      { texto: 'Medo. Ainda estou com medo.', tom: 'franco' }, { texto: 'Raiva. E vou usar essa raiva lá.', tom: 'firme' }, { texto: 'Pensei: "logo hoje, que tinha bolo em casa?"', tom: 'riso' }, { texto: 'Fala você primeiro.', tom: 'cuidado' }] },
    { fala: 'Quando os jogos começarem, tem um monte de caixas no meio da arena. Você vai correr para lá?', op: [
      { texto: 'Vou. Quero pegar uma arma boa logo.', tom: 'firme' }, { texto: 'Não. Vou para longe, é mais seguro.', tom: 'cuidado' }, { texto: 'Se você precisar de ajuda, eu vou com você.', tom: 'generoso' }, { texto: 'Vou correr para o lado contrário do mais forte!', tom: 'riso' }] },
    { fala: 'E se no final sobrar só nós dois?', op: [
      { texto: 'Prefiro não pensar nisso agora.', tom: 'cuidado' }, { texto: 'Não sei. Mas não vou mentir para você.', tom: 'franco' }, { texto: 'Quem voltar cuida da família do outro.', tom: 'generoso' }, { texto: 'Aí eu vou lutar para ganhar.', tom: 'firme' }] },
  ],
  bom: { cacador: ['Gostei. Você fala na cara.', 'É assim que tem que ser.'], sobrevivente: ['É, eu penso igual.', 'Que bom ouvir isso. Fico mais calmo com você aqui.'], oportunista: ['Haha, boa! Gostei de você.', 'Você é esperto. Isso vai ajudar a gente.'], leal: ['Obrigado por falar isso.', 'Fico feliz que seja você aqui comigo.'], impulsivo: ['Isso! É disso que eu estou falando!', 'Haha! Gostei de você.'], estrategista: ['Faz sentido. Eu também pensei nisso.', 'Boa resposta. Dá para confiar em você.'] },
  meio: ['Entendi.', 'É, pode ser.', 'Tá certo.'],
  mau: { cacador: ['Se você for assim tão medroso lá, não vai durar.'], sobrevivente: ['Falar assim me assusta um pouco.'], oportunista: ['Bonito, mas isso não ajuda ninguém a sobreviver.'], leal: ['Nossa. Não precisava falar assim.'], impulsivo: ['Ai, que resposta sem graça.'], estrategista: ['Eu estava falando sério.'] },
  pacto: 'Vamos combinar uma coisa? Se a gente se encontrar na arena, ninguém ataca. A gente conversa primeiro.',
  frio: 'Olha, acho melhor cada um cuidar de si lá dentro.',
  morno: 'Eu não vou atrás de você na arena. Isso eu prometo.',
};
export const MENTOR = {
  abre: (m, d) => [`Oi, senta aqui. Eu sou ${m.nome} e vou ser seu mentor.`, `Eu também sou de ${d.nome}. Anos atrás fui para a arena e voltei vivo. Agora vou tentar fazer você voltar também.`],
  pergunta: 'Antes de começar: o que você espera de mim?',
  op: [
    { texto: 'Quero saber se eu tenho chance.', valor: 'verdade', q: .14, r: 'Tem, sim. Quem ganha quase nunca é o mais forte. É quem bebe água, dorme escondido e não entra em briga à toa.' },
    { texto: 'Me conta os erros que você cometeu lá.', valor: 'erro', q: .2, r: 'Boa pergunta. No segundo dia eu bebi água suja e quase morri de febre. Sempre ferva a água antes de beber.', dica: 'Ferver a água antes de beber. Água suja dá febre.' },
    { texto: 'Nada. Eu me viro sem ajuda.', valor: 'nada', q: -.04, r: 'Tudo bem, você está com raiva. Mas eu estou do seu lado, e lá na arena sou eu que mando os presentes.' },
  ],
  convite: (n) => (n === 2 ? 'Temos pouco tempo antes de chegar. Dá para falar de dois assuntos. Qual você quer primeiro?' : 'Dá tempo de mais um. O que mais você quer saber?'),
  /* cada assunto ensina uma habilidade e rende uma anotação */
  assuntos: [
    { id: 'luta', texto: 'Como eu ganho uma luta?', hab: 'laminas', r: ['Não saia batendo sem parar. Espere o outro atacar, desvie e bata logo depois.', 'E repare no fôlego do outro. Quem bate muito cansa, e aí é a sua hora. Só guarda um pouco do seu pra desviar e correr.'], dica: 'Na luta: esperar o ataque, desviar e bater logo depois. Rival cansado não ataca.' },
    { id: 'sobreviver', texto: 'Como eu não morro de fome e de frio?', hab: 'tempera', r: ['Primeiro ache água. Depois comida. E antes de escurecer, tenha fogo ou um abrigo.', 'O frio da noite mata mais gente do que as brigas.'], dica: 'Prioridade na arena: água, comida e, antes de escurecer, fogo ou abrigo.' },
    { id: 'caixas', texto: 'Vale a pena ir para as caixas do centro?', hab: 'agilidade', r: ['As melhores armas ficam lá, mas todo mundo sabe disso.', 'Se você for, pegue uma coisa só e saia correndo. Não fique escolhendo.'], dica: 'As melhores caixas ficam no centro. Pegar uma coisa e sair logo.' },
    { id: 'perigos', texto: 'O que os Arquitetos podem fazer comigo?', hab: 'folego', r: ['Eles controlam a arena. Mandam fogo, tempestade, bichos, o que quiserem.', 'Mas sempre tem um aviso antes: um som ou uma luz. Quando perceber, saia de onde está.'], dica: 'Os perigos dos Arquitetos sempre avisam antes, com som ou luz. Sair do lugar na hora.' },
    { id: 'esconder', texto: 'Como eu me escondo dos outros?', hab: 'furtividade', r: ['Ande agachado e fique no meio do mato alto. Correr faz barulho.', 'E cuidado com a fogueira: de longe dá para ver a fumaça. Cozinhe, apague e mude de lugar.'], dica: 'Para me esconder: andar agachado, ficar no mato e apagar a fogueira depois de usar.' },
  ],
  fim: 'Por hoje é isso. Descansa um pouco. Lá na arena eu vou estar tentando te mandar ajuda.',
};
export const ARQUIVISTA = {
  nome: 'Perpétua Salgueiro',
  abre: ['Oi, pode entrar. Eu sou Perpétua, eu cuido das gravações das cerimônias.', 'Hoje sortearam os tributos dos doze distritos, e foi tudo filmado. Aqui você pode ver quem são os outros 23.', 'Até a gente chegar, dá tempo de assistir a cinco gravações. Eu assisto com você e te falo o que eu reparar.'],
  volta: 'O projetor está ligado. Escolhe quem você quer ver.',
  op: [
    { texto: 'Por que você trabalha com isso?', valor: 'por', r: ['Eu também já fui tributo, faz muito tempo. Conheci gente boa lá que não voltou.', 'Eu guardo as gravações para que alguém se lembre deles.'], q: .06 },
    { texto: 'Como eu escolho quem assistir?', valor: 'como', r: ['Eu começaria pelos que parecem mais perigosos.', 'Se você souber o ponto fraco deles, fica muito mais fácil se defender.'], q: .03 },
    { texto: 'Só quero ver as gravações.', valor: 'ver', r: ['Claro. É só usar o projetor.'], q: 0 },
  ],
};
