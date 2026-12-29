# Soluções do jogo para os limites dos motores

Os arquivos em `src/` são cópias da versão local do jogo, com as mesmas pastas. Os motores não foram alterados.
Os números depois do nome do arquivo são as linhas. Alguns arquivos dependem de outros do jogo que não estão aqui:
servem para consulta e para levar as soluções aos motores, não rodam sozinhos.

## 1. Criador de personagens (guigo-voxel-character-creator)

| Problema | Solução | Onde |
|---|---|---|
| Rosto some de longe | A cabeça fica fora da redução e aparece inteira em todos os níveis | `src/core/rosto.js` 6, 14-21 |
| Pulo atrasado | Animação `Salto`, sem agachar, esticada para durar o tempo do voo; joelhos cedem ao pousar | `src/core/clipes.js` 8-17; `src/core/ator.js` 80-82, 121, 127 |
| Corrida com escudo dura | Animação `Correr`: mistura a corrida com a pose de defesa e balança os braços | `src/core/clipes.js` 18-25; `src/core/ator.js` 100 |
| Um só ataque por arma | `Golpe2` e `Golpe3`, derivados do `Attack` da arma | `src/arena/luta/clipes.js` 19-20; `src/arena/luta/golpes.js` 17 |
| Sem guarda sem escudo | `Guarda`, derivada do `Idle` | `src/arena/luta/clipes.js` 21; `src/arena/luta/golpes.js` 129 |
| Sem agachar, escalar e nadar | `Agachado`, `AndarAgachado`, `Escalar`, `Nadar` | `src/arena/luta/clipes.js` 22-25; `src/arena/luta/controle.js` 62-63; `src/arena/luta/escalar.js` 52 |

## 2. Rig (guigo-voxel-rig)

| Problema | Solução | Onde |
|---|---|---|
| Vira para o lado errado ao trocar de arma ou roupa | Ordem de rotação `YXZ` no corpo | `src/core/ator.js` 24-25 |
| LOD cedo demais | Distâncias maiores: pessoas 40/90 m, criaturas 28/65 m, bichos 24/60 m, capital cerca de 20/55 m | `src/core/ator.js` 19; `src/arena/modulos/criaturas.js` 19; `src/capitulos/distrito/gente.js` 47; `src/capitulos/capital/comum.js` 116-119 |
| LOD só considera metros | SEM SOLUÇÃO para personagens; só amenizado pelas distâncias maiores | - |
| Troca de LOD brusca | SEM SOLUÇÃO para personagens; só amenizado pelas distâncias maiores | - |
| Travada ao trocar de arma | Animações divididas por silhueta (sem contar o cabelo), preparadas no carregamento; rivais só usam armas já prontas | `src/core/rosto.js` 7-13; `src/arena/modulos/tributos.js` 40-46; `src/arena/luta/cerebro.js` 191-197; `src/capitulos/arena/index.js` 30 |
| Animações extras presas à arma antiga | Refeitas a cada troca, com reaproveitamento das já feitas | `src/arena/luta/clipes.js` 13-29; `src/arena/modulos/combate.js` 34; `src/core/ator.js` 68-75 |

## 3. Engine de voxels (guigo-voxel-engine)

| Problema | Solução | Onde |
|---|---|---|
| Posição quebrada aceita sem aviso | Arredonda antes de desenhar | `src/capitulos/capital/trajes.js` 50 |
| Sem transição suave entre níveis | Os dois níveis se misturam ponto a ponto | `src/arena/mundo/visual.js` 10-32, 48, 60 |
| Sem folga na troca | Perto do limite, o item é desenhado nos dois níveis | `src/arena/mundo/visual.js` 35, 48 |
| Desenha o que está fora da câmera | Corte pelo campo de visão, item a item | `src/arena/mundo/visual.js` 47 |
| Não remove um item | Marca de visível ou escondido por item | `src/arena/mundo/visual.js` 38, 46, 101-102 |
| Sem vento nem variação de cor | Feitos no shader | `src/arena/mundo/visual.js` 21-22, 28 |

## Teste

`testes/motor.mjs` mostra vários destes problemas nos motores puros. Copie para a raiz de um projeto com os pacotes
instalados e rode `node motor.mjs`.
