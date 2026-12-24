// laco.js — roda uma função por quadro dentro do relógio do jogo (respeita a pausa) sem depender do capítulo.
/** fn(dt, t) por quadro, ANTES do capitulo.atualizar. Devolver algo !== undefined encerra com esse valor. Erro rejeita. */
export function laco(jogo, fn) {
  return new Promise((ok, falha) => {
    let ant = jogo.tempo, t = 0;
    const a = { t: 0, dur: 1e9, ease: (k) => k, ok() {}, fn() {
      const dt = Math.max(0, jogo.tempo - ant); ant = jogo.tempo; t += dt;
      const fim = (f, v) => { const i = jogo.anims.indexOf(a); if (i >= 0) jogo.anims.splice(i, 1); a.t = 0; f(v); };
      let r; try { r = fn(dt, t); } catch (e) { fim(falha, e); return; }
      if (r !== undefined) fim(ok, r);
    } };
    jogo.anims.push(a);
  });
}
