# Doze Lanternas

Jogo de sobrevivência em voxel, em terceira pessoa, para navegador. Você cria um tributo de um dos doze distritos de Meridara, treina, enfrenta a entrevista na capital e tenta ser o último de pé na 41ª Vigília.

**Jogar:** https://guigospace.github.io/doze-lanternas/

Funciona com teclado e mouse, controle de Xbox e toque no celular (na horizontal).

## Atalhos da bolsa

O jogo não para com a bolsa aberta, então cada ação é um gesto só.

| Ação | Controle de Xbox | Teclado e mouse | Toque |
| --- | --- | --- | --- |
| Usar, equipar ou pegar | A | clique direito (no baú, clique) | toque no item e Usar (no baú, toque) |
| Largar ou deixar no baú | Y | arrastar para fora ou para o baú | toque no item e Largar |
| Trocar de lugar ou com o baú | RT no item, A no destino | arrastar um sobre o outro | toque no item, Mover e destino |
| Ir do baú para a bolsa (ou para as abas) | LB e RB | mouse | toque |
| Pegar tudo do baú | Y, com o foco no baú | E ou clique direito no baú | botão |
| Pegar o que já tenho | LT | R | botão |
| Pôr num atalho | alavanca direita ↑→↓← | 1 a 6 com o mouse no item | toque no item e 1 a 4 |
| Organizar | X | G | botão |

Com a bolsa cheia, pegar um item do baú pede qual deixar no lugar. Organizar junta as pilhas e ordena por tipo, sem mexer no que já está nos atalhos nem no que está na mão. Materiais e flechas saem dos atalhos, porque não dá para usá-los direto.

## Rodar no computador

```
npm install
npm run dev
```

Abra http://localhost:5180. Para abrir no celular, no mesmo Wi-Fi: `npm run dev -- --host`.

- `npm run testar`: testes automáticos
- `npm run build`: versão final em `dist`
- `node ferramentas/combate.mjs`: gera `entregas/combate.html`, página única para testar o combate (com o servidor ligado, abra `/combate.html`)

## Feito com

[guigo-voxel-engine](https://github.com/guigospace/guigo-voxel-engine), [guigo-voxel-rig](https://github.com/guigospace/guigo-voxel-rig), [guigo-voxel-character-creator](https://github.com/guigospace/guigo-voxel-character-creator), [guigo-voxel-creature-creator](https://github.com/guigospace/guigo-voxel-creature-creator), [guigo-voxel-world-creator](https://github.com/guigospace/guigo-voxel-world-creator) (cenários) e [Three.js](https://threejs.org).

Mundo, personagens, textos e música são originais. O plano técnico está em [PLANO.md](PLANO.md).

## Cabelos e roupas

Tudo sai de `src/dados/guardaroupa.js`: o que cada distrito veste, o uniforme da arena, a moda da capital e o que a aba Roupa do criador oferece. Moradores e tributos usam sobretudo peças do nível `detailed` do guigo-voxel-character-creator, mais leves. `testes/guardaroupa.test.mjs` confere se cada peça citada existe no pacote.

## Modo debug

Abra o jogo com `?debug` no fim do endereço. O painel (F2 ou o botão "Debug") deixa começar em qualquer capítulo, montar um tributo de teste e usar cheats. O salvamento é separado e não mexe no jogo salvo normal.

## Rivais, estudo e ringue

- **Personalidades:** todo rival tem uma das 11 (`src/dados/estilos.js`). O comportamento fica em `src/arena/luta/`.
- **Estudar rivais:** no trem ou na Capital. Facilita a aliança, libera a habilidade do companheiro, permite apostar em um alvo e ajuda a achar e combater o rival na arena (`src/dados/estudo.js`).
- **Ser estudado:** de 2 a 12 rivais estudam o jogador, conforme o carisma da entrevista.
- **Combate:** só o escudo apara sem dano; com arma, passa de 10% a 60% conforme o peso das duas. A velocidade de ataque dos rivais sai da nota, do Lutador, do peso da arma e das vitórias com ela (`src/arena/luta/ritmo.js`). Os golpes de espada, lança e bastão ficam em `src/arena/luta/peso.js`.
- **Ataque repetido:** cada golpe seguido do jogador aumenta a chance de o rival aparar o próximo (15%, 35%, 55%, 75%, 90%). O golpe segurado não é aparado, só bloqueado. O tranco no rival diminui a cada golpe seguido. Depois de 5 golpes sem meio segundo de pausa, os do jogador ficam 40% mais lentos (sem gastar fôlego).
- **Golpe firme:** quem já está descendo uma arma mais pesada não perde o golpe ao ser atingido por uma mais leve.
- **Ringue:** no salão das alianças, treino livre contra hologramas (`src/ringue/`).
- **Páginas de teste em arquivo único:** `node ferramentas/combate.mjs` e `node ferramentas/minigames.mjs` geram `entregas/combate.html` e `entregas/minigames.html`.
