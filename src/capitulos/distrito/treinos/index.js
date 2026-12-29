// treinos — um minijogo por habilidade. treinar(jogo, id, { nivel, distrito, cena, jogador, posto, sinal?, tarefa?: { titulo, texto } }) → { nota: 0..1, cancelado? }
import { palco } from './base.js';
import { laminas, hastes, pontaria } from './armas.js';
import { agilidade, furtividade, folego } from './corpo.js';
import { forrageio, armadilhas } from './saberes.js';
import { lenha } from './lenha.js';
import { travessia } from './travessia.js';
import { boticario } from './boticario.js';
import { martelo } from './martelo.js';
const TREINOS = { laminas, hastes, pontaria, forca: lenha, agilidade, furtividade, folego, tempera: travessia, forrageio, medicina: boticario, armadilhas, oficio: martelo };
let emCurso = false;
export async function treinar(jogo, id, opcoes) {
  if (!TREINOS[id]) throw new Error(`treino inexistente: ${id}`);
  if (jogo.debug?.auto) return { nota: 1 };
  if (emCurso && jogo._treino) return { nota: 0, cancelado: true };
  emCurso = true; try { return await palco(jogo, { ...opcoes, hab: id }, TREINOS[id]); } finally { emCurso = false; }
}
