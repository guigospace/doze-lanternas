// toqueIcones.js — desenhos dos botões de toque, em traço simples de 24×24.
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONES = {
  espada: svg('<path d="M20 4 9.5 14.5M20 4h-4L7 13l4 4 9-9z"/><path d="m5 12 7 7M8 16l-4 4"/>'),
  arco: svg('<path d="M7 3c9 1 13 5 14 14M7 3l14 14"/><path d="M3 21 15 9M15 9h-4M15 9v4M3 21v-4M3 21h4"/>'),
  escudo: svg('<path d="M12 3 5 5.5V11c0 5 3 8 7 10 4-2 7-5 7-10V5.5z"/><path d="M12 7v9M8.5 10.5h7"/>'),
  mira: svg('<circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'),
  esquiva: svg('<path d="M3 8h9M3 12h6M3 16h9"/><path d="m14 6 6 6-6 6"/>'),
  pulo: svg('<path d="M12 15V4M7 9l5-5 5 5"/><path d="M5 20h14"/>'),
  agacha: svg('<path d="M12 4v10M7 9.5l5 5 5-5"/><path d="M5 20h14"/>'),
  solta: svg('<path d="M12 4v10M7 9.5l5 5 5-5"/><path d="M5 20h14"/>'),
  alvo: svg('<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><circle cx="12" cy="12" r="3"/>'),
  soltar: svg('<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="m9 9 6 6M15 9l-6 6"/>'),
  cura: svg('<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z"/>'),
  mao: svg('<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v6M14 11V6.5a1.5 1.5 0 0 1 3 0V15c0 4-2.5 6-5.5 6-3 0-4.5-1.5-6-4.5L4 13.5c.8-1.200 2.300-1 3 0l1 1.5"/>'),
  bolsa: svg('<path d="M6 10c0-3 2.5-5 6-5s6 2 6 5v10H6z"/><path d="M9.5 5V3h5v2M9 20v-6h6v6M9 10h6"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
};
/** Ícone de cada comando. O nome desempata os que mudam de função. */
export function icone(cod, nome = '') {
  if (cod === 'Mouse0') return nome === 'Atirar' ? ICONES.arco : ICONES.espada; if (cod === 'Mouse2') return nome === 'Mirar' ? ICONES.mira : ICONES.escudo; if (cod === 'KeyR') return nome === 'Soltar alvo' ? ICONES.soltar : ICONES.alvo;
  return { KeyQ: ICONES.esquiva, Space: ICONES.pulo, KeyF: ICONES.cura, KeyE: ICONES.mao, KeyC: ICONES.solta, menu: nome === 'Bolsa e pausa' ? ICONES.bolsa : ICONES.menu }[cod] || '';
}
