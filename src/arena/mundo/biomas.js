// biomas.js — os seis biomas: relevo, cores, plantas, clima e regras. Só dados.
// Sub-região: base/amp/esc (m) do relevo; mesa = patamares com penhasco {h, lim 0..1, esc}; topo/lado = cores; plantas = [modelo, por 100 m²];
// chao = enfeites baixos [modelo, por 100 m²]; mato 0..1 = quanto do chão tem mato alto; dT = °C a mais.
export const BIOMAS = {
  floresta: {
    nome: 'Floresta', frio: .3, calor: .25, dia: 19, noite: 5, criaturas: ['lobo', 'javali', 'corvo'], perigos: ['incendio', 'nevoaToxica', 'quedaArvores', 'matilha'],
    climas: { limpo: 5, chuva: 3, nevoa: 2 }, agua: 'rio', lagos: 2, corAgua: '2E6E78', margem: ['8A7B55', '7A6B48'], mato: 'matoVerde', aneis: '3B5A52',
    ceu: { alto: '3F78B8', baixo: 'B7D3D2' }, neblina: [45, 210],
    sub: {
      bosque: { nome: 'Bosque Fundo', base: 3, amp: 4, esc: 38, topo: ['4C7A38', '44702F', '57863F', '5C5A34'], lado: ['6B4F33', '5B432B', '7A5C3C'], plantas: [['carvalho', 1.5], ['pinheiro', .5], ['rocha', .18]], chao: [['samambaia', 3], ['tufo', 3]], mato: .22, dT: -1 },
      betulas: { nome: 'Campo das Bétulas', base: 2.4, amp: 2, esc: 50, topo: ['8AA04A', '9BAE55', '7D9544', 'A8B25E'], lado: ['7D6440', '6B5536', '8C734B'], plantas: [['betula', .85], ['arbusto', .3]], chao: [['tufo', 5], ['flor', 2.2]], mato: .42, dT: 1 },
      encosta: { nome: 'Encosta Partida', base: 4, amp: 3.5, esc: 34, mesa: { h: 3.4, lim: .5, esc: 30 }, topo: ['5F7F48', '6F8A55', '7C8276', '55733F'], lado: ['7D8078', '6B6E68', '8F9189'], plantas: [['pinheiro', 1.1], ['rocha', .5]], chao: [['tufo', 2.4], ['samambaia', .8]], mato: .14, dT: -2 },
    },
  },
  gelo: {
    nome: 'Gelo', frio: .95, calor: 0, dia: -4, noite: -19, criaturas: ['lobo', 'raposa', 'coruja'], perigos: ['nevasca', 'geloFino', 'avalanche', 'matilha'],
    climas: { limpo: 3, neve: 5, nevoa: 1 }, agua: 'lagos', lagos: 5, corAgua: '2B6A8C', margem: ['B8CCDA', 'A6BDCE'], congela: true, mato: 'matoSeco', aneis: '8FA9BF',
    ceu: { alto: '5B8DBE', baixo: 'DCE8EF' }, neblina: [35, 190],
    sub: {
      campo: { nome: 'Campo Branco', base: 2.6, amp: 3, esc: 55, topo: ['E6EEF4', 'DCE7F0', 'F0F5F8', 'D3E0EB'], lado: ['B4C6D6', 'A2B7C9', 'C4D3DF'], plantas: [['pinheiroNeve', .28], ['rochaNeve', .22]], chao: [['tufoSeco', 1.5]], mato: .16, dT: 0 },
      geleira: { nome: 'Geleira Azul', base: 4, amp: 2.4, esc: 30, mesa: { h: 4.2, lim: .47, esc: 26 }, topo: ['CFE6F2', 'BEDCED', 'DDEEF6', 'AED1E6'], lado: ['6FB0D2', '5C9DC4', '86C1DD'], plantas: [['serac', .75], ['rochaNeve', .15]], chao: [['lascaGelo', 1.4]], mato: 0, dT: -5 },
      taiga: { nome: 'Taiga', base: 3, amp: 3.4, esc: 36, topo: ['DDE6E8', 'CDD9DA', 'E8EFF1', '9DAA94'], lado: ['6E6252', '5E5446', '7E7262'], plantas: [['pinheiroNeve', 1.55], ['troncoMorto', .2]], chao: [['tufoSeco', 3]], mato: .2, dT: 2 },
    },
  },
  deserto: {
    nome: 'Deserto', frio: .35, calor: .95, dia: 41, noite: 2, criaturas: ['vibora', 'escorpiao', 'abutre'], perigos: ['tempestadeAreia', 'areiaMovedica', 'calorao', 'enxame'],
    climas: { limpo: 7, areia: 3 }, agua: 'lagos', lagos: 6, corAgua: '2F8F8B', margem: ['7E9A4B', '94A657'], mato: 'matoSeco', aneis: 'B07A52',
    ceu: { alto: '4E8FC4', baixo: 'F0D9AE' }, neblina: [60, 240],
    sub: {
      dunas: { nome: 'Dunas Mansas', base: 3.4, amp: 1.5, esc: 40, duna: 3.2, topo: ['E0B872', 'D9AE66', 'E8C482', 'D3A45C'], lado: ['C6934E', 'B88443', 'D3A25B'], plantas: [['cacto', .16], ['ossinhos', .05]], chao: [['tufoSeco', .9]], mato: .05, dT: 3 },
      canion: { nome: 'Cânion Vermelho', base: 2.6, amp: 1.6, esc: 40, mesa: { h: 4.6, lim: .46, esc: 32 }, topo: ['C27548', 'B86A40', 'CC8355', 'AD5F39'], lado: ['9E4B2E', 'B65F38', '86402A'], plantas: [['rochaVermelha', .42], ['acacia', .28], ['cacto', .18]], chao: [['tufoSeco', 1.4]], mato: .08, dT: 0 },
      salina: { nome: 'Salina Rachada', base: 2.2, amp: .8, esc: 70, topo: ['EFE6D6', 'E6DAC6', 'F6EFE2', 'DCCDB6'], lado: ['C9B79B', 'B9A587', 'D8C8AE'], plantas: [['cristal', .3], ['acacia', .22]], chao: [['tufoSeco', .5]], mato: .06, dT: 5 },
    },
  },
  pantano: {
    nome: 'Pântano', frio: .4, calor: .4, dia: 23, noite: 11, criaturas: ['serpente', 'sapao', 'corvo'], perigos: ['nevoaToxica', 'sanguessugas', 'gasInflamavel', 'enchente'],
    climas: { nevoa: 4, chuva: 4, limpo: 3 }, agua: 'rio', lagos: 3, corAgua: '4A5B34', margem: ['5A4F35', '4C432C'], mato: 'junco', aneis: '4A5A4A',
    ceu: { alto: '6C8580', baixo: 'B9BE98' }, neblina: [22, 140],
    sub: {
      brejo: { nome: 'Brejo Raso', base: .15, amp: 1.5, esc: 17, topo: ['5F6E38', '556331', '6D7A40', '4A5330'], lado: ['4B3D2A', '3F3323', '594A33'], plantas: [['salgueiro', .5], ['troncoMorto', .4]], chao: [['tufo', 3.4], ['ninfeia', 2.4]], mato: .46, dT: 0 },
      mangue: { nome: 'Mangue Torto', base: .5, amp: 1.7, esc: 22, topo: ['4C5B34', '43512E', '586840', '5A4B33'], lado: ['4B3D2A', '3F3323', '594A33'], plantas: [['mangue', 1.2]], chao: [['samambaia', 2.4], ['ninfeia', 1.6]], mato: .2, dT: 1 },
      charneca: { nome: 'Charneca Roxa', base: 3, amp: 2.6, esc: 36, topo: ['7A6A78', '866F86', '6C6A54', '93789A'], lado: ['4E4038', '42362F', '5C4C42'], plantas: [['cogumelao', .5], ['rocha', .24], ['troncoMorto', .22]], chao: [['urze', 6]], mato: .3, dT: -3 },
    },
  },
  ilhas: {
    nome: 'Ilhas', frio: .15, calor: .55, dia: 29, noite: 17, criaturas: ['caranguejo', 'gaivota', 'serpenteMarinha'], perigos: ['mareAlta', 'tempestade', 'erupcao', 'tentaculos'],
    climas: { limpo: 6, chuva: 4 }, agua: 'mar', lagos: 1, corAgua: '1F8FA6', margem: ['EAD6A0', 'E0C88C'], mato: 'matoVerde', aneis: '4F8794',
    ceu: { alto: '2F86CE', baixo: 'CBE9EA' }, neblina: [60, 250],
    sub: {
      palmas: { nome: 'Baixio das Palmas', base: .7, amp: 4.6, esc: 34, topo: ['E9D49C', 'E0C98D', 'F0DEAC', '9DB45C'], lado: ['CDB077', 'BFA069', 'DABF88'], plantas: [['palmeira', .95], ['arbusto', .2]], chao: [['concha', .8], ['tufo', 1.8]], mato: .16, dT: 1 },
      basalto: { nome: 'Costa Preta', base: 1.3, amp: 4.4, esc: 30, mesa: { h: 3.4, lim: .56, esc: 24 }, topo: ['4B4A50', '55545A', '414046', '6A7A4C'], lado: ['36353B', '2D2C32', '434248'], plantas: [['basalto', .7], ['palmeira', .2]], chao: [['tufo', 1.6]], mato: .1, dT: 0 },
      selva: { nome: 'Selva Baixa', base: 1.8, amp: 4.2, esc: 32, topo: ['3F8A3C', '4B9843', '357A35', '5CA84C'], lado: ['6A5334', '5B462B', '79613E'], plantas: [['bananeira', .95], ['palmeira', .75], ['rocha', .15]], chao: [['samambaia', 4], ['flor', 1.6]], mato: .36, dT: 2 },
    },
  },
  ruinas: {
    nome: 'Ruínas', frio: .4, calor: .3, dia: 17, noite: 4, criaturas: ['cao', 'corvo', 'rato'], perigos: ['desabamento', 'minas', 'nevoaToxica', 'matilha'],
    climas: { limpo: 4, chuva: 3, nevoa: 3 }, agua: 'rio', lagos: 3, corAgua: '3F6A72', margem: ['8A877E', '77746C'], mato: 'matoVerde', aneis: '5E6470', predios: 26,
    ceu: { alto: '6C86A8', baixo: 'D8CDBB' }, neblina: [40, 185],
    sub: {
      quarteirao: { nome: 'Quarteirão Oco', base: 2.4, amp: .9, esc: 60, predios: 3, topo: ['8C8880', '827E77', '97938A', '6F7F52'], lado: ['6E6A64', '605D57', '7D7972'], plantas: [['platano', .22], ['poste', .16], ['entulho', .45]], chao: [['tufo', 2], ['cascalho', 2]], mato: .14, dT: 1 },
      parque: { nome: 'Parque Tomado', base: 2.8, amp: 2.4, esc: 40, predios: 1, topo: ['6E8F45', '7C9C4E', '62823D', '8C8880'], lado: ['6E6A64', '6B5536', '7D7972'], plantas: [['platano', 1.05], ['arbusto', .4], ['entulho', .12]], chao: [['tufo', 4.4], ['flor', 2.4]], mato: .38, dT: -1 },
      fabril: { nome: 'Pátio Ferrugem', base: 3, amp: 1.4, esc: 44, mesa: { h: 2.6, lim: .58, esc: 34 }, predios: 2, topo: ['8A6A52', '7C5E49', '96775D', '6E655C'], lado: ['6A4A38', '59402F', '7B5843'], plantas: [['tuboes', .3], ['entulho', .5], ['troncoMorto', .28]], chao: [['cascalho', 3], ['tufoSeco', 2]], mato: .14, dT: 0 },
    },
  },
};
export const IDS_BIOMAS = Object.keys(BIOMAS);
/** Colisão e porte das plantas: r = raio do tronco (0 = atravessa), h = altura, arv = é fonte de madeira, copa = raio da sombra, e = espaço livre. */
export const PLANTAS = {
  carvalho: { r: .45, h: 7, arv: 1, copa: 3, e: 3 }, pinheiro: { r: .32, h: 8, arv: 1, copa: 2, e: 2.4 }, betula: { r: .22, h: 7, arv: 1, copa: 1.7, e: 2.4 }, platano: { r: .42, h: 7, arv: 1, copa: 2.8, e: 3 },
  pinheiroNeve: { r: .32, h: 7.5, arv: 1, copa: 1.9, e: 2.4 }, troncoMorto: { r: .28, h: 4, arv: 1, copa: 0, e: 1.8 }, acacia: { r: .28, h: 4.5, arv: 1, copa: 2.6, e: 3 }, salgueiro: { r: .4, h: 6, arv: 1, copa: 3, e: 3 },
  mangue: { r: .6, h: 6, arv: 1, copa: 2.6, e: 2.8 }, palmeira: { r: .24, h: 7, arv: 1, copa: 2, e: 2.2 }, bananeira: { r: .24, h: 3.4, arv: 1, copa: 1.7, e: 2 },
  rocha: { r: .95, h: 1.5, e: 1.8 }, rochaNeve: { r: .95, h: 1.6, e: 1.8 }, rochaVermelha: { r: 1.1, h: 2.4, e: 2.2 }, serac: { r: .75, h: 3.6, e: 1.9 }, basalto: { r: 1.1, h: 2.8, e: 2 }, cristal: { r: .6, h: 1.8, e: 1.6 },
  cacto: { r: .28, h: 2.6, e: 1.4 }, cogumelao: { r: .35, h: 3.6, copa: 2, e: 2.4 }, arbusto: { r: 0, h: 1.2, copa: 1, e: 1.4, esconde: .7 }, poste: { r: .14, h: 5, e: 2 }, entulho: { r: .8, h: .9, e: 1.8 }, tuboes: { r: 1.1, h: 1.7, e: 2.6 }, ossinhos: { r: 0, h: .5, e: 1.6 },
};
/** Quantos de cada recurso por mapa, tempo de renascer (s) e raio de colisão. */
export const RECURSOS = {
  pedra: { n: 95, volta: 300, r: .35 }, arbustoFibra: { n: 100, volta: 200, r: 0 }, bagas: { n: 52, volta: 260, r: 0 }, bagasRuins: { n: 24, volta: 260, r: 0 }, cogumelo: { n: 42, volta: 240, r: 0 }, raiz: { n: 42, volta: 260, r: 0 },
  erva: { n: 50, volta: 220, r: 0 }, resina: { n: 34, volta: 280, r: 0 }, sucata: { n: 26, volta: 1e9, r: .3 }, ninho: { n: 22, volta: 320, r: 0 }, arvore: { n: 90, volta: 420, r: .3 },
};
export const MULT_RECURSOS = {
  gelo: { bagas: .7, cogumelo: .5, erva: .7, raiz: 1.1 }, deserto: { cogumelo: .35, raiz: 1.2, bagas: .8, arbustoFibra: .8, resina: .7 }, pantano: { cogumelo: 1.8, bagasRuins: 1.7, erva: 1.4, pedra: .8 },
  ilhas: { ninho: 1.7, cogumelo: .6 }, ruinas: { sucata: 2.8, pedra: 1.2 },
};
