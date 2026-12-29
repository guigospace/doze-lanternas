// encontros.js — as pessoas da praça. Cada uma quer uma coisa diferente de você.
import { fraquezaDe } from '../trem/dossie.js';
import { fraseDe } from '../../dados/estilos.js';
import { sorteador } from '../../core/util.js';
import { PERSONALIDADES } from '../../dados/tributos.js';
import { falar, variar } from '../../dados/falas.js';
import { PATROCINADORA, REPORTER, RIVAL, APRENDIZ, CONTERRANEO } from './textos.js';
import { empurrar, anotar, lacar } from './comum.js';
import { BIOMAS, IDS_BIOMAS } from '../../arena/mundo/biomas.js';
/** O mesmo sorteio que a arena faz: a dica do aprendiz é verdadeira. */
const biomaDaArena = (e) => sorteador(`${e.semente}-arena`).de(IDS_BIOMAS);
export async function patrocinadora({ jogo, ator }) {
  const n = 'Madame Tarsila Opala', T = PATROCINADORA, de = (k, l) => variar(jogo, `patro-${k}`, l), q1 = de('1', T.primeira), q2 = de('2', T.segunda), f = (t, o = {}) => jogo.ui.dialogo(n, t, { ator, ...o }), ops = (k, q) => sorteador(`${jogo.estado.semente}-patro-op${k}`).embaralhar(q.op).map(([texto, valor]) => ({ texto, valor }));
  await f(de('abre', T.abre)); const a = await f(q1.fala, { escolhas: ops(1, q1) }); await f(q1.op.find((x) => x[1] === a)[2]);
  const gosto = a + await f(q2.fala, { escolhas: ops(2, q2) });
  if (gosto >= 4) { await f(de('alto', T.fim.alto), { expressao: 'happy' }); empurrar(jogo, 'carisma', .1); empurrar(jogo, 'astucia', .03); anotar(jogo, 'Madame Opala gosta de momentos dramáticos. Se eu agradar ao público, os presentes chegam mais cedo.'); }
  else if (gosto >= 2) { await f(de('medio', T.fim.medio)); empurrar(jogo, 'carisma', .05); }
  else { await f(de('baixo', T.fim.baixo), { expressao: 'sad' }); empurrar(jogo, 'carisma', -.02); empurrar(jogo, 'intimidacao', .02); }
}
export async function reporter({ jogo, ator }) {
  const n = 'Fagulha Dinis', T = ['carisma', 'intimidacao', 'astucia'], de = (k) => variar(jogo, `rep-${k}`, REPORTER[k]);
  const go = await jogo.ui.dialogo(n, de('abre'), { ator, escolhas: [{ texto: 'Pode perguntar.', valor: 1 }, { texto: 'Agora não, depois eu volto.', valor: 0 }] }); if (!go) return false;
  const PER = sorteador(`${jogo.estado.semente}-rep`).embaralhar(REPORTER.perguntas).slice(0, 3);
  const r = sorteador('rep' + jogo.tempo), res = []; for (const [q, op] of PER) { const o = r.embaralhar([0, 1, 2]), v = await jogo.ui.dialogo(n, q, { ator, escolhas: o.map((k) => ({ texto: op[k] + '.', valor: k })) }); res.push(v); }
  const c = [0, 1, 2].map((k) => res.filter((x) => x === k).length), m = c.indexOf(Math.max(...c));
  if (c[m] === 3) { await jogo.ui.dialogo(n, de('perfeito').replace('{m}', variar(jogo, 'rep-m', REPORTER.manchete[m])), { ator, expressao: 'happy' }); empurrar(jogo, T[m], .09); }
  else if (res.includes(-1)) { await jogo.ui.dialogo(n, 'Você demorou para responder e ficou um silêncio ao vivo. Uma pena, mas acontece.', { ator }); empurrar(jogo, 'carisma', -.02); }
  else if (c[m] === 2) { await jogo.ui.dialogo(n, de('quase'), { ator }); empurrar(jogo, T[m], .05); }
  else { await jogo.ui.dialogo(n, de('misto'), { ator }); empurrar(jogo, 'astucia', .05); } return true;
}
export async function rival({ jogo, ator, ficha, jogador, corte }) {
  const n = ficha.nome, fala = falar(jogo, `capital.rival.${ficha.personalidade}`, {}, 'Oi. Você também é tributo, né?'), de = (k) => variar(jogo, `rival-${k}`, RIVAL[k]), [papo, volta] = de('papo'), fama = de('fama').replace('{n}', n).replace('{f}', fraseDe(ficha));
  const v = await jogo.ui.dialogo(`${n}, distrito ${ficha.distrito}`, fala, { ator, escolhas: [{ texto: de('olho'), valor: 'olho' }, { texto: papo, valor: 'vista' }, { texto: de('ir'), valor: 'ir' }] });
  if (v === 'ir') { empurrar(jogo, 'astucia', .02); return; }
  if (v === 'vista') { await jogo.ui.dialogo(n, [volta, fama], { ator }); empurrar(jogo, 'carisma', .02); if (!ficha.estudado) { ficha.estudado = true; ficha.fraqueza = fraquezaDe(ficha); anotar(jogo, `${n} (distrito ${ficha.distrito}) ${fraseDe(ficha)}. A própria pessoa me contou.`); } return; }
  // quem vence a encarada: a sua presença contra a agressividade do rival
  const P = PERSONALIDADES[ficha.personalidade], h = jogo.estado.tributo.habilidades, meu = (h.forca + h.tempera) / 20 + jogo.estado.entrevista.intimidacao, res = meu + Math.random() * .5 > P.agressividade * .9 ? 'venceu' : 'cedo'; jogador.ator.olharPara(ator.pos); ator.olharPara(jogador.pos); await jogo.esperar(1.2); jogo.audio.tocar(res === 'venceu' ? 'sucesso' : 'erro');
  if (res === 'venceu') { empurrar(jogo, 'intimidacao', .09); await jogo.ui.dialogo(n, de('venceu'), { ator, expressao: 'surprised' }); }
  else { empurrar(jogo, 'intimidacao', .02); await jogo.ui.dialogo(n, de('perdeu'), { ator }); }
}
export async function aprendiz({ jogo, ator }) {
  const n = 'Nino Compasso', b = biomaDaArena(jogo.estado), f = (t, o = {}) => jogo.ui.dialogo(n, t, { ator, ...o }), de = (k, l = APRENDIZ[k]) => variar(jogo, `nino-${k}`, l);
  await f(de('abre'), { expressao: 'surprised' });
  const Q = [{ texto: de('arena'), valor: 'b', r: de('bioma', APRENDIZ.bioma[b]), dica: `A arena deve ser: ${BIOMAS[b].nome.toLowerCase()}. Quem me contou foi Nino, aprendiz dos Arquitetos.` }, ...sorteador(`${jogo.estado.semente}-nino`).embaralhar(APRENDIZ.perguntas).slice(0, 3)];
  for (let i = 0; i < 2; i++) { const v = await f(de(i ? 'mais' : 'pede'), { escolhas: Q.map(({ texto, valor }) => ({ texto, valor })) }), k = Q.findIndex((q) => q.valor === v), q = Q.splice(k, 1)[0]; await f(q.r); if (q.dica) anotar(jogo, q.dica); else empurrar(jogo, 'carisma', .03); }
  empurrar(jogo, 'astucia', .06); await f(de('fim'));
}
export async function conterraneo({ jogo, ator, ficha }) {
  const C = CONTERRANEO, de = (k, l) => variar(jogo, `par-${k}`, l), diz = (k, expressao) => jogo.ui.dialogo(ficha.nome, de(`r-${k}`, C.r[k]), { ator, expressao });
  const v = await jogo.ui.dialogo(ficha.nome, de('abre', jogo.estado.lacos.parceiro >= .4 ? C.perto : C.longe), { ator, escolhas: ['sim', 'publico', 'nao'].map((k) => ({ texto: de(k, C.op[k]), valor: k })) });
  if (v === 'sim') { lacar(jogo, 'parceiro', .12, ficha.nome); await diz('sim', 'happy'); } else if (v === 'publico') { empurrar(jogo, 'astucia', .03); await diz('publico', 'neutral'); } else { lacar(jogo, 'parceiro', -.08, ficha.nome); empurrar(jogo, 'intimidacao', .02); await diz('nao', 'sad'); }
}
