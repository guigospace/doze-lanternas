// rosto.js — personagem com níveis de detalhe que nunca perde o rosto.
// O motor troca a cabeça por um bloco só de pele nos níveis distantes, e os olhos "apareciam" ao chegar perto.
// Aqui a cabeça fica fora da redução: sem fonte de voxels, o motor a mantém inteira em todos os níveis.
import { createCharacter, sharedCharacterCache } from 'guigo-voxel-character-creator';
import { buildCharacterLOD } from 'guigo-voxel-rig/lod';
const semCabeca = (m) => { if (m && !m._rosto) { const por = m.set.bind(m); m._rosto = true; m.set = (g, f) => (f?.kind === 'head' ? m : por(g, f)); } return m; };
// Animações por silhueta: o motor só as divide entre corpos idênticos até no cabelo, e refazê-las custa uns 50 ms a cada troca de arma.
// Aqui valem altura, largura, busto, roupa e armas; cada conjunto fica guardado até esquecerClipes().
const base = sharedCharacterCache(), guardados = new Set(), CAMPOS = ['height', 'width', 'breasts', 'bust', 'race', 'age', 'top', 'bottom', 'shoes', 'rightWeapon', 'leftWeapon'];   // o motor tira o tipo da arma (…Archetype) da própria arma: não entra na chave
export const silhueta = (cfg) => 'jogo:' + CAMPOS.map((c) => cfg[c] || '-').join('/');
const partilhado = { ...base, geometries: base.geometries, acquireClips(raiz, m, cfg, criar) { const k = silhueta(cfg); if (!guardados.has(k)) { guardados.add(k); base.acquireClips(raiz, m, cfg, criar, k); } return base.acquireClips(raiz, m, cfg, criar, k); } };
export const temClipes = (cfg) => guardados.has(silhueta(cfg));
export function esquecerClipes() { for (const k of guardados) base.releaseClips(k); guardados.clear(); }
export function criarComRosto(cfg, opcoes) {
  opcoes = { ...opcoes, cache: partilhado };
  return buildCharacterLOD((o) => {
    const p = createCharacter(cfg, { ...o, sources: semCabeca(o.sources) }), troca = p.updateConfig;
    /* só a arma mudou: o corpo e os níveis distantes continuam valendo (refazer tudo custava uns 15 ms por troca) */ if (troca) p.trocarArma = (v, x = {}) => troca.call(p, v, x);
    if (troca) p.updateConfig = (v, x = {}) => troca.call(p, v, { ...x, ...(x.sources ? { sources: semCabeca(x.sources) } : {}) });
    return p;
  }, opcoes);
}
