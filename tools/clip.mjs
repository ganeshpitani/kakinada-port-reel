// Render a short clip of a page: node tools/clip.mjs "<page?query>" out.mp4 [seconds=2] [fps=30] [w=540] [h=960]
import { fileURLToPath } from 'url'; import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const [page, out, sec = '2', fps = '30', w = '540', h = '960'] = process.argv.slice(2);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.otf': 'font/otf', '.ttf': 'font/ttf', '.json': 'application/json' };
const srv = http.createServer((q, res) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  res.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).on('error', () => { res.statusCode = 404; res.end(); }).pipe(res); }).listen(0);
const br = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const dir = path.join(root, 'work', 'clip_' + path.basename(out, '.mp4')); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
try {
  const p = await br.newPage(); await p.setViewport({ width: +w, height: +h });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto(`http://localhost:${srv.address().port}/${page}${page.includes('?') ? '&' : '?'}w=${w}&h=${h}`); await p.waitForFunction('window.ready', { timeout: 60000 });
  const N = Math.round(+sec * +fps), t0 = Date.now();
  for (let i = 0; i < N; i++) {
    await p.evaluate(`renderAt(${i / +fps}); decorate && decorate(false)`);
    await p.screenshot({ path: path.join(dir, `f_${String(i).padStart(4, '0')}.png`), clip: { x: 0, y: 0, width: +w, height: +h } });
  }
  console.log(`${N} frames, ${((Date.now() - t0) / N / 1000).toFixed(3)} s/frame`);
} finally { await br.close(); srv.close(); }
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', fps, '-i', path.join(dir, 'f_%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out]);
console.log('saved', out);
