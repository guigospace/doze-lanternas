import { Jogo } from './core/jogo.js';
import { estadoDeTeste } from './core/estado.js';
const jogo = window.__jogo = new Jogo();
const q = new URLSearchParams(location.search);
// ?cena=trem&distrito=4&semente=7 abre direto num capítulo com um tributo de teste
if (q.get('cena')) { jogo.estado = estadoDeTeste(+q.get('distrito') || 4, q.get('semente') || 'teste'); jogo.irPara(q.get('cena'), Object.fromEntries(q)); }
else jogo.irPara('titulo');
