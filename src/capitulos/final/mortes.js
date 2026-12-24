// mortes.js — a lista "quem matou quem" das telas de vitória e de derrota.
const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** HTML da lista, na ordem das mortes; na derrota, mostra também quem continuava vivo. */
export function listaDeMortes(jogo, { vivos = false } = {}) {
  const e = jogo.estado, esc = (t) => jogo.ui.escapar(String(t)), l = e.mortes || []; if (!l.length) return '';
  const como = (m) => {
    if (!m.por) return maiuscula({ fome: 'morreu de fome', sede: 'morreu de sede', frio: 'morreu de frio' }[m.causa] || (/^(na|no|numa|num|com|por|lutando) /.test(m.causa) ? `morreu ${m.causa}` : `causa: ${m.causa}`));
    if (m.por.ehCriatura) return `Ataque de ${esc(m.por.nome.toLowerCase())}`;
    return m.por.ehJogador ? '<b>Você matou</b>' : `Morto por ${esc(m.por.nome)} <i>(distrito ${m.por.distrito})</i>`;
  };
  const fora = new Set(l.map((m) => m.id)), resto = vivos ? e.elenco.filter((t) => !t.ehJogador && !fora.has(t.id)) : [];
  return `<section class="mortes"><h2>Quem matou quem</h2><ol>${l.map((m, i) => `<li${m.ehJogador ? ' class="eu"' : ''}><span>${24 - i}º</span><div><b>${esc(m.nome)}</b> <i>distrito ${m.distrito}, dia ${m.dia}</i><small>${como(m)}</small></div></li>`).join('')}</ol>${resto.length ? `<p>Ainda estavam vivos: ${resto.map((t) => `${esc(t.nome)} (${t.distrito})`).join(', ')}.</p>` : ''}</section>`;
}
