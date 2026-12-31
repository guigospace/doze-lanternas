// encontro.js: a última conversa com o par de distrito, no elevador que sobe para a arena.
/** situacao: { abre, escolhas: [{ texto, tom, resposta }] }. tom diz o efeito (ver EFEITOS). {eu} = nome do jogador; {distrito} = o distrito dos dois. */
export const ENCONTRO = {
  firme: {
    abre: ['Fica perto de mim quando a gente chegar lá em cima, {eu}. Eu não consigo fazer isso sem você.', 'Minhas mãos não param de tremer. Mas eu olho para o lado, vejo você, e melhora um pouco.', 'Ontem eu sonhei que a gente voltava junto para {distrito}. Eu sei que não dá. Mas foi um sonho bom.'],
    escolhas: [
      { texto: 'Eu vou cuidar de você lá em cima.', tom: 'juntar', resposta: ['E eu vou cuidar de você. Até onde der.', 'Então vamos. Um olhando as costas do outro.'] },
      { texto: 'Se eu não conseguir, vence você.', tom: 'ceder', resposta: ['Não fala assim. Mas, se acontecer, eu levo a sua lanterna para casa. Prometo.', 'Só se você prometer a mesma coisa para mim.'] },
      { texto: 'Uma hora a gente vai ter que se separar.', tom: 'esfriar', resposta: ['Eu sei. Só não precisava falar disso agora.', 'É. Eu estava tentando não pensar nisso.'] },
    ],
  },
  fragil: {
    abre: ['A gente combinou de se ajudar. Eu ainda quero acreditar nisso.', 'Me diz a verdade: quando a coisa apertar, você vai ficar do meu lado?', 'Eu quase não dormi. Fiquei pensando se fiz certo em confiar em você.'],
    escolhas: [
      { texto: 'Pode confiar. Eu não vou deixar você para trás.', tom: 'juntar', resposta: ['Tá bom. Era isso que eu precisava ouvir.', 'Então eu também não deixo você.'] },
      { texto: 'Eu também estou com medo.', tom: 'ceder', resposta: ['Que bom que não sou só eu. Vamos com medo mesmo.', 'Que alívio ouvir isso. De verdade.'] },
      { texto: 'Faça a sua parte que eu faço a minha.', tom: 'esfriar', resposta: ['Certo. Já entendi como vai ser.', 'Eu esperava ouvir outra coisa.'] },
    ],
  },
  perto: {
    abre: ['Eu queria que a gente estivesse do mesmo lado, {eu}. Mas agora já foi.', 'Engraçado, né? A gente veio no mesmo trem, e agora cada um vai para um lado.', 'Se eu encontrar você lá em cima, não sei o que eu vou fazer. E isso me assusta.'],
    escolhas: [
      { texto: 'Se a gente se cruzar, eu não ataco você.', tom: 'paz', resposta: ['Então eu também não ataco. Pelo menos no começo.', 'Tá bom. Eu vou me lembrar disso.'] },
      { texto: 'Boa sorte. É sério.', tom: 'sorte', resposta: ['Para você também. Manda um abraço para {distrito}, se for você.', 'Valeu. Se você voltar, acende uma lanterna por mim.'] },
      { texto: 'Lá em cima, eu não conheço ninguém.', tom: 'ameaca', resposta: ['É assim que vai ser, então.', 'Entendi. Não vou esquecer que você disse isso.'] },
    ],
  },
  longe: {
    abre: ['A gente quase não se falou, né? Agora é meio tarde.', 'Não precisa dizer nada. Eu só queria que essa subida acabasse logo.', 'Você também está ouvindo o povo lá em cima? Eles estão gritando de alegria.'],
    escolhas: [
      { texto: 'Vamos ficar longe um do outro. É melhor para os dois.', tom: 'paz', resposta: ['Combinado. Você vai para um lado e eu vou para o outro.', 'Por mim, tudo bem.'] },
      { texto: 'Boa sorte.', tom: 'sorte', resposta: ['Boa sorte. Que pelo menos alguém de {distrito} volte.', 'Para você também.'] },
      { texto: 'Se eu fosse você, saía da minha frente.', tom: 'ameaca', resposta: ['Eu não vou correr de você.', 'Era só o que faltava. Boa sorte com isso.'] },
    ],
  },
  recusou: {
    abre: ['Eu disse não para a sua aliança e pensei nisso a noite toda. Ainda acho que foi melhor assim.', 'Você deve estar com raiva de mim por ontem. Eu só não queria ter que trair você depois.'],
    escolhas: [
      { texto: 'Eu entendo. Não vou atacar você por isso.', tom: 'paz', resposta: ['Que bom. Eu também não vou atrás de você.', 'Você é melhor do que eu pensava.'] },
      { texto: 'Boa sorte, então.', tom: 'sorte', resposta: ['Boa sorte, {eu}.', 'Para você também. Eu falo sério.'] },
      { texto: 'Você vai se arrepender.', tom: 'ameaca', resposta: ['Talvez. Mas agora não dá mais para voltar atrás.', 'Se você vier atrás de mim, eu vou lutar.'] },
    ],
  },
};
/** forca: laço da aliança (0 a 100); laco: amizade com o par (0 a 1); intimidacao: soma na entrevista. */
export const EFEITOS = { juntar: { forca: 10, laco: .05 }, ceder: { forca: 6, laco: .1 }, esfriar: { forca: -10, laco: -.08 }, paz: { laco: .2 }, sorte: { laco: .08 }, ameaca: { laco: -.25, intimidacao: .05 } };
/** Qual conversa cabe, pelo que aconteceu até aqui. */
export const situacaoDoEncontro = ({ aliado, forca = 50, recusou = false, laco = 0 }) => (aliado ? (forca >= 45 ? 'firme' : 'fragil') : recusou ? 'recusou' : laco > .45 ? 'perto' : 'longe');
