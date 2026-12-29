# Relatório de problemas nos pacotes de personagem

Versões: `guigo-voxel-character-creator` 0.3.1, `guigo-voxel-rig` 0.4.0, three 0.187.
Todas as medidas foram feitas em Node, só com os pacotes, sem código do jogo.

## 1. Erro: `Sit` fica em pé quando o corpo usa saia

**Onde:** `character-creator/src/animations/actions.js` (clipe `Sit`) com `src/skirt.js` (`legLimits` / `limitLegs`).

**Reproduzir:**

```js
const p = createCharacter({ bottom: 'panelSkirt' });
const t = p.clips.Sit.tracks.find((t) => t.name === 'Quadril.position');
console.log(t.values.slice(-3)); // y = 0,58: a mesma altura de quem está em pé
```

**Pose final do `Sit`** (em pé, o quadril fica a 0,57 m):

| `bottom` | Perna | Altura do quadril | Resultado |
|---|---|---|---|
| `pants`, `shorts` | -86° | 0,10 m | correto |
| `pleatedSkirt` | -22° | 0,55 m | quase em pé |
| `sarong` | -6° | 0,58 m | em pé |
| `panelSkirt`, `longSkirt` | -4° | 0,58 m | em pé |

**Causa:** as pernas são limitadas ao que cabe na saia, e o osso `Saia` nunca é animado. Como a altura do quadril é medida com as pernas já limitadas, o corpo não desce.

**Esperado:** quem usa saia senta como quem usa calça: quadril perto de 0,10 m e pernas perto de -86°.

**Sugestão:** no `Sit`, girar o osso `Saia` junto com as pernas e não aplicar o limite a esse clipe. No jogo, contornei assim: `Saia` a -80°, pernas a -86° e quadril a 20% da altura em pé. Ficou bom com `pleatedSkirt`.

**Teste sugerido:** para todo `bottom`, a altura final do quadril no `Sit` deve ser menor que 40% da altura em pé.

## 2. Falta: pose de sentar em cadeira

O `Sit` atual é só de chão, com as pernas esticadas para a frente. Em cadeira, banco ou sofá fica estranho.

**Sugestão:** um clipe novo (por exemplo, `SitChair`) em que `y = 0` do personagem seja o topo do assento. Valores usados no jogo: pernas a -70°, `Saia` a -66° e quadril a 24% da altura em pé. Também precisa funcionar com saia.

## 3. Desempenho: trocar só a arma refaz o corpo inteiro no personagem com LOD

**Onde:** `rig/src/lod.js`, `buildCharacterLOD`, no `updateConfig` estendido (`update(values, { ...options, all: true, sources: src })`).

**Medida** (40 trocas entre `sword1H` e `axe1H`, sem cache de personagem):

| Personagem | Mediana por troca |
|---|---|
| Sem LOD | 0,1 ms |
| Com LOD | 18,5 ms |

Um quadro a 60 fps tem 16,7 ms. Com vários personagens se armando ao mesmo tempo, o jogo trava.

**Causa:** `all: true` refaz todas as partes e depois os níveis reduzidos. As armas nem entram neles: `buildLevels` as trata como `extras`, visíveis em todos os níveis.

**Sugestão:** quando só mudarem campos de arma, não usar `all: true` nem refazer os níveis; apenas atualizar a lista de `extras`. No jogo, chamo direto o `updateConfig` original nesse caso. As malhas visíveis ficaram com a mesma contagem de vértices nos três níveis, em três trocas testadas.

**Cuidado:** a lista `extras` também controla a sombra das armas nos níveis distantes, então precisa receber as malhas novas.

## O que não é erro do pacote

O personagem deslizando ao mirar com o arco era do jogo: tocávamos o `Aim`, que é de corpo inteiro, enquanto o corpo andava. Já corrigimos do nosso lado.
