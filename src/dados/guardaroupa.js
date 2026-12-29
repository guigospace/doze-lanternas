// guardaroupa.js — cabelos e roupas de Meridara: o que cada distrito veste, a moda da capital e o que o criador oferece.
// Ficam de fora as peças modernas (jeans, moletom, tático), as íntimas e as de bicho do criador de personagens.
// Nos moradores entram quase só peças do nível 'detailed', que são mais leves que as básicas; as 'player' ficam para o criador e a capital.

/** Cabelos de gente comum: [de todos, mais delas, mais deles]. */
const TODOS = ['afro', 'cornrows', 'dreadlocks', 'pixie', 'shag', 'curly', 'topknot', 'sideShave'];
const DELAS = ['ponytailLayered', 'longLayered', 'twinBraids', 'sidePonytail', 'wavyBob', 'crownBraid', 'messyBun', 'spaceBuns', 'highPonytail', 'hime', 'bob', 'braid'];
const DELES = ['undercut', 'slickedBack', 'bowlCut', 'undercut', 'slickedBack', 'short', 'spiky', 'mohawk'];
export const cabeloDeGente = (r, ela) => (!ela && r.chance(.06) ? 'bald' : r.de(r.chance(.35) ? TODOS : ela ? DELAS : DELES));
/** Cabelos de festa de Auréola: os mais chamativos. */
export const CABELOS_CAPITAL = ['drills', 'flame', 'hime', 'highPonytail', 'spaceBuns', 'crownBraid', 'longBraided', 'ponytailFull', 'sideShave', 'afro', 'slickedBack', 'topknot'];

/** Por bioma: cima, baixo, saias (só para elas), calçado e chapéus dos moradores. */
const TRAJES = {
  deserto:    { cima: ['toga', 'tunicScarf', 'shirt'], baixo: ['puffPants', 'pants'], saia: ['sarong'], pe: ['sandals', 'legWraps'], chapeu: ['turban', 'bandana'] },
  porto:      { cima: ['sailor', 'tankTop', 'waistcoat'], baixo: ['stripedPants', 'leatherPants', 'patchedPants'], saia: [], pe: ['laceBoots', 'boots'], chapeu: ['beanie', 'beret', 'bandana'] },
  montanha:   { cima: ['leatherArmor', 'tunicScarf', 'mantle'], baixo: ['leatherPants', 'pants'], saia: ['pleatedSkirt'], pe: ['laceBoots', 'boots'], chapeu: ['hunterHat', 'beanie'] },
  ilhas:      { cima: ['tankTop', 'sailor', 'shirt'], baixo: ['shorts', 'patchedPants'], saia: ['sarong'], pe: ['barefoot', 'sandals'], chapeu: ['strawHat', 'bandana'] },
  cidade:     { cima: ['waistcoat', 'doublet', 'waistcoat'], baixo: ['stripedPants', 'dressPants'], saia: ['panelSkirt'], pe: ['dressShoes', 'laceBoots'], chapeu: ['topHat', 'fedora', 'beret'] },
  pantano:    { cima: ['tunicScarf', 'leatherArmor', 'mantle'], baixo: ['leatherPants', 'patchedPants'], saia: [], pe: ['laceBoots', 'boots'], chapeu: ['hood', 'strawHat'] },
  jardim:     { cima: ['tunicScarf', 'tabard', 'robeBrooch'], baixo: ['pants', 'puffPants'], saia: ['panelSkirt', 'pleatedSkirt'], pe: ['slippers', 'sandals', 'shoes'], chapeu: ['strawHat'] },
  cidadealta: { cima: ['waistcoat', 'corset', 'toga'], baixo: ['stripedPants', 'puffPants'], saia: ['panelSkirt', 'sarong'], pe: ['pointedShoes', 'slippers'], chapeu: ['turban', 'beret'] },
  terracos:   { cima: ['plaidShirt', 'waistcoat', 'tunicScarf'], baixo: ['patchedPants', 'pants'], saia: ['pleatedSkirt'], pe: ['laceBoots', 'boots'], chapeu: ['strawHat'] },
  estepe:     { cima: ['poncho', 'leatherArmor', 'tunicScarf'], baixo: ['leatherPants', 'puffPants'], saia: [], pe: ['laceBoots', 'boots'], chapeu: ['hunterHat', 'fedora'] },
  gelo:       { cima: ['poncho', 'mantle', 'furs'], baixo: ['leatherPants', 'pants'], saia: [], pe: ['furBoots'], chapeu: ['beanie', 'hood'] },
  caverna:    { cima: ['ninja', 'tunicScarf', 'leatherArmor'], baixo: ['patchedPants', 'leatherPants'], saia: [], pe: ['legWraps', 'laceBoots'], chapeu: ['hood', 'bandana'] },
};
/**
 * Roupa de trabalho do distrito, para tributos e moradores.
 * @param {{ ela?: boolean, morador?: boolean }} o ela = pode vir de saia; morador = às vezes usa chapéu e carrega algo
 */
export function roupaDoDistrito(d, r, { ela = false, morador = false } = {}) {
  const [a, b, c] = d.cores, t = TRAJES[d.bioma], saia = ela && t.saia.length && r.chance(.45), cima = r.de(t.cima);
  const chapeu = morador ? r.chance(.35) : false, leva = morador ? r.chance(.3) : false;
  return { top: cima, topColor1: a, topColor2: c, bottom: r.de(saia ? t.saia : t.baixo), bottomColor1: b, bottomColor2: c, shoes: r.de(t.pe), shoeColor: '5A3A22', gloves: 'none', gloveColor: '6B4423',
    headwear: chapeu ? r.de(t.chapeu) : 'none', headwearColor1: b, headwearColor2: a, accessories: leva ? [r.de(['satchel', 'backpack', 'necklace'])] : [], accessoryColor: b, rightWeapon: null, leftWeapon: null };
}
/** Uniforme da arena: couro escuro, com a cor do distrito nas mangas e nas joelheiras. */
export const uniformeArena = (d) => ({ top: 'leatherArmor', topColor1: '2B3040', topColor2: d.cores[0], bottom: 'leatherPants', bottomColor1: '23262F', bottomColor2: d.cores[0], shoes: 'laceBoots', shoeColor: '2A2422', gloves: 'fingerless', gloveColor: d.cores[0], headwear: 'none', accessories: [] });

/** Moda de Auréola: tudo exagerado, em qualquer combinação. */
export const MODA = {
  cima: ['royalCoat', 'longCoat', 'kimono', 'robeOpen', 'noble', 'corset', 'toga', 'waistcoat'], baixo: ['petalSkirt', 'tieredSkirt', 'openRobeSkirt', 'ruffledSkirt', 'panelSkirt', 'puffPants', 'stripedPants', 'hakama'],
  pe: ['pointedShoes', 'heels', 'slippers', 'cuffedBoots', 'geta'], chapeu: ['topHat', 'featherHat', 'jesterHat', 'turban', 'flowerCrown'], capa: ['wideCape', 'pleatedCape', 'shortCape'],
};

/** O que o criador oferece, na ordem da tela. */
export const VITRINE = {
  top: ['tunicScarf', 'waistcoat', 'leatherArmor', 'longCoat', 'poncho', 'kimono', 'sailor', 'toga', 'plaidShirt', 'ninja', 'chainmail', 'robeBrooch', 'robeOpen', 'tunicWide', 'labCoat', 'tunic', 'shirt', 'tankTop', 'doublet', 'corset', 'furs', 'tabard', 'mantle', 'noble'],
  bottom: ['leatherPants', 'stripedPants', 'patchedPants', 'puffPants', 'hakama', 'dressPants', 'pants', 'shorts', 'kilt', 'sarong', 'pleatedSkirt', 'layeredSkirt', 'petalSkirt', 'panelSkirt', 'tieredSkirt', 'openRobeSkirt', 'shortSkirt', 'longSkirt'],
  shoes: ['laceBoots', 'cuffedBoots', 'pirateBoots', 'sandals', 'slippers', 'legWraps', 'pointedShoes', 'geta', 'dressShoes', 'boots', 'tallBoots', 'furBoots', 'shoes', 'barefoot'],
  gloves: ['none', 'fingerless', 'handWraps', 'leather', 'bracers', 'long'],
  headwear: ['none', 'strawHat', 'beret', 'turban', 'beanie', 'fedora', 'topHat', 'flowerCrown', 'pirateHat', 'bandana', 'hunterHat', 'hood'],
  accessories: ['none', 'necklace', 'satchel', 'backpack', 'lute', 'hairFlower', 'headBow', 'shortCape', 'tatteredCape', 'pleatedCape'],
};
/** Nomes que combinam mais com Meridara que os do criador. */
export const APELIDOS = { labCoat: 'Guarda-pó', ninja: 'Traje cruzado', plaidShirt: 'Camisa xadrez', robeOpen: 'Robe aberto', dressPants: 'Calça de feltro', dressShoes: 'Sapato lustrado', fedora: 'Chapéu de aba', beanie: 'Gorro de lã', pirateHat: 'Chapéu de capitão', pirateBoots: 'Botas de capitão', undercut: 'Topete raspado', short: 'Curto' };
export const CAMPOS_ROUPA = ['top', 'topColor1', 'topColor2', 'bottom', 'bottomColor1', 'bottomColor2', 'shoes', 'shoeColor', 'gloves', 'gloveColor', 'headwear', 'headwearColor1', 'headwearColor2', 'accessories', 'accessoryColor'];
