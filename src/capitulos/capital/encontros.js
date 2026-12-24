// encontros.js — as pessoas da praça. Cada uma quer uma coisa diferente de você.
import { sorteador, limitar } from '../../core/util.js';
import { PERSONALIDADES } from '../../dados/tributos.js';
import { empurrar, anotar, lacar } from './comum.js';
import { BIOMAS, IDS_BIOMAS } from '../../arena/mundo/biomas.js';
/** O mesmo sorteio que a arena faz: a dica do aprendiz é verdadeira. */
const biomaDaArena = (e) => sorteador(`${e.semente}-arena`).de(IDS_BIOMAS);
const PISTA_BIOMA = {
  floresta: 'Olha, encomendaram quarenta mil mudas de árvore. Deve ser uma floresta enorme.', gelo: 'Testaram tudo a vinte graus negativos. Vai ter neve e muito frio, então se prepare.', deserto: 'Os caminhões saem daqui cheios de areia há semanas. É um deserto.',
  pantano: 'Todo mundo que trabalha lá volta com lama até o joelho. É um pântano.', ilhas: 'Os cinegrafistas tiveram que fazer aula de natação. São ilhas, tem água por todo lado.', ruinas: 'Construíram uma cidade inteira e depois derrubaram metade. Você vai andar no meio de ruínas.',
};
export async function patrocinadora({ jogo, ator }) {
  const n = 'Madame Tarsila Opala'; let gosto = 0; const f = (t, o = {}) => jogo.ui.dialogo(n, t, { ator, ...o });
  await f(['Ah, você é tributo deste ano! Que bom, eu queria mesmo ver alguém de perto antes de começar.', 'Eu sou patrocinadora. Durante a Vigília, mando comida e remédio para os meus preferidos.']);
  const a = await f('Já conversei com vários tributos hoje e todos falaram a mesma coisa. Por que eu deveria escolher você?', { escolhas: [{ texto: 'Porque a senhora é a pessoa mais elegante da praça.', valor: 0 }, { texto: 'Porque eu presto atenção. Seu anel está ao contrário, por exemplo.', valor: 2 }, { texto: 'Porque eu vou vencer.', valor: 1 }] });
  gosto += a; await f(a === 2 ? 'Nossa, está mesmo! Passei a tarde toda assim e ninguém me avisou.' : a ? 'Todo mundo me diz isso. Mas gostei da confiança.' : 'Obrigada, mas elogio eu ouço o dia inteiro.');
  const b = await f(a === 2 ? 'Você é uma pessoa observadora, gostei. Se eu mandar um presente para a arena, o que você faz com ele?' : 'Me diga outra coisa. Se eu mandar um presente para a arena, o que você faz com ele?', { escolhas: [{ texto: 'Divido com quem estiver do meu lado.', valor: 1 }, { texto: 'Guardo para a pior hora e uso na frente das câmeras.', valor: 2 }, { texto: 'Prefiro não usar. Não quero ficar devendo nada.', valor: 0 }] }); gosto += b;
  if (gosto >= 4) { await f('Ai, isso vai ficar lindo na transmissão! Vou anotar seu nome. Se você estiver mal, eu mando ajuda.', { expressao: 'happy' }); empurrar(jogo, 'carisma', .1); empurrar(jogo, 'astucia', .03); anotar(jogo, 'Madame Opala gosta de momentos dramáticos. Se eu agradar ao público, os presentes chegam mais cedo.'); }
  else if (gosto >= 2) { await f('Hum, não vou prometer nada. Mas gostei de você, vou acompanhar.'); empurrar(jogo, 'carisma', .05); }
  else { await f('Que pena, acho que você não faz o meu tipo de tributo. Boa sorte, de verdade.', { expressao: 'sad' }); empurrar(jogo, 'carisma', -.02); empurrar(jogo, 'intimidacao', .02); }
}
export async function reporter({ jogo, ator }) {
  const n = 'Fagulha Dinis', T = ['carisma', 'intimidacao', 'astucia'];
  const go = await jogo.ui.dialogo(n, ['Oi! Fagulha Dinis, do programa "A Faísca da Noite". Posso fazer três perguntas rápidas, ao vivo?', 'Uma dica: escolha um jeito só e mantenha nas três respostas. Simpatia, ameaça ou mistério. O público adora.'], { ator, escolhas: [{ texto: 'Pode perguntar.', valor: 1 }, { texto: 'Agora não, depois eu volto.', valor: 0 }] }); if (!go) return false;
  const PER = [['Você está com saudade de casa?', ['Muita. Mas todo mundo aqui me recebeu bem', 'Não. Vim para lutar', 'Prefiro não falar disso']], ['O que achou dos outros vinte e três?', ['Gente boa. Queria fazer amizade', 'Eu ganho de qualquer um', 'Tem alguém mentindo, mas não digo quem']], ['Quer mandar um recado para o público?', ['Agradeço o carinho, amo vocês', 'Quem me enfrentar vai se arrepender', 'Tenho uma surpresa guardada']]];
  const r = sorteador('rep' + jogo.tempo), res = []; for (const [q, op] of PER) { const o = r.embaralhar([0, 1, 2]), v = await jogo.ui.dialogo(n, q, { ator, escolhas: o.map((k) => ({ texto: op[k] + '.', valor: k })) }); res.push(v); }
  const c = [0, 1, 2].map((k) => res.filter((x) => x === k).length), m = c.indexOf(Math.max(...c));
  if (c[m] === 3) { await jogo.ui.dialogo(n, `Perfeito, já tenho a manchete: "${['O tributo mais querido da Vigília', 'Este tributo dá medo', 'O que este tributo esconde?'][m]}". Vai ser um sucesso!`, { ator, expressao: 'happy' }); empurrar(jogo, T[m], .09); }
  else if (res.includes(-1)) { await jogo.ui.dialogo(n, 'Você demorou para responder e ficou um silêncio ao vivo. Uma pena, mas acontece.', { ator }); empurrar(jogo, 'carisma', -.02); }
  else if (c[m] === 2) { await jogo.ui.dialogo(n, 'Foi bem! Só uma das respostas saiu diferente das outras. Na entrevista do teatro, tente manter o mesmo jeito.', { ator }); empurrar(jogo, T[m], .05); }
  else { await jogo.ui.dialogo(n, 'Cada resposta foi de um jeito, então o público não vai saber o que esperar de você. Pode até ajudar.', { ator }); empurrar(jogo, 'astucia', .05); } return true;
}
export async function rival({ jogo, ator, ficha, jogador, corte }) {
  const n = ficha.nome, fala = { cacador: 'Aproveita a festa. Na arena, eu vou atrás de você primeiro.', sobrevivente: 'Fica aí mesmo, por favor. Eu não quero confusão com ninguém.', oportunista: 'Traje bonito. Você está bem de saúde? Nenhum machucado? Só por curiosidade.', leal: 'Não tenho nada contra você, tá? Só que lá dentro vai ser cada um por si.', impulsivo: 'O que foi? Tá olhando o quê?', estrategista: 'Eu estava reparando em você. Você pisa mais forte com a perna esquerda, sabia?' }[ficha.personalidade];
  const v = await jogo.ui.dialogo(`${n}, distrito ${ficha.distrito}`, fala, { ator, escolhas: [{ texto: 'Encarar para intimidar.', valor: 'olho' }, { texto: 'A vista daqui é bonita, né?', valor: 'vista' }, { texto: 'Ir embora sem responder.', valor: 'ir' }] });
  if (v === 'ir') { empurrar(jogo, 'astucia', .02); return; }
  if (v === 'vista') { await jogo.ui.dialogo(n, ['É, sim. Queria que o pessoal lá de casa pudesse ver.', `Eles vivem falando de mim: "${n} ${PERSONALIDADES[ficha.personalidade].frase}". Acho que é verdade.`], { ator }); empurrar(jogo, 'carisma', .02); if (!ficha.estudado) { ficha.estudado = true; anotar(jogo, `${n} (distrito ${ficha.distrito}) ${PERSONALIDADES[ficha.personalidade].frase}. A própria pessoa me contou.`); } return; }
  // quem vence a encarada: a sua presença contra a agressividade do rival
  const P = PERSONALIDADES[ficha.personalidade], h = jogo.estado.tributo.habilidades, meu = (h.forca + h.tempera) / 20 + jogo.estado.entrevista.intimidacao, res = meu + Math.random() * .5 > P.agressividade * .9 ? 'venceu' : 'cedo'; jogador.ator.olharPara(ator.pos); ator.olharPara(jogador.pos); await jogo.esperar(1.2); jogo.audio.tocar(res === 'venceu' ? 'sucesso' : 'erro');
  if (res === 'venceu') { empurrar(jogo, 'intimidacao', .09); await jogo.ui.dialogo(n, 'Tá, tá bom. Você venceu. Vou ficar ali do outro lado.', { ator, expressao: 'surprised' }); }
  else { empurrar(jogo, 'intimidacao', .02); await jogo.ui.dialogo(n, 'Isso era para me assustar? Vai precisar de mais do que isso.', { ator }); }
}
export async function aprendiz({ jogo, ator }) {
  const n = 'Nino Compasso', b = biomaDaArena(jogo.estado), f = (t, o = {}) => jogo.ui.dialogo(n, t, { ator, ...o });
  await f(['Ei, você não pode ver isso! Essa é a maquete da arena.', 'Tá, eu trabalho com os Arquitetos, o pessoal que controla a arena. Minha chefe volta já. Dá tempo de duas perguntas.'], { expressao: 'surprised' });
  const Q = [
    { texto: 'Como é a arena deste ano?', valor: 'b', r: PISTA_BIOMA[b], dica: `A arena deve ser: ${BIOMAS[b].nome.toLowerCase()}. Quem me contou foi Nino, aprendiz dos Arquitetos.` },
    { texto: 'Dá para saber quando vem um perigo?', valor: 'p', r: 'Dá. Os Arquitetos sempre avisam antes, com um som ou uma luz. Quando perceber, saia de onde está na hora.', dica: 'Os perigos da arena sempre avisam antes, com som ou luz. No primeiro sinal, é melhor sair do lugar.' },
    { texto: 'Onde ficam as melhores caixas?', valor: 'c', r: 'No centro da arena, que a gente chama de Coroa. Só que todo mundo corre para lá. Nas bordas tem menos coisa, mas é mais seguro.', dica: 'As melhores caixas ficam na Coroa, o centro da arena. Mas é onde tem mais briga.' },
    { texto: 'Você não se sente mal fazendo isso?', valor: 'n', r: 'Às vezes, sim. Eu estudei para desenhar pontes, e me chamaram para isso. Não soube dizer não.', dica: null },
  ];
  for (let i = 0; i < 2; i++) { const v = await f(i ? 'Dá tempo de mais uma. O que mais?' : 'O que você quer saber?', { escolhas: Q.map(({ texto, valor }) => ({ texto, valor })) }), k = Q.findIndex((q) => q.valor === v), q = Q.splice(k, 1)[0]; await f(q.r); if (q.dica) anotar(jogo, q.dica); else empurrar(jogo, 'carisma', .03); }
  empurrar(jogo, 'astucia', .06); await f('Minha chefe está voltando, é melhor você ir. E não conta para ninguém que eu falei, por favor.');
}
export async function conterraneo({ jogo, ator, ficha }) {
  const l = jogo.estado.lacos.parceiro, v = await jogo.ui.dialogo(ficha.nome, l >= .4 ? ['Olha essas roupas. Acho que minha família nem vai me reconhecer na transmissão.', 'E a gente, continua do mesmo lado?'] : 'Seu traje ficou bonito. O meu coça demais. E aí, a gente se ajuda ou é cada um por si?', { ator, escolhas: [{ texto: 'A gente se ajuda. Pode contar comigo.', valor: 1 }, { texto: 'Hoje eu só quero agradar ao público.', valor: 2 }, { texto: 'Melhor cada um por si.', valor: 0 }] });
  if (v === 1) { lacar(jogo, 'parceiro', .12, ficha.nome); await jogo.ui.dialogo(ficha.nome, 'Que bom. Eu estava com medo de você ter mudado de ideia.', { ator, expressao: 'happy' }); } else if (v === 2) { empurrar(jogo, 'astucia', .03); await jogo.ui.dialogo(ficha.nome, 'Faz sentido, são eles que mandam os presentes. Só tenta parecer natural.', { ator }); } else { lacar(jogo, 'parceiro', -.08, ficha.nome); empurrar(jogo, 'intimidacao', .02); }
}
