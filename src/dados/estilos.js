// estilos.js — a personalidade de cada rival na arena: como prefere lutar e o que procura fazer. É preferência, não regra: sem escolha, qualquer um luta como dá.
// (A outra "personalidade", em tributos.js, é o temperamento: decide como a pessoa fala.)
import { limitar, sorteador } from '../core/util.js';
/** agressividade, cautela, lealdade 0..1; habs: o que quem é assim costuma treinar; frase completa "Fulano …"; dica: como enfrentar; ajuda: o que faz por você como aliado, se você o estudou. */
export const ESTILOS = {
  carismatico: { nome: 'Carismático', icone: '🤝', agressividade: .45, cautela: .45, lealdade: .95, habs: ['medicina', 'folego'], frase: 'junta gente e só ataca em bando', dica: 'Espere o grupo se separar. Sozinho, evita brigar.', ajuda: 'Convence rivais sozinhos a não atacar vocês.' },
  sobrevivente: { nome: 'Sobrevivente', icone: '🎒', agressividade: .25, cautela: .8, lealdade: .4, habs: ['forrageio', 'tempera'], frase: 'corre atrás de baús e recursos', dica: 'Encontre cedo. Quanto mais tempo passa, mais bem equipado fica.', ajuda: 'Divide com você o que encontra pelo caminho.' },
  furtivo: { nome: 'Furtivo', icone: '🌑', agressividade: .6, cautela: .6, lealdade: .3, habs: ['furtividade', 'laminas'], frase: 'se esconde no mato e ataca de surpresa', dica: 'Ande longe do mato alto. De frente, luta pior.', ajuda: 'Ensina você a se esconder: os rivais demoram mais para ver vocês.' },
  cacador: { nome: 'Caçador', icone: '🪤', agressividade: .5, cautela: .65, lealdade: .35, habs: ['armadilhas', 'hastes'], frase: 'espalha armadilhas onde quase não dá para ver', dica: 'Olhe o chão e não corra atrás dele em lugar fechado.', ajuda: 'Arma laços em volta quando vocês param.' },
  lutador: { nome: 'Lutador', icone: '🥊', agressividade: .9, cautela: .2, lealdade: .4, habs: ['agilidade', 'forca'], frase: 'luta muito bem de perto e desvia de quase tudo', dica: 'Desvia muito, mas cansa. Bata quando estiver sem fôlego.', ajuda: 'Chama a briga para si: só um rival por vez ataca você.' },
  camper: { nome: 'Camper', icone: '🏹', agressividade: .55, cautela: .65, lealdade: .3, habs: ['pontaria', 'agilidade'], frase: 'atira de longe e foge de quem chega perto', dica: 'Chegue perto por trás de árvores e pedras. De perto, prefere fugir.', ajuda: 'Vê longe e marca na bússola os rivais por perto.' },
  ladrao: { nome: 'Ladrão', icone: '🧤', agressividade: .35, cautela: .65, lealdade: .25, habs: ['furtividade', 'folego'], frase: 'rouba baús, presentes e até a bolsa dos outros', dica: 'Não dê as costas. Se roubar algo, vá atrás: derrotado, ele devolve tudo.', ajuda: 'Rouba itens dos rivais por perto e entrega a você.' },
  vingativo: { nome: 'Vingativo', icone: '💢', agressividade: .6, cautela: .3, lealdade: .55, habs: ['forca', 'tempera'], frase: 'persegue até o fim quem fez mal a ele', dica: 'Só comece a briga se for terminar. Depois do primeiro golpe, não desiste.', ajuda: 'Bate mais forte em quem feriu você.' },
  traidor: { nome: 'Traidor', icone: '🎭', agressividade: .55, cautela: .5, lealdade: .05, habs: ['laminas', 'oficio'], frase: 'faz alianças e ataca quando o amigo está fraco', dica: 'Ataca quem está ferido. Mostre-se forte e nunca confie.', ajuda: 'Você conhece o jogo dele: recebe um aviso antes de qualquer traição.' },
  incendiario: { nome: 'Incendiário', icone: '🔥', agressividade: .65, cautela: .4, lealdade: .35, habs: ['oficio', 'medicina'], frase: 'joga fogo para tirar os outros do esconderijo', dica: 'Saia do círculo antes de o fogo cair. Dentro da água, as chamas não pegam.', ajuda: 'Joga fogo em quem ataca vocês.' },
  protetor: { nome: 'Protetor', icone: '🛡️', agressividade: .45, cautela: .4, lealdade: .95, habs: ['hastes', 'medicina'], frase: 'defende o parceiro de distrito acima de tudo', dica: 'Se derrotar o parceiro dele, espere uma fúria enorme.', ajuda: 'Fica com parte dos golpes que você levaria.' },
};
export const IDS_ESTILOS = Object.keys(ESTILOS);
const PUXA = { leal: 'carismatico', sobrevivente: 'sobrevivente', oportunista: 'furtivo', estrategista: 'cacador', cacador: 'lutador', impulsivo: 'vingativo' };
function afinidade(t, id) { const h = t.habilidades || {}, [a, b] = ESTILOS[id].habs; return (h[a] || 1) + (h[b] || 1) * .6 + (PUXA[t.personalidade] === id ? 2.5 : 0) + sorteador(`${t.id}${t.nome}${id}`).entre(0, 1.5); }
/** O estilo deste tributo. Partidas salvas antes de existirem estilos ganham um aqui, sempre o mesmo. */
export function estiloDe(t) { return ESTILOS[t.estilo] ? t.estilo : (t.estilo = IDS_ESTILOS.reduce((a, b) => (afinidade(t, b) > afinidade(t, a) ? b : a))); }
/** Reparte os estilos pelo elenco: cada um para quem combina mais, com quase o mesmo número de cada. Quem recebe já treinou o básico dele. */
export function distribuirEstilos(elenco) {
  const l = elenco.filter((t) => !t.ehJogador && !ESTILOS[t.estilo]), cada = Math.floor(l.length / IDS_ESTILOS.length), vagas = Object.fromEntries(IDS_ESTILOS.map((id) => [id, cada])), pares = l.flatMap((t) => IDS_ESTILOS.map((id) => [afinidade(t, id), t, id])).sort((a, b) => b[0] - a[0]);
  let sobra = l.length - cada * IDS_ESTILOS.length; for (const [, t, id] of pares) if (!t.estilo && (vagas[id] > 0 || vagas[id] === 0 && sobra > 0 && sobra--)) { vagas[id]--; t.estilo = id; if (t.habilidades) for (const h of ESTILOS[id].habs) t.habilidades[h] = Math.max(t.habilidades[h] || 1, 4); }
  return elenco;
}
/** "Fulano …": como luta. */
export const fraseDe = (t) => ESTILOS[estiloDe(t)].frase;
/** Índole na arena: o estilo pesa mais, o temperamento completa. */
export function indole(t, temperamento) { const e = ESTILOS[estiloDe(t)], m = (k) => limitar(e[k] * .7 + (temperamento?.[k] ?? e[k]) * .3, 0, 1); return { agressividade: m('agressividade'), cautela: m('cautela'), lealdade: m('lealdade') }; }
