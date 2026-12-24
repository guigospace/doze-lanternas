# Doze Lanternas

Jogo de sobrevivência em voxel, em terceira pessoa, para navegador. Você cria um tributo de um dos doze distritos de Meridara, treina, enfrenta a entrevista na capital e tenta ser o último de pé na 41ª Vigília.

**Jogar:** https://guigospace.github.io/doze-lanternas/

Funciona com teclado e mouse, controle de Xbox e toque no celular (na horizontal).

## Rodar no computador

```
npm install
npm run dev
```

Abra http://localhost:5180. Para abrir no celular, no mesmo Wi-Fi: `npm run dev -- --host`.

- `npm run testar`: testes automáticos
- `npm run build`: versão final em `dist`

## Feito com

[guigo-voxel-engine](https://github.com/guigospace/guigo-voxel-engine), [guigo-voxel-rig](https://github.com/guigospace/guigo-voxel-rig), [guigo-voxel-character-creator](https://github.com/guigospace/guigo-voxel-character-creator), [guigo-voxel-creature-creator](https://github.com/guigospace/guigo-voxel-creature-creator) e [Three.js](https://threejs.org).

Mundo, personagens, textos e música são originais. O plano técnico está em [PLANO.md](PLANO.md).
