// Capítulo 01 — o distrito: passear, ajudar no trabalho do lugar enquanto há lanterninhas acesas e, à noite, a Cerimônia das Lanternas.
import * as THREE from 'three';
import './estilo.css';
import { iluminar } from '../../core/luz.js';
import { Jogador, Interacoes } from '../../core/jogador.js';
import { distrito } from '../../dados/distritos.js';
import { HABILIDADES, ganhoDaAtividade, treinar as somar } from '../../dados/habilidades.js';
import { tarefaDe, aberturaDe, falaDoDia, pontosDoDia, COMECOS } from '../../dados/tarefas.js';
import { falar, variar } from '../../dados/falas.js';
import { dist2D, mistura, amortecer, escaparHTML as h } from '../../core/util.js';
import { Obra, MundoDistrito, terreno, aguaVoxel } from './obra.js';
import { palanque, sino as fazSino } from './pecas.js';
import { Morador, Bicho } from './gente.js';
import { farolDoDistrito } from './farois.js';
import { cerimonia } from './cerimonia.js';
import { arredores } from './arredores.js';
const CENARIOS = import.meta.glob('./cenarios/d*.js'), TREINOS = import.meta.glob('./treinos/index.js');

export default async function (jogo, par = {}) {
  const e = jogo.estado, d = distrito(e.tributo.distrito), def = (await CENARIOS[`./cenarios/d${String(d.id).padStart(2, '0')}.js`]()).default;
  const cena = new THREE.Scene(), luz = iluminar(cena, def.ceu), mundo = new MundoDistrito(def.mundo);
  terreno(cena, mundo, def.terreno); const agua = def.agua ? aguaVoxel(cena, def.mundo.agua, def.agua.cor, def.agua) : null;
  const longe = arredores(cena, d, luz, { f: def.mundo.altura, ...def.terreno, agua: def.mundo.agua ?? null });
  const obra = new Obra(cena, mundo), festa = obra.festa = new Obra(cena, null, { bloco: 0 }); def.construir(obra, { cena });
  const pr = { y: mundo.alturaEm(def.praca.x, def.praca.z), ...def.praca }; let badalo;
  obra.em(pr.x, pr.z, pr.rot, () => palanque(obra, d.cores, { cor: def.palanque }), pr.y); farolDoDistrito(obra, mundo, d, pr);
  obra.em(def.sino.x, def.sino.z, def.sino.rot, () => { badalo = fazSino(obra); }, pr.y);
  // postos: os lugares de trabalho. A bancada fica num grupo próprio, escondido enquanto o minijogo usa o lugar
  const postos = def.postos.map((p) => {
    const y = p.y ?? mundo.alturaEm(p.x, p.z), g = new THREE.Group(), o = new Obra(g, mundo, { bloco: 0 }); cena.add(g);
    o.em(p.x, p.z, p.rot, () => p.fazer(o), y); o.finalizar();
    obra.em(p.x, p.z, p.rot, () => { for (const [x, z, w, q] of [[0, .62, 1.4, .1], [0, -.62, 1.4, .1], [.65, 0, .1, 1.14], [-.65, 0, .1, 1.14]]) obra.cx(x, .02, z, w, .04, q, 'F0A63A'); }, y);
    const tarefa = tarefaDe(d, p), s = marcador(tarefa.icone); s.position.set(p.x, y + 2.7, p.z); cena.add(s);
    return { ...p, tarefa, feita: false, y, g, o, s, pos: new THREE.Vector3(p.x, y, p.z), cor: d.cores[0] };
  });
  obra.finalizar(); festa.finalizar();
  const lampadas = Array.from({ length: 4 }, (_, i) => { const q = obra.luzes[i], l = new THREE.PointLight(q?.cor ?? 0xffa040, q?.forca ?? 0, q?.dist ?? 8, 1.7); if (q) l.position.copy(q.p); l.userData.f = q?.forca ?? 0; cena.add(l); return l; });
  const ar = def.ar?.(cena) ?? [], moradores = def.moradores.map((f, i) => new Morador(jogo, d, { ...f, falas: f.falas.map(falaDoDia) }, { mundo, cena, i })), bichos = (def.bichos ?? []).map((f, i) => new Bicho(f, { mundo, cena, i }));
  for (const m of moradores) if (m.f.faz !== 'anda') m.col = mundo.circulo(m.pos.x, m.pos.z, .26, { base: m.pos.y - 1, topo: m.pos.y + 1.7 });
  const jogador = new Jogador(jogo, { mundo, cena, ...def.nascer }), inter = new Interacoes(jogo), sinal = new AbortController();
  jogador.controle = false; jogador.semCamera = true;
  const ctx = { jogo, d, def, cena, mundo, luz, obra, pr, lampadas, jogador, badalo, agua, festa };
  let fase = 'abertura', cerim = null, tl = 0, hudT = 0, achados = 0;
  e.treino ??= {}; e.dicas ??= [];
  // pontos de atividade: uma lanterninha por tarefa que cabe no dia
  const maximo = pontosDoDia(postos); for (const p of postos) p.feita = !!e.treino[p.hab]?.vezes;
  let pontos = Math.max(0, maximo - postos.filter((p) => p.feita).length), dia = maximo ? 1 - pontos / maximo : 0;   // dia: 0 manhã … 1 fim da tarde
  const sSino = marcador('🔔'); sSino.position.set(def.sino.x, pr.y + 3.9, def.sino.z); sSino.scale.setScalar(1.15); sSino.visible = false; cena.add(sSino);

  // ---- tarefas ----
  async function tentarTarefa(p) {
    const q = p.tarefa, ator = moradores.find((m) => m.f.nome === q.quem)?.a;
    if (p.feita) return jogo.ui.dialogo(q.quem, falar(jogo, 'distrito.jafeita'), { ator });
    if (pontos <= 0) return jogo.ui.dialogo(q.quem, falar(jogo, 'distrito.fechada'), { ator });
    if (await jogo.ui.dialogo(q.quem, variar(jogo, `pedido-${p.hab}`, q.pedidos), { ator, escolhas: [{ texto: `Ajudar agora (gasta 1 lanterna, melhora ${HABILIDADES[p.hab].icone} ${HABILIDADES[p.hab].nome})`, valor: 's' }, { texto: 'Agora não', valor: 'n' }] }) !== 's' || fase !== 'livre') return;
    const m = TREINOS['./treinos/index.js']; let r = null; p.g.visible = p.s.visible = false; hud.el.style.display = 'none';
    try { r = await (await m()).treinar(jogo, p.hab, { nivel: e.tributo.habilidades[p.hab], distrito: d, cena, jogador, posto: p, sinal: sinal.signal, tarefa: { titulo: q.titulo, texto: q.intro } }); } catch (x) { console.error('tarefa', p.hab, x); jogo.ui.aviso('A tarefa foi interrompida. Tente de novo.', 'ruim'); }
    finally { p.g.visible = p.s.visible = true; hud.el.style.display = ''; entardecer(); }   // o céu pode ter escurecido enquanto a travessia usava o dela
    if (fase === 'fora' || !r || r.cancelado) return;   // desistir não gasta
    const nota = Math.min(1, Math.max(0, +r.nota || 0)), bom = nota >= .45, antes = e.tributo.habilidades[p.hab], novo = somar(e.tributo.habilidades, p.hab, ganhoDaAtividade(nota));
    e.treino[p.hab] = { vezes: 1, melhor: nota, ganho: Math.round((novo - antes) * 100) / 100 }; p.feita = true; pontos--; p.s.material.opacity = .35; hud.lista(); hud.atualizar();
    await jogo.ui.dialogo(q.quem, [bom ? q.bom : q.ruim, falar(jogo, bom ? 'distrito.tarefa.bom' : 'distrito.tarefa.ruim', { nome: q.quem, jogador: e.tributo.nome, distrito: d.nome })].filter(Boolean), { ator, expressao: bom ? 'happy' : 'neutral' }); if (fase === 'fora') return;
    melhorou(p.hab, antes, novo); if (pontos <= 0) anoitecer(3.4);   // no celular, o aviso do sino usa o mesmo lugar
  }
  const num = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
  function melhorou(id, a, b) {
    if (b <= a) return; document.getElementById('d-ganho')?.remove();
    const x = jogo.ui.el('div', { id: 'd-ganho', role: 'status', html: `Você ficou melhor em ${HABILIDADES[id].nome}: ${num(a)} → <b>${num(b)}</b>` }); setTimeout(() => x.remove(), pontos > 0 ? 6000 : 3300);
  }
  async function anoitecer(espera = 0) {
    for (const p of postos) p.s.visible = false; sSino.visible = true; hud.lista(); jogo.audio.tocar('sino', { vol: .4 });
    await jogo.esperar(espera); if (fase === 'livre') jogo.ui.legenda('Está escurecendo, e não dá mais tempo de fazer outra tarefa. Quando quiser começar a cerimônia, toque o sino da praça.', 8);
  }
  for (const p of postos) inter.add({ pos: p.pos, raio: 1.5, texto: () => (p.feita ? `Falar com ${p.tarefa.quem} (tarefa feita)` : pontos > 0 ? `${p.tarefa.acao} (melhora ${HABILIDADES[p.hab].icone} ${HABILIDADES[p.hab].nome})` : `${p.tarefa.titulo}: fica para amanhã`), quando: () => fase === 'livre', acao: () => tentarTarefa(p) });
  // ---- moradores, descobertas, sino ----
  for (const m of moradores) inter.add({ pos: m.pos, raio: 1.9, texto: `Falar com ${m.f.nome}`, quando: () => fase === 'livre', acao: () => m.conversar(jogador) });
  for (const x of def.descobertas) {
    const y = x.y ?? mundo.alturaEm(x.x, x.z), pos = new THREE.Vector3(x.x, y, x.z), br = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, .07), new THREE.MeshBasicMaterial({ color: 0xfff0b0 })); br.position.set(x.x, y + .9, x.z); cena.add(br); x._b = br;
    const p = inter.add({ pos, raio: 1.7, texto: x.texto, segurar: 1.3, quando: () => fase === 'livre', acao: async () => {
      inter.remover(p); br.visible = false; jogador.ator.tocar('PickUp'); jogo.audio.tocar('coletar'); if (!e.dicas.includes(x.dica)) e.dicas.push(x.dica); somar(e.tributo.habilidades, x.hab, .2); achados++; hud.lista();
      await jogo.ui.dialogo('Descoberta', [x.achado, `Vale a pena lembrar: ${x.dica}`]); jogo.ui.aviso(`Você ficou um pouco melhor em ${HABILIDADES[x.hab].nome}.`, 'bom', 5);
    } });
  }
  inter.add({ pos: new THREE.Vector3(def.sino.x, pr.y, def.sino.z), raio: 1.7, texto: 'Tocar o sino e começar a cerimônia', segurar: 1.2, quando: () => fase === 'livre', acao: tocarSino });
  async function tocarSino() {
    if (pontos > 0) {
      const v = await jogo.ui.dialogo('Sino da praça', `Você ainda pode fazer ${pontos === 1 ? 'mais uma tarefa' : `mais ${pontos} tarefas`} hoje. Se tocar o sino agora, a cerimônia começa e o dia acaba.`, { escolhas: [{ texto: 'Ainda não, vou aproveitar o dia', valor: 'n' }, { texto: 'Tocar o sino e começar a cerimônia', valor: 's' }] });
      if (v !== 's' || fase !== 'livre') return;
    }
    encerrar();
  }

  // ---- HUD ----
  const hud = (() => {
    const el = jogo.ui.el('div', { id: 'd-hud', style: 'inset:0;display:none' }), lan = jogo.ui.el('div', { id: 'd-lanterna', pai: el, style: 'position:absolute', html: `<div>${LANTERNINHA.repeat(maximo)}</div><b></b>` });
    const lis = jogo.ui.el('div', { id: 'd-postos', pai: el, style: 'position:absolute' });
    const seta = (p) => { const a = Math.atan2(p.x - jogador.pos.x, p.z - jogador.pos.z) - jogador.cam.giro; return `${'↑↖←↙↓↘→↗'[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]} ${Math.round(dist2D(p, jogador.pos))} m`; };
    return { el, lista() {
      const fim = pontos <= 0; [...lan.querySelectorAll('svg')].forEach((s, i) => s.classList.toggle('apagada', i >= pontos)); lan.querySelector('b').textContent = fim ? 'Hora do sino' : pontos === 1 ? 'Dá tempo de mais 1 tarefa' : `Dá tempo de ${pontos} tarefas`;
      lis.innerHTML = `<h3>${h(d.nome)}</h3><small>${fim ? 'O dia de trabalho acabou. Toque o sino para começar a cerimônia.' : 'Tem gente precisando de ajuda. Cada tarefa gasta uma lanterna.'}</small><ul>${postos.map((p, i) => `<li class="${p.feita ? 'feita' : fim ? 'fechada' : ''}"><span>${p.tarefa.icone}</span><span>${h(p.tarefa.titulo)}</span><i${p.feita || fim ? '' : ` data-i="${i}"`}>${p.feita ? 'feita' : fim ? 'amanhã' : ''}</i></li>`).join('')}<li class="${fim ? 'p' : 'sino'}"><span>🔔</span><span>${fim ? 'Tocar o sino' : 'Sino da praça'}</span><i data-i="s"></i></li></ul><small style="margin:8px 0 0">Descobertas: ${achados} de ${def.descobertas.length}</small>`; this.atualizar();
    }, atualizar() { for (const i of lis.querySelectorAll('i[data-i]')) i.textContent = seta(i.dataset.i === 's' ? def.sino : postos[i.dataset.i]); } };
  })();

  // ---- luz do dia caindo ----
  const cor = (a, b, k, alvo) => alvo.set(a).lerp(new THREE.Color(b), k), T = def.tarde ?? {}, d0 = new THREE.Vector3(...def.ceu.direcao).normalize(), d1 = new THREE.Vector3(...(T.direcao ?? def.ceu.direcao)).normalize();
  function entardecer() { const k = dia ** 1.3; cor(def.ceu.cor, T.cor ?? def.ceu.cor, k, luz.sol.color); cor(def.ceu.fundo, T.fundo ?? def.ceu.fundo, k, cena.background); cena.fog?.color.copy(cena.background); luz.sol.intensity = def.ceu.intensidade * mistura(1, .85, k); luz.hemi.intensity = def.ceu.ambiente * mistura(1, .75, k); luz.dir.lerpVectors(d0, d1, k).normalize(); }

  async function encerrar() {
    if (fase === 'noite') return;
    fase = 'noite'; sSino.visible = false; badalo.userData.f = .7; for (const i of [0, 1, 2]) setTimeout(() => jogo.audio.tocar('sino'), i * 900);
    jogador.controle = false; jogo.ui.dica(null); jogo.entrada.bloquear('cena', true); jogo.ui.legenda('O sino toca. Está na hora da cerimônia.'); await jogo.esperar(2.4); if (fase === 'fora') return;
    await jogo.ui.cortina(true); if (fase === 'fora') return; hud.el.remove(); jogo.ui.legenda(null);
    for (const m of moradores.splice(0)) { if (m.col) mundo.remover(m.col); m.dispose(); } for (const b of bichos.splice(0)) b.dispose(); for (const p of postos) p.s.visible = false; for (const x of def.descobertas) x._b.visible = false;
    cerim = cerimonia(ctx); jogo.ui.cortina(false); await cerim.rodar(); if (fase !== 'fora') jogo.irPara('trem');
  }
  if (jogo.estado && window) window.__d = { jogador, postos, moradores, bichos, mundo, def, obra, ctx, get pontos() { return pontos; }, set pontos(v) { pontos = v; hud.lista(); if (v <= 0) anoitecer(); }, maximo, get dia() { return dia; }, tentarTarefa, tocarSino, get fase() { return fase; }, get cerim() { return cerim; } };
  jogador.cam.giro = def.nascer.rot; entardecer();
  return {
    cena,
    async iniciar() {
      jogo.entrada.bloquear('cena', true); jogo.audio.musica('vila'); hud.lista();
      if (par.cerimonia) return encerrar();
      const p = jogador.pos, f = def.nascer.rot, s = Math.sin(f), c = Math.cos(f);
      if (!par.livre) {
        await jogo.ui.capitulo('Capítulo 01', def.abertura.titulo, aberturaDe(d, def, maximo, variar(jogo, 'abertura', COMECOS.map((_, i) => i))), 7); if (fase === 'fora') return;
        jogo.ui.faixas(true); jogo.ui.legenda(`"${d.lema}." Lema de ${d.nome}`, 4);
        await jogo.camadaCena({ de: { pos: [p.x - s * 5 + c * 9, p.y + 10, p.z - c * 5 - s * 9], alvo: [p.x + s * 15, p.y + 1, p.z + c * 15] }, para: { pos: [p.x - s * 4.1 - c * .55, p.y + 2.5, p.z - c * 4.1 + s * .55], alvo: [p.x + s * 8, p.y + 1, p.z + c * 8] }, dur: 4.6 }); if (fase === 'fora') return;
        jogo.ui.faixas(false);
      }
      jogo.entrada.liberar('cena'); jogador.controle = true; jogador.semCamera = false; hud.el.style.display = ''; fase = 'livre';
      if (pontos <= 0) return anoitecer();
      jogo.ui.aviso(`O pessoal daqui precisa de ajuda. Dá tempo de fazer ${maximo} tarefas antes da cerimônia.`, 'bom', 8); jogo.ui.aviso('Converse com os moradores: alguns sabem onde há coisas escondidas.', '', 10);
    },
    atualizar(dt) {
      if (agua) agua.userData.t.value += dt; obra.atualizar(dt); for (const p of postos) { p.o.atualizar(dt); p.s.position.y = p.y + 2.7 + Math.sin(jogo.tempo * 2 + p.x) * .08; } for (const a of ar) a.atualizar(dt);
      jogador.atualizar(dt);
      if (cerim) { cerim.atualizar(dt); return; }
      for (const m of moradores) m.atualizar(dt, jogo.camera, jogador.pos); for (const b of bichos) b.atualizar(dt, jogo.camera);
      lampadas.forEach((l, i) => { l.intensity = l.userData.f * (.88 + .12 * Math.sin(jogo.tempo * (7 + i) + i * 3)); }); for (const x of def.descobertas) x._b.scale.setScalar(.6 + .5 * Math.abs(Math.sin(jogo.tempo * 2.5)));
      if (fase === 'livre') {
        inter.atualizar(dt, jogador.pos);
        if ((hudT -= dt) <= 0) { hudT = .15; hud.atualizar(); }
      }
      sSino.position.y = pr.y + 3.9 + Math.sin(jogo.tempo * 3) * .12; const alvo = maximo ? 1 - Math.max(0, pontos) / maximo : 0; if (Math.abs(alvo - dia) > .002) { dia = amortecer(dia, alvo, .9, dt); if ((tl -= dt) <= 0) { tl = .05; entardecer(); } }
      luz.seguir(jogador.pos);
    },
    sair() { fase = 'fora'; sinal.abort(); cerim?.sair(); jogador.dispose(); for (const m of moradores) m.dispose(); for (const b of bichos) b.dispose(); obra.dispose(); festa.dispose(); longe?.dispose(); for (const p of postos) p.o.dispose(); jogo.audio.musica(null); },
  };
}

const LANTERNINHA = '<svg viewBox="0 0 74 98"><path d="M37 0v12" stroke="#3a2a22" stroke-width="3"/><path d="M22 12h30v7H22z" fill="#3a2a22"/><path d="M14 19h46l8 26-8 34H14L6 45z" fill="#5b3a26"/><path class="p" d="M14 19h46l8 26-8 34H14L6 45z" fill="#f0a63a"/><path d="M9 34h56M7 47h60M10 62h54" stroke="#8a4a1c" stroke-width="2" opacity=".5"/><rect x="31" y="58" width="12" height="20" fill="#fff3d0"/><path class="c" d="M37 38c8 9 8 17 0 21c-8-4-8-12 0-21z" fill="#d8432b"/><path d="M20 79h34v7H20z" fill="#3a2a22"/></svg>';
/** Placa de papel com o desenho da tarefa, visível de longe. */
function marcador(icone) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#f4e4c4'; g.beginPath(); g.moveTo(64, 122); g.lineTo(44, 96); g.lineTo(14, 96); g.lineTo(14, 10); g.lineTo(114, 10); g.lineTo(114, 96); g.lineTo(84, 96); g.fill();
  g.strokeStyle = '#a9764e'; g.lineWidth = 5; g.strokeRect(20, 16, 88, 74); g.font = '52px "Lanternas Icones", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a2018'; g.fillText(icone, 64, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, toneMapped: false, transparent: true })); s.scale.setScalar(.85); return s;
}
