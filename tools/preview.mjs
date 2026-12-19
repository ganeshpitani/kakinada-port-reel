// Shot previews + automatic QA.  node tools/preview.mjs [S01,S05,...]   (default: all shots)
// -> review/preview/Sxx_{start,mid,end}.png, review/preview/qa.json
import { fileURLToPath } from 'url'; import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2] ? process.argv[2].split(',') : null;
const W = +(process.env.QW || 540), H = +(process.env.QH || 960), OUT = path.join(root, 'review', process.env.QW ? 'preview' + process.env.QW : 'preview'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.otf': 'font/otf', '.ttf': 'font/ttf', '.json': 'application/json', '.txt': 'text/plain' };
const srv = http.createServer((q, res) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  res.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).on('error', () => { res.statusCode = 404; res.end(); }).pipe(res); }).listen(0);
const br = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ERA_REF = { // expected mean colour of the top quarter (sky/haze) per era, sRGB, from style.js sky + fog
  1805: [226, 205, 160], 1866: [70, 80, 115], 1997: [195, 218, 232] };
const styleSrc = fs.readFileSync(path.join(root, 'src', 'style.js'), 'utf8'), PAL = {};
for (const e of ['1805', '1866', '1997']) { let blk = styleSrc.slice(styleSrc.indexOf(e + ': {')); blk = blk.slice(0, blk.indexOf('exposure'));
  PAL[e] = [...blk.matchAll(/'#([0-9A-Fa-f]{6})'/g)].map(m => [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16))); }
const qaPath = path.join(OUT, 'qa.json'); const QA = fs.existsSync(qaPath) ? JSON.parse(fs.readFileSync(qaPath)) : {};
try {
  const p = await br.newPage(); await p.setViewport({ width: W, height: H });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto(`http://localhost:${srv.address().port}/index.html?w=${W}&h=${H}`); await p.waitForFunction('window.ready', { timeout: 120000 });
  const shots = await p.evaluate('window.shots');
  for (const s of shots) {
    if (only && !only.includes(s.id)) continue;
    const xin = /dissolve|zoom-through/.test(s.transition_in) && s.id !== 'S01';
    const times = { start: +(s.start + (xin ? 0.32 : 0.04)).toFixed(3), mid: +((s.start + s.end) / 2).toFixed(3), end: +(s.end - 0.34).toFixed(3) };
    const res = { id: s.id, line: s.line, start: s.start, end: s.end, frames: {}, checks: {} };
    for (const [k, t] of Object.entries(times)) {
      const info = await p.evaluate(`qaAt(${t})`);
      await p.screenshot({ path: path.join(OUT, `${s.id}_${k}.png`), clip: { x: 0, y: 0, width: W, height: H } });
      res.frames[k] = { t, ...info };
    }
    // camera sampled every 0.25 s
    const camBad = [];
    for (let t = s.start + 0.02; t < s.end; t += 0.25) { const c = await p.evaluate(`E.cameraQA(${t})`); if (!c.ok) camBad.push({ t: +t.toFixed(2), ...c }); }
    // ---- checks ----
    const F = Object.values(res.frames), fails = (name, list) => res.checks[name] = list.length ? { pass: false, detail: list } : { pass: true };
    const zone = { x0: W * 0.06 - 1, x1: W * 0.94 + 1, y0: H * 0.12 - 1, y1: H * 0.8 + 1 };
    const inZ = (r) => r.x0 >= zone.x0 && r.x1 <= zone.x1 && r.y0 >= zone.y0 && r.y1 <= zone.y1;
    const hit = (a, b) => !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);
    const intentional = { S19: ['bulk carrier'], S08: [], S02: [] }; // S19: bow-on carrier wider than frame by design
    fails('subject_in_frame', F.flatMap(f => f.rects.subjects.filter(b => !(intentional[s.id] || []).includes(b.name)).flatMap(b => {
      const out = []; const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
      if (!b.vis) out.push(`${f.t}s ${b.name}: behind camera`);
      else { const cut = Math.max(0, -b.x0) + Math.max(0, b.x1 - W) + Math.max(0, -b.y0) + Math.max(0, b.y1 - H);
        if (cut > 0.03 * Math.max(bw, bh)) out.push(`${f.t}s ${b.name}: cropped (${Math.round(cut)} px outside)`);
        if (bh < H * 0.02 && bw < W * 0.04) out.push(`${f.t}s ${b.name}: too small (${Math.round(bw)}x${Math.round(bh)} px)`); }
      return out; })));
    fails('labels_subtitle_safe_area', F.flatMap(f => [
      ...f.rects.labels.filter(r => !inZ(r)).map(r => `${f.t}s label "${r.text}" outside safe area`),
      ...f.rects.labels.filter(r => r.anchorIn === false).map(r => `${f.t}s label "${r.text}" points at an anchor outside the frame`),
      ...f.rects.stamps.filter(r => !inZ(r)).map(r => `${f.t}s stamp "${r.text}" outside safe area`),
      ...(f.rects.subtitle && (!inZ(f.rects.subtitle) || (f.rects.subtitle.y1 > H * 0.58 && f.rects.subtitle.x1 > W * 0.86)) ? [`${f.t}s subtitle outside safe area / in right rail`] : []),
      ...(f.rects.subtitle && f.rects.subtitle.lines > 2 ? [`${f.t}s subtitle ${f.rects.subtitle.lines} lines`] : [])]));
    fails('labels_clear_of_subject', F.flatMap(f => [...f.rects.labels, ...f.rects.stamps].flatMap(r => f.rects.subjects.filter(b => b.vis && hit(r, b) && !(intentional[s.id] || []).includes(b.name)).map(b => `${f.t}s "${r.text}" overlaps ${b.name}`))));
    fails('labels_not_overlapping_each_other', F.flatMap(f => { const all = [...f.rects.labels.filter(r => r.text !== 'gauge'), ...f.rects.stamps], out = [];
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (hit(all[i], all[j])) out.push(`${f.t}s "${all[i].text}" overlaps "${all[j].text}"`); return out; }));
    fails('era_palette', F.flatMap(f => { // nearest-palette classification of a 27x48 pixel grid (canvas only, no text)
      const score = Object.fromEntries(Object.entries(PAL).map(([e, cols]) => [e, f.px.reduce((a, c) => a + Math.min(...cols.map(q => Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]))), 0) / f.px.length]));
      const best = Object.entries(score).sort((a, b) => a[1] - b[1])[0]; f.palette = score;
      const lum = f.px.reduce((a, c) => a + 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2], 0) / f.px.length; f.lum = lum;
      // 1866 = dusk: dark frames; 1805/1997 = day: bright frames. Neutral greys (concrete, hulls) make palette distance alone ambiguous.
      const lumOk = f.era === 1866 ? lum < 140 : lum > 95;
      const rivals = Object.entries(score).filter(([e]) => !(f.era !== 1866 && e === '1866' && lum > 140)).sort((a, b) => a[1] - b[1]);
      return (!lumOk || (rivals[0][0] !== String(f.era) && score[f.era] > rivals[0][1] * 1.08)) ? [`${f.t}s era ${f.era}: lum ${Math.round(lum)}, palette fit (${Object.entries(score).map(([e, v]) => e + ':' + v.toFixed(0)).join(' ')})`] : []; }));
    fails('camera_clear', camBad.map(c => `${c.t}s ${c.below_water ? 'below water ' : ''}${c.below_ground ? 'below ground ' : ''}${c.inside?.length ? 'inside ' + c.inside.join('/') : ''} (cam y ${c.y}, water ${c.water}, ground ${c.ground})`));
    QA[s.id] = res;
    console.log(s.id, Object.entries(res.checks).map(([k, v]) => `${k}:${v.pass ? 'ok' : 'FAIL'}`).join(' '));
  }
} finally { await br.close(); srv.close(); }
fs.writeFileSync(qaPath, JSON.stringify(QA, null, 1));
