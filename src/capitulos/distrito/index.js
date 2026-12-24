// Capítulo 01 — o distrito: passear, treinar enquanto a lanterna queima e, à noite, a Cerimônia das Lanternas.
import * as THREE from 'three';
import './estilo.css';
import { iluminar } from '../../core/luz.js';
import { Jogador, Interacoes } from '../../core/jogador.js';
import { distrito } from '../../dados/distritos.js';
import { HABILIDADES, treinar as somar } from '../../dados/habilidades.js';
import { dist2D, mistura, escaparHTML as h } from '../../core/util.js';
import { Obra, MundoDistrito, terreno, aguaVoxel } from './obra.js';
import { palanque, sino as fazSino } from './pecas.js';
import { Morador, Bicho } from './gente.js';
import { farolDoDistrito } from './farois.js';
import { cerimonia } from './cerimonia.js';
const CENARIOS = import.meta.glob('./cenarios/d*.js'), TREINOS = import.meta.glob('./treinos/index.js');
const DURACAO = 180;

export default async function (jogo, par = {}) {
  const e = jogo.estado, d = distrito(e.tributo.distrito), def = (await CENARIOS[`./cenarios/d${String(d.id).padStart(2, '0')}.js`]()).default;
  const cena = new THREE.Scene(), luz = iluminar(cena, def.ceu), mundo = new MundoDistrito(def.mundo);
  terreno(cena, mundo, def.terreno); const agua = def.agua ? aguaVoxel(cena, def.mundo.agua, def.agua.cor, def.agua) : null;
  const obra = new Obra(cena, mundo), festa = obra.festa = new Obra(cena, null, { bloco: 0 }); def.construir(obra, { cena });
  const pr = { y: mundo.alturaEm(def.praca.x, def.praca.z), ...def.praca }; let badalo;
  obra.em(pr.x, pr.z, pr.rot, () => palanque(obra, d.cores, { cor: def.palanque }), pr.y); farolDoDistrito(obra, mundo, d, pr);
  obra.em(def.sino.x, def.sino.z, def.sino.rot, () => { badalo = fazSino(obra); }, pr.y);
  // postos: a bancada fica num grupo próprio, escondido enquanto o minijogo usa o lugar
  const postos = def.postos.map((p) => {
    const y = p.y ?? mundo.alturaEm(p.x, p.z), g = new THREE.Group(), o = new Obra(g, mundo, { bloco: 0 }); cena.add(g);
    o.em(p.x, p.z, p.rot, () => p.fazer(o), y); o.finalizar();
    obra.em(p.x, p.z, p.rot, () => { for (const [x, z, w, q] of [[0, .62, 1.4, .1], [0, -.62, 1.4, .1], [.65, 0, .1, 1.14], [-.65, 0, .1, 1.14]]) obra.cx(x, .02, z, w, .04, q, p.hab === d.primaria ? 'D8432B' : 'F0A63A'); }, y);
    const s = marcador(p.hab, p.hab === d.primaria); s.position.set(p.x, y + 2.7, p.z); cena.add(s);
    return { ...p, y, g, o, s, pos: new THREE.Vector3(p.x, y, p.z), cor: d.cores[0] };
  });
  obra.finalizar(); festa.finalizar();
  const lampadas = Array.from({ length: 4 }, (_, i) => { const q = obra.luzes[i], l = new THREE.PointLight(q?.cor ?? 0xffa040, q?.forca ?? 0, q?.dist ?? 8, 1.7); if (q) l.position.copy(q.p); l.userData.f = q?.forca ?? 0; cena.add(l); return l; });
  const ar = def.ar?.(cena) ?? [], moradores = def.moradores.map((f, i) => new Morador(jogo, d, f, { mundo, cena, i })), bichos = (def.bichos ?? []).map((f, i) => new Bicho(f, { mundo, cena, i }));
  for (const m of moradores) if (m.f.faz !== 'anda') m.col = mundo.circulo(m.pos.x, m.pos.z, .26, { base: m.pos.y - 1, topo: m.pos.y + 1.7 });
  const jogador = new Jogador(jogo, { mundo, cena, ...def.nascer }), inter = new Interacoes(jogo), sinal = new AbortController();
  jogador.controle = false; jogador.semCamera = true;
  const ctx = { jogo, d, def, cena, mundo, luz, obra, pr, lampadas, jogador, badalo, agua, festa };
  let resta = +par.tempo || DURACAO, fase = 'abertura', treinando = false, cerim = null, tl = 0, tq = 10, hudT = 0;
  e.treino ??= {}; e.dicas ??= [];

  // ---- treino ----
  async function usarPosto(p) {
    const m = TREINOS['./treinos/index.js']; if (!m) return jogo.ui.aviso('Este posto de treino está fechado hoje.', 'ruim');
    treinando = true; p.g.visible = p.s.visible = false; hud.el.style.display = 'none'; let r = null;
    try { r = await (await m()).treinar(jogo, p.hab, { nivel: e.tributo.habilidades[p.hab], distrito: d, cena, jogador, posto: p, sinal: sinal.signal }); } catch (x) { console.error('treino', p.hab, x); jogo.ui.aviso('O treino foi interrompido.', 'ruim'); }
    finally { treinando = false; p.g.visible = p.s.visible = true; hud.el.style.display = ''; }
    if (fase === 'fora' || !r || r.cancelado) return;
    const t = e.treino[p.hab] ??= { vezes: 0, melhor: 0, ganho: 0 }, nota = Math.min(1, Math.max(0, +r.nota || 0)), antes = e.tributo.habilidades[p.hab];
    const q = Math.round((.2 + .7 * nota) * [1, .55, .3, .15][Math.min(3, t.vezes)] * 100) / 100, novo = somar(e.tributo.habilidades, p.hab, q);
    t.vezes++; t.melhor = Math.max(t.melhor, nota); t.ganho = Math.round((t.ganho + novo - antes) * 100) / 100; hud.lista(); ganho(p.hab, antes, novo, nota, t.vezes);
  }
  function ganho(id, a, b, nota, vezes) {
    const H = HABILIDADES[id], x = jogo.ui.el('div', { id: 'd-ganho', class: 'folha', html: `<h2>${H.icone} ${H.nome} +${(b - a).toFixed(2).replace('.', ',')}</h2><p>${nota > .85 ? 'Excelente treino!' : nota > .55 ? 'Bom trabalho.' : nota > .25 ? 'Dá para melhorar.' : 'Desta vez não foi muito bem.'}${vezes > 1 ? ' Repetir o mesmo posto rende cada vez menos.' : ''}</p><div class="barra"><i style="width:${b * 10}%;background:var(--brasa)"></i><i style="width:${a * 10}%;background:var(--musgo)"></i></div>` });
    jogo.audio.tocar(nota > .55 ? 'sucesso' : 'bom'); setTimeout(() => x.remove(), 3200);
  }
  for (const p of postos) inter.add({ pos: p.pos, raio: 1.5, texto: () => `${p.texto} (${HABILIDADES[p.hab].nome}${p.hab === d.primaria ? ', a especialidade daqui' : ''})`, quando: () => fase === 'livre' && resta > 0, acao: () => usarPosto(p) });
  // ---- moradores, descobertas, sino ----
  for (const m of moradores) inter.add({ pos: m.pos, raio: 1.9, texto: `Falar com ${m.f.nome}`, quando: () => fase === 'livre', acao: () => m.conversar(jogador) });
  for (const x of def.descobertas) {
    const y = x.y ?? mundo.alturaEm(x.x, x.z), pos = new THREE.Vector3(x.x, y, x.z), br = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, .07), new THREE.MeshBasicMaterial({ color: 0xfff0b0 })); br.position.set(x.x, y + .9, x.z); cena.add(br); x._b = br;
    const p = inter.add({ pos, raio: 1.7, texto: x.texto, segurar: 1.3, quando: () => fase === 'livre', acao: async () => {
      inter.remover(p); br.visible = false; jogador.ator.tocar('Interact'); jogo.audio.tocar('coletar'); if (!e.dicas.includes(x.dica)) e.dicas.push(x.dica); somar(e.tributo.habilidades, x.hab, .2); achados++; hud.lista();
      await jogo.ui.dialogo('Descoberta', [x.achado, `Dica para a arena: ${x.dica}`]); jogo.ui.aviso(`${HABILIDADES[x.hab].icone} ${HABILIDADES[x.hab].nome} +0,2 e uma dica nova para a arena`, 'bom', 5);
    } });
  }
  let achados = 0;
  inter.add({ pos: new THREE.Vector3(def.sino.x, pr.y, def.sino.z), raio: 1.7, texto: 'Tocar o sino e começar a cerimônia', segurar: 1.2, quando: () => fase === 'livre', acao: () => { badalo.userData.f = .7; resta = Math.min(resta, .01); } });

  // ---- HUD ----
  const hud = (() => {
    const el = jogo.ui.el('div', { id: 'd-hud', style: 'inset:0;display:none' }), lan = jogo.ui.el('div', { id: 'd-lanterna', pai: el, style: 'position:absolute', html: `<svg viewBox="0 0 74 98"><path d="M37 0v12" stroke="#3a2a22" stroke-width="3"/><path d="M22 12h30v7H22z" fill="#3a2a22"/><path d="M14 19h46l8 26-8 34H14L6 45z" fill="#5b3a26"/><path class="p" d="M14 19h46l8 26-8 34H14L6 45z" fill="#f0a63a"/><path d="M9 34h56M7 47h60M10 62h54" stroke="#8a4a1c" stroke-width="2" opacity=".5"/><rect class="v" x="31" width="12" fill="#fff3d0"/><path class="c" d="M37 0c7 8 7 15 0 19c-7-4-7-11 0-19z" fill="#d8432b"/><path d="M20 79h34v7H20z" fill="#3a2a22"/></svg><b></b>` });
    const lis = jogo.ui.el('div', { id: 'd-postos', pai: el, style: 'position:absolute' }), q = (s) => lan.querySelector(s);
    return { el, lista() {
      lis.innerHTML = `<h3>${h(d.nome)}</h3><small>Treine até a lanterna apagar. Depois começa a cerimônia.</small><ul>${postos.map((p, i) => `<li class="${p.hab === d.primaria ? 'p' : ''}"><span>${HABILIDADES[p.hab].icone}</span><span>${HABILIDADES[p.hab].nome}${e.treino[p.hab]?.ganho ? ` <em>+${e.treino[p.hab].ganho.toFixed(2).replace('.', ',')}</em>` : ''}</span><i data-i="${i}"></i></li>`).join('')}</ul><small style="margin:8px 0 0">Descobertas: ${achados} de ${def.descobertas.length}</small>`;
    }, atualizar() {
      const k = Math.max(0, resta / DURACAO), a = 26 * k + 3; q('.v').setAttribute('y', 77 - a); q('.v').setAttribute('height', a); q('.c').setAttribute('transform', `translate(0 ${58 - a}) scale(1 ${.85 + Math.random() * .2})`); q('.p').style.opacity = .35 + .65 * k;
      const s = Math.max(0, Math.ceil(resta)); lan.querySelector('b').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; lan.classList.toggle('fim', resta < 15); lan.classList.toggle('pausa', parado());
      const f = jogador.cam.giro; for (const i of lis.querySelectorAll('i')) { const p = postos[i.dataset.i], a2 = Math.atan2(p.x - jogador.pos.x, p.z - jogador.pos.z) - f; i.textContent = `${'↑↖←↙↓↘→↗'[((Math.round(a2 / (Math.PI / 4)) % 8) + 8) % 8]} ${Math.round(dist2D(p, jogador.pos))} m`; }
    } };
  })();
  const parado = () => jogo.entrada.bloqueada && !treinando;

  // ---- luz do dia caindo ----
  const cor = (a, b, k, alvo) => alvo.set(a).lerp(new THREE.Color(b), k), T = def.tarde ?? {}, d0 = new THREE.Vector3(...def.ceu.direcao).normalize(), d1 = new THREE.Vector3(...(T.direcao ?? def.ceu.direcao)).normalize();
  function entardecer() { const k = Math.min(1, Math.max(0, 1 - resta / DURACAO)) ** 1.6; cor(def.ceu.cor, T.cor ?? def.ceu.cor, k, luz.sol.color); cor(def.ceu.fundo, T.fundo ?? def.ceu.fundo, k, cena.background); cena.fog?.color.copy(cena.background); luz.sol.intensity = def.ceu.intensidade * mistura(1, .85, k); luz.hemi.intensity = def.ceu.ambiente * mistura(1, .75, k); luz.dir.lerpVectors(d0, d1, k).normalize(); }

  async function encerrar() {
    fase = 'noite'; badalo.userData.f = .7; for (const i of [0, 1, 2]) setTimeout(() => jogo.audio.tocar('sino'), i * 900);
    jogador.controle = false; jogo.ui.dica(null); jogo.entrada.bloquear('cena', true); jogo.ui.legenda('O sino toca. Está na hora da cerimônia.'); await jogo.esperar(2.4); if (fase === 'fora') return;
    await jogo.ui.cortina(true); if (fase === 'fora') return; hud.el.remove(); jogo.ui.legenda(null);
    for (const m of moradores.splice(0)) { if (m.col) mundo.remover(m.col); m.dispose(); } for (const b of bichos.splice(0)) b.dispose(); for (const p of postos) p.s.visible = false; for (const x of def.descobertas) x._b.visible = false;
    cerim = cerimonia(ctx); jogo.ui.cortina(false); await cerim.rodar(); if (fase !== 'fora') jogo.irPara('trem');
  }
  if (jogo.estado && window) window.__d = { jogador, postos, moradores, bichos, mundo, def, obra, ctx, get resta() { return resta; }, set resta(v) { resta = v; }, get fase() { return fase; }, get cerim() { return cerim; } };
  jogador.cam.giro = def.nascer.rot; entardecer();
  return {
    cena,
    async iniciar() {
      jogo.entrada.bloquear('cena', true); jogo.audio.musica('vila'); hud.lista();
      if (par.cerimonia) return encerrar();
      const p = jogador.pos, f = def.nascer.rot, s = Math.sin(f), c = Math.cos(f);
      if (!par.livre) {
        await jogo.ui.capitulo('Capítulo 01', def.abertura.titulo, def.abertura.texto, 5.5); if (fase === 'fora') return;
        jogo.ui.faixas(true); jogo.ui.legenda(`"${d.lema}." Lema de ${d.nome}`, 4);
        await jogo.camadaCena({ de: { pos: [p.x - s * 5 + c * 9, p.y + 10, p.z - c * 5 - s * 9], alvo: [p.x + s * 15, p.y + 1, p.z + c * 15] }, para: { pos: [p.x - s * 4.1 - c * .55, p.y + 2.5, p.z - c * 4.1 + s * .55], alvo: [p.x + s * 8, p.y + 1, p.z + c * 8] }, dur: 4.6 }); if (fase === 'fora') return;
        jogo.ui.faixas(false);
      }
      jogo.entrada.liberar('cena'); jogador.controle = true; jogador.semCamera = false; hud.el.style.display = ''; fase = 'livre';
      jogo.ui.aviso(`Treine nos quatro postos antes da cerimônia. A especialidade daqui é ${HABILIDADES[d.primaria].nome}.`, 'bom', 7); jogo.ui.aviso('Converse com os moradores: alguns sabem onde há coisas escondidas.', '', 9);
    },
    atualizar(dt) {
      if (agua) agua.userData.t.value += dt; obra.atualizar(dt); for (const p of postos) { p.o.atualizar(dt); p.s.position.y = p.y + 2.7 + Math.sin(jogo.tempo * 2 + p.x) * .08; } for (const a of ar) a.atualizar(dt);
      jogador.atualizar(dt);
      if (cerim) { cerim.atualizar(dt); return; }
      for (const m of moradores) m.atualizar(dt, jogo.camera, jogador.pos); for (const b of bichos) b.atualizar(dt, jogo.camera);
      lampadas.forEach((l, i) => { l.intensity = l.userData.f * (.88 + .12 * Math.sin(jogo.tempo * (7 + i) + i * 3)); }); for (const x of def.descobertas) x._b.scale.setScalar(.6 + .5 * Math.abs(Math.sin(jogo.tempo * 2.5)));
      if (fase === 'livre') {
        inter.atualizar(dt, jogador.pos);
        if (!parado()) resta -= dt; if ((hudT -= dt) <= 0) { hudT = .15; hud.atualizar(); }
        if (resta < tq && resta > 0) { tq = Math.ceil(resta) - 1; jogo.audio.tocar('tique'); }
        if (resta <= 0 && !treinando && !inter.ocupado) encerrar();
      }
      if ((tl -= dt) <= 0) { tl = .4; entardecer(); }
      luz.seguir(jogador.pos);
    },
    sair() { fase = 'fora'; sinal.abort(); cerim?.sair(); jogador.dispose(); for (const m of moradores) m.dispose(); for (const b of bichos) b.dispose(); obra.dispose(); festa.dispose(); for (const p of postos) p.o.dispose(); jogo.audio.musica(null); },
  };
}

/** Placa de papel com o ícone da habilidade, visível de longe. */
function marcador(id, primaria) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = primaria ? '#d8432b' : '#f4e4c4'; g.beginPath(); g.moveTo(64, 122); g.lineTo(44, 96); g.lineTo(14, 96); g.lineTo(14, 10); g.lineTo(114, 10); g.lineTo(114, 96); g.lineTo(84, 96); g.fill();
  g.strokeStyle = primaria ? '#f0a63a' : '#a9764e'; g.lineWidth = 5; g.strokeRect(20, 16, 88, 74); g.font = '54px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a2018'; g.fillText(HABILIDADES[id].icone, 64, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, toneMapped: false })); s.scale.setScalar(primaria ? .95 : .75); return s;
}
