// minigames.mjs — junta a página de minigames num arquivo só, que abre com dois cliques, sem servidor: node ferramentas/minigames.mjs [saida.html]
import { build } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
process.env.NODE_ENV = 'development';   // mantém os acessos de teste das cenas
const saida = resolve(process.argv[2] || 'entregas/minigames.html');
const { output } = await build({ mode: 'development', logLevel: 'error', build: { write: false, minify: true, assetsInlineLimit: 1e8, cssCodeSplit: false, modulePreload: false, rollupOptions: { input: 'minigames.html', output: { inlineDynamicImports: true } } } });
const html = output.find((o) => o.fileName.endsWith('.html')).source, js = output.filter((o) => o.type === 'chunk'), css = output.filter((o) => o.fileName.endsWith('.css')).map((o) => o.source).join('\n'), sobra = output.filter((o) => o.type === 'asset' && !/\.(html|css)$/.test(o.fileName)).map((o) => o.fileName);
if (js.length !== 1 || sobra.length) throw new Error(`não coube num arquivo só: ${js.length} scripts, sobra ${sobra}`);
const pagina = html.replace(/<script type="module"[^>]*src=[^>]*><\/script>/g, '').replace(/<link rel="stylesheet"[^>]*>/g, '').replace('</head>', () => `<style>${css.replace(/<\/style/gi, '<\\/style')}</style></head>`).replace('</body>', () => `<script type="module">${js[0].code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}</script></body>`);
mkdirSync(dirname(saida), { recursive: true }); writeFileSync(saida, pagina); console.log(saida, (pagina.length / 1e6).toFixed(1) + ' MB');
