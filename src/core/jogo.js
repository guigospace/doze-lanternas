// jogo.js — laço principal, troca de capítulos, animações com promessa e jogo salvo.
import * as THREE from 'three';
import { Entrada } from './entrada.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { Controle, AJUDA_CONTROLE } from './controle.js';
import { Toque, AJUDA_TOQUE } from './toque.js';
import { Atributos } from './atributos.js';
import { instalarPonteiros } from './ponteiro.js';
import { Eventos, suave } from './util.js';
import { estadoNovo } from './estado.js';

const CHAVE = 'doze-lanternas', MANUAL = CHAVE + '-salvo';
// passagens que oferecem salvar: capítulo que acabou → próximo
const PASSAGENS = { distrito: 'trem', trem: 'capital', entrevista: 'exibicao', exibicao: 'arena', arena: 'final', final: 'epilogo' };
export const NOMES_CAP = { distrito: 'Capítulo 1: o distrito', trem: 'Capítulo 2: o trem', capital: 'Capítulo 3: a capital', entrevista: 'Capítulo 3: a entrevista', exibicao: 'Capítulo 4: a Sala de Exibição', arena: 'Capítulo 5: a arena', final: 'Capítulo 6: a vitória', epilogo: 'Epílogo: a volta para casa' };
const modulos = import.meta.glob('../capitulos/*/index.js');
export class Jogo {
  constructor() {
    const tela = document.getElementById('tela'); instalarPonteiros();
    this.render = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
    this.render.shadowMap.enabled = true; this.render.shadowMap.type = THREE.PCFShadowMap;
    this.render.toneMapping = THREE.ACESFilmicToneMapping; this.render.toneMappingExposure = 1.05;
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.08, 600);
    this.entrada = new Entrada(tela); this.audio = new Audio(); this.ui = new UI(this); this.eventos = new Eventos(); this.entrada.controle = new Controle(this);
    this.estado = estadoNovo(); this.cap = null; this.anims = []; this.pausado = false; this.fps = 60; this.tempo = 0;
    const op = JSON.parse(localStorage.getItem(CHAVE + '-opcoes') || '{}'); this.opcoes = { volume: .7, musica: .5, sensibilidade: 1, qualidade: 1, vibracao: 1, ...op, prender: op.mouse3 ? op.prender : 0, mouse3: 1 }; this.aplicarOpcoes();
    this.entrada.toque = new Toque(this); this.atributos = new Atributos(this);
    addEventListener('resize', () => this.redimensionar()); this.redimensionar();
    this.entrada.aoPerderPonteiro = () => this.pausar(true);
    // outra janela na frente: só pausa quando o tempo está correndo contra o jogador
    this.entrada.aoPerderFoco = () => { const e = this.entrada; if (!this.trocando && !this.atributos.aberto && (e.emJogo || e.emTreino || this.cap?.partida)) this.pausar(true); };
    addEventListener('keydown', (e) => { if (e.code === 'Escape' && !e.repeat && this.cap?.pausavel !== false && (this.pausado || !this.entrada.bloqueada)) { this.entrada.consumir('Escape'); this.pausar(!this.pausado); } });
    let ant = performance.now();
    this.render.setAnimationLoop((t) => { const dt = Math.min(0.05, Math.max(0, (t - ant) / 1000)); this.fps += (1000 / Math.max(1, t - ant) - this.fps) * 0.05; ant = t; if (!this.manual) { const v = this.debug?.vel ?? 1; for (let i = 1; i < v; i++) this.passo(dt); this.passo(v < 1 ? dt * v : dt); this.desenhar(); this.debug?.quadro(dt); } });
  }
  passo(dt) {
    try { this.entrada.controle.ler(dt); this.entrada.toque.ler(); this.entrada.ler(dt); this.atributos.lembrar(dt); this.ponteiro(); } catch (e) { console.error(e); }
    if (!this.pausado && !this.debug?.aberto && !this.atributos.aberto && !this.entrada.toque.empe && dt > 0) {
      this.tempo += dt;
      for (const a of [...this.anims]) { a.t += dt; const k = Math.min(1, a.t / a.dur); try { a.fn?.(a.ease(k), k); } catch (e) { console.error(e); a.t = a.dur; } if (a.t >= a.dur) { this.anims.splice(this.anims.indexOf(a), 1); a.ok(); } }
      try { this.cap?.atualizar?.(dt); } catch (e) { console.error(e); }
    }
    this.entrada.fimDoQuadro();
  }
  /** Qual ponteiro mostrar sobre o cenário (as regras estão em estilo.css). Refeito a cada quadro: nunca fica preso num estado antigo. */
  ponteiro() {
    const e = this.entrada, livre = !this.pausado && !this.atributos?.aberto && !e?.gp && !e?.tq, m = livre && !!e && (e.emJogo || e.emTreino);   // no treino a mira fica no centro: o ponteiro continua discreto
    if (m !== this._cur) document.body.classList.toggle('cur-jogo', this._cur = m);
  }
  desenhar() { if (this.cap?.cena) this.render.render(this.cap.cena, this.camera); this.segurarProgramas(); }
  /** O three descarta o programa de vídeo junto com o último material que o usa; o próximo golpe igual teria de compilar tudo de novo (15 a 100 ms). Aqui cada programa fica guardado: são poucas dezenas. */
  segurarProgramas() { const l = this.render.info.programs, s = this._programas ??= new WeakSet(); if (l.length === this._nProg && l.at(-1) === this._ultProg) return; for (const p of l) if (!s.has(p)) { s.add(p); p.usedTimes++; } this._nProg = l.length; this._ultProg = l.at(-1); }
  /** Testes: avança a simulação sem esperar o relógio (e sem desenhar). */
  async avancar(seg, dt = 1 / 30) { this.manual = true; for (let t = 0; t < seg; t += dt) { this.passo(dt); await null; } this.manual = false; }
  redimensionar() { const w = innerWidth, h = innerHeight; this.render.setPixelRatio(Math.min(devicePixelRatio, this.entrada?.tq ? 1.25 : 1.75) * (this.opcoes?.qualidade ?? 1)); this.render.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  /** fn(k suavizado 0..1, k linear) por `dur` segundos. Promessa. Trocar de capítulo abandona. */
  animar(dur, fn, ease = suave) { return new Promise((ok) => this.anims.push({ t: 0, dur: Math.max(.001, dur), fn, ease, ok })); }
  esperar(seg) { return this.animar(seg, null); }
  /** Move a câmera: de/para {pos:[x,y,z], alvo:[x,y,z]}. Sem `de`, corta direto e anima até `para`. */
  camadaCena({ de, para = de, dur = 3, ease = suave }) {
    const v = (a) => new THREE.Vector3(...a), p0 = v(de.pos), a0 = v(de.alvo), p1 = v(para.pos), a1 = v(para.alvo), a = new THREE.Vector3();
    return this.animar(dur, (k) => { this.camera.position.lerpVectors(p0, p1, k); this.camera.lookAt(a.lerpVectors(a0, a1, k)); }, ease);
  }
  /** Capítulos: titulo, criador, distrito, trem, capital, entrevista, arena, final, derrota. */
  async irPara(nome, parametros = {}) {
    if (this.trocando || this.entre) return; this.trocando = true; const pergunta = PASSAGENS[this.nomeCap] === nome && !!this.estado.tributo;
    try {
      await document.fonts?.load("30px 'Lanternas Icones'", '🔥').catch(() => {});   // as placas em canvas são desenhadas uma vez só: a fonte dos ícones já tem de estar pronta
      if (this.cap) await this.ui.cortina(true);
      try { this.cap?.sair?.(); } catch (e) { console.error(e); }
      delete this._treino;   // um treino largado no meio não pode impedir o próximo
      this.anims = []; this.cap = null; this.atributos.fechar(); this.ui.limpar(); this.entrada.controle.extras = []; this.entrada.toque.usos = []; this.entrada.soltarTudo(); this.entrada.usarPonteiro(false); this.camera.fov = 58; this.camera.clearViewOffset(); this.camera.up.set(0, 1, 0); this.camera.updateProjectionMatrix();
      const m = modulos[`../capitulos/${nome}/index.js`]; if (!m) throw new Error(`capítulo inexistente: ${nome}`);
      this.estado.capitulo = nome; if (!['titulo', 'prologo', 'criador', 'derrota', 'final'].includes(nome)) this.salvar();
      if (pergunta && await this.telaDeSalvar(nome) === 'titulo') { nome = 'titulo'; this.estado.capitulo = nome; }
      const cap = await (await m()).default(this, parametros); this.cap = cap; this.nomeCap = nome;
      this.ui.cortina(false); this.trocando = false; cap.iniciar?.();
    } catch (e) { console.error(e); this.ui.cortina(false); this.ui.aviso('Algo falhou ao abrir a cena: ' + e.message, 'ruim', 12); if (nome !== 'titulo') setTimeout(() => this.irPara('titulo'), 0); } finally { this.trocando = false; }
  }
  /** Entre dois capítulos: salvar, seguir direto ou parar por hoje. */
  async telaDeSalvar(nome) {
    this.entre = true; this.trocando = false;   // libera o foco do controle; `entre` impede outra troca
    try {
      return await new Promise((ok) => {
        const p = this.ui.painel(`<h2>Capítulo concluído</h2><p style="font-size:20px;margin:8px 0 4px">A seguir: ${NOMES_CAP[nome]}.</p><p data-aviso role="status" style="font-size:17px;margin:0 0 16px;min-height:1.5em">Quer salvar o jogo antes de continuar?</p><div style="display:grid;gap:9px"><button class="botao brasa" data-a="salvar">Salvar o jogo</button><button class="botao" data-a="ir">Continuar</button><button class="botao" data-a="titulo">Voltar ao título</button></div>`, { estilo: 'left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,92vw);z-index:70' });
        const b = (a) => p.el.querySelector(`[data-a=${a}]`); b('salvar').focus({ preventScroll: true });
        p.el.onclick = (e) => {
          const a = e.target.dataset?.a; if (!a) return;
          if (a !== 'salvar') { p.fechar(); return ok(a); }
          const deu = this.salvarManual(); this.audio.tocar(deu ? 'sucesso' : 'erro'); p.el.querySelector('[data-aviso]').textContent = deu ? 'Jogo salvo!' : 'Não foi possível salvar: o navegador bloqueou ou está sem espaço.';
          if (deu) { b('salvar').textContent = 'Jogo salvo'; b('salvar').disabled = true; b('salvar').classList.remove('brasa'); b('ir').classList.add('brasa'); b('ir').focus({ preventScroll: true }); }
        };
      });
    } finally { this.entre = false; this.trocando = true; }
  }
  /** Salvamento do jogador: só muda quando ele pede. O automático (salvar) segue à parte, a cada capítulo. */
  salvarManual() { try { localStorage.setItem(MANUAL, JSON.stringify({ ...this.estado, salvoEm: Date.now() })); return true; } catch { return false; } }
  carregarManual() { try { return JSON.parse(localStorage.getItem(MANUAL)); } catch { return null; } }
  salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(this.estado)); } catch { /* sem espaço ou bloqueado */ } }
  carregar() { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch { return null; } }
  apagarSalvo() { localStorage.removeItem(CHAVE); }
  aplicarOpcoes() { const o = this.opcoes; this.audio.definirVolume(o.volume); this.audio.definirMusica(o.musica); this.entrada.sensibilidade = o.sensibilidade; this.entrada.prender = !!o.prender; localStorage.setItem(CHAVE + '-opcoes', JSON.stringify(o)); if (this.camera) this.redimensionar(); }
  pausar(sim) {
    if (sim === this.pausado || !this.cap || this.cap.pausavel === false) return; this.pausado = sim;
    if (!sim) { this._pp?.remove(); this.entrada.liberar('pausa'); return; }
    this.entrada.bloquear('pausa'); const o = this.opcoes, tq = this.entrada.tq && this.entrada.toque;
    const f = (id, n, min, max) => `<label${id === 'sensibilidade' ? ' class="ctl"' : ''}>${n}<input type="range" data-o="${id}" min="${min}" max="${max}" step="0.05" value="${o[id]}"></label>`;
    this._pp = this.ui.el('div', { id: 'pausa', class: 'interativo', html: `<div class="folha"><h2>Pausa</h2>${f('volume', 'Volume', 0, 1)}${f('musica', 'Música', 0, 1)}${f('sensibilidade', 'Sensibilidade', .2, 2.5)}${f('qualidade', 'Resolução', .5, 1)}${this.entrada.gp ? `<label>Vibração<input type="checkbox" data-o="vibracao" ${o.vibracao ? 'checked' : ''}></label><div class="gp-ajuda">${AJUDA_CONTROLE.map(([b, t]) => `<span class="tecla fixo"${/^[ABXY]$/.test(b) ? ` data-b="${b}"` : ''}>${b}</span><span>${t}</span>`).join('')}</div>` : ''}${tq ? `${navigator.vibrate ? `<label class="ctl">Vibração<input type="checkbox" data-o="vibracao" ${o.vibracao ? 'checked' : ''}></label>` : ''}<div class="tq-ajuda ctl">${AJUDA_TOQUE.map(([i, t]) => `<div>${i}<span>${t}</span></div>`).join('')}</div>` : ''}${!tq && !this.entrada.gp ? `<label>Prender o mouse na janela<input type="checkbox" data-o="prender" ${o.prender ? 'checked' : ''}></label><small class="nota">Ligado, a câmera gira sem limite, mas o navegador mostra um aviso cada vez que o mouse é preso.</small>` : ''}<button class="botao brasa" data-a="ok">Continuar</button>${this.atributos.pode ? '<button class="botao so-pc" data-a="atributos">Atributos</button>' : ''}${tq ? '<button class="botao ctl" data-a="controles">Posicionar controles</button>' : ''}${tq?.podeTelaCheia ? `<button class="botao" data-a="cheia">${tq.emTelaCheia ? 'Sair da tela cheia' : 'Tela cheia'}</button>` : ''}<button class="botao" data-a="sair">Voltar ao título</button></div>` });
    this._pp.oninput = (e) => { o[e.target.dataset.o] = e.target.type === 'checkbox' ? +e.target.checked : +e.target.value; this.aplicarOpcoes(); };
    this._pp.onclick = (e) => { const a = e.target.dataset?.a; if (a === 'controles') return void this.entrada.toque.posicionar(); if (a === 'atributos') return void this.atributos.abrir(); if (a === 'cheia') this.entrada.toque.telaCheia(); if (a) this.pausar(false); if (a === 'sair') this.irPara('titulo'); };
  }
}
