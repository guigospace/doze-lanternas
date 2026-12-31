# Relatório sobre o `guigo-voxel-world-creator`

Uso real: doze vilas, a capital, interiores e a arena de um jogo, com `guigo-voxel-engine` 0.4.1. Hoje o jogo usa o commit `c362b35`. As medidas das seções 2 a 5 foram feitas no `50c5539` e não foram repetidas. `f` é o fator passado ao `Voxels.reduce()`.

**Correção da versão anterior deste relatório:** ela reclamava de peças que vêm sempre nas casas prontas (chaminé, toldo, hera). Essas construções são exemplos, e isso não é defeito. Com o `buildingKit`, fizemos uma casa própria com quatro telhados: abóbada, sino, beiral curvo e mansarda.

## 1. Kit de construção e céu

- O `buildingKit` resolve casas próprias, mas é fácil não perceber que ele existe. Vale dar destaque a ele no README principal, com um exemplo de telhado diferente.
- `startKit`, usado no exemplo do README do kit, não está no `buildingKit` exportado. É preciso repetir `makeStyle` + `new BuildingKit`.
- `roof()` só aceita os tipos prontos. Sugestão: aceitar um perfil próprio (`profile: [[0, 0], [0.4, 0.7], [1, 1]]`), como `GAMBREL` e `SWEPT` já são por dentro. Hoje é preciso refazer casca, empenas e acabamento à mão.
- `SkyDome` (céu com nuvens em blocos e sol) não é exportado em `/render`. Para usar só o céu, sem o mundo gerado, foi preciso escrever outro.

## 2. Forma

- `tree`: nada abaixo de `y = 0`, então flutua em terreno em degraus. Sugestão: raízes ou um parâmetro de profundidade.
- `tree` `dead` (altura 4 a 5): galhos ligados só pela quina.
- `tree` `jungle` (altura 5,6 a 6): bola de folhas solta junto ao tronco.
- `fern {size: .9}`: começa 0,1 m acima do chão.
- `windmill {height: 8.5, condition: 'ruined'}`: corpo cerca de 0,75 m fora do centro em `z`.
- Textura de tijolo em superfície redonda vira listras verticais a 45°.

## 3. Colisão

- `windmill {height: 9, look: 'plaster', gallery: true}`: as caixas incluem as pás paradas. Sugestão: deixar de fora as partes com `motion` do tipo `spin`.

## 4. Detalhe reduzido

- `townhouse` elegante perde a cor da parede em `f: 2`; o de enxaimel perde as vigas em `f: 4`.
- `warehouse` perde a corda do guincho em `f: 3`.
- `windmill` com `gallery: true`: o guarda-corpo vira blocos soltos em `f: 3`.

## 5. Peso e velocidade

| Peça | Triângulos |
|---|---|
| `windmill` de pedra | 78 mil |
| `warehouse` | 46 mil |
| `woodpile` largura 3, com telhado | 16 mil |
| `cactus` `barrel` | 4,9 mil |

- Texturas de vários tons pesam muito: uma tapeçaria caiu de 13,2 mil para 1,1 mil triângulos com cor lisa.
- `Voxels.reduce()` (do `guigo-voxel-engine`) leva de 300 a 400 ms com 100 mil voxels, por causa da etapa `bridges`.

## 6. Menores

- `shop`, `blacksmith`, `bakery` e `warehouse` recebem `wallTexture` (e `shop` e `warehouse`, `roofTexture`) e ignoram sem aviso. Mesmo sendo exemplos, um erro ajudaria.
- Ids de textura só aceitam `snake_case`; vale documentar.
