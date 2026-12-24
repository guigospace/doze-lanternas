// Capítulo 03 (fim) — a entrevista na Casa dos Lances: três perguntas, cada resposta com uma entrega que se joga.
import * as THREE from 'three';
import './estilo.css';
import { Ator } from '../../core/ator.js';
import { Mundo } from '../../core/mundo.js';
import { limitar, sorteador } from '../../core/util.js';
import { distrito } from '../../dados/distritos.js';
import { ASPECTOS, IDS_ASPECTOS, sortearPerguntas, preencher } from '../../dados/perguntas.js';
import { criarTeatro, LUGAR, ALTURA_PALCO } from './teatro.js';
import { BENVINDA, enfeitarBenvinda, configDoPalco, registrarClipes } from './figuras.js';
import { criarPerformance } from './performances.js';
import { criarElevador } from './elevador.js';

const SAIU = Symbol('saiu'), B = 'Benvinda Arremate', TEMPO = [18, 16, 14];
const COR_TOM = { calor: 0xffc060, firmeza: 0xff6a4a, leitura: 0x7fe0c4, ousadia: 0xd08aff }, POSE = { calor: 'EntAceno', firmeza: 'EntFirme', leitura: 'EntPensa', ousadia: 'EntOusa' };
const NOTAS = [[1.15, 'Arrebatou', 'A plateia inteira gostou de você.'], [.95, 'Convenceu', 'A maior parte da plateia gostou.'], [.72, 'Passou', 'Só metade da plateia se convenceu.'], [0, 'Tropeçou', 'Você se enrolou na hora de falar, e a plateia percebeu.']];
const J = LUGAR.jogador, H = LUGAR.benvinda;
const PLANOS = {   // [posição, alvo, deriva]
  geral: [[-1.5, 4.4, 13.5], [0, 2.6, -3], [.12, -.03, -.22]], benvinda: [[-1.2, 2.6, .35], [H.x + .1, 2.25, H.z], [-.03, 0, -.02]], jogador: [[1, 2.75, .75], [J.x + .05, 2.3, J.z], [.03, 0, -.03]], duplo: [[.1, 2.9, 3], [-.05, 1.8, -1.5], [-.05, 0, -.05]],
  plateia: [[3.3, 3.5, -4.4], [-.6, 1.3, 9], [-.09, .02, .02]], lente: [[J.x, 2.75, .45], [J.x, 2.4, J.z], [0, 0, -.05]], alto: [[4.6, 6.6, 4.6], [0, 1.6, -2], [-.12, -.04, -.04]], sala: [[-6.5, 4.6, 1.2], [3, 1.6, 11], [.1, .02, .05]],
};

export default async function (jogo) {
  const est = jogo.estado, t = est.tributo, d = distrito(t.distrito), ui = jogo.ui, au = jogo.audio, r = sorteador(`${est.semente}-palco`), soltarClipes = registrarClipes(), P = (x) => preencher(x, est);
  const cena = new THREE.Scene(), mundo = new Mundo(); mundo.alturaEm = (x, z) => ALTURA_PALCO + (Math.hypot(x - J.x, z - J.z) < 1.02 ? .3 : 0);
  const teatro = criarTeatro(cena), traje = configDoPalco(est);
  const eu = new Ator(traje, { mundo, cena, ...LUGAR.coxia, rot: -2 }), ben = new Ator(BENVINDA, { mundo, cena, ...H, rot: .5 }), enf = enfeitarBenvinda(ben), vida = ben.p.createFaceLife({ seed: 41 }), minha = eu.p.createFaceLife({ seed: 12 });
  const previa = est.entrevista || {}, v = Object.fromEntries(IDS_ASPECTOS.map((k) => [k, limitar(previa[k] || 0, 0, 1)])), registro = [...(previa.respostas || [])], cursor = { x: innerWidth / 2, y: innerHeight * .36 };
  // no toque o dedo empurra a mira (sem ficar em cima dela); com o mouse ela segue o cursor
  let dedo = null; const mover = (e) => { if (e.pointerType !== 'touch') { cursor.x = e.clientX; cursor.y = e.clientY; return; } if (e.type === 'pointermove' && dedo?.id === e.pointerId) { cursor.x = limitar(cursor.x + (e.clientX - dedo.x) * 1.3, 0, innerWidth); cursor.y = limitar(cursor.y + (e.clientY - dedo.y) * 1.3, 0, innerHeight); } if (e.type === 'pointerdown' || dedo?.id === e.pointerId) dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; }; for (const n of ['pointerdown', 'pointermove']) addEventListener(n, mover);
  let vivo = true, perf = null, elev = null, quadro = null, decisao = null, medidores = null, silencios = 0, trem = 0;
  Object.assign(teatro.nivel, v);

  // ---- som da sala ----
  const gargalhada = (f = .7) => { teatro.reagir({ riso: f }); for (let i = 0; i < 7; i++) { au.nota(r.entre(260, 620), .11, { f2: r.entre(200, 420), onda: 'triangle', vol: .035 * f, em: i * .07 + r() * .04 }); au.chiado(r.entre(700, 1500), .09, { q: 2, vol: .07 * f, em: i * .075 + r() * .03 }); } };
  const palmas = (f = .7) => { teatro.reagir({ palmas: f, paletas: f }); for (let i = 0; i < 34; i++) au.chiado(r.entre(1100, 2600), .035, { q: 1.4, vol: .09 * f, em: r() ** 1.3 * 2.4 }); au.tocar('multidao', { vol: .35 * f }); };
  const espanto = (f = .7) => { teatro.reagir({ espanto: f }); au.chiado(700, .7, { f2: 1700, q: 1.2, vol: .2 * f, ataque: .22 }); };
  const vaia = () => { teatro.reagir({ espanto: 1 }); au.nota(150, 1.4, { f2: 105, onda: 'sawtooth', vol: .1, ataque: .25 }); au.chiado(320, 1.5, { f2: 200, vol: .22, ataque: .3 }); };
  const martelada = (vol = 1) => { au.tocar('martelo', { vol, tom: .45 }); au.nota(120, .25, { f2: 55, vol: .5 * vol }); trem = .07 * vol; };

  // ---- câmera e fluxo ----
  const plano = (n) => { const [p, a, dv] = PLANOS[n]; quadro = { p: new THREE.Vector3(...p), a: new THREE.Vector3(...a), d: new THREE.Vector3(...dv), t: 0 }; };
  const seguir = async (promessa) => { const x = await promessa; if (!vivo) throw SAIU; return x; };
  const fala = async (linhas, { pl = 'benvinda', gesto = null, cara = 'neutral' } = {}) => {
    for (const l of [linhas].flat()) { const x = P(l); if (pl) plano(pl); vida.setExpression(cara); vida.say(x); if (gesto) { ben.tocar(gesto); gesto = null; } await seguir(ui.dialogo(B, x)); vida.stopTalking(); }
  };
  const mostrarMedidores = () => {
    medidores ??= ui.el('div', { id: 'ent-publico', html: IDS_ASPECTOS.map((k) => `<div>${ASPECTOS[k].nome}<span class="barra"><i data-k="${k}" style="background:${ASPECTOS[k].cor}"></i></span></div>`).join('') });
    for (const k of IDS_ASPECTOS) medidores.querySelector(`[data-k=${k}]`).style.width = v[k] * 100 + '%'; Object.assign(teatro.nivel, v);
  };

  /** Pergunta no telão e quatro respostas contra o relógio do leilão. Devolve a resposta ou null (silêncio). */
  function decidir(q, tempo) {
    const el = ui.el('div', { id: 'ent-pergunta', class: 'interativo', html: '<p class="enunciado" aria-live="polite"></p><div class="opcoes"></div><div class="lance"><div class="barra"><i style="width:100%"></i></div><span></span></div>' });
    const texto = P(q.texto), en = el.querySelector('.enunciado'), op = el.querySelector('.opcoes'), barra = el.querySelector('i'), lance = el.querySelector('.lance span'); let n = 0, resta = tempo, abertas = false, fase = 0, tiq = 0, ok;
    el.querySelector('.lance').style.visibility = 'hidden'; vida.say(texto); ben.tocar('EntIndica');
    const fechar = (x) => { if (!decisao) return; decisao = null; el.remove(); vida.stopTalking(); ok(x); };
    decisao = { atualizar(dt) {
      const pula = ['Space', 'Enter', 'KeyE'].some((k) => jogo.entrada.pressionou(k, true));
      if (!abertas) {
        n = pula ? texto.length : n + dt * 46; en.textContent = texto.slice(0, Math.floor(n)); if ((tiq += dt) > .08) { tiq = 0; au.tocar('voz', { tom: 1.35 }); }
        if (n >= texto.length) { abertas = true; tiq = 0; plano('jogador'); el.querySelector('.lance').style.visibility = ''; q.respostas.forEach((x, i) => { const b = document.createElement('button'); b.innerHTML = `<b>${i + 1}</b>${ui.escapar(P(x.texto))}`; b.style.animationDelay = i * .06 + 's'; b.onclick = () => { au.tocar('clique'); fechar(x); }; op.append(b); }); }
        return;
      }
      resta -= dt; barra.style.width = Math.max(0, resta / tempo) * 100 + '%'; const k = 1 - resta / tempo, f = k > .8 ? 2 : k > .5 ? 1 : 0;
      if (f !== fase) { fase = f; lance.textContent = f === 1 ? 'Responda logo!' : 'Últimos segundos!'; el.classList.toggle('fim', f === 2); martelada(.35); ben.tocar('EntMartelo'); }
      if ((tiq += dt) > (f === 2 ? .35 : .9)) { tiq = 0; au.tocar('tique', { vol: 1 + f }); }
      for (let i = 0; i < 4; i++) if (jogo.entrada.pressionou('Digit' + (i + 1), true) || jogo.entrada.pressionou('Numpad' + (i + 1), true)) { au.tocar('clique'); fechar(q.respostas[i]); return; }
      if (resta <= 0) fechar(null);
    } };
    return new Promise((f) => { ok = f; });
  }
  const somar = (ef, mult) => { const real = {}; for (const k of IDS_ASPECTOS) { const x = ef[k] * (ef[k] >= 0 ? mult : 1.8 - mult), a = v[k]; v[k] = limitar(a + x, 0, 1); real[k] = Math.round((v[k] - a) * 1000) / 1000; } return real; };

  async function silencio(q) {
    silencios++; teatro.bater(); ben.tocar('EntMartelo', { impacto: () => martelada(1) }); plano('alto'); teatro.escurecer(1); await seguir(jogo.esperar(1.2)); teatro.reagir({ espanto: .8 });
    const segunda = silencios > 1, ef = segunda ? { carisma: -.12, intimidacao: -.06, astucia: -.1 } : { carisma: -.1, intimidacao: .07, astucia: -.03 };
    const real = somar(ef, 1); registro.push({ id: q.id, tema: q.tema, pergunta: P(q.texto), resposta: segunda ? '(Benvinda respondeu por você)' : '(silêncio)', tom: 'silencio', mult: 1, efeito: real }); mostrarMedidores();
    await fala(segunda ? ['De novo sem resposta? Então eu respondo por você: "Não tenho nada a dizer."', 'Que pena. A plateia queria conhecer você, e assim fica difícil.'] : ['Acabou o tempo! E você não disse nada.', 'Tem gente achando que é nervoso, tem gente ficando com medo. Vamos em frente.'], { cara: 'bored' }); teatro.escurecer(0);
  }
  async function entregar(q, x, final) {
    eu.tocar(POSE[x.tom], { manter: x.tom !== 'calor' }); teatro.corDoFoco(COR_TOM[x.tom]); teatro.escurecer(x.tom === 'calor' ? .1 : .7);
    plano({ calor: 'sala', firmeza: 'lente', leitura: 'benvinda', ousadia: 'lente' }[x.tom]); if (x.tom === 'calor') quadro.d.multiplyScalar(.5);
    const cara = { calor: 'happy', firmeza: 'angry', leitura: 'sly', ousadia: 'crazed' }[x.tom]; minha.setExpression(cara); minha.say(P(x.texto)); ui.legenda(`Você: ${P(x.texto)}`); await seguir(jogo.esperar(1.9)); ui.legenda(null);
    if (!final) {   /* só a última resposta tem prova de entrega */
      registro.push({ id: q.id, tema: q.tema, pergunta: P(q.texto), resposta: P(x.texto), tom: x.tom, mult: 1, efeito: somar(x.efeito, 1) }); teatro.escurecer(0); plano('duplo'); if (x.tom === 'calor') gargalhada(.6); else espanto(.5); palmas(.4); mostrarMedidores(); eu.soltar(); minha.setExpression('neutral');
      await fala(x.reacao, { cara: { calor: 'laughing', firmeza: 'surprised', leitura: 'sly', ousadia: 'surprised' }[x.tom] }); teatro.corDoFoco(null); return;
    }
    perf = criarPerformance(x.tom, { jogo, r, cursor, preencher: P, gargalhada, vaia, riso: (f) => teatro.reagir({ palmas: f * .5, paletas: f }), tensao: (f) => { teatro.estado.espanto = Math.max(teatro.estado.espanto, f * .5); trem = Math.max(trem, f * .012); }, benvindaFala: (s) => vida.say(s) });
    const nota = await seguir(perf.fim); perf = null; const mult = Math.round((.5 + .8 * nota) * 100) / 100, real = somar(x.efeito, mult);
    registro.push({ id: q.id, tema: q.tema, pergunta: P(q.texto), resposta: P(x.texto), tom: x.tom, mult, efeito: real });
    const [, titulo, sub] = NOTAS.find(([m]) => mult >= m), forte = mult >= .95; teatro.escurecer(0); plano(forte ? 'plateia' : 'duplo');
    if (x.tom === 'calor') { gargalhada(.4 + nota * .6); palmas(.25 + nota * .7); } else if (x.tom === 'firmeza') { espanto(.4 + nota * .6); if (forte) palmas(.35); } else { if (forte) palmas(.7); else espanto(.6); } au.tocar(forte ? 'sucesso' : 'erro', { vol: .6 });
    const el = ui.el('div', { id: 'ent-nota', class: forte ? '' : 'fraca', html: `<h1>${titulo} ×${mult.toFixed(2).replace('.', ',')}</h1><p>${sub}</p>` }); mostrarMedidores(); await seguir(jogo.esperar(2.1)); el.remove(); eu.soltar(); minha.setExpression('neutral');
    await fala(x.reacao, { cara: { calor: 'laughing', firmeza: 'surprised', leitura: 'sly', ousadia: 'surprised' }[x.tom] }); teatro.corDoFoco(null);
  }
  async function resumo() {
    const dom = IDS_ASPECTOS.reduce((a, b) => (v[b] > v[a] ? b : a)), A = ASPECTOS[dom]; est.entrevista = { ...previa, ...Object.fromEntries(IDS_ASPECTOS.map((k) => [k, Math.round(v[k] * 1000) / 1000])), respostas: registro, dominante: dom }; medidores?.remove(); plano('geral');
    const pct = (x) => Math.round(x * 100), p = ui.painel(`<h3>Como Meridara vê você</h3><h1 style="color:${dom === 'carisma' ? '#a8650f' : A.cor}">${A.titulo}</h1><div style="margin-top:14px">${IDS_ASPECTOS.map((k) => `<div class="linha">${ASPECTOS[k].nome}<div class="barra"><i style="width:${pct(v[k])}%;background:${ASPECTOS[k].cor}"></i></div>${pct(v[k])}</div>`).join('')}</div>
      <div class="efeito" style="border-color:${A.cor}"><b>Na arena:</b> ${A.efeito}</div><p style="margin:0 0 10px">${IDS_ASPECTOS.filter((k) => k !== dom).map((k) => `<b>${ASPECTOS[k].nome}:</b> ${ASPECTOS[k].efeito}`).join('<br>')}</p>
      <ol>${registro.slice(-3).map((x) => `<li>${ui.escapar(x.resposta)}${x.tom === 'silencio' ? ' <small>silêncio</small>' : ''}</li>`).join('')}</ol><button class="botao brasa">Descer para a arena</button>`);
    p.el.id = 'ent-resumo'; const bt = p.el.querySelector('button'); bt.focus(); await seguir(new Promise((ok) => { bt.onclick = ok; })); p.fechar(); return dom;
  }
  async function descida(dom) {
    await seguir(ui.cortina(true)); const par = est.elenco.find((x) => x.distrito === t.distrito && !x.ehJogador), laco = est.lacos?.parceiro ?? 0; elev = criarElevador(jogo, traje, par); quadro = null; au.musica('noite'); await seguir(ui.cortina(false));
    ui.legenda('Mais tarde, na mesma noite, o elevador leva você para baixo, onde fica a entrada da arena.'); await seguir(ui.esperarToque(3.6)); ui.legenda(null); if (elev.ele) elev.ele.olharPara(elev.eu.pos);
    const linha = { carisma: 'Eles gostaram de você. Tomara que mandem comida pra gente lá na arena.', intimidacao: 'Até eu fiquei com medo de você, e olha que eu te conheço. Faz igual amanhã.', astucia: 'Você percebeu tudo que ela tentou fazer. Fica de olho assim amanhã também.' }[dom];
    if (par) await seguir(ui.dialogo(par.nome, [linha, laco > .45 ? 'Amanhã, quando começar, me procura. Eu também vou procurar você.' : 'Amanhã eu não sei se a gente vai estar do mesmo lado. Boa noite.'])); else await seguir(jogo.esperar(1));
    ui.legenda(`Bilhete de ${d.mentor.nome}, deixado no seu bolso: "Come bem e dorme. E cuidado: o céu da arena é falso."`); await seguir(ui.esperarToque(4.5)); ui.legenda(null); jogo.irPara('arena');
  }
  async function roteiro() {
    au.musica('capital'); ui.faixas(true); plano('geral'); await seguir(ui.capitulo('Capítulo 3', 'A Casa dos Lances', 'Três perguntas ao vivo na TV. Suas respostas decidem o que o público vai achar de você.')); palmas(.6); await seguir(jogo.esperar(.9));
    await fala('Boa noite, Auréola! Que plateia linda! Vieram conhecer os tributos deste ano?', { pl: 'geral', gesto: 'EntAbre', cara: 'happy' });
    await fala('Eu sou Benvinda Arremate, e hoje vocês escolhem quem vão ajudar na arena. Podem separar o dinheiro!', { gesto: 'EntAbre' });
    plano('duplo'); eu.irAte(J.x + 1.4, J.z - .3, 1.9).then((k) => k && eu.irAte(J.x, J.z, 1.4)).then(() => { eu.olharPara({ x: .6, z: 5 }); }); palmas(.8);
    await fala('E agora, direto de {distrito}, recebam com muitas palmas: {nome}!', { pl: 'duplo', gesto: 'EntIndica', cara: 'happy' });
    for (let i = 0; i < 400 && eu.destino; i++) await seguir(jogo.esperar(.05)); await seguir(jogo.esperar(.1)); eu.olharPara({ x: .6, z: 5 }); eu.tocar('EntAceno'); plano('jogador'); mostrarMedidores();
    await fala('É simples: eu faço três perguntas e você tem poucos segundos para responder cada uma. Não me deixe sem resposta, hein?', { cara: 'sly' });
    const qs = sortearPerguntas(est.semente, est, 3), PONTES = ['Vamos à primeira pergunta.', 'Segunda pergunta. Já passou o nervosismo?', 'Agora a última. É dela que o público vai se lembrar.'];
    for (let i = 0; i < qs.length; i++) { await fala(PONTES[i]); window.__ent.pergunta = qs[i]; const x = await seguir(decidir(qs[i], TEMPO[i])); if (x) await entregar(qs[i], x, i === qs.length - 1); else await silencio(qs[i]); }
    plano('duplo'); teatro.bater(); ben.tocar('EntMartelo', { impacto: () => { martelada(1); palmas(1); } }); await fala('Acabou o nosso tempo! Palmas para {nome}, de {distrito}! Boa sorte amanhã, meu bem.', { pl: 'duplo', cara: 'happy' });
    await descida(await resumo());
  }
  window.__ent = { v, teatro, ben, eu, plano, get perf() { return perf; }, dica: () => perf?.gabarito(), pergunta: null, cursor, registro };
  plano('geral'); const alvo = new THREE.Vector3();
  return {
    get cena() { return elev ? elev.cena : cena; },
    iniciar() { roteiro().catch((e) => { if (e !== SAIU) console.error(e); }); },
    atualizar(dt) {
      if (elev) { elev.atualizar(dt); return; }
      teatro.atualizar(dt); eu.atualizar(dt); ben.atualizar(dt); vida.update(dt); minha.update(dt); decisao?.atualizar(dt); perf?.atualizar(dt);
      if (quadro) { quadro.t += dt; const c = jogo.camera, k = 6 * (1 - Math.exp(-quadro.t / 6)); trem *= Math.exp(-5 * dt); c.position.copy(quadro.p).addScaledVector(quadro.d, k); c.position.y += Math.sin(jogo.tempo * .9) * .012 + (r() - .5) * trem; c.position.x += (r() - .5) * trem; c.lookAt(alvo.copy(quadro.a)); }
    },
    sair() { vivo = false; for (const n of ['pointerdown', 'pointermove']) removeEventListener(n, mover); soltarClipes(); vida.dispose(); minha.dispose(); enf.sair(); eu.dispose(); ben.dispose(); teatro.sair(); elev?.sair(); },
  };
}
