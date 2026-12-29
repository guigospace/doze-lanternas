// lista.js — todos os minigames do jogo: onde aparecem e como abrir cada um sozinho. rodar(x) → { nota: 0..1 | null, texto?, cancelado? }
import * as mini from '../core/minijogos/index.js';
import { HABILIDADES } from '../dados/habilidades.js';
import { ehAliado } from '../dados/aliancas.js';
const TREINOS = {
  laminas: 'Varas de vidro', hastes: 'Argolas ao vento', pontaria: 'Alvos e vento', forca: 'Rachar lenha', agilidade: 'O engenho', furtividade: 'O olho de latão', folego: 'O mergulho', tempera: 'A travessia',
  forrageio: 'A banca de cogumelos', medicina: 'O boticário', armadilhas: 'O laço da trilha', oficio: 'Martele onde brilha',
};
const banco = (fn) => async (x) => { await x.abrir('provatreino', { auto: '0' }, 'distrito'); return fn(x); };
const curto = (nome, op) => banco(async ({ jogo, nivel }) => { const r = await mini[nome](jogo, { andarCancela: false, ...op(nivel / 10) }); return { nota: r.qualidade, cancelado: r.cancelado }; });
const cena = (cap, id, fn, extra) => async (x) => { let api; await x.abrir(cap, { ...extra, so: (a) => { api = a; } }, id); return fn(api, x); };
/** Espera a condição, quadro a quadro; se a cena for trocada, a espera é abandonada junto com a prova. */
const ate = (jogo, cond) => new Promise((ok) => { const cap = jogo.cap, v = () => { if (jogo.cap !== cap) return; if (cond()) ok(); else requestAnimationFrame(v); }; v(); });
const tom = (t) => cena('entrevista', 'entrevista', async (api) => { const n = await api.provar(t); return { nota: n, texto: `Vale ×${(.5 + .8 * n).toFixed(2).replace('.', ',')} na resposta` }; });
const familia = (quem, texto) => async (x) => {
  await x.abrir('epilogo', { ato: 'familia', curto: 1 }, 'epilogo', { ato: 'familia' }); let t0 = 0, dt = 0;
  await ate(x.jogo, () => { const { ato } = window.__ep; if (!ato) return false; if (quem === 'novo') { if (ato.fase === 'esconde' && ato.livre) t0 ||= x.jogo.tempo; else if (t0 && !dt) dt = x.jogo.tempo - t0; } return ato.feito[quem]; }); return { nota: null, texto: texto(dt) };
};

export const GRUPOS = [
  { nome: 'Treinos', onde: 'Capítulo 1 (no distrito) e capítulo 4 (nas estações e no palco da Sala de Exibição)', itens: Object.entries(TREINOS).map(([id, nome]) => ({
    id, nome, info: `${HABILIDADES[id].icone} ${HABILIDADES[id].nome}`, nivel: true, rodar: banco(async ({ jogo, nivel, distrito }) => { const p = window.__prova, r = await (await import('../capitulos/distrito/treinos/index.js')).treinar(jogo, id, { nivel, distrito, cena: jogo.cap.cena, jogador: p.jogador, posto: p.posto }); return r; }),
  })) },
  { nome: 'Capital e entrevista', onde: 'Capítulo 3', itens: [
    { id: 'desfile', nome: 'O desfile', info: 'Poses para seis fotos', rodar: cena('capital', 'capital', async (api) => { const s = await api.desfile(), t = s.carisma + s.intimidacao + s.astucia; return { nota: Math.min(1, t / 7), texto: t > 7 ? 'O público adorou.' : t > 3.5 ? 'Bom desfile.' : 'Desfile fraco.' }; }) },
    { id: 'calor', nome: 'Entre na risada', info: 'Resposta simpática', rodar: tom('calor') },
    { id: 'firmeza', nome: 'Duelo de encarada', info: 'Resposta firme', rodar: tom('firmeza') },
    { id: 'leitura', nome: 'Responda à provocação', info: 'Resposta esperta', rodar: tom('leitura') },
    { id: 'ousadia', nome: 'Faça suspense', info: 'Resposta ousada', rodar: tom('ousadia') },
  ] },
  { nome: 'Alianças', onde: 'Capítulo 4, na Sala de Exibição', itens: [
    { id: 'conversa', nome: 'Conversa de aliança', info: 'Ler a pessoa e escolher a fala e o gesto certos', async rodar(x) {
      await x.abrir('exibicao', { livre: 1 }, 'exibicao'); const S = window.__e, p = S.pessoas.filter((q) => q.t.distrito !== x.distrito && !q.l.fila)[Math.floor(Math.random() * 6)] || S.pessoas[1], a = S.jogador.ator, b = p.pos; a.pos.set(b.x + Math.sin(p.rot) * 1.4, 0, b.z + Math.cos(p.rot) * 1.4);
      await S.falarCom(p); return { nota: null, texto: ehAliado(x.jogo.estado, p.t.id) ? `${p.t.nome} virou aliado.` : `${p.t.nome} não entrou na aliança.` };
    } },
  ] },
  { nome: 'Arena', onde: 'Capítulo 5', itens: [
    { id: 'largada', nome: 'A largada', info: 'Sair da pedra quando a contagem chegar a zero', async rodar(x) {
      await x.abrir('arena', { curto: 1 }, 'arena'); const erro = await new Promise((ok) => window.__partida.eventos.em('largada', (d) => ok(d.erro))); await x.jogo.esperar(1.6);
      return { nota: erro < .13 ? 1 : erro < .35 ? .7 : 0, texto: erro < .35 ? `Você saiu ${erro.toFixed(2).replace('.', ',')} s depois do zero.` : erro === 8 ? 'Você saiu antes da hora e se queimou.' : 'Você demorou para sair.' };
    } },
    { id: 'ritmo', nome: 'Forjar no compasso', info: 'Fabricar as armas melhores (usa o nível de Ofício)', nivel: true, rodar: curto('ritmo', (n) => ({ titulo: 'Fazendo: arma', dif: Math.max(.05, .2 + 2 * .22 - n * .35), batidas: 6 })) },
    { id: 'sequencia', nome: 'Soltar o pé do laço', info: 'Quando você cai numa armadilha', rodar: curto('sequencia', () => ({ titulo: 'Solte o pé do laço', teclas: 4, dif: .4 })) },
    { id: 'pesca', nome: 'Pescar', info: 'Manter o peixe dentro da barra verde (usa o nível de Fôlego)', nivel: true, rodar: curto('pesca', (n) => ({ dif: .45 - n * .2 })) },
  ] },
  { nome: 'Vitória e epílogo', onde: 'Capítulo 6 e o final em família', itens: [
    { id: 'aceno', nome: 'Acenar para o público', info: 'O desfile da vitória', rodar: cena('final', 'final', async (api) => ({ nota: await api.cortejo(), texto: 'É quanto o público gostou de você.' })) },
    { id: 'lembrar', nome: 'Acender as 23 lanternas', info: 'Discurso em homenagem aos mortos', rodar: cena('final', 'final', async (api) => { await api.lembrar(); return { nota: null, texto: 'As 23 lanternas estão acesas.' }; }) },
    { id: 'apagar', nome: 'Apagar a sua lanterna', info: 'Discurso de protesto', rodar: cena('final', 'final', async (api) => { await api.apagar(); return { nota: null, texto: 'A sua lanterna foi apagada.' }; }) },
    { id: 'esconde', nome: 'Esconde-esconde', info: 'Fale com a criança para começar', rodar: familia('novo', (t) => `Você achou em ${Math.round(t)} segundos.`) },
    { id: 'lanterna', nome: 'Terminar a lanterna', info: 'Fale com quem está na bancada para começar. É igual ao de acender a lanterna na casa da família do parceiro', rodar: familia('velho', () => 'A lanterna ficou pronta.') },
  ] },
  { nome: 'Fora do jogo hoje', onde: 'Estão prontos, mas nenhum capítulo usa', itens: [
    { id: 'precisao', nome: 'Mão firme', info: 'Parar o ponteiro na zona certa', nivel: true, rodar: curto('precisao', (n) => ({ dif: .7 - n * .5 })) },
  ] },
];
export const ITENS = GRUPOS.flatMap((g) => g.itens);
