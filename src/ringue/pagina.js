// Página de teste do combate: o mesmo ringue da Sala de Exibição, com todas as opções abertas e os números à vista. Não mexe no jogo salvo.
import * as THREE from 'three';
import './pagina.css';
import { Jogo } from '../core/jogo.js';
import { AJUDA_CONTROLE } from '../core/controle.js';
import { AJUDA_TOQUE } from '../core/toque.js';
import { iluminar } from '../core/luz.js';
import { HABILIDADES, IDS_HABILIDADES } from '../dados/habilidades.js';
import { OPCOES, preparar } from '../debug/preparar.js';
import { Obra } from '../capitulos/distrito/obra.js';
import { tablado, LUZ } from './cenario.js';
import { Ringue } from './nucleo.js';
import { velDe } from '../arena/luta/ritmo.js';
import { COMANDOS, Hud, armas, dificuldades, estilos, grupo, painel, resumo, simNao } from './tela.js';
import { levaEscudo } from './opcoes.js';
const GUARDA = 'doze-lanternas-combate', PRINCIPAIS = ['laminas', 'hastes', 'forca', 'agilidade', 'tempera', 'folego', 'pontaria'], LENTA = .3;
const jogo = window.__jogo = new Jogo(), h = (t) => jogo.ui.escapar(String(t));
Object.assign(jogo, { salvar() {}, carregar: () => null, salvarManual: () => false, carregarManual: () => null, apagarSalvo() {} });
const tudoEm = (n) => Object.fromEntries(IDS_HABILIDADES.map((k) => [k, n]));
let op = { arma: 'espada', escudo: false, nivel: 5, habilidades: tudoEm(5), quantos: 1, estilo: 'variado', armaRival: '', escudoRival: false, dificuldade: 'normal', aliados: 0, infinita: false, infinitaRival: false, ataque: true, lenta: false, vitoriasRival: 0, numeros: !matchMedia('(pointer: coarse)').matches };
try { op = { ...op, ...JSON.parse(localStorage.getItem(GUARDA) || '{}') }; } catch { /* sem memória: usa o padrão */ }
const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify(op)); } catch { /* bloqueado: só não lembra */ } };

// ---- a sala ----
const cena = new THREE.Scene(), luz = iluminar(cena, { cor: 0xffecd0, intensidade: 1.9, ceu: 0xcfdcff, chao: 0x55607a, ambiente: 1.9, direcao: [4, 14, 7], area: 14, fundo: 0x18203a, neblina: [22, 60] }), casca = new Obra(cena, null, { bloco: 0 }), o = new Obra(cena, null, { bloco: 0 }); luz.seguir({ x: 0, y: 0, z: 0 });
for (let i = -15; i < 15; i++) for (let k = -15; k < 15; k++) casca.cx(i * 2 + 1, -.2, k * 2 + 1, 2, .2, 2, (i + k) & 1 ? '39456A' : '404D75');
for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, x = Math.sin(a) * 18, z = Math.cos(a) * 18; casca.cx(x, 0, z, 1, 5, .6, '4A7093', { ry: a }); casca.cx(x * .985, 1, z * .985, .16, 3, .1, LUZ, { ry: a, brilho: true }); }
tablado(o); casca.finalizar(false); o.finalizar();

// ---- a luta ----
let ringue = null, hud = null, aberto = false, vez = 0;
const num = document.createElement('div'); num.id = 'pg-num'; document.body.append(num); const dicas = document.createElement('div'); dicas.id = 'pg-dicas'; document.body.append(dicas);
async function lutar() { const en = jogo.entrada, eu = ++vez; en.bloquear('ringue'); guardar(); try { await ringue.comecar(op); } finally { if (eu === vez) en.liberar('ringue'); } }
async function aoFim(f) { const a = await resumo(jogo, f, { mudar: 'Ajustes', sair: null }); if (a === 'denovo') lutar(); else ajustes(); }

const faixa = (k, nome, v) => `<label class="pg-faixa">${nome}<b>${v}</b><input type="range" min="1" max="10" step="1" value="${v}" data-k="${k}"></label>`;
const lista = (t, l) => `<h3>${t}</h3><div class="rg-ajuda">${l.map(([a, b]) => `<span><b class="tecla fixo">${a}</b> ${b}</span>`).join('')}</div>`;
const html = () => `<h2>Teste de combate</h2><div class="pg-cols"><section><h3>Você</h3>${grupo('arma', 'Arma', armas(), op.arma)}${levaEscudo(op.arma) ? grupo('escudo', 'Escudo', simNao('Sem', 'Com'), +op.escudo) : ''}
  <div class="pg-habs">${faixa('nivel', 'Todas as habilidades', op.nivel)}${PRINCIPAIS.map((k) => faixa(k, HABILIDADES[k].nome, op.habilidades[k])).join('')}</div></section>
  <section><h3>Adversários</h3>${grupo('quantos', 'Quantos', [1, 2, 3, 4].map((n) => [n, n]), op.quantos)}${grupo('estilo', 'Jeito', estilos(), op.estilo)}${grupo('armaRival', 'Arma', [['', 'Do jeito dele'], ...armas()], op.armaRival)}${levaEscudo(op.armaRival) ? grupo('escudoRival', 'Escudo', simNao('Sem', 'Com'), +op.escudoRival) : ''}${grupo('dificuldade', 'Dificuldade', dificuldades(), op.dificuldade)}${grupo('vitoriasRival', 'Vitórias com a arma', [0, 2, 5].map((n) => [n, n]), op.vitoriasRival)}${grupo('ataque', 'Atacam', simNao(), +op.ataque)}${grupo('infinitaRival', 'Vida infinita', simNao(), +op.infinitaRival)}</section>
  <section><h3>Teste</h3>${grupo('infinita', 'Sua vida infinita', simNao(), +op.infinita)}${grupo('aliados', 'Aliados', [0, 1, 2].map((n) => [n, n]), op.aliados)}${grupo('lenta', 'Câmera lenta', simNao(), +op.lenta)}${grupo('numeros', 'Números', simNao('Esconder', 'Mostrar'), +op.numeros)}
  ${jogo.entrada.gp ? lista('Controle de Xbox', AJUDA_CONTROLE) : jogo.entrada.tq ? lista('Botões na tela', AJUDA_TOQUE) : lista('Comandos', COMANDOS)}</section></div>
  <div class="rg-fim pg-fim"><button class="botao brasa" data-a="lutar">${ringue.partida.fase === 'espera' ? 'Lutar' : 'Recomeçar a luta'}</button>${ringue.acabou || ringue.partida.fase === 'espera' ? '' : '<button class="botao" data-a="voltar">Voltar para a luta</button>'}<button class="botao" data-a="opcoes">Som e opções</button></div>`;
const SIM = ['escudo', 'infinita', 'infinitaRival', 'escudoRival', 'ataque', 'lenta', 'numeros'], N = ['quantos', 'aliados', 'vitoriasRival'];
function mexer(k, v, el) {
  if (el) { const n = +v; if (k === 'nivel') { op.nivel = n; op.habilidades = tudoEm(n); for (const i of el.querySelectorAll('input[data-k]')) { i.value = n; i.parentNode.querySelector('b').textContent = n; } } else { op.habilidades[k] = n; el.querySelector(`input[data-k="${k}"]`).parentNode.querySelector('b').textContent = n; } }
  else op[k] = SIM.includes(k) ? v === '1' : N.includes(k) ? +v : v; guardar();
}
async function ajustes() {
  if (aberto) return; aberto = true; const pode = () => ringue.partida.fase !== 'espera' && !ringue.acabou;
  for (;;) { const a = await painel(jogo, 'pg-ajustes', html, { esc: pode() ? 'voltar' : 'lutar', aoMexer: mexer }); if (a === 'opcoes') { jogo.pausar(true); while (jogo.pausado) await new Promise((r) => setTimeout(r, 60)); continue; } aberto = false; if (a === 'lutar') lutar(); return; }
}
jogo.irPara = () => { jogo.pausar(false); ajustes(); return Promise.resolve(); };   // "voltar ao título" na pausa: aqui não há título
const livre = () => !aberto && !jogo.pausado && !jogo.atributos.aberto && !jogo.entrada.bloqueada;
addEventListener('keydown', (e) => {
  if (e.repeat || !livre()) return; const troca = { KeyL: 'lenta', KeyO: 'ataque', KeyI: 'infinita', KeyN: 'numeros' }[e.code];
  if (e.code === 'Escape') { e.stopImmediatePropagation(); jogo.entrada.consumir('Escape'); ajustes(); } else if (e.code === 'KeyT') lutar(); else if (troca) { op[troca] = !op[troca]; guardar(); jogo.ui.aviso({ lenta: `Câmera lenta ${op.lenta ? 'ligada' : 'desligada'}`, ataque: op.ataque ? 'Os adversários atacam' : 'Os adversários não atacam', infinita: `Vida infinita ${op.infinita ? 'ligada' : 'desligada'}`, numeros: op.numeros ? 'Números na tela' : 'Números escondidos' }[troca], '', 1.6); }
}, true);

// ---- números ----
const v1 = (x) => (Math.round(x * 10) / 10).toLocaleString('pt-BR');
const ESTADO = { espera: 'esperando', lutar: 'lutando', fugir: 'fugindo', investigar: 'procurando' };
function fazendo(c) { const ia = c.ia; if (!c.vivo) return 'desfeito'; if (c.efeitos.atordoado > 0) return 'tonto'; if (c.preso > 0) return 'preso'; if (c.esquivando > 0) return 'esquivando'; if (ia.joga > 0) return 'jogando fogo'; if (c.golpe) return c.golpe.feito ? 'recuperando o golpe' : 'preparando o golpe'; if (c.bloqueando) return 'bloqueando'; if (ia.fazendo) return ia.estilo === 'cacador' ? 'armando laço' : 'se curando'; if (ia.tMira > 0) return 'mirando'; if (ia.abrindo > 0) return 'abrindo distância'; return ESTADO[ia.estado] || ia.estado; }
let tNum = 0;
function numeros(dt) {
  if ((tNum -= dt) > 0) return; tNum = .1; const s = ringue.stats, on = op.numeros && !aberto; num.style.display = on ? '' : 'none'; document.body.classList.toggle('pg-n', on); dicas.style.display = !aberto && !jogo.entrada.tq && !jogo.entrada.gp ? '' : 'none'; if (!on) return;
  const seg = Math.max(1, Math.min(5, s.tempo)), dps = s.janela.reduce((a, x) => a + x[1], 0) / seg, u = s.ultimo, r = s.ultimoRecebido;
  num.innerHTML = `<dl>${[['Dano por segundo (5 s)', v1(dps)], ['Dano por segundo (luta)', v1(s.causado / Math.max(1, s.tempo))], ['Último golpe', u ? `${v1(u.q)} (${u.como})` : '-'], ['Golpes acertados', s.acertos], ['Golpes recebidos', s.recebidos], ['Último recebido', r ? `${v1(r.q)} (${r.como})` : '-'], ['Esquivas perfeitas', s.perfeitas], ['Aparos', s.aparos], ['Tempo', `${v1(s.tempo)} s`], ['Quadros por segundo', Math.round(jogo.fps)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    ${ringue.rivais.map((c) => `<p class="${c.vivo ? '' : 'fora'}"><b>${h(c.nome)}</b> <i>${Math.ceil(c.vida)}/${c.vidaMax}</i><br>${fazendo(c)}<br><small>a ${v1(Math.hypot(c.pos.x - ringue.eu.pos.x, c.pos.z - ringue.eu.pos.z))} m, fôlego ${Math.round(c.folego)}, velocidade de ataque ${v1(velDe(c) * 100)}%, próximo golpe em ${v1(Math.max(0, c.ia.tProx))} s</small></p>`).join('')}`;
}
dicas.innerHTML = [['T', 'recomeçar'], ['Esc', 'ajustes'], ['L', 'câmera lenta'], ['O', 'ataque deles'], ['I', 'vida infinita'], ['N', 'números']].map(([a, b]) => `<span><b class="tecla fixo">${a}</b> ${b}</span>`).join('');

// ---- começo ----
jogo.estado = preparar('exibicao', OPCOES, null).estado; jogo.estado.viuAtributos = true; ringue = new Ringue(jogo, { cena, camera: { minX: -15, maxX: 15, minZ: -15, maxZ: 15, minY: .15, maxY: 12 } }); ringue.aoFim = aoFim; hud = new Hud(jogo, ringue);
jogo.nomeCap = 'combate'; jogo.entrada.toque.usar(() => { const c = jogo.entrada.toque.arena(ringue.partida); return c && { ...c, bolsa: false, sair: true }; });
jogo.cap = { cena, atualizar(dt) { if (aberto) { numeros(dt); return; } ringue.atualizar(op.lenta ? dt * LENTA : dt); hud.mostrar(true); hud.atualizar(dt); numeros(dt); }, sair() {} };
ringue.atualizar(.016); window.__c = { ringue, op, lutar, ajustes, get aberto() { return aberto; } }; ajustes();
