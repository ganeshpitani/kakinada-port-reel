// ONE shared world for every scene.  Geography comes only from data/anchors.json; `era` changes colour, light and props.
//   const W = await createWorld({ renderer, scene, era: 1805 });   W.A('quay') -> Vector3
//   W.setEra(1997, { lighthouse: 'tower' });   W.update(t, camera);   W.setFogScale(0.1);   W.focusShadow(center, size)
import * as THREE from '../vendor/three.module.js';
import { ERA } from './style.js';
import { makeEra } from './world_base.js';
import { makeWater } from './water.js';
import { createCountryBoat } from '../assets/boat.js';
import { createAnchoredFleet } from '../assets/fleet.js';
import { createLighthouse } from '../assets/lighthouse.js';
import { createModernPort } from '../assets/port.js';
import { createBulkCarrier } from '../assets/bulkcarrier.js';
import { canvasTex } from '../assets/common.js';

export async function loadAnchors() {
  return (await fetch(new URL('../data/anchors.json', import.meta.url))).json();
}

// ---------- deterministic noise ----------
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, z * 4.3) * 0.15;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let RNG = 1; const rnd = () => (RNG = (RNG * 16807) % 2147483647) / 2147483647;

// ---------- geography ----------
export function makeGeography(AJ) {
  const G = AJ.geography;
  const curve = new THREE.CatmullRomCurve3(G.spit.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const pts = curve.getSpacedPoints(600);
  const coastX = (z) => G.coast_x + G.coast_wiggle * (Math.sin(z * 0.0021 + 0.4) * 1.6 + 0.6 * Math.sin(z * 0.0067 + 1.3) + 0.25 * Math.sin(z * 0.019));
  function spitDist(x, z) { // distance to spit centre line + arc parameter
    let best = 1e9, bi = 0;
    for (let i = 0; i < pts.length; i += 3) { const d = (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2; if (d < best) { best = d; bi = i; } }
    for (let i = Math.max(0, bi - 3); i < Math.min(pts.length, bi + 4); i++) { const d = (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2; if (d < best) { best = d; bi = i; } }
    return { d: Math.sqrt(best), u: bi / (pts.length - 1), p: pts[bi] };
  }
  function heightAt(x, z) {
    const n = fbm(x * 0.01, z * 0.01);
    // seabed: shallow bay west of the spit, shelf dropping east of it
    const sp = spitDist(x, z), spitX = sp.p.x;
    const east = x - spitX;
    let h = east > 0 && z < G.delta_south_z ? THREE.MathUtils.lerp(G.bay_depth, G.sea_depth, sstep(0, G.sea_shelf_width, east)) : G.bay_depth;
    // north of the spit tip the bay opens to the sea
    const tipZ = G.spit[G.spit.length - 1][1];
    if (z < tipZ) h = THREE.MathUtils.lerp(h, G.sea_depth * 0.6, sstep(tipZ, tipZ - 900, z) * sstep(-200, 300, x));
    h += (n - 0.5) * 0.8;
    // mainland (west), with beach
    const cx = coastX(z), inland = cx - x;
    const land = 2.4 + n * 2.2 + sstep(0, 900, inland) * 1.5;
    h = Math.max(h, THREE.MathUtils.lerp(G.bay_depth, land, sstep(-55, 35, inland)));
    // delta / mangrove flats closing the bay to the south
    const dz = z - G.delta_south_z - Math.max(0, x - spitX) * 0.35 - Math.sin(x * 0.006) * 40;
    h = Math.max(h, THREE.MathUtils.lerp(G.bay_depth, 0.9 + n * 0.8, sstep(-120, 60, dz + (n - 0.5) * 80)));
    // Hope Island: long, thin, low sand spit with small dunes, tapering at the northern tip
    const taper = 1 - sstep(0.86, 1.0, sp.u) * 0.55;
    const w = G.spit_half_width * taper * (0.85 + 0.3 * vnoise(sp.u * 40, 3.1));
    const prof = 1 - (sp.d / (w * 1.9)) ** 2;
    if (prof > -1) {
      const crest = G.spit_height * taper * (0.75 + 0.5 * fbm(x * 0.03, z * 0.03));
      h = Math.max(h, THREE.MathUtils.lerp(G.bay_depth, crest, sstep(-0.9, 0.6, prof)));
    }
    return h;
  }
  const isSpit = (x, z) => spitDist(x, z).d < G.spit_half_width * 1.3;
  return { G, curve, pts, coastX, spitDist, heightAt, isSpit };
}

// ---------- terrain ----------
const BOUNDS = { x0: -2400, x1: 2900, z0: -4200, z1: 3600 };
function buildTerrain(geo) {
  const W = BOUNDS.x1 - BOUNDS.x0, D = BOUNDS.z1 - BOUNDS.z0, sx = 480, sz = 700;
  const g = new THREE.PlaneGeometry(W, D, sx, sz); g.rotateX(-Math.PI / 2);
  g.translate(BOUNDS.x0 + W / 2, 0, BOUNDS.z0 + D / 2);
  const p = g.attributes.position, kind = new Uint8Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = geo.heightAt(x, z); p.setY(i, h);
    kind[i] = geo.isSpit(x, z) ? 1 : z > geo.G.delta_south_z - 90 ? 2 : 0;
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3), 3));
  const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  tm.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vTW; float th(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
      float tn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f); return mix(mix(th(i), th(i+vec2(1,0)), u.x), mix(th(i+vec2(0,1)), th(i+vec2(1,1)), u.x), u.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float n1 = tn(vTW.xz * 0.045), n2 = tn(vTW.xz * 0.31), n3 = tn(vTW.xz * 2.2);
        float k = 0.86 + 0.22 * n1 + 0.10 * n2 + 0.05 * n3;
        // field strips on the mainland (above 2.3 m): gentle paddy-like banding
        float field = step(2.3, vTW.y) * (0.5 + 0.5 * sin(vTW.x * 0.06 + n1 * 3.0) * sin(vTW.z * 0.045));
        diffuseColor.rgb *= k * (1.0 - 0.07 * field);
        // wet sand darkening just above the waterline
        diffuseColor.rgb *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.9, vTW.y)) * step(-0.3, vTW.y); }`);
  };
  const m = new THREE.Mesh(g, tm);
  m.receiveShadow = true; m.userData.kind = kind; m.name = 'terrain';
  // height texture for the water shader (shallows + surf foam): same grid as the terrain
  const hd = new Uint16Array((sx + 1) * (sz + 1));
  for (let i = 0; i < p.count; i++) hd[i] = THREE.DataUtils.toHalfFloat(p.getY(i));
  const ht = new THREE.DataTexture(hd, sx + 1, sz + 1, THREE.RedFormat, THREE.HalfFloatType);
  ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true;
  m.userData.height = { tex: ht, bounds: [BOUNDS.x0, BOUNDS.z0, W, D] };
  return m;
}
function colorTerrain(m, P) {
  const g = m.geometry, p = g.attributes.position, c = g.attributes.color, kind = m.userData.kind;
  const sand = new THREE.Color(P.sand), land = new THREE.Color(P.land), scrub = new THREE.Color(P.scrub),
    deep = new THREE.Color(P.seaDeep), wet = sand.clone().lerp(new THREE.Color(P.wood), 0.25), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = fbm(x * 0.02, z * 0.02);
    if (y < -0.3) tmp.copy(sand).lerp(deep, sstep(-0.3, -9, y));            // seabed, visible through shallow water
    else if (y < 0.5) tmp.copy(wet);                                         // wet sand line
    else if (kind[i] === 1) tmp.copy(sand).lerp(scrub, n > 0.68 ? 0.25 : 0); // spit: sand, rare scrub patches
    else if (kind[i] === 2) tmp.copy(wet).lerp(scrub, 0.55 + n * 0.3);       // delta mud + mangrove
    else if (y < 1.8) tmp.copy(sand);                                        // beach
    else tmp.copy(land).lerp(scrub, n * 0.8);                                // mainland
    c.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  c.needsUpdate = true;
}

// ---------- instanced vegetation (sparse, low; not a forest) ----------
function scatter(geo, count, test, place) {
  const out = []; let tries = 0;
  while (out.length < count && tries++ < count * 60) { const r = place(); if (test(r)) out.push(r); }
  return out;
}
function instanced(geom, mat, items, setup) {
  const im = new THREE.InstancedMesh(geom, mat, items.length), o = new THREE.Object3D();
  items.forEach((it, i) => { setup(o, it, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = true; im.receiveShadow = true; return im;
}
function buildVegetation(geo, P) {
  RNG = 7; const grp = new THREE.Group(); grp.name = 'vegetation';
  const bushM = new THREE.MeshStandardMaterial({ color: P.scrub, roughness: 1, flatShading: true });
  const bushG = new THREE.IcosahedronGeometry(1, 0);
  // spit: ~1 low bush per 25 m, kept on the crest
  const sp = geo.pts.filter((_, i) => i % 5 === 0).map(p => ({ x: p.x + (rnd() - .5) * 40, z: p.z + (rnd() - .5) * 30 }))
    .filter(q => geo.heightAt(q.x, q.z) > 1.2 && rnd() < 0.8);
  grp.add(instanced(bushG, bushM, sp, (o, q) => { const s = 1.6 + rnd() * 2.2; o.position.set(q.x, geo.heightAt(q.x, q.z) - .2, q.z); o.scale.set(s, s * 0.45, s * (0.8 + rnd() * .5)); o.rotation.y = rnd() * 6; }));
  // mainland palms: belts along the coast + around the town
  const palmItems = scatter(geo, 420, q => geo.heightAt(q.x, q.z) > 2.2, () => {
    const z = -2400 + rnd() * 4300; return { x: geo.coastX(z) - 40 - Math.pow(rnd(), 2) * 900, z }; });
  const { trunkG, crownG } = palmGeometry();
  const trunkM = new THREE.MeshStandardMaterial({ color: P.wood, roughness: 1 }), crownM = new THREE.MeshStandardMaterial({ color: P.scrub, roughness: 0.9, side: THREE.DoubleSide });
  const hs = palmItems.map(() => 0.75 + rnd() * 0.55), rot = palmItems.map(() => rnd() * 6.28);
  grp.add(instanced(trunkG, trunkM, palmItems, (o, q, i) => { o.position.set(q.x, geo.heightAt(q.x, q.z) - .3, q.z); o.scale.setScalar(hs[i]); o.rotation.y = rot[i]; }));
  grp.add(instanced(crownG, crownM, palmItems, (o, q, i) => { o.position.set(q.x, geo.heightAt(q.x, q.z) - .3, q.z); o.scale.setScalar(hs[i]); o.rotation.y = rot[i]; }));
  // delta mangrove: low dense-ish clumps, south end only
  const mg = scatter(geo, 260, q => { const h = geo.heightAt(q.x, q.z); return h > 0.3 && h < 2.2; }, () => ({ x: -100 + rnd() * 900, z: geo.G.delta_south_z - 60 + rnd() * 500 }));
  grp.add(instanced(bushG, new THREE.MeshStandardMaterial({ color: new THREE.Color(P.scrub).multiplyScalar(.75), roughness: 1, flatShading: true }), mg,
    (o, q) => { const s = 3 + rnd() * 4; o.position.set(q.x, geo.heightAt(q.x, q.z), q.z); o.scale.set(s, s * .5, s); o.rotation.y = rnd() * 6; }));
  return grp;
}

// coconut palm: curved tapered trunk (14 m) + 9 drooping fronds with leaflets, built once, instanced everywhere
let PALM = null;
function palmGeometry() {
  if (PALM) return PALM;
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.6, 5, 0), new THREE.Vector3(1.8, 10, 0), new THREE.Vector3(3.2, 14, 0)]);
  const trunkG = new THREE.TubeGeometry(curve, 10, 0.32, 6, false), tp = trunkG.attributes.position;
  for (let i = 0; i < tp.count; i++) { const y = tp.getY(i), k = 1.25 - y / 14 * 0.45; const c = curve.getPointAt(Math.min(1, Math.max(0, y / 14.5)));
    tp.setX(i, c.x + (tp.getX(i) - c.x) * k); tp.setZ(i, tp.getZ(i) * k); }
  trunkG.computeVertexNormals();
  const top = curve.getPointAt(1), parts = [];
  for (let f = 0; f < 9; f++) {
    const a = f / 9 * Math.PI * 2 + (f % 2) * 0.2, len = 5.2 + (f % 3) * 0.6, pos = [], idx = [];
    const n = 8;
    for (let j = 0; j <= n; j++) { const u = j / n, r = u * len, droop = -Math.pow(u, 1.7) * 3.4 + u * 1.2, w = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.95;
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
      pos.push(top.x + cx - px, top.y + droop - w * 0.25, top.z + cz - pz, top.x + cx, top.y + droop + 0.05, top.z + cz, top.x + cx + px, top.y + droop - w * 0.25, top.z + cz + pz); }
    for (let j = 0; j < n; j++) { const b0 = j * 3, b1 = b0 + 3; idx.push(b0, b1, b0 + 1, b1, b1 + 1, b0 + 1, b0 + 1, b1 + 1, b0 + 2, b1 + 1, b1 + 2, b0 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); parts.push(g);
  }
  const nut = new THREE.SphereGeometry(0.45, 6, 4); nut.translate(top.x, top.y - 0.5, top.z); parts.push(nut);
  PALM = { trunkG, crownG: mergeGeoms(parts) }; return PALM;
}
function mergeGeoms(list) { // tiny merge (position + normal + index)
  let pos = [], nor = [], idx = [], off = 0;
  for (const g of list) { const gi = g.index ? g : g.toNonIndexed(); const p = gi.attributes.position, n = gi.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    if (gi.index) for (let i = 0; i < gi.index.count; i++) idx.push(gi.index.getX(i) + off); else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

// ---------- props ----------
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
function addMesh(parent, geom, m, pos, rot = [0, 0, 0], scl = [1, 1, 1]) {
  const o = new THREE.Mesh(geom, m); o.position.set(...pos); o.rotation.set(...rot); o.scale.set(...scl);
  o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
export function makeBoat(P, len = 9) { // small wooden cargo boat (country boat), bow +x
  const g = new THREE.Group(), hull = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  addMesh(g, hull, std(P.wood, { side: THREE.DoubleSide }), [0, 0.55, 0], [0, 0, 0], [len / 2, 1.1, len / 7]);
  addMesh(g, new THREE.BoxGeometry(len * 0.8, 0.12, len / 4.2), std(P.woodLight), [0, 0.5, 0]);
  return g;
}
function makeTown(geo, P, era, A) {
  RNG = era === 1997 ? 21 : 11;
  const g = new THREE.Group(), modern = era >= 1997, n = modern ? 230 : 80, c = A.town;
  const items = scatter(geo, n, q => geo.heightAt(q.x, q.z) > 2.4 && q.x < geo.coastX(q.z) - 50, () => {
    const r = Math.sqrt(rnd()) * (modern ? 700 : 330), a = rnd() * 6.283; return { x: c.x + Math.cos(a) * r * .8, z: c.z + Math.sin(a) * r * 1.3 }; });
  const body = new THREE.BoxGeometry(1, 1, 1); body.translate(0, .5, 0);
  const roof = new THREE.ConeGeometry(0.75, 0.5, 4); roof.rotateY(Math.PI / 4); roof.translate(0, 1.25, 0);
  const wallC = modern ? '#E8E2D6' : P.sand, roofC = modern ? '#B8B2A8' : era === 1866 ? '#6E4A3A' : '#A0583A';
  const dims = items.map(() => modern ? [10 + rnd() * 14, 6 + rnd() * 16, 10 + rnd() * 12] : [6 + rnd() * 5, 3.5 + rnd() * 1.5, 5 + rnd() * 4]);
  const bodyIM = instanced(body, std('#ffffff'), items, (o, q, i) => { o.position.set(q.x, geo.heightAt(q.x, q.z) - .2, q.z); o.scale.set(...dims[i]); o.rotation.y = rnd() * .4; });
  const pal = modern ? ['#E8D9C5', '#D9E4E8', '#E6C9B5', '#F0E6D2', '#CFDCCB', '#E9E2D6', '#D8C3C8'] : [wallC];
  items.forEach((_, i) => bodyIM.setColorAt(i, new THREE.Color(pal[Math.floor(rnd() * pal.length)]))); g.add(bodyIM);
  if (modern) { const tanks = items.filter((_, i) => i % 3 === 0); const tg = new THREE.CylinderGeometry(1.1, 1.1, 1.8, 10); tg.translate(0, 0.9, 0);
    g.add(instanced(tg, std('#2B2F36', { roughness: 0.5 }), tanks, (o, q) => { const i = items.indexOf(q); o.position.set(q.x + 2, geo.heightAt(q.x, q.z) - .2 + dims[i][1], q.z + 1); })); }
  if (!modern) g.add(instanced(roof, std(roofC), items, (o, q, i) => { o.position.set(q.x, geo.heightAt(q.x, q.z) - .2, q.z); o.scale.set(dims[i][0], dims[i][1], dims[i][2]); o.rotation.y = rnd() * .4; }));
  return g;
}
function makeLighthouse(P, kind, era) {
  const g = new THREE.Group(); g.name = 'lighthouse_' + kind;
  const lampOn = era === 1866;
  const glass = std(P.accent, { emissive: '#FFC35A', emissiveIntensity: lampOn ? 2.2 : 0.35, roughness: .3 });
  if (kind === 'beacon') { // 1866: modest lamp beacon on a timber frame (generic, no claims about its exact form)
    const wood = std(P.wood);
    for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) addMesh(g, new THREE.CylinderGeometry(.18, .25, 14, 6), wood, [x * .7, 7, z * .7], [z * .03, 0, -x * .03]);
    for (let y = 3; y < 13; y += 3.3) addMesh(g, new THREE.BoxGeometry(3.4 - y * .08, .25, 3.4 - y * .08), wood, [0, y, 0]);
    addMesh(g, new THREE.BoxGeometry(3, .4, 3), wood, [0, 14, 0]);
    addMesh(g, new THREE.CylinderGeometry(.9, .9, 1.6, 10), glass, [0, 15, 0]);
    addMesh(g, new THREE.ConeGeometry(1.2, 1, 10), std(P.rope), [0, 16.3, 0]);
    g.userData.lampY = 15;
  } else { // masonry tower (1878-79 onward)
    const prof = [[4.2, 0], [4.0, 2], [3.2, 20], [2.8, 30], [0, 30]].map(([r, y]) => new THREE.Vector2(r, y));
    addMesh(g, new THREE.LatheGeometry(prof, 24), std(era >= 1997 ? '#F2EEE6' : '#E6DCC8', { roughness: .9 }), [0, 0, 0]);
    addMesh(g, new THREE.CylinderGeometry(3.6, 3.6, .5, 24), std(P.rope), [0, 30.2, 0]);
    addMesh(g, new THREE.CylinderGeometry(1.8, 1.8, 3, 16), glass, [0, 32, 0]);
    addMesh(g, new THREE.ConeGeometry(2.2, 1.8, 16), std(era >= 1997 ? '#B8403A' : P.rope), [0, 34.4, 0]);
    addMesh(g, new THREE.BoxGeometry(5, 4, 6), std(era >= 1997 ? '#E8E2D6' : P.sand), [5.5, 2, 0]);
    g.userData.lampY = 32;
  }
  if (lampOn) { const L = new THREE.PointLight('#FFC35A', 400, 260, 1.6); L.position.y = g.userData.lampY; g.add(L);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 10), new THREE.MeshBasicMaterial({ color: '#FFD27A', transparent: true, opacity: .25, depthWrite: false, fog: false }));
    halo.position.y = g.userData.lampY; g.add(halo); }
  return g;
}
export function makeBulkCarrier(P) { return createBulkCarrier({ era: 1997 }); } // v2 model (assets/bulkcarrier.js)
function makeCrane(P) { // rail-mounted wharf crane, boom toward +x (sea)
  const g = new THREE.Group(), y = std(ERA[1997].accent, { roughness: .5 });
  for (const [x, z] of [[-6, -7], [6, -7], [-6, 7], [6, 7]]) addMesh(g, new THREE.BoxGeometry(1.4, 26, 1.4), y, [x, 13, z]);
  addMesh(g, new THREE.BoxGeometry(14, 3, 16), y, [0, 27, 0]);
  addMesh(g, new THREE.BoxGeometry(6, 5, 6), std('#F2EEE6'), [-2, 31, 0]);
  addMesh(g, new THREE.BoxGeometry(48, 2, 2.4), y, [16, 30, 0]);
  addMesh(g, new THREE.BoxGeometry(1, 10, 1), y, [-4, 35, 0]);
  return g;
}
function makePortProps(geo, P, era, A, opts) {
  RNG = 31 + era;
  const g = new THREE.Group(); g.name = 'era_' + era;
  const q = A.quay, modern = era >= 1997;
  // town
  g.add(makeTown(geo, P, era, A));
  if (!modern) {
    // wooden jetty on posts + godowns (warehouses)
    const wood = std(P.wood), plank = std(P.woodLight);
    const plankTex = canvasTex('plank_' + era, 128, 32, (c, w, h) => { c.fillStyle = P.woodLight; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, 0, 1.5, h); c.fillStyle = `rgba(0,0,0,${Math.random() * .12})`; c.fillRect(x + 2, 0, 5, h); } }, [12, 1]);
    addMesh(g, new THREE.BoxGeometry(80, .5, 6), new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.9 }), [q.x + 28, 2.0, q.z]);
    for (const zz of [-2.9, 2.9]) addMesh(g, new THREE.BoxGeometry(80, 0.9, 0.12), std(P.wood), [q.x + 28, 2.7, q.z + zz]);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) addMesh(g, new THREE.CylinderGeometry(.25, .3, 6, 6), wood, [q.x - 8 + i * 10, -0.6, q.z + s * 2.6]);
    const tileTex = canvasTex('tile_' + era, 64, 64, (c, w, h) => { c.fillStyle = era === 1866 ? '#6E4A3A' : '#A0583A'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 8) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, y + 6, w, 2); for (let x = (y / 8 % 2) * 6; x < w; x += 12) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x, y, 6, 6); } } }, [6, 3]);
    const wallTex = canvasTex('lime_' + era, 64, 64, (c, w, h) => { c.fillStyle = '#E2CFA6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(120,90,50,${Math.random() * .12})`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, [4, 1]);
    for (let i = 0; i < 3; i++) {
      const gx = q.x - 50, gz = q.z - 40 + i * 30, gy = geo.heightAt(gx, gz) - 0.2, G = new THREE.Group(); G.position.set(gx, gy, gz); g.add(G);
      addMesh(G, new THREE.BoxGeometry(34, 6, 14), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 1 }), [0, 3, 0]);
      for (let k = 0; k < 6; k++) addMesh(G, new THREE.BoxGeometry(2.2, 3.6, 0.3), std('#4A3426'), [-13 + k * 5.2, 1.8, 7.05]);           // doors
      addMesh(G, new THREE.BoxGeometry(36, 0.4, 4), std(P.woodLight), [0, 4.6, 9]);                                                         // verandah roof
      for (let k = 0; k < 8; k++) addMesh(G, new THREE.CylinderGeometry(0.18, 0.2, 4.6, 6), std(P.wood), [-17 + k * 4.85, 2.3, 10.6]);
      const roof = addMesh(G, new THREE.ConeGeometry(1, 1, 4, 1), new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.9 }), [0, 8.6, 0], [0, Math.PI / 4, 0], [26, 5.2, 11.5]);
    }
    // country boats between jetty and anchorage + sailing ships at anchor
    const boats = [];
    for (let i = 0; i < 9; i++) { const t = i / 9, b = createCountryBoat({ era, length: 8 + rnd() * 3, cargo: ['rice', 'cotton', 'mixed'][i % 3], seed: i + 1 });
      b.position.set(THREE.MathUtils.lerp(q.x + 70, A.anchorage.x - 60, t) + (rnd() - .5) * 60, 0, THREE.MathUtils.lerp(q.z, A.anchorage.z + 40, t) + (rnd() - .5) * 60);
      b.rotation.y = -0.7 + (rnd() - .5) * .8; g.add(b); boats.push(b); }
    const ships = [];
    const fleet = createAnchoredFleet({ era, count: 3, seed: 5 + era % 7, spread: 120 }); fleet.position.copy(A.anchorage).setY(0); g.add(fleet);
    fleet.updateMatrixWorld(true); for (const s of fleet.userData.ships) { s.position.add(fleet.position); g.add(s); ships.push(s); } g.remove(fleet);
    // ship 0 sits exactly on the anchorage anchor (scenes put boats alongside it)
    ships[0].position.copy(A.anchorage).setY(0); ships[0].rotation.y = -0.55; g.userData.anchorShip = ships[0];
    for (const s of ships.slice(1)) if (s.position.distanceTo(ships[0].position) < 75) s.position.x += 90;
    g.userData.boats = boats;
    g.userData.floating = [...boats, ...ships];
  } else {
    // v2 deep-water bulk port kit (assets/port.js): wharf, harbour cranes, yard, sheds, silos, conveyor, stockpiles, trucks, rail
    const port = createModernPort({ P, quay: q }); g.add(port);
    Object.assign(g.userData, { cranes: port.userData.cranes, containers: port.userData.containers, silos: port.userData.silos, heaps: port.userData.heaps, moorings: port.userData.moorings, tugs: port.userData.tugs, portUpdate: port.userData.update });
    const bc = createBulkCarrier({ era }); bc.position.set(q.x + 68, 0, q.z - 120); bc.rotation.y = Math.PI / 2; g.add(bc);
    port.userData.makeMoorings(bc);
    g.userData.floating = [bc]; g.userData.bulkCarrier = bc;
    // channel buoys (red to port, green to starboard) from channel_start -> channel_bend -> quay
    const path = new THREE.CatmullRomCurve3([A.channel_start, A.channel_bend, new THREE.Vector3(q.x + 140, 0, q.z - 120)].map(v => v.clone().setY(0)));
    const red = std('#C83A30', { roughness: .5 }), green = std('#2FA36B', { roughness: .5 });
    for (let i = 0; i <= 14; i++) { const t = i / 14, pt = path.getPointAt(t), tan = path.getTangentAt(t), nrm = new THREE.Vector3(-tan.z, 0, tan.x);
      for (const [s, m] of [[1, red], [-1, green]]) { const b = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.7, 3.2, 12), m); body.castShadow = true; b.add(body);
        const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.6, 2.4, 6), m); cage.position.y = 2.6; b.add(cage);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshStandardMaterial({ color: s > 0 ? '#FF6A5A' : '#6AFF9A', emissive: s > 0 ? '#FF3A2A' : '#2AFF6A', emissiveIntensity: 2.5 })); lamp.position.y = 4.0; b.add(lamp);
        b.position.copy(pt).addScaledVector(nrm, s * 45).setY(0.4); g.add(b); g.userData.floating.push(b); } }
    g.userData.channel = path;
  }
  // lighthouse: 1805 none, 1866 beacon (or tower if opts.lighthouse==='tower'), 1997 tower
  const lhKind = opts.lighthouse || (era === 1805 ? null : era === 1866 ? 'beacon' : 'tower');
  if (lhKind) { const L = createLighthouse({ kind: lhKind, era }); L.position.copy(A.lighthouse).setY(geo.heightAt(A.lighthouse.x, A.lighthouse.z) - .3); g.add(L); g.userData.lighthouse = L; }
  return g;
}

// ---------- public API ----------
export async function createWorld({ renderer, scene, era = 1805, lighthouse } = {}) {
  const AJ = await loadAnchors(), geo = makeGeography(AJ);
  const A = {}; for (const [k, v] of Object.entries(AJ.anchors)) A[k] = new THREE.Vector3(...v.pos);
  const terrain = buildTerrain(geo); scene.add(terrain);
  const farLand = new THREE.Mesh(new THREE.PlaneGeometry(20000, 30000), new THREE.MeshStandardMaterial({ color: '#888', roughness: 1 }));
  farLand.rotation.x = -Math.PI / 2; farLand.position.set(-2380 - 10000, 3.2, 0); farLand.receiveShadow = true; scene.add(farLand);
  const farSouth = new THREE.Mesh(new THREE.PlaneGeometry(9000, 12000), farLand.material);
  farSouth.rotation.x = -Math.PI / 2; farSouth.position.set(2000, 1.2, 3580 + 6000); scene.add(farSouth);
  const W = { AJ, geo, A: (k) => A[k].clone(), anchors: A, views: AJ.views, terrain, heightAt: geo.heightAt, era: null, scene, renderer, fogScale: 1 };
  W.setEra = (e, opts = {}) => {
    if (W.env) { for (const o of [W.env.sky, W.env.hemi, W.env.sun, W.env.sun.target]) scene.remove(o); }
    if (W.props) scene.remove(W.props); if (W.veg) scene.remove(W.veg); if (W.water) scene.remove(W.water);
    const P = ERA[e]; W.era = e; W.P = P;
    W.env = makeEra(scene, renderer, e, { shadowBox: 300 });
    W.env.sky.renderOrder = -10; W.env.sky.scale.setScalar(2.2);
    W.baseFog = P.fogDensity; scene.fog.density = W.baseFog * W.fogScale;
    colorTerrain(terrain, P); farLand.material.color.set(P.land).lerp(new THREE.Color(P.scrub), 0.35);
    W.veg = buildVegetation(geo, P); scene.add(W.veg);
    W.props = makePortProps(geo, P, e, A, { lighthouse: opts.lighthouse ?? lighthouse }); scene.add(W.props);
    const SH = { 1805: ['#8FB5A2', '#F2E6CC'], 1866: ['#3E6F8C', '#C9D3E6'], 1997: ['#3FB8C0', '#FFFFFF'] }[e];
    W.water = makeWater({ color: P.sea, amp: 0.18, ampSea: 0.55, seaX: 820, envMap: W.env.env, opacity: 0.8, height: terrain.userData.height, shallow: SH[0], foam: SH[1], maxL: { 1805: 1.6, 1866: 0.9, 1997: 2.0 }[e] }); scene.add(W.water);
    W.focusShadow(A.quay, 300);
  };
  W.setFogScale = (s) => { W.fogScale = s; if (scene.fog) scene.fog.density = W.baseFog * s; };
  W.focusShadow = (center, size) => {
    const sun = W.env.sun, cam = sun.shadow.camera, dir = sun.position.clone().sub(sun.target.position).normalize();
    // snap the shadow centre to whole shadow-map texels so shadows do not crawl or shimmer as the camera moves
    const ms0 = size > 400 ? 4096 : 2048, texel = (2 * size) / ms0;
    const c = center.clone(); c.x = Math.round(c.x / texel) * texel; c.z = Math.round(c.z / texel) * texel; c.y = 0;
    sun.target.position.copy(c); sun.position.copy(c).addScaledVector(dir, size * 3);
    Object.assign(cam, { left: -size, right: size, top: size, bottom: -size, near: 1, far: size * 7 }); cam.updateProjectionMatrix();
    const ms = size > 400 ? 4096 : 2048; if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  };
  W.update = (t, cam) => {
    W.water.userData.setTime(t); W.water.userData.follow(cam);
    W.env.sky.position.copy(cam.position); W.env.sky.userData.setTime?.(t);
    for (const f of W.props.userData.floating || []) { f.position.y = W.water.userData.heightAt(f.position.x, f.position.z, t) * (f.userData.draft ? 0.15 : 0.7) + (f.geometry ? 0 : 0); }
  };
  W.setEra(era);
  return W;
}
