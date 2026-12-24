// foto.mjs — abre o jogo num Chrome sem janela, roda um roteiro e tira fotos. Cada execução tem o próprio servidor.
//   node ferramentas/foto.mjs --cena=trem [--url="distrito=3&bioma=gelo"] [--espera=3] [--saida=.capturas/trem.png] [--js="expr"] [--roteiro=.capturas/x.mjs]
// roteiro: export default async ({ page, foto, js, tecla, segurar, esperar, avancar }) => { … }
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const a = Object.fromEntries(process.argv.slice(2).map((x) => { const m = x.match(/^--([^=]+)(?:=([\s\S]*))?$/); return [m[1], m[2] ?? true]; }));
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(existsSync);
const limite = setTimeout(() => { console.error('tempo esgotado'); process.exit(2); }, (+a.limite || 100) * 1000);
const srv = await createServer({ server: { port: 5200 + Math.floor(Math.random() * 700), hmr: false, watch: null }, logLevel: 'error' }); await srv.listen();
const nav = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--window-size=1280,720'], defaultViewport: { width: 1280, height: 720 } });
let erros = 0;
try {
  const page = await nav.newPage();
  page.on('console', (m) => { if (['error', 'warn'].includes(m.type())) { if (m.type() === 'error') erros++; console.log(`[${m.type()}]`, m.text().slice(0, 600)); } });
  page.on('pageerror', (e) => { erros++; console.log('[exceção]', String(e.stack || e).slice(0, 800)); });
  const q = [a.cena ? `cena=${a.cena}` : '', a.url || ''].filter(Boolean).join('&');
  await page.goto(`${srv.resolvedUrls.local[0]}?${q}`);
  await page.waitForFunction(() => window.__jogo?.cap && !window.__jogo.trocando, { timeout: 60000 });
  const esperar = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const js = (e) => page.evaluate(e), tecla = (k) => page.keyboard.press(k, { delay: 60 });
  const segurar = async (k, s) => { await page.keyboard.down(k); await esperar(s); await page.keyboard.up(k); };
  const foto = async (arq = a.saida || `.capturas/${a.cena || 'titulo'}.png`) => { mkdirSync(dirname(arq), { recursive: true }); await page.screenshot({ path: arq }); console.log('foto:', arq); };
  const avancar = (s) => page.evaluate((n) => window.__jogo.avancar(n), s);
  await esperar(+a.espera || 2);
  if (a.js) console.log(JSON.stringify(await js(a.js), null, 1));
  if (a.roteiro) await (await import(pathToFileURL(resolve(a.roteiro)))).default({ page, foto, js, tecla, segurar, esperar, avancar }); else await foto();
  console.log('fps', Math.round(await js('__jogo.fps')), 'chamadas', await js('__jogo.render.info.render.calls'), 'tri', await js('__jogo.render.info.render.triangles'), 'erros', erros);
} catch (e) { console.error(e); erros++; } finally { await nav.close(); await srv.close(); clearTimeout(limite); }
process.exit(erros ? 1 : 0);
