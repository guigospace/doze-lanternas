// tributo.js — aparência e nome, com prévia 3D girável diante do ofício do distrito.
import * as THREE from 'three';
import { OPTIONS, PALETTES, DEFAULT_CONFIG, normalize, buildFace, portrait } from 'guigo-voxel-character-creator';
import { Voxels, mesh, mix, hash, noise } from 'guigo-voxel-engine';
import { iluminar } from '../../core/luz.js';
import { Ator } from '../../core/ator.js';
import { create } from '../../core/objetos.js';
import { distrito } from '../../dados/distritos.js';
import { amortecer, escaparHTML as h, limitar } from '../../core/util.js';
import { APELIDOS, cabeloDeGente, CAMPOS_ROUPA, VITRINE } from '../../dados/guardaroupa.js';
import { fotoDaPeca } from './vitrine.js';
import { lanterna, miniatura } from './miniaturas.js';
// Só o que serve a gente: nada de presas, olhos de gato etc.
const so = (lista, ids) => ids.map((i) => lista.find((o) => o[0] === i)).filter(Boolean);
const comNome = (l) => l.map(([i, n]) => [i, APELIDOS[i] || n]), daRoupa = new Set(CAMPOS_ROUPA);
const ROTULOS = { 'dots': 'Pontos', 'band': 'Faixa', 'tribal': 'Riscas', 'stripes': 'Lágrimas' };
const LISTAS = {
  hair: comNome([...OPTIONS.hair.slice(12), ...OPTIONS.hair.slice(0, 12)]),   /* os cortes novos primeiro; os 12 clássicos depois */
  top: so(comNome(OPTIONS.tops), VITRINE.top), bottom: so(comNome(OPTIONS.bottoms), VITRINE.bottom), shoes: so(comNome(OPTIONS.shoes), VITRINE.shoes), gloves: so(comNome(OPTIONS.gloves), VITRINE.gloves), headwear: so(comNome(OPTIONS.headwear), VITRINE.headwear), accessories: so([['none', 'Nenhum'], ...comNome(OPTIONS.accessories)], VITRINE.accessories),
  eyes: so(OPTIONS.eyes, ['neutral', 'simple', 'almond', 'anime', 'round', 'serene', 'wide', 'dot']), brows: OPTIONS.brows, mouth: so(OPTIONS.mouths, ['small', 'smile', 'line', 'open', 'sad', 'teeth']),
  scar: [['none', 'Nenhuma'], ['eye', 'No olho'], ['cheek', 'Na bochecha'], ['chin', 'No queixo']], facePaint: [['none', 'Nenhuma'], ...Object.entries(ROTULOS)], glasses: OPTIONS.glasses, earrings: OPTIONS.earrings,
  height: OPTIONS.heights.map(([i], k) => [i, ['Baixo', 'Médio', 'Alto'][k]]), width: OPTIONS.widths.map(([i], k) => [i, ['Magro', 'Médio', 'Forte'][k]]),
};
const PELES = ['F3E6DC', 'F6D2BC', 'EDB998', 'DDA077', 'C98E6B', 'A9714B', '8D5A3E', '6E452F', '5A3A2A', '3F2A20'];
const CORES = { skin: PELES, hairColor: PALETTES.hair, eyeColor: PALETTES.eyes, paintColor: ['B53A2E', 'F0A63A', 'F4E4C4', '2B2B33', '2E8C9A', '6A4C9A', '3D8F7C'], glassesColor: ['2B2B33', '8B5A2B', 'C9A227', 'B9C1CA', 'A8282C'], earringsColor: ['C9A227', 'B9C1CA', 'D8432B', '4FB3BF', '2B2B33'] };
const NOMES_COR = { F3E6DC: 'porcelana', F6D2BC: 'clara', EDB998: 'pêssego', DDA077: 'dourada', C98E6B: 'mel', A9714B: 'canela', '8D5A3E': 'castanha', '6E452F': 'cacau', '5A3A2A': 'café', '3F2A20': 'ébano', B5482A: 'ruivo', '2B1E1A': 'preto', '5A3A22': 'castanho', C9A15A: 'louro-escuro', EEE0B8: 'louro', E8E8EE: 'branco', '3B3B4A': 'grafite', D84A8A: 'rosa', '4A7BD8': 'azul', '5FBF7A': 'verde', '8E44AD': 'violeta', D63A2F: 'vermelho', '4E8F4F': 'verde', '3F6FB5': 'azul', '7A5230': 'castanho', B58A2A: 'âmbar', C0392B: 'vermelho', '2BB5B0': 'turquesa', '333333': 'preto', B53A2E: 'vermelhão', F0A63A: 'âmbar', F4E4C4: 'papel', '2B2B33': 'preto', '2E8C9A': 'azul-mar', '6A4C9A': 'roxo', '3D8F7C': 'musgo', '8B5A2B': 'couro', C9A227: 'ouro', B9C1CA: 'prata', A8282C: 'vinho', D8432B: 'vermelhão', '4FB3BF': 'turquesa' };
const NOMES_TECIDO = { '3F7D3A': 'verde', '2F4F8F': 'azul-escuro', '6B4423': 'marrom', E8E2D0: 'cru', '7A3E8E': 'roxo', '1F6F6A': 'petróleo', '4A3B33': 'terra', D8742C: 'laranja', '2B3040': 'chumbo' }, daRoupaCor = (c, d) => d.cores.includes(c) ? `cor de ${d.nome}` : NOMES_TECIDO[c];
const ABAS = [['corpo', 'Corpo'], ['cabelo', 'Cabelo'], ['roupa', 'Roupa'], ['olhos', 'Olhos'], ['rosto', 'Rosto'], ['adornos', 'Adornos']];
const de = (l) => l[Math.floor(Math.random() * l.length)], chance = (p) => Math.random() < p;
export function rostoAleatorio() {
  const natural = CORES.hairColor.slice(0, 7), seios = chance(.5);
  return { height: de(['short', 'medium', 'medium', 'tall']), width: de(['narrow', 'medium', 'medium', 'wide']), breasts: seios, bust: 'small', skin: de(PELES), hair: cabeloDeGente({ de, chance }, seios), hairColor: chance(.85) ? de(natural) : de(CORES.hairColor), eyes: de(LISTAS.eyes)[0], eyeColor: de(CORES.eyeColor.filter((c) => c !== 'C0392B')), brows: de(LISTAS.brows.slice(0, 5))[0], mouth: de(['small', 'smile', 'line', 'small', 'sad']), expression: 'neutral', blush: chance(.3),
    freckles: chance(.25), scar: chance(.25) ? de(LISTAS.scar.slice(1))[0] : 'none', facePaint: chance(.25) ? de(LISTAS.facePaint.slice(1))[0] : 'none', paintColor: de(CORES.paintColor), glasses: chance(.18) ? de(LISTAS.glasses.slice(1))[0] : 'none', glassesColor: de(CORES.glassesColor), earrings: chance(.3) ? de(LISTAS.earrings.slice(1))[0] : 'none', earringsColor: de(CORES.earringsColor) };
}
const TECIDOS = [...PALETTES.clothes, 'D8742C', 'F4E4C4', '2B3040'];
/** Outra roupa, com as cores do distrito misturadas às dos tecidos. */
function roupaAleatoria(d, curvas) {
  const cor = () => de(chance(.65) ? d.cores : TECIDOS), saias = /skirt|sarong/i, baixo = VITRINE.bottom.filter((b) => curvas || !saias.test(b));
  return { top: de(VITRINE.top), topColor1: cor(), topColor2: cor(), bottom: de(baixo), bottomColor1: cor(), bottomColor2: cor(), shoes: de(VITRINE.shoes), shoeColor: de(['5A3A22', '8B5A2B', '2B2B33']), gloves: chance(.6) ? 'none' : de(VITRINE.gloves), headwear: chance(.6) ? 'none' : de(VITRINE.headwear), headwearColor1: cor(), headwearColor2: cor(), accessories: chance(.5) ? [] : [de(VITRINE.accessories.slice(1))], accessoryColor: cor() };
}
// Cenário por bioma: [chão A, chão B, céu, sol, intensidade, morros, objetos]
const LUGAR = {
  deserto: ['E0B070', 'C98A42', 0xf0c890, 0xffe0a8, 2.9, 'C98A42', ['pedra', 'barril']], porto: ['8A7A6A', '6A6058', 0xb0a8a4, 0xffd0a0, 2.3, '5A6672', ['caixote', 'barril']], montanha: ['7A8A72', '9AA6B8', 0xa8bcd8, 0xfff0dc, 2.7, '6E7F9E', ['pedra', 'cerca']], ilhas: ['F2DFB0', 'E0C48A', 0x8fd4dc, 0xfff4d8, 2.9, '2E8C9A', ['pedra', 'barril']], cidade: ['C2AE84', 'A8946A', 0xc4b4cc, 0xffe4b8, 2.5, '5B4A78', ['caixote', 'barril']], pantano: ['55653A', '43552F', 0x92a08a, 0xe4ecc0, 1.9, '46583A', ['tufoGrama', 'barril']],
  jardim: ['7FA65A', '6B9A4A', 0xc8dcd0, 0xfff0d0, 2.6, '7FA65A', ['arvore', 'tufoGrama']], cidadealta: ['B58A62', '9A7050', 0xe0b8a8, 0xffdcc0, 2.6, 'B8405E', ['caixote', 'cerca']], terracos: ['A89A44', '7F9E42', 0xf0dca0, 0xffe8b0, 2.8, 'C79A34', ['cerca', 'tufoGrama']], estepe: ['B5AE5E', '9AA24E', 0xc8d4c0, 0xfff0c8, 2.7, '9AA24E', ['cerca', 'pedra']], gelo: ['F2F7FA', 'D4E6F0', 0xb4d0e4, 0xeaf4ff, 2.3, 'A8C8DE', ['caixote', 'pedra']], caverna: ['4A3F6C', '3A3158', 0x241e40, 0xb8a8f0, 1.5, '2E2748', ['pedra', 'pedra']],
};
export function criarTributo(jogo, ficha, { aoVoltar, aoConfirmar }) {
  const d = distrito(ficha.distritoId), [ca, cb, ceu, sol, forca, morro, objetos] = LUGAR[d.bioma], cena = new THREE.Scene(), proprias = [];
  const luz = iluminar(cena, { cor: sol, intensidade: forca, ambiente: d.bioma === 'caverna' ? 2.1 : 2.6, direcao: [3, 6, 9], area: 9, fundo: ceu, neblina: [12, 38] }); luz.sol.shadow.normalBias = .012;
  const frente = new THREE.PointLight(0xffe6c8, 9, 7, 1.4); frente.position.set(-1.1, 1.9, 2.6); cena.add(frente);   // rosto sempre legível
  const chao = new Voxels(); for (let x = -80; x < 80; x++) for (let z = -90; z < 50; z++) { const r = Math.hypot(x, z), y = r < 22 ? 0 : Math.round(noise(x, 0, z, 14, d.id) * Math.min(5, (r - 22) / 6)); chao.box(x, r < 22 ? -1 : Math.max(-1, y - 2), z, x + 1, y + 1, z + 1, mix(ca, cb, noise(x, 0, z, 5, d.id + 3) * .8 + hash(x, z, 2) * .2)); }
  const mor = new Voxels(); for (let x = -70; x < 70; x++) { const a = noise(x, 0, 1, 13, d.id) * 9 + 2; mor.box(x, 0, 0, x + 1, a, 2, morro); mor.box(x, 0, 5, x + 1, a * .55 + noise(x, 0, 9, 7, d.id) * 5, 7, mix(morro, ca, .4)); }
  const por = (v, size, x, y, z, s = true) => { const m = mesh(v, { size, origin: 'none' }); m.position.set(x, y, z); m.castShadow = s; cena.add(m); proprias.push(m); return m; };
  por(chao, .1, 0, -.1, 0, false); por(mor, .4, 0, -1, -17, false);
  const est = new Voxels(); est.cylinder(0, 0, 0, 3, 17, (x, y, z) => (Math.hypot(x, z) > 15.4 ? d.cores[0] : (x + 40) % 6 === 0 ? '6B4423' : mix('A8743E', 'C08A4E', hash(Math.floor(x / 6), 0, 1)))); por(est, .05, 0, 0, 0);
  const mini = miniatura(d.id); mini.scale.setScalar(2.4); mini.position.set(-.3, .1, -8); cena.add(mini);
  objetos.forEach((n, i) => { const m = create(n, { semente: d.id + i }); m.position.set(i ? 1.9 : -2, 0, i ? -1.1 : -1.5); if (n === 'arvore') m.position.set(-3.4, 0, -3.4); if (n === 'cerca') m.position.x = i ? 2.2 : -2.4; m.rotation.y = i ? -.5 : .4; cena.add(m); proprias.push(m); });
  const lamp = lanterna(.03); lamp.position.set(.82, .15, .3); cena.add(lamp); lamp.userData.chama(.12, 2);
  const base = () => ({ ...DEFAULT_CONFIG, ...ficha.rosto, name: ficha.nome || 'Tributo', ...ficha.roupa, rightWeapon: null, leftWeapon: null });
  /** Valor atual de um campo da ficha (rosto ou roupa); os acessórios são uma lista de um só. */
  const val = (c) => c === 'accessories' ? ficha.roupa.accessories?.[0] || 'none' : (daRoupa.has(c) ? ficha.roupa : ficha.rosto)[c] || 'none', lista = (c, v) => c === 'accessories' ? (v === 'none' ? [] : [v]) : v;
  const coresDe = (c) => CORES[c] || [...new Set([...d.cores, ...TECIDOS])];
  const ator = new Ator(base(), { cena }); ator.pos.y = .15;
  let ui = null, aba = 'corpo', giro = -.35, giroAlvo = -.35, zoom = 0, zoomAlvo = 0, arrasto = null, ouvintes = [], t = 0, fila = [], segura = false, chama = 0, pronto = false, sorriso = 0, dx = 0, dy = 0;
  const foto = new Map(), ouvir = (a, ev, f, o) => { a.addEventListener(ev, f, o); ouvintes.push(() => a.removeEventListener(ev, f, o)); };
  function aplicar(valores) {   // troca as peças no mesmo corpo; o Idle em curso continua
    for (const [c, v] of Object.entries(valores)) (daRoupa.has(c) ? ficha.roupa : ficha.rosto)[c] = v; const r = ator.p.updateConfig({ ...valores }, { mixer: ator.mixer });
    if (r?.actions?.get?.(ator.atual)) ator.atual = r.actions.get(ator.atual);
    ator.altura = ator.p.heightMeters; ator.grupo.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  }
  // ---- amostras: o rosto é desenhado direto dos pixels; cabelo, óculos e brincos são retratos 3D, um por quadro ----
  const srgb = (c) => `rgb(${c.map((v) => Math.round(255 * Math.pow(limitar(v, 0, 1), 1 / 2.2))).join(',')})`;
  function pintarRosto(cv, valores, [x0, y0, w, a]) {
    const cfg = normalize({ ...base(), headwear: 'none', ...valores }, []), px = buildFace(cfg), g = cv.getContext('2d'); cv.width = w; cv.height = a; g.fillStyle = '#' + cfg.skin; g.fillRect(0, 0, w, a);
    for (const [k, c] of px) { const [x, y] = k.split(',').map(Number); g.fillStyle = Array.isArray(c) ? srgb(c) : '#' + c; g.fillRect(x - x0, a - 1 - (y - y0), 1, 1); }
  }
  const usarFoto = (cv, f) => { cv.width = f.width; cv.height = f.height; cv.getContext('2d').drawImage(f, 0, 0); };
  function pedirPeca(cv, campo, valor) {   // as outras peças entram na foto, então a chave leva a roupa toda
    const r = ficha.roupa, c = ficha.rosto, cor = { top: ['topColor1', 'topColor2'], bottom: ['bottomColor1', 'bottomColor2', 'top', 'topColor1', 'shoes'], shoes: ['shoeColor', 'bottom', 'bottomColor1'], gloves: ['gloveColor', 'top', 'topColor1'], headwear: ['headwearColor1', 'headwearColor2'], accessories: ['accessoryColor', 'top', 'topColor1'] }[campo];
    const k = [campo, valor, c.skin, c.breasts, ...(campo === 'headwear' || campo === 'accessories' ? [c.hair, c.hairColor] : []), ...cor.map((x) => r[x])].join('|'); if (foto.has(k)) return usarFoto(cv, foto.get(k));
    fila.push(() => { if (!cv.isConnected) return false; const f = fotoDaPeca(jogo.render, { ...base(), ...(campo === 'headwear' ? {} : { headwear: 'none' }), ...(campo === 'accessories' ? {} : { accessories: [] }), [campo]: lista(campo, valor) }, campo, valor); foto.set(k, f); usarFoto(cv, f); return true; });
  }
  function pedirRetrato(cv, campo, valor) {
    const c = ficha.rosto, k = [campo, valor, c.skin, campo === 'hair' ? c.hairColor : [c.hair, c.hairColor, c.eyes, c.eyeColor, c[campo + 'Color']]].join('|');
    const usar = (f) => usarFoto(cv, f);
    if (foto.has(k)) return usar(foto.get(k));
    fila.push(() => { if (!cv.isConnected) return false; const f = portrait({ ...base(), headwear: 'none', accessories: [], ...(campo === 'hair' ? { glasses: 'none', earrings: 'none' } : {}), [campo]: valor }, { renderer: jogo.render, size: 72, yaw: campo === 'glasses' ? 0 : campo === 'hair' ? 25 : 50 }); foto.set(k, f); usar(f); return true; });
  }
  const RECORTE = { eyes: [-8, 4, 16, 8], brows: [-8, 5, 16, 8], mouth: [-5, 0, 10, 6], scar: [-8, 0, 16, 14], facePaint: [-8, 0, 16, 14] };
  function amostras() { fila = []; for (const cv of ui.querySelectorAll('canvas[data-c]')) { const { c, v } = cv.dataset; if (RECORTE[c]) pintarRosto(cv, { [c]: v }, RECORTE[c]); else if (daRoupa.has(c)) pedirPeca(cv, c, v); else pedirRetrato(cv, c, v); } }
  const nomeCor = (c) => daRoupaCor(c, d) || NOMES_COR[c];
  const cores = (campo, rot) => `<fieldset class="cr-cores"><legend>${rot}</legend>${coresDe(campo).map((c) => `<button data-c="${campo}" data-v="${c}" style="--c:#${c}" aria-pressed="${val(campo) === c}" aria-label="${rot}: ${nomeCor(c)}" title="${nomeCor(c)}"></button>`).join('')}</fieldset>`;
  const grade = (campo, rot, tipo = 'foto') => `<fieldset class="cr-grade ${tipo} g-${campo}"><legend>${rot}</legend>${LISTAS[campo].map(([v, n]) => `<button data-c="${campo}" data-v="${v}" aria-pressed="${val(campo) === v}">${tipo === 'foto' ? `<canvas data-c="${campo}" data-v="${v}" aria-hidden="true"></canvas>` : `<i class="cr-vulto ${campo}-${v}" aria-hidden="true"></i>`}<span>${h(n)}</span></button>`).join('')}</fieldset>`;
  const chave = (campo, rot) => `<button class="cr-chave" data-chave="${campo}" aria-pressed="${!!ficha.rosto[campo]}"><i></i>${rot}</button>`;
  const PAGINAS = {
    corpo: () => cores('skin', 'Pele') + grade('height', 'Altura', 'vulto') + grade('width', 'Porte', 'vulto') + `<fieldset class="cr-linha"><legend>Silhueta</legend>${chave('breasts', 'Curvas')}</fieldset>`,
    cabelo: () => cores('hairColor', 'Cor') + grade('hair', 'Corte'), olhos: () => cores('eyeColor', 'Íris') + grade('eyes', 'Olhos') + grade('brows', 'Sobrancelhas'),
    rosto: () => grade('mouth', 'Boca') + grade('scar', 'Cicatriz') + `<fieldset class="cr-linha"><legend>Pele</legend>${chave('freckles', 'Sardas')}${chave('blush', 'Rubor')}</fieldset>`,
    roupa: () => grade('top', 'Parte de cima') + cores('topColor1', 'Tecido de cima') + cores('topColor2', 'Detalhe de cima') + grade('bottom', 'Parte de baixo') + cores('bottomColor1', 'Tecido de baixo') + cores('bottomColor2', 'Detalhe de baixo') + grade('shoes', 'Calçado') + cores('shoeColor', 'Couro') + grade('gloves', 'Mãos') + grade('headwear', 'Cabeça') + cores('headwearColor1', 'Cor do chapéu') + grade('accessories', 'Acessório') + '<p class="cr-aviso">Na arena, todos usam o uniforme. Esta roupa aparece no distrito, no trem e na capital.</p>',
    adornos: () => grade('facePaint', 'Pintura') + cores('paintColor', 'Tinta') + grade('glasses', 'Óculos') + cores('glassesColor', 'Armação') + grade('earrings', 'Brincos') + cores('earringsColor', 'Metal'),
  };
  function abrirAba(a) {
    aba = a; zoomAlvo = a === 'corpo' || a === 'roupa' ? 0 : 1; ui.querySelector('[data-a=sortear]').textContent = a === 'roupa' ? 'Outra roupa' : 'Outro rosto'; for (const b of ui.querySelectorAll('[data-aba]')) { const s = b.dataset.aba === a; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; }
    const pg = ui.querySelector('.cr-pagina'); pg.innerHTML = PAGINAS[a](); pg.scrollTop = 0; amostras();
  }
  const sincronizar = () => { for (const b of ui.querySelectorAll('.cr-pagina [data-v]')) if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', val(b.dataset.c) === b.dataset.v); for (const b of ui.querySelectorAll('[data-chave]')) b.setAttribute('aria-pressed', !!ficha.rosto[b.dataset.chave]); amostras(); };
  function nomear(n, sugerido = false) { ficha.nome = n; ficha.sugerido = sugerido; const i = ui.querySelector('input'); if (i.value !== n) i.value = n; const vale = !!n.trim(); ui.querySelector('[data-a=acender]').disabled = !vale; ui.querySelector('.cr-erro').hidden = vale; for (const b of ui.querySelectorAll('[data-nome]')) b.setAttribute('aria-pressed', b.dataset.nome === n); }
  function sortear() { aplicar(aba === 'roupa' ? roupaAleatoria(d, ficha.rosto.breasts) : rostoAleatorio()); if (aba !== 'roupa' && ficha.sugerido) nomear(de(d.nomes.filter((n) => n !== ficha.nome)), true); sincronizar(); jogo.audio.tocar('coletar'); giroAlvo += Math.PI * 2; }
  function terminar() { pronto = true; ficha.nome = ficha.nome.trim(); jogo.audio.tocar('sino'); jogo.audio.tocar('fogo'); ui.classList.add('pronto'); ator.p.setExpression('happy'); zoomAlvo = .35; giroAlvo = Math.round(giro / (Math.PI * 2)) * Math.PI * 2; jogo.esperar(1.5).then(aoConfirmar); }
  return {
    cena, ator,
    entrar() {
      jogo.camera.fov = 30; jogo.camera.near = .1;
      ui = jogo.ui.el('div', { class: 'cr-tributo', style: `--cor:#${d.cores[0]};--cor2:#${d.cores[1]}`, html: `
        <button class="botao escuro cr-volta" data-a="voltar">Voltar ao mapa</button>
        <div class="cr-ferramentas"><p data-gp='<span class="tecla">R</span> gira o tributo'>Arraste para girar</p><button class="botao" data-a="sortear">Outro rosto</button><button class="botao" data-a="perto" aria-label="Alternar entre corpo inteiro e rosto">Perto / longe</button></div>
        <section class="cr-ficha cr-editor" aria-label="Criação do tributo"><header><span class="cr-selo">${d.id}</span><div><p class="cr-sobre">Tributo de ${h(d.nome)}</p><input maxlength="16" aria-label="Nome do tributo" placeholder="Nome" autocomplete="off" spellcheck="false"></div></header>
        <div class="cr-nomes" role="group" aria-label="Nomes comuns em ${h(d.nome)}">${d.nomes.map((n) => `<button data-nome="${h(n)}">${h(n)}</button>`).join('')}</div>
        <div class="cr-abas" role="tablist">${ABAS.map(([a, n]) => `<button role="tab" data-aba="${a}">${n}</button>`).join('')}</div><div class="cr-pagina" role="tabpanel"></div>
        <footer><p class="cr-erro" hidden>Escreva um nome para acender a lanterna.</p><button class="botao brasa cr-acender" data-a="acender"><i></i><span>Segure para acender a lanterna</span></button></footer></section>` });
      nomear(ficha.nome && !ficha.sugerido ? ficha.nome : de(d.nomes), !ficha.nome || ficha.sugerido); abrirAba(aba);
      ouvir(ui.querySelector('input'), 'input', (e) => nomear(e.target.value));
      ouvir(ui, 'click', (e) => {
        const b = e.target.closest('button'); if (!b || pronto) return; const { a, c, v, chave: k, nome, aba: ab } = b.dataset;
        if (ab) { abrirAba(ab); jogo.audio.tocar('clique'); } else if (nome) { nomear(nome); jogo.audio.tocar('clique'); } else if (c) { aplicar({ [c]: lista(c, v) }); sincronizar(); jogo.audio.tocar('coletar', { vol: .7 }); if (['mouth', 'eyes'].includes(c)) sorriso = 0; }
        else if (k) { aplicar({ [k]: !ficha.rosto[k] }); sincronizar(); jogo.audio.tocar('clique'); } else if (a === 'voltar') { jogo.audio.tocar('clique'); aoVoltar(); } else if (a === 'sortear') { sortear(); ator.p.setExpression('happy'); sorriso = 1; } else if (a === 'perto') zoomAlvo = zoomAlvo > .5 ? 0 : 1;
      });
      const ac = ui.querySelector('.cr-acender'), solta = () => { segura = false; }, pega = () => { if (!ac.disabled && !pronto) { segura = true; jogo.audio.tocar('fogo'); } };
      ouvir(ac, 'pointerdown', (e) => { ac.setPointerCapture(e.pointerId); pega(); }); for (const ev of ['pointerup', 'pointercancel', 'blur']) ouvir(ac, ev, solta);
      const tela = jogo.entrada.tela; tela.style.cursor = 'grab';
      ouvir(tela, 'pointerdown', (e) => { arrasto = e.clientX; tela.setPointerCapture(e.pointerId); tela.style.cursor = 'grabbing'; document.activeElement?.blur?.(); }); ouvir(tela, 'pointermove', (e) => { if (arrasto === null) return; giroAlvo += (e.clientX - arrasto) * .011; arrasto = e.clientX; });
      for (const ev of ['pointerup', 'pointercancel']) ouvir(tela, ev, () => { arrasto = null; tela.style.cursor = 'grab'; }); ouvir(tela, 'wheel', (e) => { zoomAlvo = limitar(zoomAlvo - Math.sign(e.deltaY) * .2, 0, 1); }, { passive: true });
      ouvir(window, 'keydown', (e) => {
        if (e.target.matches?.('input')) { if (e.key === 'Enter') e.target.blur(); return; } const b = e.target.closest?.('button'); let usou = true;
        if (b === ac && (e.code === 'Space' || e.code === 'Enter')) { if (!e.repeat) pega(); }
        else if (b?.dataset.aba && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { const i = ABAS.findIndex((x) => x[0] === aba), n = ABAS[(i + (e.code === 'ArrowRight' ? 1 : ABAS.length - 1)) % ABAS.length][0]; abrirAba(n); ui.querySelector(`[data-aba=${n}]`).focus(); }
        else if (e.code === 'ArrowLeft') giroAlvo -= .5; else if (e.code === 'ArrowRight') giroAlvo += .5; else if (e.code === 'Space' && b) b.click(); else if (e.code === 'Escape' && !pronto) aoVoltar(); else usou = false;
        if (usou) { e.preventDefault(); e.stopPropagation(); }
      }, true);
      ouvir(window, 'keyup', solta); ouvir(window, 'blur', solta);
    },
    atualizar(dt) {
      t += dt; mini.userData.animar(t); giro = amortecer(giro, giroAlvo, 9, dt); zoom = amortecer(zoom, zoomAlvo, 6, dt); ator.rot = giro; ator.atualizar(dt);
      for (let i = 0; fila.length && i < 1;) if (fila.shift()()) i++;
      if (sorriso > 0 && (sorriso -= dt) <= 0 && !pronto) ator.p.setExpression('neutral');
      if (!pronto) { chama = limitar(chama + (segura ? dt / 1.2 : -dt * 1.6), 0, 1); const b = ui?.querySelector('.cr-acender i'); if (b) b.style.width = chama * 100 + '%'; if (chama >= 1) terminar(); }
      lamp.userData.chama(pronto ? 1 : .1 + chama * .9, pronto ? 7 : 1.5 + chama * 5); lamp.position.y = .15 + (pronto ? Math.min(1.1, (lamp.position.y - .15) + dt * .6) : 0); lamp.rotation.y = t * .3;
      const cm = jogo.camera, A = ator.altura || 1.6, est = innerWidth < 860 && innerHeight > 540, asp = innerWidth / innerHeight, largo = est ? 0 : Math.min(470, innerWidth * .46);
      const alt = est ? innerHeight * .42 : innerHeight, util = Math.min(1, (innerWidth - largo) / (alt * .62)), tg = Math.tan(cm.fov * Math.PI / 360), cheio = (A + .55) / (2 * tg) * (innerHeight / alt) / util, perto = .78 / (2 * tg) * (innerHeight / alt) / Math.min(1, util * 1.1);
      const D = cheio + (perto - cheio) * zoom, y = .15 + (A * .5) * (1 - zoom) + (A - .24) * zoom; cm.position.set(0, y + .1 + (1 - zoom) * .32, D); cm.lookAt(0, y, 0);
      dx = amortecer(dx, largo / 2, 12, dt || 1); dy = amortecer(dy, est ? innerHeight * .28 : 0, 12, dt || 1); cm.setViewOffset(innerWidth, innerHeight, dx, dy, innerWidth, innerHeight);
    },
    sair() { for (const f of ouvintes) f(); ouvintes = []; ui?.remove(); ui = null; fila = []; jogo.entrada.tela.style.cursor = ''; ator.dispose(); lamp.userData.livrar(); for (const m of proprias) m.geometry.dispose(); },
  };
}
