// mapa.js — a mesa com o relevo de Meridara: explorar, abrir a ficha e soltar a lanterna do sorteio.
import * as THREE from 'three';
import { iluminar } from '../../core/luz.js';
import { DISTRITOS, distrito } from '../../dados/distritos.js';
import { HABILIDADES, NIVEL_MAX, habilidadesDoDistrito } from '../../dados/habilidades.js';
import { amortecer, escaparHTML as h, limitar } from '../../core/util.js';
import { criarRelevo } from './relevo.js';
import { lanterna } from './miniaturas.js';
/** Volta que a lanterna dá sobre o mapa. */
const ROTA = [11, 12, 4, 2, 8, 9, 7, 1, 6, 10, 3, 5];
const VENTO = [-2, -1, -1, 0, 0, 0, 1, 1, 2];
export const nivelHTML = (n) => `<span class="cr-nivel" role="img" aria-label="nível ${n} de ${NIVEL_MAX}">${Array.from({ length: NIVEL_MAX }, (_, i) => `<i${i < n ? ' class="cheio"' : ''}></i>`).join('')}</span>`;
export function criarMapa(jogo, { aoEscolher }) {
  const cena = new THREE.Scene(), luz = iluminar(cena, { cor: 0xffe2b8, intensidade: 2.7, ceu: 0xc4ccf0, chao: 0x4a3a40, ambiente: 1.75, direcao: [-9, 13, 6], area: 18, fundo: 0x12172b, neblina: null });
  const relevo = criarRelevo(); cena.add(relevo.grupo);
  const foco = new THREE.PointLight(0xffb050, 0, 7, 1.3); cena.add(foco);
  const lamp = lanterna(.045); lamp.visible = false; cena.add(lamp);
  const reg = (id) => relevo.regioes[id], cam = { pos: new THREE.Vector3(0, 24, 20), alvo: new THREE.Vector3(), dx: 0, dy: 0 }, quer = { pos: new THREE.Vector3(), alvo: new THREE.Vector3(), dx: 0, dy: 0 };
  let ui = null, focado = 0, aberto = 0, sorte = null, veioDaSorte = false, ouvintes = [], t = 0;
  const mouse = new THREE.Vector2(), raio = new THREE.Raycaster(), p = new THREE.Vector3();
  const curva = new THREE.CatmullRomCurve3(ROTA.map((id) => reg(id).centro.clone().setY(0)), true, 'catmullrom', .6);
  const ouvir = (alvo, ev, f, o) => { alvo.addEventListener(ev, f, o); ouvintes.push(() => alvo.removeEventListener(ev, f, o)); };
  const estreito = () => innerWidth < 860 && innerHeight > 540;   // celular deitado usa a ficha ao lado, como no computador

  function focar(id, som = true) {
    if (id === focado) return; focado = id; if (id && som) jogo.audio.tocar('tique', { vol: 1.4, tom: .7 + id * .03 });
    for (const r of relevo.regioes) r.alvo = r.id === id && id ? .55 : 0;
    for (const b of ui?.querySelectorAll('.cr-placa') || []) b.classList.toggle('foco', +b.dataset.id === id);
    const d = id && distrito(id), l = ui?.querySelector('.cr-lema'); if (l) l.innerHTML = d ? `<b>${h(d.nome)}</b> ${h(d.oficio)}` : jogo.entrada.tq ? 'Toque num distrito para conhecê-lo.' : 'Passe por um distrito para acendê-lo.';
  }
  function vizinho(dx, dz) {   // setas: o distrito mais próximo naquela direção
    if (!focado) return focar(9); const a = reg(focado).centro; let m = null, mv = 1e9;
    for (const d of DISTRITOS) { if (d.id === focado) continue; const b = reg(d.id).centro, x = b.x - a.x, z = b.z - a.z, frente = x * dx + z * dz, lado = Math.abs(x * dz - z * dx); if (frente < .5 || lado > frente * 1.8) continue; const v = frente + lado * 1.3; if (v < mv) { mv = v; m = d.id; } }
    if (m) focar(m);
  }
  function abrir(id, daSorte = false) {
    if (sorte && !daSorte) return; aberto = id; veioDaSorte = daSorte; focar(id, false); jogo.audio.tocar(daSorte ? 'sino' : 'interagir', { vol: .7 }); ui.classList.add('com-ficha');
    const d = distrito(id), hab = habilidadesDoDistrito(d); ui.querySelector('.cr-ficha')?.remove();
    const linha = (i, tipo) => `<li class="${tipo}"><span class="ic" aria-hidden="true">${HABILIDADES[i].icone}</span><div><strong>${h(HABILIDADES[i].nome)}</strong><small>${h(HABILIDADES[i].efeito)}</small></div>${nivelHTML(hab[i])}</li>`;
    const f = jogo.ui.el('section', { pai: ui, class: 'cr-ficha', 'aria-label': `Ficha de ${d.nome}`, style: `--cor:#${d.cores[0]};--cor2:#${d.cores[1]}`, html: `
      <header><span class="cr-selo">${id}</span><div><p class="cr-sobre">${daSorte ? 'A lanterna escolheu' : `Distrito ${id}`}</p><h2 tabindex="-1">${h(d.nome)}</h2></div></header>
      <div class="cr-corpo"><p class="cr-citacao">“${h(d.lema)}”</p><p class="cr-oficio"><b>${h(d.oficio)}.</b> ${h(d.porque)}</p>
      <h3>Primária</h3><ul>${linha(d.primaria, 'primaria')}</ul><h3>Secundárias</h3><ul>${d.secundarias.map((s) => linha(s, '')).join('')}</ul>
      <p class="cr-mentor"><b>${h(d.mentor.nome)}</b> será seu mentor: ${h(d.mentor.jeito)}.</p></div>
      <footer><button class="botao brasa" data-a="ir">Sou de ${h(d.nome)}</button><button class="botao" data-a="fechar">Mapa</button><span class="cr-passar"><button class="botao" data-a="ant" aria-label="Distrito anterior">◀</button><button class="botao" data-a="prox" aria-label="Próximo distrito">▶</button></span></footer>` });
    f.querySelector('h2').focus({ preventScroll: true });
  }
  function fechar() { aberto = 0; veioDaSorte = false; ui.querySelector('.cr-ficha')?.remove(); ui.classList.remove('com-ficha'); jogo.audio.tocar('clique'); }
  const passar = (n) => abrir((aberto - 1 + n + 12) % 12 + 1);

  // ---- sorteio: o fôlego (vaivém do medidor) aponta até onde a lanterna deve chegar; o vento desvia até 2 casas ----
  function prepararSorte() {
    if (sorte) return; if (aberto) fechar(); focar(0); lamp.visible = true; lamp.userData.chama(.25, 5); ui.classList.add('sorteando');
    sorte = { fase: 'espera', forca: 0, inicio: Math.floor(Math.random() * 12), segura: 0 };
    const s = jogo.ui.el('div', { pai: ui, class: 'cr-sorte', html: `<p aria-live="polite">Segure para dar fôlego à chama. Solte quando ela apontar para onde você quer ir. O vento pode desviar até duas casas.</p><div class="cr-folego"><i></i></div><div><button class="botao brasa" data-a="soprar">Segure e solte <kbd>Espaço</kbd></button><button class="botao escuro" data-a="desistir">Desistir</button></div>` });
    const b = s.querySelector('[data-a=soprar]'); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); segurar(); }); b.addEventListener('pointerup', soltar); b.addEventListener('pointercancel', soltar); b.focus();
    jogo.audio.tocar('fogo');
  }
  const mirada = (f) => Math.min(11, Math.floor(f * 12));
  function segurar() { if (sorte?.fase !== 'espera') return; sorte.fase = 'segura'; sorte.segura = 0; }
  function soltar() {
    if (sorte?.fase !== 'segura') return; const s = sorte; if (s.segura < .15) { s.fase = 'espera'; s.forca = 0; focar(0); return; }
    s.fase = 'voo'; s.t = 0; const vento = VENTO[Math.floor(Math.random() * VENTO.length)]; s.passos = 24 + mirada(s.forca) + vento; s.dur = 6.4 + s.forca * 1.6; s.ultimo = -1; s.de = lamp.position.clone();
    ui.querySelector('.cr-sorte p').textContent = vento ? 'Soltou. O vento mexeu na chama…' : 'Soltou. O ar está parado…'; ui.querySelector('.cr-sorte div:last-child').remove(); jogo.audio.tocar('vento'); focar(0);
  }
  function largar() { sorte = null; lamp.visible = false; ui.classList.remove('sorteando'); ui.querySelector('.cr-sorte')?.remove(); focar(0); }
  function voar(dt) {
    const s = sorte; lamp.rotation.y += dt * .8;
    if (s.fase === 'segura') { s.segura += dt; s.forca = 1 - Math.abs(1 - (s.segura * .42) % 2); ui.querySelector('.cr-folego i').style.width = s.forca * 100 + '%'; const id = ROTA[(s.inicio + mirada(s.forca)) % 12]; if (id !== focado) { focar(id, false); jogo.audio.tocar('tique', { tom: .6 + s.forca }); } }
    if (s.fase === 'espera' || s.fase === 'segura') { p.copy(reg(0).centro); p.y += 2.5 + s.forca * .5 + Math.sin(t * 2) * .06; lamp.position.lerp(p, 1 - Math.exp(-5 * dt)); lamp.userData.chama(.35 + s.forca * .65, 7); }
    if (s.fase === 'voo') {
      s.t += dt; const k = Math.min(1, s.t / s.dur), e = 1 - Math.pow(1 - k, 2.7), pos = s.inicio + s.passos * e, i = Math.round(pos);
      curva.getPoint((pos / 12) % 1, p); p.y = 2.5 + Math.sin(t * 3) * .08 - (k > .9 ? (k - .9) * 5 : 0); if (s.t < .7) p.lerpVectors(s.de, p.clone(), s.t / .7); lamp.position.copy(p); lamp.userData.chama(.8 + Math.sin(t * 17) * .12 * (1 - k), 8);
      if (i !== s.ultimo) { s.ultimo = i; focar(ROTA[i % 12], false); jogo.audio.tocar('tique', { vol: 1.6, tom: .7 + (1 - k) * .6 }); }
      if (k >= 1) { s.fase = 'pouso'; s.t = 0; s.id = ROTA[(s.inicio + s.passos) % 12]; }
    } else if (s.fase === 'pouso') { s.t += dt; lamp.position.y = 2 + Math.sin(t * 2) * .05; lamp.userData.chama(1, 8 + Math.sin(t * 9) * 2); if (s.t > .8) { const id = s.id; sorte = null; ui.classList.remove('sorteando'); ui.querySelector('.cr-sorte')?.remove(); abrir(id, true); } }
  }

  function enquadrar() {
    const cm = jogo.camera, asp = innerWidth / innerHeight, tg = Math.tan(cm.fov * Math.PI / 360); quer.dx = quer.dy = 0;
    if (aberto) {
      const c = reg(aberto).centro; quer.alvo.set(c.x, c.y + .75, c.z); const dist = estreito() ? 8.2 : 6.5; quer.pos.set(c.x + Math.sin(t * .16) * 1.1, c.y + dist * .62, c.z + dist * .8);
      if (estreito()) quer.dy = innerHeight * .27; else quer.dx = Math.min(470, innerWidth * .46) / 2;
    } else { const dist = Math.max(relevo.fundo * .47 / tg, relevo.largura * .52 / (tg * asp)) + (sorte ? 7 : 2.2); quer.dx = estreito() ? 0 : -innerWidth * .025; if (sorte) quer.dy = innerHeight * .13; quer.alvo.set(0, 0, .7); quer.pos.set(mouse.x * .5, dist * .83, dist * .56 + .7); }
  }
  function placas() {
    for (const b of ui.querySelectorAll('.cr-placa')) { const r = reg(+b.dataset.id); p.copy(r.centro); p.y += r.ergue + .1; p.z += 1.45; p.project(jogo.camera); b.style.transform = `translate(-50%,-50%) translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px)`; }
  }
  return {
    cena, abrir, get sorte() { return sorte; }, get aberto() { return aberto; },
    entrar() {
      jogo.camera.fov = 34; jogo.camera.near = .3; enquadrar(); cam.pos.copy(quer.pos).multiplyScalar(1.25); cam.alvo.copy(quer.alvo);
      ui = jogo.ui.el('div', { class: 'cr-mapa', html: `<header class="cr-titulo"><h1>Meridara</h1><p>De onde vem o seu tributo?</p></header><nav aria-label="Distritos">${DISTRITOS.map((d) => `<button class="cr-placa" data-id="${d.id}" aria-label="Distrito ${d.id}, ${h(d.nome)}: ${h(d.oficio)}"><b>${d.id}</b>${h(d.nome)}</button>`).join('')}<span class="cr-placa capital" data-id="0">Auréola</span></nav><div class="cr-pe"><p class="cr-lema">Passe por um distrito para acendê-lo.</p><button class="botao brasa" data-a="sorte">Deixar a sorte decidir</button><p class="cr-teclas"><kbd>setas</kbd> navegar <kbd>Enter</kbd> abrir</p></div>` });
      if (aberto) { const id = aberto; focado = 0; abrir(id, veioDaSorte); } else { focado = -1; focar(0, false); }
      ouvir(ui, 'click', (e) => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (b.dataset.id) abrir(+b.dataset.id); else if (a === 'sorte') prepararSorte(); else if (a === 'ir') { jogo.audio.tocar('sino', { vol: .6 }); aoEscolher(aberto); } else if (a === 'fechar') fechar(); else if (a === 'ant') passar(-1); else if (a === 'prox') passar(1); else if (a === 'desistir') largar(); });
      ouvir(ui, 'focusin', (e) => { const id = +e.target.dataset?.id; if (id && !sorte && !aberto) focar(id); });
      ouvir(ui, 'pointerover', (e) => { const id = +e.target.closest('.cr-placa')?.dataset.id; if (id && !sorte && !aberto) focar(id); });
      const tela = jogo.entrada.tela, mirar = (e) => { mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); raio.setFromCamera(mouse, jogo.camera); return relevo.apontar(raio.ray); };
      ouvir(tela, 'pointermove', (e) => { const id = mirar(e); if (!aberto && !sorte) { focar(Math.max(0, id)); tela.style.cursor = id > 0 ? 'pointer' : ''; } });
      ouvir(tela, 'click', (e) => { if (sorte) return; const id = mirar(e); if (id > 0) abrir(id); else if (id === 0) jogo.ui.aviso('Auréola não envia tributos. Ela assiste.', 'ruim'); else if (aberto) fechar(); });
      ouvir(window, 'keydown', (e) => {
        const dir = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code], b = e.target.closest?.('button'); let usou = true;
        if (sorte) { if (e.code === 'Space' || (e.code === 'Enter' && !b?.matches('[data-a=desistir]'))) { if (!e.repeat) segurar(); } else if (e.code === 'Escape' && sorte.fase !== 'voo' && sorte.fase !== 'pouso') largar(); else usou = false; }
        else if (aberto) { if (dir?.[0]) passar(dir[0]); else if (e.code === 'Escape') fechar(); else if (e.code === 'Space' && b) b.click(); else if (e.code === 'Enter' && !b) ui.querySelector('[data-a=ir]').click(); else usou = false; }
        else if (dir) { vizinho(...dir); if (b?.dataset.id || !b) ui.querySelector(`.cr-placa[data-id="${focado}"]`)?.focus(); } else if (e.code === 'Space' && b) b.click(); else if (e.code === 'Enter' && !b && focado) abrir(focado); else usou = false;
        if (usou) { e.preventDefault(); e.stopPropagation(); }
      }, true);
      ouvir(window, 'keyup', (e) => { if (sorte && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); soltar(); } }, true);
      ouvir(window, 'blur', soltar);
    },
    atualizar(dt) {
      t += dt; relevo.atualizar(dt, t); if (sorte) voar(dt); else if (lamp.visible) { if (aberto && veioDaSorte) { p.copy(reg(aberto).centro); p.y += 1.5 + reg(aberto).ergue + Math.sin(t * 1.6) * .08; p.x -= 1.15; p.z += .3; lamp.position.lerp(p, 1 - Math.exp(-3 * dt)); } else lamp.visible = false; }
      enquadrar(); const v = aberto ? 3.6 : 2.8, cm = jogo.camera; for (const k of ['pos', 'alvo']) cam[k].lerp(quer[k], dt ? 1 - Math.exp(-v * dt) : 1); cam.dx = amortecer(cam.dx, quer.dx, 4, dt); cam.dy = amortecer(cam.dy, quer.dy, 4, dt);
      cm.position.copy(cam.pos); cm.lookAt(cam.alvo); cm.setViewOffset(innerWidth, innerHeight, cam.dx, cam.dy, innerWidth, innerHeight); cm.updateMatrixWorld();
      if (focado > 0) { p.copy(reg(focado).centro); foco.position.lerp(p.setY(p.y + 2.4), .25); } foco.intensity = amortecer(foco.intensity, focado > 0 ? 16 : 0, 7, dt);
      luz.sol.intensity = amortecer(luz.sol.intensity, limitar(focado > 0 || sorte ? 1.7 : 2.7, 0, 3), 4, dt); if (ui) placas();
    },
    sair() { for (const f of ouvintes) f(); ouvintes = []; ui?.remove(); ui = null; if (sorte) { sorte = null; lamp.visible = false; } jogo.entrada.tela.style.cursor = ''; },
    livrar() { relevo.livrar(); lamp.userData.livrar(); },
  };
}
