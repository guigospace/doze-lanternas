# Doze Lanternas — plano e contratos

Jogo **original** do gênero "torneio de tributos". O mundo é próprio: nação **Meridara**, capital **Auréola**, o torneio é a **Vigília**
(41ª edição). Quem comanda a arena são os **Arquitetos**. O centro de suprimentos é a **Coroa** (anel de monólitos com caixas no meio).
Presentes de patrocinadores descem em **lanternas-balão**. O sorteio é a **Cerimônia das Lanternas**.
**Proibido**: nomes, personagens, símbolos, frases, trajes, cenas ou cenários reconhecíveis de livros, filmes ou jogos existentes
(nada de pássaro-símbolo, saudação de dedos, vestido em chamas, chifre dourado, paraquedas prateado, frase de sorte, voluntária no lugar da irmã etc.).
Texto do jogo em português do Brasil, com acentos, frases curtas, tom seco com humor ácido na capital.

**Visual**: índigo-noite, papel, vermelhão e âmbar (variáveis em `src/core/estilo.css`; use-as). Títulos em Grenze Gotisch, texto em Alegreya Sans. Tudo voxel.
**Regra de ouro**: toda ação importante exige habilidade ou decisão do jogador (ritmo, mira, tempo, risco). Nada de "clicou, está pronto".

## Fluxo
titulo → prologo (livro de 5 imagens; também em "Ver prólogo") → criador → distrito (cap. 1: treino por tempo + Cerimônia) → trem (cap. 2) → capital (cap. 3: passeio) → entrevista (3 perguntas) → arena (cap. 4) → final (cap. 5, se venceu; o discurso fica em `estado.discurso`) → epilogo (volta, casa, um ano depois, futuro, resumo) ou derrota.
Troca com `jogo.irPara('nome')`. O estado salvo é `jogo.estado` (`src/core/estado.js`): `tributo`, `elenco` (24 fichas), `entrevista {carisma, intimidacao, astucia}` 0..1,
`lacos {parceiro, mentor}` 0..1, `dicas [string]`, `estatisticas`, `resultado {venceu, posicao, causa, dias}`.

## Núcleo (leia o código em src/core e src/dados; NÃO edite: se faltar algo, contorne no seu módulo e relate)
- Capítulo: `src/capitulos/<nome>/index.js`, `export default async (jogo, parametros) => ({ cena, iniciar?(), atualizar(dt), sair(), pausavel? })`. Exemplo completo: `src/capitulos/provas/index.js`.
- `Jogador`, `Interacoes` (jogador.js); `Ator` (ator.js: mover, irAte, tocar(clipe,{impacto,manter,vel}), laco, vestir, olharPara, p.setExpression); `Mundo` (mundo.js: circulo, caixa, alturaEm, aguaEm, chaoEm); `iluminar` (luz.js).
- `jogo.ui`: dialogo(nome, falas, {escolhas, ator, expressao}), legenda, aviso, objetivo, capitulo, painel, faixas, el, dica. `jogo.audio.tocar(nome,{vol,tom,dist})`, `.musica(clima)`, `.nota/.chiado` para sons novos. `jogo.animar(dur, fn)`, `jogo.esperar(s)`, `jogo.camadaCena({de,para,dur})`.
- Em cenas: `jogador.controle=false; jogador.semCamera=true; jogo.entrada.bloquear('cena', true); jogo.ui.faixas(true)` e o inverso no fim.
- `src/core/objetos.js`: arvore, pedra, caixote, barril, tocha, cerca, tufo (create / levels). Objetos novos: `Voxels` + `mesh`/`defineObject`/`LODInstances` do guigo-voxel-engine.
  Cor como string 'RRGGBB'. Último booleano `glow=true` = não iluminado. Agrupe cenário fixo num só `Voxels` ou use instâncias: alvo < 250 chamadas de desenho e 60 FPS.
- Clipes humanoides: Idle Walk Run Attack Jump Roll Hit Death Interact Sit (+ Aim com arco/besta, Block com escudo). Clipes novos: registerClips / p.addClip.
- Armas do criador (rightWeapon/leftWeapon): sword1H sword2H axe2H spear staff dagger bow crossbow shield. Sem arma = null.
- Documentação das engines: README.md em node_modules/guigo-voxel-*/ .

**Faróis:** `distrito/farois.js` (um por distrito, apagado; aceso só no epílogo) e `arena/mundo/farol*.js` (Coroa: escada externa, caixas raras no topo; `luta/escada.js` guia os rivais).
**Epílogo:** `destinoDoParceiro(estado)` diz `matou | aliado | neutro`. Em DEV: `?cena=epilogo&caso=matou|traiu|neutro|aliado&ato=volta|casa|depois|futuro|resumo&discurso=agradecer|desafiar|lembrar`.
**Toque:** `core/toque.js`; cada minijogo ou cena declara seus botões com `entrada.toque.usar({...})`.

## Arena (src/arena)
`capitulos/arena/index.js` (pronto) cria o mundo, a `Partida` e chama `instalar(partida)` de cada `src/arena/modulos/<nome>.js` → `{ atualizar(dt), sair(), ...API }`, guardado em `partida.modulos.<nome>`.
Ordem: combate, inventario, sobrevivencia, tributos, criaturas, perigos, presentes, noite, hud, roteiro. **Módulo de outro agente pode não existir ainda**: use `partida.modulos.x?.y?.()`.
Leia `src/arena/partida.js` (Combatente, Partida, relógio, eventos) e `src/dados/itens.js`.

### mundo — `src/arena/mundo/index.js`: `criarMundoArena(jogo, {semente, bioma?})` → estende `Mundo` com:
`cena, bioma {id, nome, frio(0..1 base), calor(0..1), criaturas:[ids], perigos:[ids]}`, `raio` (~150), `alturaEm(x,z)`, `aguaEm(x,z)` (profundidade),
`pedestais: 24 × {x,z,rot}` em volta da Coroa, `coroa {x,z,raio}`, `caixas: [{pos, qualidade 1..3, malha}]` (o inventário decide o conteúdo),
`recursos: [{id, tipo, pos, malha?, cheio, colher() , ...}]` com tipo ∈ arvore, pedra, arbustoFibra, bagas, bagasRuins, cogumelo, raiz, erva, resina, sucata, ninho; colher() some com o visual; `renascer(dt)` interno,
`cobertura(pos)` 0..1 (mato alto, sombra de copa), `esconderijos`, `temperaturaEm(pos, hora)` em °C, `pontoLivre(r, {min,max, longeDe?})` → {x,z}, `clima` ('limpo'|'chuva'|'neve'|'areia'|'nevoa') e `definirClima(c)`,
`atualizar(dt, partida)` (sol/lua/céu por partida.hora, partículas, LOD), `sair()`. Biomas: floresta, gelo, deserto, pantano, ilhas, ruinas. Pelo menos 5 marcos distintos por mapa.
### combate — `modulos/combate.js`: cria `partida.jogador` (Combatente com `.controle` = Jogador do core) no pedestal 0; chama `tique(dt)` de todos e `ator.atualizar` só do jogador.
API: `atacar(combatente, {alvo?|dir?, forte?})` usada também por tributos e criaturas; `esquivar(c, dir)`; `equipar(c, itemId)`; `criarCombatente(ficha|cfg, opções)`; `projetil(...)`; `travado` (alvo da mira).
### inventario — `modulos/inventario.js`: `inv {espacos[], adicionar(id,n)→sobra, remover(id,n), contar(id), arma, escudo, roupa}`, `soltar(pos, [{id,n}])` (saco no chão), saque de caixas/corpos (na tela: R ou LT = `pegarIguais(lista)`, completa as pilhas do que já está na bolsa), limite só por espaços e tamanho da pilha, atalhos 1–6, tela (Tab), fabricação (`RECEITAS`) com minijogo, usar itens.
### sobrevivencia — `modulos/sobrevivencia.js`: `fome, sede, calor` 0..100 (100 = bem), `comer(id)`, `beber(id)`, fogueira/abrigo colocáveis, coleta de recursos e pesca com minijogos, dormir.
### tributos — `modulos/tributos.js`: os 23 rivais; IA; alianças (`aliar(c)`). criaturas — `modulos/criaturas.js`: `soltar(id, pos, n, {alvo})`; toda caça tem fim (`LIMITE`, no topo do arquivo): depois o bicho volta para `c.casa`, descansa e esquece o alvo por um tempo.
### perigos — `modulos/perigos.js`: diretor dos Arquitetos; `disparar(id, pos)`; laços/estrepes do jogador (`armar(tipo,pos,dono)`). presentes — `modulos/presentes.js`: `popularidade` 0..100, `enviar(itemId, motivo)`. noite — `modulos/noite.js`: às 20h30, um tiro de canhão da Coroa por morto do dia, cada um lança uma lanterna com o emblema do distrito; de dia, o sino dobra a cada morte.
### hud — `modulos/hud.js`: vida, fôlego, fome, sede, calor, arma, bússola, vivos, dia/hora. roteiro — `modulos/roteiro.js`: contagem nos pedestais, objetivos, vitória/derrota → `estado.resultado`, `irPara('final'|'derrota')`.
### Eventos (`partida.eventos.em/emitir`)
dano{alvo,q,origem} · morte{quem,por,origem} · esquivou{alvo,origem} · barulho{pos,raio,quem} · anoiteceu/amanheceu{dia} · salva{mortos} · coletou{id,n} · fabricou{id,qualidade} · perigo{id,pos,raio,fase:'aviso'|'ativo'|'fim'} · presente{id,motivo} · alianca{com,fim?} · armou{tipo,pos}
### Entrevista na arena
carisma → presentes mais frequentes e melhores. intimidacao → rivais recuam mais e hesitam antes de atacar. astucia → avisos de perigo mais cedo, área marcada no HUD, perigos mais fracos.
### Teclas
WASD, mouse, Shift correr, Espaço pular, Ctrl agachar, **Alt ou Q esquivar**, Mouse0 golpe (segurar = forte), Mouse1(botão do meio)/R travar alvo, Mouse2 mirar/bloquear, E interagir, 1–6 atalhos, Tab inventário, F usar item rápido, X soltar armadilha. No saque: R (controle: LT) pega só o que já tenho.

## Conferência (obrigatória para cada agente)
`node ferramentas/foto.mjs --cena=<cap> --url="distrito=3&bioma=gelo&livre=1" --roteiro=.capturas/<seu>.mjs` (leia o arquivo; roteiro de exemplo: `.capturas/p.mjs`). Prefixe seus arquivos em `.capturas/` com o nome do seu módulo.
Olhe as fotos com Read, jogue pelo roteiro, corrija. Rode **uma instância por vez** (a máquina é dividida). `jogo.avancar(seg)` adianta o tempo sem desenhar. `window.__jogo`, `window.__partida`.
Só edite os seus arquivos. Não faça commit. Não instale pacotes. Não abra o navegador do app.
