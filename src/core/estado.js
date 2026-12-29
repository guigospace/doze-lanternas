// estado.js — o que é salvo entre capítulos (objeto simples, vira JSON).
import { DEFAULT_CONFIG } from 'guigo-voxel-character-creator';
import { distrito } from '../dados/distritos.js';
import { habilidadesDoDistrito, treinar } from '../dados/habilidades.js';
import { gerarElenco, roupaDoDistrito } from '../dados/tributos.js';
import { sorteador } from './util.js';
export function estadoNovo() {
  return { versao: 1, semente: Math.floor(Math.random() * 1e9), capitulo: 'titulo', tributo: null, elenco: [],
    entrevista: { carisma: 0, intimidacao: 0, astucia: 0, respostas: [] },   // cada um 0..1
    treino: {}, dicas: [], aliancas: null, falas: {},   // aliancas: ver dados/aliancas.js
    lacos: { parceiro: 0, mentor: 0 },                // laços 0..1 (diálogos do trem/capital)
    estatisticas: { eliminacoes: 0, dias: 0, danoCausado: 0, presentes: 0 }, resultado: null };
}
/** Fecha a criação: define tributo, distrito, habilidades e os outros 23. */
export function definirTributo(estado, { nome, config, distritoId }) {
  const d = distrito(distritoId), roupa = roupaDoDistrito(d, sorteador(estado.semente), { ela: !!config.breasts });   // vale só o que a criação não escolheu
  estado.tributo = { id: 'jogador', nome, nomeCompleto: nome, distrito: distritoId, idade: 17, personalidade: 'jogador', nota: 0, vivo: true, ehJogador: true,
    habilidades: habilidadesDoDistrito(d), config: { ...DEFAULT_CONFIG, ...roupa, ...config, name: nome } };
  estado.elenco = gerarElenco(estado.semente, estado.tributo); return estado;
}
export const parceiro = (e) => e.elenco.find((t) => t.distrito === e.tributo.distrito && !t.ehJogador);
/** Gênero do tributo que aparece na tela: g(t, 'dele', 'dela'). */
export const genero = (t, masc, fem) => (t?.config?.breasts ? fem : masc);
/** Como terminou a relação com o parceiro de distrito: 'matou', 'aliado' ou 'neutro' (houveAlianca diz se foi traição). */
export function destinoDoParceiro(e) {
  const p = parceiro(e), m = (e.mortes || []).find((x) => x.id === p?.id), houveAlianca = !!e.aliancaParceiro;
  return { parceiro: p, morte: m || null, houveAlianca, tipo: m?.por?.ehJogador ? 'matou' : houveAlianca ? 'aliado' : 'neutro' };
}
/** O JSON salvo separa tributo e elenco[jogador]; religue ao carregar. */
export function religar(e) { const i = e.elenco.findIndex((t) => t.ehJogador); if (i >= 0) e.elenco[i] = e.tributo; return e; }
export function estadoDeTeste(d = 4, semente = 'teste') {
  const e = definirTributo({ ...estadoNovo(), semente }, { nome: 'Teste', distritoId: d, config: { hair: 'short', hairColor: '2B1E1A', skin: 'C98E6B' } });
  treinar(e.tributo.habilidades, 'laminas', 1); e.entrevista = { carisma: .5, intimidacao: .4, astucia: .4, respostas: [] }; e.lacos = { parceiro: .5, mentor: .5 }; return e;
}
