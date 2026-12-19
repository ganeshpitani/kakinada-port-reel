// DOM overlay: subtitles, 3D-anchored labels (auto-placed outside the subject), keyword stamps, safe-area guides.
import * as THREE from '../vendor/three.module.js';
import { UI } from './style.js';

export function injectCSS(W) {
  const u = W / 1080; // all sizes authored at 1080 wide
  const css = `
  @font-face{font-family:Inter;font-weight:800;src:url(../fonts/Inter-ExtraBold.otf)}
  @font-face{font-family:Inter;font-weight:900;src:url(../fonts/Inter-Black.otf)}
  @font-face{font-family:Caladea;font-weight:700;src:url(../fonts/Caladea-Bold.ttf)}
  #ov{position:absolute;inset:0;pointer-events:none;overflow:hidden}
  .sub{position:absolute;left:${UI.safeSide * 100}%;right:${(UI.rightRail + 0.02) * 100}%;bottom:${(UI.safeBottom + 0.02) * 100}%;
    text-align:center;font:800 ${64 * u}px/1.15 Inter;color:${UI.text};
    -webkit-text-stroke:${7 * u}px ${UI.ink};paint-order:stroke fill;text-shadow:0 ${5 * u}px ${14 * u}px rgba(0,0,0,.55)}
  .sub .k{color:${UI.key};display:inline-block;margin:0 .13em}
  .lab{position:absolute;font:800 ${34 * u}px/1.1 Inter;color:#fff;background:${UI.card};
    padding:${12 * u}px ${20 * u}px;border-radius:${14 * u}px;border-left:${7 * u}px solid var(--acc,${UI.key});white-space:nowrap;
    box-shadow:0 ${6 * u}px ${18 * u}px rgba(0,0,0,.35)}
  .lab small{display:block;font-weight:800;font-size:${24 * u}px;opacity:.8;margin-top:${4 * u}px;letter-spacing:.04em}
  svg.lead{position:absolute;inset:0;width:100%;height:100%}
  .stamp{position:absolute;font:700 ${150 * u}px/1 Caladea;color:${UI.key};-webkit-text-stroke:${8 * u}px ${UI.ink};
    paint-order:stroke fill;text-shadow:0 ${8 * u}px ${24 * u}px rgba(0,0,0,.5)}
  .guide{position:absolute;left:0;right:0;background:rgba(255,40,80,.28);border:1px dashed #ff4d6d;
    font:800 ${22 * u}px Inter;color:#fff;padding:${6 * u}px}
  .guideR{position:absolute;right:0;width:${UI.rightRail * 100}%;top:${(1 - UI.safeBottom - 0.22) * 100}%;bottom:${UI.safeBottom * 100}%;
    background:rgba(255,160,40,.22);border:1px dashed #ffa040}`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
}

export function makeOverlay(root) {
  const ov = document.createElement('div'); ov.id = 'ov'; root.appendChild(ov);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.classList.add('lead'); ov.appendChild(svg);
  return { ov, svg };
}

// subtitle: words array; keywords highlighted, k = 0..1 pop scale for highlighted words
export function setSubtitle(ov, text, keys = [], pop = 1) {
  let el = ov.querySelector('.sub'); if (!el) { el = document.createElement('div'); el.className = 'sub'; ov.appendChild(el); }
  const kl = keys.map(k => k.toLowerCase());
  el.innerHTML = text.split(' ').map(w => {
    const bare = w.replace(/[,.?!—]/g, '').toLowerCase();
    return kl.some(k => k.split(' ').includes(bare)) ? `<span class="k" style="transform:scale(${1 + 0.12 * pop})">${w}</span>` : w;
  }).join(' ');
  return el;
}

// screen-space bbox of an Object3D (from its world bounding box corners)
export function screenBox(obj, cam, W, H) {
  const b = new THREE.Box3().setFromObject(obj), r = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, v = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam);
    const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
    r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x); r.y0 = Math.min(r.y0, y); r.y1 = Math.max(r.y1, y);
  }
  return r;
}

const hit = (a, b) => !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);

// Place a label for anchor (world point) so it never overlaps the subject boxes; stays inside the label zone.
export function placeLabel(ov, svg, { id, title, sub, anchor, avoid = [], cam, W, H, acc, prefer = ['above', 'left', 'right', 'below'] }) {
  let el = ov.querySelector('#' + id);
  if (!el) { el = document.createElement('div'); el.className = 'lab'; el.id = id; ov.appendChild(el); }
  el.innerHTML = title + (sub ? `<small>${sub}</small>` : ''); if (acc) el.style.setProperty('--acc', acc);
  const lw = el.offsetWidth, lh = el.offsetHeight;
  const p = anchor.clone().project(cam), ax = (p.x + 1) / 2 * W, ay = (1 - p.y) / 2 * H;
  const zone = { x0: W * UI.safeSide, x1: W * (1 - UI.safeSide), y0: H * UI.safeTop, y1: H * (1 - UI.safeBottom - 0.16) }; // keep clear of subtitle band
  const pad = 0.025 * W, gap = 0.07 * W;
  const cand = { above: [ax - lw / 2, ay - gap - lh], left: [ax - gap - lw, ay - lh / 2], right: [ax + gap, ay - lh / 2], below: [ax - lw / 2, ay + gap] };
  let best = null;
  for (const k of prefer) {
    let [x, y] = cand[k];
    x = Math.min(Math.max(x, zone.x0), zone.x1 - lw); y = Math.min(Math.max(y, zone.y0), zone.y1 - lh);
    const r = { x0: x - pad, y0: y - pad, x1: x + lw + pad, y1: y + lh + pad };
    if (!avoid.some(a => hit(r, a))) { best = [x, y]; break; }
  }
  if (!best) { // nothing fits: push to the emptiest edge of the zone (top) rather than cover the subject
    best = [Math.min(Math.max(ax - lw / 2, zone.x0), zone.x1 - lw), zone.y0];
  }
  el.style.left = best[0] + 'px'; el.style.top = best[1] + 'px';
  // leader line from the nearest label edge to the anchor
  const ex = Math.min(Math.max(ax, best[0]), best[0] + lw), ey = Math.min(Math.max(ay, best[1]), best[1] + lh);
  svg.innerHTML += `<line x1="${ex}" y1="${ey}" x2="${ax}" y2="${ay}" stroke="#fff" stroke-width="${W / 360}" stroke-linecap="round"/>
    <circle cx="${ax}" cy="${ay}" r="${W / 120}" fill="${acc || UI.key}" stroke="${UI.ink}" stroke-width="${W / 540}"/>`;
  return { el, rect: { x0: best[0], y0: best[1], x1: best[0] + lw, y1: best[1] + lh } };
}

export function showGuides(ov) {
  ov.insertAdjacentHTML('beforeend', `
    <div class="guide" style="top:0;height:${UI.safeTop * 100}%">TOP 12% · platform UI</div>
    <div class="guide" style="bottom:0;height:${UI.safeBottom * 100}%">BOTTOM 20% · captions/buttons UI</div>
    <div class="guideR"></div>`);
}
