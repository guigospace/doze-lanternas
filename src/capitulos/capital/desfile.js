// desfile.js — seis fotos na passarela: a moldura fecha, o jogador escolhe a pose e aperta na hora do clarão.
import { sorteador, limitar, suave } from '../../core/util.js';
import { LUGAR } from './cidade.js';
export const POSES = { KeyA: ['carisma', 'PoseAberta', 'Braços abertos', 'A'], KeyS: ['intimidacao', 'PoseDura', 'Encarar', 'S'], KeyD: ['astucia', 'PoseMeia', 'Meia-volta', 'D'] };
const GRITO = { carisma: ['Abre os braços!', 'Mostra o traje inteiro!', 'Braços abertos, por favor!', 'Abre bem esses braços!', 'Deixa a gente ver a roupa toda!', 'Os dois braços, vai!'], intimidacao: ['Faz cara feia!', 'Encara a câmera!', 'Agora uma cara de dar medo!', 'Olha bem sério pra cá!', 'Sem sorriso nessa!', 'Encara como se fosse a arena!'], astucia: ['Dá uma viradinha!', 'Mostra as costas!', 'Vira de lado!', 'Agora de costas!', 'Dá uma voltinha!', 'Quero ver o traje por trás!'] };
export async function desfilar({ jogo, jogador, corte, plateia, luzFlash }) {
  const P = LUGAR.passarela, a = jogador.ator, r = sorteador('desfile' + jogo.tempo), soma = { carisma: 0, intimidacao: 0, astucia: 0 }, n = 6;
  corte.comecar(); corte.el?.remove(); a.pos.set(0, P.y, P.z0 + .4); a.rot = 0;
  const ui = jogo.ui.el('div', { id: 'desfile', html: `<div class="grito">Faça a pose que os fotógrafos pedirem, na hora em que a moldura fechar</div><div class="alvo"></div><div class="anel"></div><div class="nota"></div><div class="teclas">${Object.entries(POSES).map(([k, p]) => `<span data-k="${k}" data-toca="${k}"><span class="tecla">${p[3]}</span> ${p[2]}</span>`).join('')}</div>` }), fl = jogo.ui.el('div', { id: 'flash' });
  const desmapear = jogo.entrada.controle.mapear({ X: 'KeyA', A: 'KeyS', B: 'KeyD' });
  const anel = ui.querySelector('.anel'), grito = ui.querySelector('.grito'), nota = ui.querySelector('.nota'); anel.style.opacity = ui.querySelector('.alvo').style.opacity = 0;
  let ultima = null, z0 = a.pos.z; const olho = (z, lado, k) => { jogo.camera.position.set(lado * (1.9 - k * .5), 1.75, z + 4.1 - k * .35); jogo.camera.lookAt(0, 1.45, z); };
  olho(a.pos.z, 1, 0); await jogo.ui.comecar('Desfile', `São ${n} fotos. A cada foto, os fotógrafos pedem uma pose. Uma moldura vai fechando: aperte o botão da pose quando ela encostar no quadrado. Não repita a mesma pose duas vezes seguidas.`);
  await jogo.animar(1.2, (k) => { olho(a.pos.z, 1, k); });
  for (let i = 0; i < n; i++) {
    const z = P.z0 + 1.4 + (i + 1) * 1.45, lado = i % 2 ? 1 : -1, pede = r.chance(.75) ? r.de(['carisma', 'intimidacao', 'astucia']) : null, dur = 1.55 - i * .075;
    nota.textContent = ''; a.soltar(); a.rot = 0; a.laco('Walk', .15, 1.1); grito.textContent = pede ? r.de(GRITO[pede]) : 'Pose livre!'; if (pede) jogo.audio.tocar('multidao', { vol: .35 });
    await jogo.animar(1.05, (_, k) => { a.pos.z = z0 + (z - z0) * k; olho(a.pos.z, -lado + 2 * lado * suave(k), 0); }); z0 = z; a.laco('Idle', .1);
    ui.querySelector('.alvo').style.opacity = anel.style.opacity = 1; let feito = null, t = 0;
    await jogo.animar(dur + .22, (_, k) => {
      t = k * (dur + .22); olho(z, lado, k); anel.style.transform = `scale(${Math.max(.8, 1 + (1 - t / dur) * 1.9)})`; anel.style.borderColor = Math.abs(t - dur) < .1 ? '#fff' : '';
      if (!feito) for (const c of Object.keys(POSES)) if (jogo.entrada.pressionou(c, true)) { feito = { c, erro: t - dur }; a.tocar(POSES[c][1], { manter: true, vel: 2.2 }); jogo.audio.tocar('clique'); }
    });
    ui.querySelector('.alvo').style.opacity = anel.style.opacity = 0; const e = feito ? Math.abs(feito.erro) : 9; let q = e < .09 ? 1 : e < .2 ? .6 : e < .36 ? .25 : 0, txt = q === 1 ? 'Na hora!' : q > .5 ? 'Boa foto' : q ? 'Foto tremida' : feito ? 'Fora de hora' : 'Você não fez pose';
    if (feito) { const s = POSES[feito.c][0]; if (feito.c === ultima && q) { q *= .45; txt += ', mas pose repetida'; } if (pede === s && q) { q *= 1.4; txt += '. Era a pose pedida'; } soma[s] += q; ultima = feito.c; }
    ui.querySelectorAll('.teclas > span').forEach((s) => s.classList.toggle('gasta', s.dataset.k === ultima)); nota.textContent = txt; nota.style.color = q >= .6 ? '' : 'var(--papel2)'; plateia.animo = limitar(plateia.animo + (q >= .6 ? .16 : -.14), .1, 1);
    jogo.audio.chiado(5200, .12, { vol: .3 }); jogo.audio.tocar(q >= .6 ? 'bom' : 'erro', { vol: .5 }); luzFlash.position.set(lado * 2, 2, z + 3); jogo.animar(.4, (k) => { fl.style.opacity = (1 - k) * (q ? .75 : .25); luzFlash.intensity = (1 - k) * 60; }); await jogo.esperar(.75);
  }
  a.tocar('Reverencia', { manter: true }); jogo.audio.tocar('multidao'); grito.textContent = ''; nota.textContent = ''; await jogo.animar(1.8, (k) => olho(z0, 1, k)); a.soltar(); desmapear(); ui.remove(); fl.remove(); luzFlash.intensity = 0; corte.acabar();
  a.pos.set(3.2, 0, P.z1 - .6); plateia.animo = .35; return soma;
}
