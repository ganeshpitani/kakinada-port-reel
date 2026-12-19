// Render one still of a page.  node tools/still.mjs <page relative to project> <out.png> [t=0] [w=540] [h=960] [guides=0]
import { fileURLToPath } from 'url'; import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [page, out, t = '0', w = '540', h = '960', guides = '0'] = process.argv.slice(2);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.otf': 'font/otf', '.ttf': 'font/ttf', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, res) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  res.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).on('error', () => { console.log('404', f); res.statusCode = 404; res.end(); }).pipe(res);
}).listen(0);
const port = srv.address().port;
const br = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const p = await br.newPage(); await p.setViewport({ width: +w, height: +h });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('page:', m.text()); });
  await p.goto(`http://localhost:${port}/${page}${page.includes('?') ? '&' : '?'}w=${w}&h=${h}`); await p.waitForFunction('window.ready', { timeout: 60000 });
  const tw = Date.now(); await p.evaluate(`renderAt(${t}); gl_finish && gl_finish()`).catch(() => p.evaluate(`renderAt(${t})`)); const warm = Date.now() - tw;
  const t0 = Date.now();
  for (let i = 0; i < 5; i++) await p.evaluate(`renderAt(${+t + i / 30}); (document.querySelector('canvas').getContext('webgl2')||{finish(){}}).finish()`);
  const ms = (Date.now() - t0) / 5;
  await p.evaluate(`renderAt(${t})`);
  console.log(`build ${Math.round(await p.evaluate('window.buildMs || 0'))} ms, first frame (compile) ${warm} ms`);
  await p.evaluate(`decorate && decorate(${guides === '1'})`);
  const ts = Date.now(); await p.screenshot({ path: out, clip: { x: 0, y: 0, width: +w, height: +h } }); console.log(`capture incl. readback+PNG ${Date.now() - ts + Math.round(ms)} ms/frame`);
  console.log('saved', out, `render ${ms.toFixed(0)} ms/frame`, JSON.stringify(await p.evaluate('window.shipBox || window.info || null')));
} finally { await br.close(); srv.close(); }
