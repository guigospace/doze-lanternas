// ponteiro.js — o ponteiro do mouse do jogo: papel dobrado, brasa e lanterna. Aqui estão só os desenhos; as regras de onde
// cada um aparece ficam em estilo.css. Outras telas podem usar: cursor: var(--cur-clique, pointer).
const T = '#2a2018', P = '#f4e4c4', P2 = '#d9bd88', B = '#d8432b', A = '#f0a63a', L = '#ffe9a8';
const seta = 'M3 2V22.5L8.4 18.2 11.8 26.2 16.2 24.3 12.8 16.6H19.6Z', fio = `stroke="${T}" stroke-width="2.4" stroke-linejoin="round"`;
const corpo = (cor, dobra) => `<path d="${seta}" fill="${cor}" ${fio}/><path d="M3 2 8.4 18.2 11.8 26.2 16.2 24.3 12.8 16.6H19.6Z" fill="${dobra}"/><path d="M3 2V9.4L8.2 6.8Z" fill="${B}"/>`;
const barra = (d, cor, w) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="square"/>`;
const duplo = (d) => barra(d, T, 4.4) + barra(d, P, 2);
const pontas = (f) => `<path d="M${2 + f} 16 ${9 + f} 10V22ZM${30 - f} 16 ${23 - f} 10V22Z" fill="${P}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`;
/** nome: [desenho em 32×32, x e y do ponto de clique, reserva do navegador] */
export const PONTEIROS = {
  normal: [corpo(P, P2), 3, 2, 'auto'],
  // sobre algo que se clica, a seta fica acesa e segura uma lanterna
  clique: [`<circle cx="23.5" cy="23.5" r="8" fill="${A}" opacity=".38"/>${corpo(A, '#cf8424')}<path d="M21 18.5a2.6 2.6 0 0 1 5 0" fill="none" stroke="${T}" stroke-width="1.6"/><path d="M18.5 18.5H28.5V29.5H18.5Z" fill="${T}"/><path d="M20 20H27V21.6H20ZM20 26.6H27V28.2H20Z" fill="${B}"/><path d="M20.6 21.6H26.4V26.6H20.6Z" fill="${L}"/><path d="M22.6 23H24.4V26.6H22.6Z" fill="${A}"/>`, 3, 2, 'pointer'],
  arrastar: [`${pontas(0)}<path d="M12 12H20V20H12Z" fill="${B}" stroke="${T}" stroke-width="2"/><path d="M14.5 14.5H17.5V17.5H14.5Z" fill="${L}"/>`, 16, 16, 'grab'],
  pegando: [`${pontas(3)}<path d="M12.5 12.5H19.5V19.5H12.5Z" fill="${A}" stroke="${T}" stroke-width="2"/><path d="M14.5 14.5H17.5V17.5H14.5Z" fill="${L}"/>`, 16, 16, 'grabbing'],
  texto: [`${duplo('M11 5H13.5L16 7.2 18.5 5H21M16 7.5V24.5M11 27H13.5L16 24.8 18.5 27H21')}<path d="M14.6 14.6H17.4V17.4H14.6Z" fill="${B}"/>`, 16, 16, 'text'],
  mira: [`<circle cx="16" cy="16" r="9.5" fill="none" stroke="${T}" stroke-width="4.2"/><circle cx="16" cy="16" r="9.5" fill="none" stroke="${P}" stroke-width="1.9" stroke-dasharray="10.9 4" stroke-dashoffset="-2"/>${duplo('M16 3V7M16 25V29M3 16H7M25 16H29')}<path d="M14.4 14.4H17.6V17.6H14.4Z" fill="${B}" stroke="${T}" stroke-width="1"/>`, 16, 16, 'crosshair'],
};
export const desenho = (nome, lado = 32) => `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 32 32">${PONTEIROS[nome][0]}</svg>`;
const url = (nome, lado) => `url("data:image/svg+xml,${encodeURIComponent(desenho(nome, lado))}")`;
/** Cria as variáveis --cur-*. Em tela densa vale o desenho com o dobro de pontos, no mesmo tamanho. */
export function instalarPonteiros(raiz = document.documentElement) {
  for (const [n, [, x, y, reserva]] of Object.entries(PONTEIROS)) {
    const fim = `${x} ${y}, ${reserva}`, denso = `image-set(${url(n, 32)} 1x, ${url(n, 64)} 2x) ${fim}`;
    raiz.style.setProperty('--cur-' + n, CSS.supports('cursor', denso) ? denso : `${url(n, 32)} ${fim}`);
  }
}
