// sobrevivencia.js — fome, sede, calor; coleta com gesto por recurso; pesca, esfola, fogo, abrigo e sono.
import { RECEITAS, item, duasMaos } from '../../dados/itens.js';
import { limitar, amortecer } from '../../core/util.js';
import { objeto } from '../vida/objetos.js';
import { minijogo, canal, trabalho, d2, hab, fatorVel, sumir, Cubos, conheceVeneno, chaoLivre } from '../vida/comum.js';
import { lareira, sensacaoCom, ritmoDoCalor } from '../vida/calor.js';
import { laco, PEIXES, sortearPeixe } from '../../core/minijogos/index.js';
import * as THREE from 'three';
import { TochaMao } from '../luta/tocha.js';
export async function instalar(partida) {
  const { jogo, mundo, eventos } = partida, r = partida.r, j = () => partida.jogador, inv = () => partida.modulos.inventario, H = (h) => hab(partida, h);
  const chamas = new Cubos(partida.cena, 260, { brilho: true }), fumaca = new Cubos(partida.cena, 160, { opacidade: .4 }), abrigos = [], pontos = [];
  const luzes = [0, 1].map(() => { const l = new THREE.PointLight(0xffa040, 0, 13, 1.6); partida.cena.add(l); return l; });
  const veu = jogo.ui.el('div', { class: 'vd-corpo', html: '<div class="vd-frio"></div><div class="vd-sede"></div><div class="vd-fome"></div><div class="vd-gas"></div><div class="vd-dor"></div><div class="vd-sono"></div>' }), ve = (n, v) => { veu.querySelector('.vd-' + n).style.opacity = v; };
  const S = { fome: 84, sede: 80, calor: 84, molhado: 0, sensacao: 18, tocha: null, dormindo: false, fogueiras: partida.fogos, abrigos, veu: ve };
  let folegoBase = null, conta = 0, dorT = 0, avisos = {}, cansaco = 0;
  const avisa = (k, texto, tipo = 'ruim', cada = 70) => { if ((avisos[k] ?? -1e9) + cada > jogo.tempo) return; avisos[k] = jogo.tempo; jogo.ui.aviso(texto, tipo); };
  const mais = (k, q) => { S[k] = limitar(S[k] + q, 0, 100); };
  const add = (p) => { const x = partida.interacoes.add({ ...p, quando: () => !partida.ocupado && !S.dormindo && (!p.quando || p.quando()) }); pontos.push(x); return x; };
  // ---- comer e beber ----
  S.comer = (id, q = .5) => {
    const d = item(id), k = .85 + q * .3; mais('fome', (d.fome || 0) * k); mais('sede', d.sede || 0); mais('calor', d.calor || 0); if (d.vida) j().curar(d.vida); jogo.audio.tocar('comer');
    if (d.veneno) { const chance = id === 'bagaRuim' ? 1 : .55 - H('tempera') * .35; if (Math.random() < chance) { j().efeitos.veneno = Math.max(j().efeitos.veneno, d.veneno * (1 - H('tempera') * .5)); jogo.ui.aviso(id === 'bagaRuim' ? 'Amargo. A língua dormiu: era baga-véu!' : 'O estômago reclama', 'ruim'); if (id === 'bagaRuim') partida.sabeBagaRuim = true; } } eventos.emitir('comeu', { id });
  };
  S.beber = (id, q = .5) => { const d = id ? item(id) : { sede: 22, veneno: 6 }; mais('sede', d.sede * (.9 + q * .2)); jogo.audio.tocar('beber'); if (d.veneno && Math.random() < .3 - H('tempera') * .25) { j().efeitos.veneno = Math.max(j().efeitos.veneno, d.veneno); jogo.ui.aviso('Água ruim. Da próxima vez, ferva', 'ruim'); } eventos.emitir('bebeu', { id }); };
  const aguaPerto = () => { const p = j().pos; for (const [a, b] of [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) if (mundo.aguaEm(p.x + a, p.z + b) > .12) return { x: p.x + a, z: p.z + b }; return null; };
  S.encher = async () => { if (!aguaPerto()) return jogo.ui.aviso('Precisa estar na beira da água', 'ruim', 2.5); const x = await canal(partida, { texto: 'Enchendo o cantil', dur: 1.6 }); if (!x.fim || !inv().contar('cantil')) return; inv().remover('cantil', 1); inv().dar('cantilSujo'); jogo.audio.tocar('agua'); };
  const pAgua = { x: 0, y: 0, z: 0 }; let temAgua = null, tAgua = 0;
  add({ pos: pAgua, raio: 1.6, quando: () => temAgua && (S.sede < 93 || inv()?.contar('cantil')), texto: () => (inv()?.contar('cantil') ? 'Encher o cantil' : 'Beber com as mãos (segure)'), acao: async () => {
    if (inv()?.contar('cantil')) return S.encher();
    await canal(partida, { texto: 'Bebendo — solte E para parar', dur: 6, segura: 'KeyE', passo: (t, dt) => { S._g = (S._g || 0) + dt; if (S._g > 1.1) { S._g = 0; S.beber(null); } if (S.sede >= 99) return false; } }); } });
  // ---- temperatura ----
  const abrigado = (p = j().pos) => abrigos.some((a) => d2(a.pos, p) < 1.7) || !!mundo.abrigado?.(p) || (mundo.cobertura?.(p) ?? 0) > .75;
  S.abrigado = abrigado;
  function temperatura(dt) {
    const p = j().pos, roupa = inv()?.entrada('roupa'), iso = 6 + (roupa ? item(roupa.id).isolamento * (.8 + (roupa.q ?? .5) * .4) : 0), T = (mundo.temperaturaEm?.(p, partida.hora) ?? 18) + (partida.modulos.perigos?.tempExtra?.(p) || 0), agua = mundo.aguaEm(p.x, p.z), ab = abrigado();
    if (agua > .45) S.molhado = Math.min(1, S.molhado + dt * .5); else if (mundo.clima === 'chuva' && !ab) S.molhado = Math.min(1, S.molhado + dt * .025);
    let fogo = 0; for (const f of partida.fogos) if (f.calor > 0) { const d = d2(f.pos, p); if (d < f.raio) fogo = Math.max(fogo, f.calor * (1 - d / f.raio * .6)); } if (S.tocha) fogo = Math.max(fogo, 9);
    const lar = lareira(partida.fogos, (q) => d2(q, p));
    S.molhado = Math.max(0, S.molhado - dt * (.01 + fogo * .005 + (T > 24 ? .015 : 0)));
    const s = S.sensacao = amortecer(S.sensacao, sensacaoCom(T + iso * (T < 20 ? .4 : .12) + fogo + (ab ? 5 : 0) - S.molhado * 12 * (T < 24 ? 1 : .6), lar), .8, dt); S.temFogo = lar > 0;
    mais('calor', ritmoDoCalor(s, lar, H('tempera')) * dt);
    S.quente = s > 31 ? Math.min(1, (s - 31) / 14) : 0;
  }
  // ---- fogo ----
  const lenhaMax = 260;
  /** Lugar firme para montar: na frente, se couber; senão, ao redor, no mesmo piso (serve no alto do farol, perto da beirada e entre os baús). */
  function lugar() {
    const a = j().ator, y0 = a.pos.y; let agua = false;
    for (const folga of [.35, 1]) for (const g of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9, Math.PI]) for (const d of [1.6, 1.15]) {
      const x = a.pos.x + Math.sin(a.rot + g) * d, z = a.pos.z + Math.cos(a.rot + g) * d, y = mundo.chaoEm(x, z, y0 + .3); if (mundo.aguaEm(x, z) > .05 && y < mundo.alturaEm(x, z) + mundo.aguaEm(x, z) + .1) { agua = true; continue; }
      if (Math.abs(y - y0) > folga || [[.35, 0], [-.35, 0], [0, .35], [0, -.35]].some(([k, l]) => Math.abs(mundo.chaoEm(x + k, z + l, y0 + .3) - y) > folga) || [...mundo.perto(x, z)].some((c) => c.topo > y + .25 && c.base < y + 1 && mundo.dentro(c, x, z, .3))) continue; return { x, y, z };
    }
    jogo.ui.aviso(agua ? 'Na água não dá' : 'Não há espaço aqui. Chegue um pouco para o lado', 'ruim', 3); return null;
  }
  S.montar = async (id, q = .5) => {
    const p = lugar(); if (!p) return false;
    if (id === 'abrigo') { const x = await canal(partida, { texto: 'Erguendo o abrigo', dur: 4 }); if (!x.fim) return false; const m = objeto('abrigo'); m.position.set(p.x, p.y, p.z); m.rotation.y = j().ator.rot + Math.PI; partida.cena.add(m); const a = { pos: p, malha: m, q }; abrigos.push(a); add({ pos: p, raio: 2.2, texto: 'Descansar no abrigo', acao: () => dormir(a) }); eventos.emitir('montou', { id, pos: p }); return true; }
    const m = objeto('fogueira'); m.position.set(p.x, p.y, p.z); partida.cena.add(m); const f = { pos: p, raio: 6, calor: 0, lenha: 0, malha: m, q, t: 0 }; partida.fogos.push(f);
    f.ponto = add({ pos: p, raio: 2.1, texto: () => (f.lenha > 0 ? `Fogueira (${Math.ceil(f.lenha)} s de lenha)` : 'Fogueira apagada'), acao: () => menuFogo(f) }); setTimeout(() => { if (!partida.terminada && !partida.ocupado) acender(f); }, 60); return true;
  };
  async function acender(f) {
    const chuva = mundo.clima === 'chuva' || mundo.clima === 'neve', tocha = !!S.tocha; const dif = limitar(.3 + (chuva ? .4 : 0) + S.molhado * .15 - (tocha ? .3 : 0) - H('oficio') * .2 - H('tempera') * .1, .05, 1);
    const { qualidade, cancelado } = await trabalho(partida, chuva ? 'Acendendo o fogo na umidade' : 'Acendendo o fogo', tocha ? .8 : 2.4, 'oficio', { segura: false, base: .75 - dif * .45 }); if (cancelado) return; jogo.audio.tocar('martelo', { tom: 1.6, vol: .5 });
    // o fogo sempre pega, com chuva ou não; a habilidade só faz a lenha render mais
    f.lenha = 70 + qualidade * 90; f.calor = 24; jogo.audio.tocar('fogo'); jogo.ui.aviso('Fogo aceso. Outros tributos podem ver a fumaça', 'bom'); eventos.emitir('fogo', { pos: f.pos });
  }
  S.acender = acender;
  /** Fogueira apagada volta para a bolsa. */
  function recolher(f) { if (f.lenha > 0) return; const i = partida.fogos.indexOf(f); if (i < 0) return; partida.fogos.splice(i, 1); partida.interacoes.remover(f.ponto); sumir(f.malha); jogo.audio.tocar('coletar'); inv().dar('fogueira', 1, { q: f.q }); jogo.ui.aviso('Você guardou a fogueira na bolsa', 'bom', 3); }
  function menuFogo(f) {
    const ops = f.lenha <= 0 ? [['Acender', true, () => acender(f)], ['Guardar na bolsa', true, () => recolher(f)], ['Deixar aqui', true, () => {}]] : [['Pôr lenha (1 madeira)', !!inv().contar('madeira') && f.lenha < lenhaMax, () => { inv().remover('madeira', 1); f.lenha = Math.min(lenhaMax, f.lenha + 45); jogo.audio.tocar('fogo'); }]];
    if (f.lenha > 0) for (const rec of RECEITAS) if (rec.perto === 'fogueira' && inv().conhece(rec.faz)) { const ok = inv().podeFazer(rec).mat; if (ok || ['carneAssada', 'cantilLimpo'].includes(rec.faz)) ops.push([`${item(rec.faz).icone} ${item(rec.faz).nome}`, ok, () => inv().fabricar(rec)]); }
    if (f.lenha > 0) ops.push(['Apagar o fogo', true, () => { f.lenha = 0; f.calor = 0; jogo.ui.aviso('Você apagou o fogo. Agora dá para guardar a fogueira', '', 3); }], ['Deixar queimar', true, () => {}]);
    return new Promise((ok) => {
      const p = jogo.ui.painel(`<h3>${f.lenha > 0 ? 'Fogueira' : 'Fogueira apagada'}</h3>${ops.map((o, i) => `<button data-i="${i}" ${o[1] ? '' : 'disabled'}>${i + 1}. ${o[0]}</button>`).join('')}`, { classe: 'folha vd-menu', estilo: '' }); let feito = false;
      const fim = (i) => { if (feito) return; feito = true; removeEventListener('keydown', k); fora(); p.fechar(); ok(); if (ops[i]?.[1]) Promise.resolve().then(ops[i][2]); }, k = (e) => { if (e.code === 'Escape' || e.code === 'Tab') return fim(-1); const i = +e.key - 1; if (ops[i]?.[1]) { jogo.entrada.consumir(e.code); fim(i); } };
      const fora = eventos.em('dano', ({ alvo, origem }) => { if (alvo.ehJogador && !origem?.continuo) fim(-1); }); addEventListener('keydown', k); p.el.addEventListener('click', (e) => { const i = e.target.dataset?.i; if (i !== undefined) fim(+i); });
    });
  }
  S.cozinhar = (titulo) => trabalho(partida, titulo, 3, 'forrageio', { segura: false, base: .6 });
  /** A tocha fica na mão esquerda, no lugar do escudo. Usar de novo apaga, e o que sobrou dela vale na próxima. */
  let mao = null, resto = 0; const semTocha = (t = 0) => { S.tocha = null; resto = t; mao?.dispose(); mao = null; };
  const podeTocha = () => { const arma = duasMaos(j().arma); if (!inv().escudo && !arma) return true; jogo.audio.tocar('erro'); jogo.ui.aviso(arma ? `Guarde a arma primeiro: ${item(j().arma).nome} ocupa as duas mãos` : 'Guarde o escudo primeiro: a tocha vai na mão esquerda', 'ruim', 3.5); return false; };
  S.usarTocha = async () => {
    if (S.tocha) { semTocha(S.tocha.t); jogo.audio.tocar('interagir'); jogo.ui.aviso(`Tocha apagada. Ainda dura ${Math.ceil(resto)} s`, '', 3); return; } if (!podeTocha()) return;
    if (!inv().fogoPerto()) { const { cancelado } = await trabalho(partida, 'Acendendo a tocha', 1.8, 'oficio', { segura: false, base: .6 }); if (cancelado || S.tocha || !inv().contar('tochaMao') || !podeTocha()) return; }
    S.tocha = { t: resto || item('tochaMao').duracao }; resto = 0; mao = new TochaMao(j().ator); jogo.audio.tocar('fogo');
  };
  function fogos(dt) {
    let k = 0; const p = j().pos, l = [...partida.fogos].filter((f) => f.lenha > 0 && f.malha).sort((a, b) => d2(a.pos, p) - d2(b.pos, p));
    for (const f of partida.fogos) { if (!f.malha) continue; if (f.lenha <= 0) { f.calor = 0; continue; }
      const chuva = mundo.clima === 'chuva' && !abrigos.some((a) => d2(a.pos, f.pos) < 2.4); f.lenha -= dt * (chuva ? 1.4 : 1); f.calor = 14 + 12 * Math.min(1, f.lenha / 40); if (f.lenha <= 0) { f.calor = 0; if (d2(f.pos, p) < 25) jogo.ui.aviso('A fogueira apagou', '', 3); }
      f.t -= dt; if (f.t <= 0) { f.t = 11; partida.barulho(f.pos, partida.noite ? 62 : 44, j()); }
      if (d2(f.pos, p) < 90) { f.em = (f.em || 0) + dt; if (f.em > .045) { f.em = 0; const a = Math.random() * 6.28, q = Math.random() * .22; chamas.emitir({ x: f.pos.x + Math.sin(a) * q, y: f.pos.y + .15, z: f.pos.z + Math.cos(a) * q, vy: 1 + Math.random(), vida: .55 + Math.random() * .3, tam: .16, cresce: -.6, cor: [0xfff2a6, 0xffc23a, 0xff7a1e, 0xd8341c][Math.floor(Math.random() * 4)] }); if (Math.random() < .28) fumaca.emitir({ x: f.pos.x, y: f.pos.y + 1, z: f.pos.z, vx: .4, vy: 1.7, vz: .15, vida: 7, tam: .22, cresce: 3.4, cor: 0x8b8f9c }); } } }
    for (const lu of luzes) { const f = l[k++]; if (f) { lu.position.set(f.pos.x, f.pos.y + .9, f.pos.z); lu.intensity = (partida.noite ? 26 : 8) * (.85 + Math.random() * .15); } else if (S.tocha && !luzes._t) { luzes._t = 1; lu.position.copy(mao.chama); lu.position.y += .1; lu.intensity = (partida.noite ? 17 : 4) * (.88 + Math.random() * .12); } else lu.intensity = 0; } luzes._t = 0;
    if (S.tocha) { S.tocha.t -= dt * (mundo.clima === 'chuva' ? 2 : 1); const a = j().ator; mao.costas = !!j().escala || j().nadando; if (Math.random() < dt * 20) chamas.emitir({ x: mao.chama.x, y: mao.chama.y + .02, z: mao.chama.z, vy: 1, vida: .35, tam: .06, cresce: -.5, cor: Math.random() < .5 ? 0xffc23a : 0xff7a1e }); if (partida.noite && (S.tocha.b = (S.tocha.b || 0) - dt) <= 0) { S.tocha.b = 9; partida.barulho(a.pos, 34, j()); } if (!inv().contar('tochaMao') || j().vida <= 0 || duasMaos(j().arma)) semTocha(S.tocha.t); else if (S.tocha.t <= 0) { semTocha(); inv().remover('tochaMao', 1); jogo.ui.aviso(inv().contar('tochaMao') ? 'A tocha queimou até o fim. Você tem outra na bolsa' : 'A tocha queimou até o fim', '', 3); } }
    chamas.atualizar(dt); fumaca.atualizar(dt);
  }
  // ---- coleta ----
  const lamina = () => { const a = inv()?.arma; return a && ['faca', 'espada', 'machado', 'espadao'].includes(a) ? a : null; }, bonus = () => 1 + H('forrageio') * .8;
  const ganha = (id, n, q) => { n = Math.max(1, Math.round(n)); inv()?.dar(id, n, q === undefined ? {} : { q }); eventos.emitir('coletou', { id, n }); jogo.audio.tocar('coletar'); jogo.ui.aviso(`${item(id).icone} +${n} ${id === 'bagaRuim' && !conheceVeneno(partida) ? 'Bagas azuis' : item(id).nome}`, '', 2.2); };
  const GESTOS = {
    arvore: { texto: () => (inv()?.arma === 'machado' ? 'Derrubar a árvore' : 'Quebrar galhos'), async f(rc) {
      const m = inv()?.arma === 'machado'; const { qualidade: q, cancelado } = await trabalho(partida, m ? 'Derrubando a árvore' : 'Quebrando galhos', m ? 3 : 1.6, 'forca'); if (cancelado) return; if (m) j().ator.tocar('Attack');
      partida.barulho(rc.pos, m ? 46 : 20, j()); if (q < .25) { jogo.ui.aviso(m ? 'A árvore não caiu' : 'O galho não quebrou', 'ruim', 2); return; } if (m) { inv().gastar(2); rc.colher?.(); jogo.audio.tocar('explosao', { vol: .3 }); } else { rc.galhos = (rc.galhos ?? 3) - 1; if (rc.galhos <= 0) rc.colher?.(); } ganha('madeira', m ? 5 + q * 5 : 1 + q * 1.6); if (r.chance(m ? .5 : .3)) ganha(r.chance(.45) ? 'resina' : 'fruta', 1 + (q > .8 ? 1 : 0)); } },
    pedra: { texto: 'Lascar pedra', async f(rc) { const { qualidade: q, cancelado } = await trabalho(partida, 'Tirando pedras', 2, 'forca'); if (cancelado) return; partida.barulho(rc.pos, 30, j()); if (q < .2) return jogo.ui.aviso('Nada de útil aqui', 'ruim', 2); rc.colher?.(); ganha('pedra', 2 + q * 4); if (q > .85) ganha('metal', 1); } },
    arbustoFibra: { texto: 'Arrancar fibra', async f(rc) { const { qualidade: q, cancelado } = await trabalho(partida, 'Juntando fibra', 1.4, 'forrageio'); if (cancelado) return; rc.colher?.(); ganha('fibra', (2 + q * 4) * bonus()); } },
    bagas: { texto: 'Colher bagas', f: (rc) => bagas(rc, .3) }, bagasRuins: { texto: 'Colher bagas', f: (rc) => bagas(rc, .75) },
    cogumelo: { texto: 'Cortar cogumelo', async f(rc) { const { qualidade: q, cancelado } = await trabalho(partida, 'Colhendo cogumelos', 1.4, 'forrageio'); if (cancelado) return; rc.colher?.(); if (q < .3) return jogo.ui.aviso('O cogumelo se desfez', 'ruim', 2); ganha('cogumelo', (1 + q * 1.5) * bonus()); } },
    raiz: { texto: 'Desenterrar raiz', async f(rc) { const { qualidade: q, cancelado } = await trabalho(partida, 'Desenterrando a raiz', 2, 'forrageio'); if (cancelado) return; rc.colher?.(); if (q < .3) return jogo.ui.aviso('A raiz quebrou', 'ruim', 2); ganha('raiz', (1 + q) * bonus()); } },
    erva: { texto: 'Colher erva-cinza', async f(rc) { const { qualidade: q, cancelado } = await trabalho(partida, 'Colhendo ervas', 1.4, 'medicina'); if (cancelado) return; rc.colher?.(); ganha('erva', (1 + q * 2) * (1 + H('medicina') * .6)); } },
    resina: { texto: 'Aparar resina', async f(rc) { const { qualidade: q, cancelado } = await trabalho(partida, 'Colhendo resina', 1.8, 'forrageio'); if (cancelado) return; rc.colher?.(); if (q < .25) return jogo.ui.aviso('Você perdeu a resina', 'ruim', 2); ganha('resina', 1 + q * 2); } },
    sucata: { texto: 'Soltar sucata', async f(rc) { const { qualidade: q, cancelado } = await trabalho(partida, 'Soltando a sucata', 2.4, 'oficio'); if (cancelado) return; partida.barulho(rc.pos, 38, j()); if (q < .25) return jogo.ui.aviso('A sucata não soltou e fez barulho', 'ruim', 2); rc.colher?.(); ganha('metal', 1 + q * 3); } },
    ninho: { texto: 'Mexer no ninho', async f(rc) { const { qualidade: q, cancelado } = await trabalho(partida, 'Mexendo no ninho', 2, 'furtividade', { base: .3 }); if (cancelado) return; rc.colher?.(); if (q < .35) { partida.barulho(rc.pos, 40, j()); j().receberDano(4, { tipo: 'perigo', texto: 'bicadas' }); } ganha('pena', 2 + q * 5); } },
  };
  async function bagas(rc, ruins) {
    const x = await trabalho(partida, 'Colhendo bagas', 1.6, 'forrageio'); if (x.cancelado) return; rc.colher?.(); const n = Math.round((2 + x.qualidade * 3) * bonus()); let mas = 0; for (let i = 0; i < n; i++) if (r.chance(ruins)) mas++;
    if (conheceVeneno(partida)) { if (mas) jogo.ui.aviso(`Você reconheceu ${mas} ${mas > 1 ? 'bagas venenosas' : 'baga venenosa'} e deixou no galho`, 'bom', 3.5); } else if (mas) ganha('bagaRuim', mas); if (n > mas) ganha('baga', n - mas); }
  for (const rc of mundo.recursos || []) { const g = GESTOS[rc.tipo]; if (g) add({ pos: rc.pos, raio: 1.9, quando: () => rc.cheio !== false, texto: g.texto, acao: () => g.f(rc) }); }
  // ---- pesca: só onde a água borbulha ----
  const R = (mundo.raio || 60) * .92; for (let i = 0, n = 0; i < 900 && n < 9; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * R, x = Math.sin(a) * q, z = Math.cos(a) * q; if (mundo.aguaEm(x, z) < .25) continue; let seco = false; for (let k = 0; k < 8; k++) if (mundo.aguaEm(x + Math.sin(k * .785) * 2.2, z + Math.cos(k * .785) * 2.2) < .1) seco = true; if (!seco || pontos.some((p) => p.peixe && d2(p.pos, { x, z }) < 14)) continue; n++;
    const nivel = mundo.alturaEm(x, z) + mundo.aguaEm(x, z), m = objeto('bolhas'); m.position.set(x, nivel + .03, z); m.castShadow = false; partida.cena.add(m); const pt = add({ pos: { x, y: nivel, z }, raio: 3, quando: () => pt.peixe > 0, texto: () => (inv()?.arma === 'lanca' ? 'Fisgar com a lança' : 'Pescar com linha de fibra'), acao: () => pescar(pt) }); pt.peixe = 3; pt.malha = m; }
  // a fisgada: som, respingo e o nome do peixe; a linha já sai na mão (só a primeira pesca da partida espera o "Começar", para dar tempo de ler)
  let jaPescou = false;
  const fisgada = async (pt) => {
    pt.tipo = sortearPeixe(); jogo.audio.tocar('agua', { vol: 1.6, tom: 1.2 }); jogo.audio.tocar('bom', { tom: 1.3 });
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, v = .5 + Math.random(); fumaca.emitir({ x: pt.pos.x, y: pt.pos.y + .1, z: pt.pos.z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 2 + Math.random() * 1.6, g: 7, vida: .7, tam: .13, cor: 0xcfe8ec }); }
    return (await canal(partida, { texto: `Mordeu! ${PEIXES[pt.tipo].nome}`, dur: .8, passo: (t, dt, el) => { el.classList.add('ok'); el.style.fontSize = '24px'; } })).fim;
  };
  async function pescar(pt) {
    const lanca = inv()?.arma === 'lanca'; if (!lanca && !inv().contar('fibra') && !inv().contar('corda')) return jogo.ui.aviso('Falta linha: leve fibra, corda ou uma lança', 'ruim', 3);
    if (!lanca) { const e = await canal(partida, { texto: 'Esperando morder…', dur: 2 + Math.random() * 3 }); if (!e.fim) return; if (!await fisgada(pt)) return; }
    const { qualidade: q, cancelado } = lanca ? await trabalho(partida, 'Pescando com a lança', 2.6, 'hastes', { base: .45 }) : await minijogo(partida, 'pesca', { titulo: 'Mordeu!', peixe: pt.tipo, dif: .45 - H('folego') * .2, direto: jaPescou }); if (!lanca && !cancelado) jaPescou = true; if (cancelado) return; pt.peixe--; pt.malha.visible = pt.peixe > 0; if (pt.peixe <= 0) pt.volta = 150;
    if (q < .3) { if (!lanca && inv().contar('fibra')) { inv().remover('fibra', 1); return jogo.ui.aviso('O peixe fugiu e levou 1 fibra', 'ruim', 2.5); } return jogo.ui.aviso('O peixe fugiu', 'ruim', 2); }
    ganha('peixe', q > .85 ? 2 : 1); if (q > .85) jogo.ui.aviso(lanca ? 'Golpe certeiro: dois peixes' : 'Mão firme: vieram dois peixes', 'bom', 2.5);
  }
  // ---- esfola ----
  eventos.em('morte', ({ quem }) => { if (!quem.ehCriatura) return; let feito = false; const ave = quem.ator?.p?.type === 'bird' || /ave|corvo|gralha|abutre|bird/i.test(quem.ficha?.id || quem.nome || '');
    add({ pos: quem.pos, raio: 2, quando: () => { if (quem.ponto) { partida.interacoes.remover(quem.ponto); quem.ponto = null; } return !feito && !quem.colhido && !quem.fim; }, texto: () => (lamina() ? `Esfolar ${quem.nome}` : `Arrancar o que der de ${quem.nome}`), acao: async () => { const l = lamina(); const { qualidade: q, cancelado } = await trabalho(partida, `Tirando a carne de ${quem.nome}`, l ? 2.2 : 3.6, 'laminas', { base: l ? .5 : .2 }); if (cancelado || quem.fim) return; feito = quem.colhido = true; if (quem.leva) ganha(quem.leva, 1); const g = Math.min(2, (quem.vidaMax || 60) / 60); if (q < .15) return jogo.ui.aviso('Não deu para aproveitar a carne', 'ruim', 2); ganha('carneCrua', (1 + q * 1.6) * g); if (ave) ganha('pena', 3 + q * 5); else if (q > .3) ganha('couro', (l ? 1 + q * 1.4 : 1) * Math.max(.6, g * .8)); setTimeout(() => { quem.ator.grupo.visible = false; }, 400); } }); });
  // ---- dormir ----
  async function dormir(a) {
    if (partida.perto(j().pos, 22, (c) => c !== j() && !c.aliado && !c.escondido).length) return jogo.ui.aviso('Não dá para dormir: tem alguém por perto', 'ruim', 3);
    S.dormindo = true; partida.ocupado = (partida.ocupado || 0) + 1; jogo.entrada.bloquear('sono', true); ve('sono', .82); j().ator.tocar('Sit', { manter: true }); jogo.ui.legenda(`Descansando… segure ${jogo.entrada.rotulo("Space")} para levantar`);
    const h0 = partida.hora, alvo = partida.noite ? 6 : (h0 + 3) % 24, falta = () => (alvo - partida.hora + 24) % 24; let ferido = false, ruido = null, dormiu = 0, ant = falta(), susto = null;
    const f1 = eventos.em('dano', ({ alvo: q, origem }) => { if (q === j() && !origem?.continuo) ferido = true; }), f2 = eventos.em('perigo', (p) => { if (p.fase === 'aviso' && (!p.pos || d2(p.pos, j().pos) < (p.raio || 30) + 12)) ruido = 'Um perigo está chegando'; });
    const luz = partida.fogos.some((f) => f.lenha > 0 && d2(f.pos, j().pos) < 9), risco = (.05 + (luz ? .05 : 0)) * (1 - H('furtividade') * .6);
    await laco(jogo, (dt, t) => {
      if (partida.terminada || !j().vivo || ferido || ruido) return true; if (jogo.entrada.segurando('Space', true) && t > .6) return true;
      if (susto) { susto.t -= dt; if (jogo.entrada.pressionou('KeyE', true)) { susto.el.remove(); jogo.ui.aviso(susto.falso ? 'Era só o vento. Voltou a dormir' : 'Você acordou a tempo', 'bom', 3); const f = susto.falso; susto = null; if (!f) { visita(16); return true; } } else if (susto.t <= 0) { const f = susto.falso; susto.el.remove(); susto = null; if (!f) { visita(5); return true; } } return; }
      partida.avancarRelogio(dt * 15); dormiu += dt * 15; necessidades(dt * 15 * .45); temperatura(dt * 5); j().curar(dt * 2.6); cansaco = 0;
      const fl = falta(); if (fl > ant + 1 || fl < .05) return true; const horas = ant - fl; ant = fl;
      if (S.calor < 15) { ruido = 'O frio acordou você'; return true; } if (Math.random() < risco * horas) { susto = { t: 1.7, falso: Math.random() < .35, el: jogo.ui.el('div', { class: 'vd-canal', html: 'Passos lá fora — <span class="tecla">E</span> acordar já' }) }; jogo.audio.tocar('passo', { vol: 2, tom: .6 }); }
    });
    susto?.el.remove(); f1(); f2(); ve('sono', 0); jogo.ui.legenda(null); jogo.entrada.liberar('sono'); partida.ocupado--; S.dormindo = false; j().ator.soltar(); if (ruido) jogo.ui.aviso(ruido, 'ruim'); eventos.emitir('dormiu', { segundos: dormiu });
  }
  S.dormir = dormir;
  /** Alguém chega: o rival vivo mais próximo, trazido para perto. */
  function visita(dist) { const c = partida.atores.filter((x) => x.vivo && !x.ehJogador && !x.ehCriatura && !x.aliado).sort((a, b) => d2(a.pos, j().pos) - d2(b.pos, j().pos))[0]; if (!c) return; if (d2(c.pos, j().pos) > dist + 6) { const p = chaoLivre(partida, j().pos, dist, dist + 4); c.pos.set(p.x, p.y, p.z); } partida.barulho(j().pos, dist + 14, j()); jogo.audio.tocar('alarme', { vol: .5 }); jogo.ui.aviso(`${c.nome} achou o abrigo!`, 'ruim'); }
  // ---- relógio do corpo ----
  function necessidades(dt) {
    const corre = j().controle?.correndo ? 1.5 : 1; mais('sede', -.165 * corre * (1 - H('folego') * .35) * (1 + (mundo.bioma?.calor || 0) * .5 + (S.quente || 0)) * dt); mais('fome', -.13 * (corre > 1 ? 1.25 : 1) * (1 - H('forrageio') * .35) * (S.calor < 40 ? 1.2 : 1) * dt);
    for (const [k, tipo, txt] of [['fome', 'fome', 'de fome'], ['sede', 'sede', 'de sede'], ['calor', 'frio', 'de frio']]) if (S[k] <= 0) j().receberDano((k === 'fome' ? .5 : .85) * dt, { tipo, continuo: true, texto: txt });
  }
  function efeitos(dt) {
    const p = j(); folegoBase ??= p.folegoMax; const m = Math.min(S.fome, S.sede, S.calor + 5), corte = Math.min(1, .5 + m / 70); p.folegoMax = folegoBase * corte; p.folego = Math.min(p.folego, p.folegoMax); fatorVel(partida, 'corpo', m < 18 ? .8 + m / 90 : 1);
    ve('frio', limitar((40 - S.calor) / 40, 0, 1)); ve('sede', limitar((32 - S.sede) / 32, 0, .9)); ve('fome', limitar((28 - S.fome) / 28, 0, .85)); dorT = Math.max(0, dorT - dt); ve('dor', dorT > 0 ? .9 : p.vida / p.vidaMax < .25 ? .45 : 0);
    if (S.sede < 38) avisa('sede', S.sede < 14 ? 'Você está quase morrendo de sede. Beba água agora' : 'Você está com sede'); if (S.fome < 34) avisa('fome', S.fome < 12 ? 'Você está quase morrendo de fome. Coma algo' : 'Você está com fome'); if (S.calor < 42) avisa('frio', S.calor < 16 ? 'Você está congelando. Faça fogo ou ache abrigo' : 'Você está com frio'); if (S.quente > .4) avisa('quente', 'Calor demais dá sede. Procure sombra', 'ruim', 90);
    if (m > 65 && p.vida < p.vidaMax && !p.efeitos.veneno && !p.efeitos.sangrando) p.curar(.22 * dt);
  }
  eventos.em('dano', ({ alvo, origem, q }) => { if (alvo.ehJogador && !origem?.continuo && q > 1) dorT = .3; });
  S.atualizar = (dt) => {
    if (!j() || partida.fase === 'contagem') return; fogos(dt); if (partida.fase !== 'jogo' || !j().vivo) return;
    conta += dt; if ((tAgua -= dt) <= 0) { tAgua = .25; temAgua = aguaPerto(); if (temAgua) { const p = j().pos; pAgua.x = p.x + 1.1; pAgua.z = p.z; pAgua.y = p.y; } else pAgua.x = 1e6; for (const p of pontos) if (p.volta > 0 && (p.volta -= .25) <= 0) { p.peixe = 3; p.malha.visible = true; } }
    if (!S.dormindo) { necessidades(dt); temperatura(dt); } efeitos(dt);
  };
  S.sair = () => { semTocha(); chamas.dispose(); fumaca.dispose(); luzes.forEach((l) => l.removeFromParent()); abrigos.forEach((a) => sumir(a.malha)); veu.remove(); };
  return S;
}

