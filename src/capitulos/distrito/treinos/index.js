// treinos — um minijogo por habilidade. treinar(jogo, id, { nivel, distrito, cena, jogador, posto, sinal? }) → { nota: 0..1, cancelado? }
import { palco } from './base.js';
import { laminas, hastes, pontaria } from './armas.js';
import { forca, agilidade, furtividade, folego } from './corpo.js';
import { tempera, forrageio, medicina, armadilhas, oficio } from './saberes.js';
const TREINOS = { laminas, hastes, pontaria, forca, agilidade, furtividade, folego, tempera, forrageio, medicina, armadilhas, oficio };
let emCurso = false;
export async function treinar(jogo, id, opcoes) {
  if (!TREINOS[id]) throw new Error(`treino inexistente: ${id}`);
  if (emCurso && jogo._treino) return { nota: 0, cancelado: true };
  emCurso = true; try { return await palco(jogo, opcoes, TREINOS[id]); } finally { emCurso = false; }
}
