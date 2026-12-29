// Criador: 1) mapa de Meridara e escolha (ou sorteio) do distrito; 2) aparência e nome do tributo.
import './estilo.css';
import { definirTributo } from '../../core/estado.js';
import { roupaDoDistrito } from '../../dados/tributos.js';
import { distrito } from '../../dados/distritos.js';
import { sorteador } from '../../core/util.js';
import { criarMapa } from './mapa.js';
import { criarTributo, rostoAleatorio } from './tributo.js';
export default async function (jogo) {
  // O rosto e o nome vivem aqui: ir e voltar do mapa não apaga nada.
  const ficha = { nome: '', sugerido: true, rosto: rostoAleatorio(), roupa: null, distritoId: null };
  let etapa = null, trocando = false;
  const cap = {
    cena: null, pausavel: false,
    atualizar(dt) { etapa.atualizar(dt); },
    iniciar() { etapa.entrar(); },
    sair() { etapa.sair(); mapa.livrar(); jogo.camera.clearViewOffset(); jogo.camera.near = .08; jogo.camera.updateProjectionMatrix(); },
  };
  const mapa = criarMapa(jogo, { aoEscolher: (id) => trocar(() => { if (id !== ficha.distritoId) ficha.roupa = roupaDoDistrito(distrito(id), sorteador(jogo.estado.semente), { ela: ficha.rosto.breasts }); ficha.distritoId = id; return criarTributo(jogo, ficha, { aoVoltar: () => trocar(() => mapa), aoConfirmar }); }) });
  async function trocar(criar) {
    if (trocando) return; trocando = true; await jogo.ui.cortina(true, .35);
    etapa.sair(); jogo.camera.clearViewOffset(); etapa = criar(); cap.cena = etapa.cena; etapa.atualizar(0); etapa.entrar();
    await jogo.ui.cortina(false, .45); trocando = false;
  }
  function aoConfirmar() { if (trocando) return; trocando = true; definirTributo(jogo.estado, { nome: ficha.nome, config: { ...ficha.rosto, ...ficha.roupa }, distritoId: ficha.distritoId }); jogo.irPara('distrito'); }
  etapa = mapa; cap.cena = mapa.cena; mapa.atualizar(0); jogo.audio.musica('noite');
  window.__criador = { ficha, mapa, get etapa() { return etapa; } };
  return cap;
}
