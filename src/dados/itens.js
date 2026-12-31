// itens.js — catálogo único. Os ícones são desenhados por ferramentas/icones.py: emoji novo aqui precisa de desenho lá. tipo: arma | municao | comida | agua | cura | material | roupa | ferramenta | armadilha | luz
// Armas: modelo = id do criador (rightWeapon), hab = habilidade, dano, alcance (m), cone (graus), cadencia (s), folego, empurrao, peso (1 leve, 2 média, 3 pesada: decide quem apara quem).
const arma = (nome, icone, modelo, hab, dano, alcance, cadencia, folego, x = {}) => ({ nome, icone, tipo: 'arma', modelo, hab, dano, alcance, cone: 80, cadencia, folego, empurrao: 2, peso: 2, pilha: 1, durabilidade: 60, ...x });
export const ITENS = {
  punhos: arma('Punhos', '✊', null, 'forca', 7, 1.3, .6, 8, { durabilidade: Infinity, peso: 0 }),
  faca: arma('Faca de vidro', '🔪', 'dagger', 'laminas', 13, 1.4, .5, 8, { sangra: .35, peso: 1 }),
  espada: arma('Espada curta', '🗡', 'sword1H', 'laminas', 21, 1.9, .8, 14, { sangra: .2 }),
  espadao: arma('Espadão', '⚔', 'sword2H', 'forca', 34, 2.3, 1.15, 24, { empurrao: 5, cone: 110, peso: 3 }),
  machado: arma('Machado', '🪓', 'axe2H', 'forca', 38, 2.1, 1.35, 26, { empurrao: 6, corta: true, peso: 3 }),
  lanca: arma('Lança', '🔱', 'spear', 'hastes', 24, 2.9, .95, 16, { cone: 45 }),
  bastao: arma('Bastão', '🥢', 'staff', 'hastes', 15, 2.4, .75, 11, { cone: 120, empurrao: 5 }),
  arco: arma('Arco', '🏹', 'bow', 'pontaria', 26, 45, 1.1, 10, { municao: 'flecha', distancia: true, velocidade: 34, peso: 1 }),
  besta: arma('Besta', '\ue001', 'crossbow', 'pontaria', 42, 55, 2.3, 6, { municao: 'flecha', distancia: true, velocidade: 48, peso: 1 }),
  escudo: { nome: 'Escudo', icone: '🛡', tipo: 'arma', modelo: 'shield', mao: 'esquerda', hab: 'hastes', bloqueio: .85, pilha: 1, durabilidade: 80 },
  flecha: { nome: 'Flecha', icone: '➶', tipo: 'municao', pilha: 30 },

  fruta: { nome: 'Fruta-brasa', icone: '🍎', tipo: 'comida', fome: 14, sede: 8, pilha: 10 },
  baga: { nome: 'Bagas azuis', icone: '🫐', tipo: 'comida', fome: 8, sede: 4, pilha: 20 },
  bagaRuim: { nome: 'Bagas azuis?', icone: '🫐', tipo: 'comida', fome: 3, veneno: 28, disfarce: 'baga', nomeReal: 'Baga-véu (venenosa)', pilha: 20 },
  cogumelo: { nome: 'Cogumelo', icone: '🍄', tipo: 'comida', fome: 11, pilha: 10 },
  raiz: { nome: 'Raiz-doce', icone: '🥕', tipo: 'comida', fome: 16, pilha: 10 },
  carneCrua: { nome: 'Carne crua', icone: '🥩', tipo: 'comida', fome: 12, veneno: 10, pilha: 8 },
  carneAssada: { nome: 'Carne assada', icone: '🍖', tipo: 'comida', fome: 42, calor: 10, pilha: 8 },
  peixe: { nome: 'Peixe cru', icone: '🐟', tipo: 'comida', fome: 14, veneno: 5, pilha: 8 },
  peixeAssado: { nome: 'Peixe assado', icone: '🍥', tipo: 'comida', fome: 34, calor: 8, pilha: 8 },
  ensopado: { nome: 'Ensopado', icone: '🍲', tipo: 'comida', fome: 65, sede: 20, calor: 30, vida: 10, pilha: 3 },
  racao: { nome: 'Ração de viagem', icone: '🥫', tipo: 'comida', fome: 38, pilha: 6 },

  cantil: { nome: 'Cantil vazio', icone: '🫙', tipo: 'ferramenta', pilha: 1 },
  cantilSujo: { nome: 'Cantil (água crua)', icone: '🧉', tipo: 'agua', sede: 45, veneno: 12, vira: 'cantil', pilha: 1 },
  cantilLimpo: { nome: 'Cantil (água fervida)', icone: '💧', tipo: 'agua', sede: 60, vira: 'cantil', pilha: 1 },

  erva: { nome: 'Erva-cinza', icone: '🌿', tipo: 'material', pilha: 20 },
  atadura: { nome: 'Atadura', icone: '🩹', tipo: 'cura', vida: 18, estanca: true, tempo: 2.2, pilha: 10 },
  unguento: { nome: 'Unguento', icone: '🧴', tipo: 'cura', vida: 45, estanca: true, tempo: 3, pilha: 5 },
  antidoto: { nome: 'Antídoto', icone: '🧪', tipo: 'cura', vida: 5, curaVeneno: true, tempo: 1.6, pilha: 5 },

  madeira: { nome: 'Madeira', icone: '🪵', tipo: 'material', pilha: 30 },
  pedra: { nome: 'Pedra', icone: '🪨', tipo: 'material', pilha: 30 },
  fibra: { nome: 'Fibra', icone: '🌾', tipo: 'material', pilha: 40 },
  resina: { nome: 'Resina', icone: '🍯', tipo: 'material', pilha: 20 },
  couro: { nome: 'Couro', icone: '🟫', tipo: 'material', pilha: 10 },
  metal: { nome: 'Sucata', icone: '⚙', tipo: 'material', pilha: 20 },
  pena: { nome: 'Pena', icone: '🪶', tipo: 'material', pilha: 40 },
  corda: { nome: 'Corda', icone: '🪢', tipo: 'material', pilha: 8 },

  tochaMao: { nome: 'Tocha', icone: '🔦', tipo: 'luz', calor: 12, duracao: 150, pilha: 4 },
  fogueira: { nome: 'Fogueira', icone: '🔥', tipo: 'ferramenta', posiciona: 'fogueira', pilha: 2 },
  abrigo: { nome: 'Abrigo', icone: '⛺', tipo: 'ferramenta', posiciona: 'abrigo', pilha: 1 },
  capa: { nome: 'Capa de couro', icone: '🧥', tipo: 'roupa', isolamento: 28, pilha: 1 },
  colete: { nome: 'Colete reforçado', icone: '🦺', tipo: 'roupa', armadura: .25, isolamento: 8, pilha: 1 },
  laco: { nome: 'Laço', icone: '🪤', tipo: 'armadilha', posiciona: 'laco', dano: 12, prende: 4, pilha: 5 },
  estrepe: { nome: 'Estrepe', icone: '📌', tipo: 'armadilha', posiciona: 'estrepe', dano: 38, sangra: 1, pilha: 5 },
  mochila: { nome: 'Mochila', icone: '🎒', tipo: 'ferramenta', espacos: 8, pilha: 1 },
};
for (const [id, i] of Object.entries(ITENS)) i.id = id;
export const item = (id) => ITENS[id];
/** receita: { faz, n, usa: {id: n}, perto?: 'fogueira', dif: 1..3 (dificuldade do minijogo) } */
export const RECEITAS = [
  { faz: 'atadura', n: 2, usa: { fibra: 3, erva: 1 }, dif: 1 }, { faz: 'unguento', n: 1, usa: { erva: 3, resina: 1 }, perto: 'fogueira', dif: 2 }, { faz: 'antidoto', n: 1, usa: { erva: 2, cogumelo: 1 }, perto: 'fogueira', dif: 2 },
  { faz: 'corda', n: 1, usa: { fibra: 5 }, dif: 1 }, { faz: 'tochaMao', n: 1, usa: { madeira: 1, resina: 1 }, dif: 1 }, { faz: 'fogueira', n: 1, usa: { madeira: 5, pedra: 3 }, dif: 1 },
  { faz: 'abrigo', n: 1, usa: { madeira: 6, fibra: 6, corda: 1 }, dif: 2 }, { faz: 'capa', n: 1, usa: { couro: 3, corda: 1 }, dif: 2 }, { faz: 'colete', n: 1, usa: { couro: 2, metal: 4 }, dif: 3 },
  { faz: 'cantil', n: 1, usa: { couro: 1, resina: 1 }, dif: 2 }, { faz: 'cantilLimpo', n: 1, usa: { cantilSujo: 1 }, perto: 'fogueira', dif: 1 },
  { faz: 'carneAssada', n: 1, usa: { carneCrua: 1 }, perto: 'fogueira', dif: 1 }, { faz: 'peixeAssado', n: 1, usa: { peixe: 1 }, perto: 'fogueira', dif: 1 }, { faz: 'ensopado', n: 1, usa: { carneCrua: 1, raiz: 1, cantilLimpo: 1 }, perto: 'fogueira', dif: 2 },
  { faz: 'flecha', n: 5, usa: { madeira: 1, pedra: 1, pena: 2 }, dif: 1 }, { faz: 'faca', n: 1, usa: { pedra: 2, fibra: 2, madeira: 1 }, dif: 1 }, { faz: 'lanca', n: 1, usa: { madeira: 3, pedra: 2, corda: 1 }, dif: 2 },
  { faz: 'bastao', n: 1, usa: { madeira: 3 }, dif: 1 }, { faz: 'arco', n: 1, usa: { madeira: 3, corda: 2 }, dif: 3 }, { faz: 'machado', n: 1, usa: { madeira: 2, metal: 3, corda: 1 }, dif: 3 }, { faz: 'escudo', n: 1, usa: { madeira: 4, couro: 1 }, dif: 2 },
  { faz: 'laco', n: 1, usa: { corda: 1, madeira: 1 }, dif: 2 }, { faz: 'estrepe', n: 2, usa: { madeira: 3, pedra: 1 }, dif: 2 },
];
/** Armas que ocupam as duas mãos: não combinam com escudo nem com tocha. */
export const duasMaos = (id) => ITENS[id]?.tipo === 'arma' && !['punhos', 'faca', 'espada', 'escudo'].includes(id);
