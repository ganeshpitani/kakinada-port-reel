// Resumable frame renderer.  node tools/render.mjs [w=540] [h=960] [budgetSec=225] [outDir=work/frames540]
// Renders frame i at t = i/30 (time-driven, repeatable), skips frames already on disk, stops before the time budget.
import { fileURLToPath } from 'url'; import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [w = '540', h = '960', budget = '225', outRel = 'work/frames540'] = process.argv.slice(2);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(root, outRel); fs.mkdirSync(OUT, { recursive: true });
const FPS = 30, DUR = JSON.parse(fs.readFileSync(path.join(root, 'data/timings.json'))).duration, N = Math.ceil(DUR * FPS - 1e-6);
const name = (i) => path.join(OUT, `f_${String(i).padStart(5, '0')}.jpg`);
const todo = []; for (let i = 0; i < N; i++) if (!fs.existsSync(name(i))) todo.push(i);
if (!todo.length) { console.log(`DONE ${N}/${N} frames already rendered`); process.exit(0); }
const t0 = Date.now(), subLog = path.join(OUT, 'subtitles.jsonl');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.otf': 'font/otf', '.ttf': 'font/ttf', '.json': 'application/json', '.txt': 'text/plain' };
const srv = http.createServer((q, res) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  res.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).on('error', () => { res.statusCode = 404; res.end(); }).pipe(res); }).listen(0);
const br = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let done = 0;
try {
  const p = await br.newPage(); await p.setViewport({ width: +w, height: +h });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto(`http://localhost:${srv.address().port}/index.html?w=${w}&h=${h}`); await p.waitForFunction('window.ready', { timeout: 120000 });
  const tr = Date.now();
  for (const i of todo) {
    if ((Date.now() - t0) / 1000 > +budget) break;
    const sub = await p.evaluate(`(() => { const info = renderAt(${i / FPS}); const s = document.querySelector('.sub'); return [info.shot, s ? s.textContent : ''] })()`);
    await p.screenshot({ path: name(i), type: 'jpeg', quality: +(process.env.JPEGQ || 92), clip: { x: 0, y: 0, width: +w, height: +h } });
    fs.appendFileSync(subLog, JSON.stringify({ i, t: +(i / FPS).toFixed(4), shot: sub[0], sub: sub[1] }) + '\n');
    done++;
  }
  const have = N - todo.length + done, spf = (Date.now() - tr) / 1000 / Math.max(1, done);
  console.log(`chunk: +${done} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s (${spf.toFixed(3)} s/frame) | total ${have}/${N} (${(have / N * 100).toFixed(1)}%) | est. remaining ${((N - have) * spf / 60).toFixed(1)} min`);
} finally { await br.close(); srv.close(); }
