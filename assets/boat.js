// Wooden country cargo boat (open plank-built lighter, rowed) that ferried cargo between anchored ships and the shore.
//   createCountryBoat({ era: 1805, length: 9, cargo: 'rice' | 'cotton' | 'mixed' | 'none', oars: true, seed: 1 })
// 9 m long, 2.5 m beam, 1.2 m deep; bow +x. Sacks: rice bag 0.9 x 0.5 x 0.32 m; cotton bale 1.2 x 0.7 x 0.65 m.
import { THREE, mat, add, palette, rng } from './common.js';

// lofted open hull: stations along x, U-shaped sections, sheer rising at both ends
function hullGeo(L, B, D, nx = 18, nr = 8) {
  const pos = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const u = i / nx * 2 - 1, x = u * L / 2;
    const half = B / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.55) + 0.04;
    const sheer = 0.45 * u * u * u * u + 0.12 * u * u;
    const depth = D * (1 - 0.35 * Math.pow(Math.abs(u), 3));
    for (let j = 0; j <= nr; j++) {
      const phi = (j / nr * 2 - 1) * Math.PI / 2;
      pos.push(x, sheer + D * 0.15 - depth * Math.pow(Math.cos(phi), 0.75), half * Math.sin(phi));
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nr; j++) {
    const a = i * (nr + 1) + j, b = a + nr + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.userData.gunwale = (side) => { const pts = []; for (let i = 0; i <= nx; i++) { const k = i * (nr + 1) + (side > 0 ? nr : 0); pts.push(new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])); } return pts; };
  return g;
}
function sackGeo() { // soft pillow sack
  const g = new THREE.BoxGeometry(0.9, 0.32, 0.5, 4, 2, 3), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
    const k = 1 - 0.28 * (Math.abs(v.x) / 0.45) ** 2; v.y *= k; v.z *= 1 - 0.18 * (Math.abs(v.x) / 0.45) ** 3; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
export function createSack(kind = 'rice') { // also used by cargo piles
  const g = new THREE.Group();
  if (kind === 'cotton') {
    add(g, new THREE.BoxGeometry(1.2, 0.65, 0.7), mat('#EDE6D6', { roughness: 1 }), [0, 0.325, 0]);
    for (const x of [-0.35, 0.05, 0.42]) add(g, new THREE.BoxGeometry(0.06, 0.67, 0.72), mat('#6B4A2E'), [x, 0.325, 0]);
  } else add(g, sackGeo(), mat(kind === 'rice' ? '#C8B080' : kind === 'fertilizer' ? '#E8E6DE' : '#C9B489', { roughness: 1 }), [0, 0.16, 0]);
  return g;
}

export function createCountryBoat({ era = 1805, length = 9, cargo = 'mixed', oars = true, seed = 1, palette: P0 } = {}) {
  const P = P0 || palette(era), r = rng(seed), g = new THREE.Group(); g.name = 'country_boat';
  const L = length, B = L * 0.28, D = 1.2;
  const hull = hullGeo(L, B, D);
  add(g, hull, mat(P.wood, { side: THREE.DoubleSide, flatShading: true }));
  // plank seams: two darker strakes
  const strake = hull.clone(); add(g, strake, mat(P.rope, { side: THREE.DoubleSide }), [0, -0.38, 0], [0, 0, 0], [1.002, 0.06, 1.02]);
  // gunwale rails
  for (const s of [-1, 1]) add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hull.userData.gunwale(s)), 24, 0.07, 5), mat(P.woodLight));
  // floor boards + thwarts
  add(g, new THREE.BoxGeometry(L * 0.7, 0.08, B * 0.55), mat(P.woodLight), [0, -0.7, 0]);
  for (const x of [-L * 0.3, -L * 0.05, L * 0.22]) add(g, new THREE.BoxGeometry(0.28, 0.08, B * 0.92), mat(P.woodLight), [x, 0.12, 0]);
  // stem / stern posts
  add(g, new THREE.BoxGeometry(0.18, 1.0, 0.18), mat(P.wood), [L / 2 - 0.05, 0.7, 0], [0, 0, -0.25]);
  add(g, new THREE.BoxGeometry(0.18, 0.9, 0.18), mat(P.wood), [-L / 2 + 0.05, 0.65, 0], [0, 0, 0.25]);
  // cargo: rows of rice sacks and/or cotton bales, stacked low in the waist
  if (cargo !== 'none') {
    const kinds = cargo === 'mixed' ? ['rice', 'cotton'] : [cargo];
    let n = 0;
    for (let row = 0; row < 3; row++) for (let col = 0; col < 2; col++) for (let lay = 0; lay < (kinds[row % kinds.length] === 'rice' ? 4 : 2); lay++) {
      const k = kinds[row % kinds.length], s = createSack(k);
      const x = -L * 0.2 + row * 1.25, z = (col - 0.5) * (k === 'cotton' ? 0.75 : 0.55);
      s.position.set(x + (r() - .5) * .12, -0.66 + lay * (k === 'cotton' ? 0.66 : 0.32), z); s.rotation.y = (r() - .5) * .25; g.add(s); n++;
    }
    g.userData.sacks = n;
  }
  // oars resting across the gunwales
  if (oars) for (const [x, s] of [[-L * 0.3, 1], [-L * 0.05, -1], [L * 0.22, 1]]) {
    const o = new THREE.Group(); o.position.set(x + 0.3, 0.3, 0); o.rotation.set(0, 0.25 * s, 0.08);
    add(o, new THREE.CylinderGeometry(0.04, 0.05, 4.2, 5), mat(P.woodLight), [0, 0, 0.9 * s], [Math.PI / 2, 0, 0]);
    add(o, new THREE.BoxGeometry(0.06, 0.35, 0.9), mat(P.woodLight), [0, 0, 2.9 * s]); g.add(o);
  }
  g.userData = { ...g.userData, kind: 'country_boat', length: L, beam: B, draft: 0.5 };
  for (const c of g.children) c.position.y += 0.52; // waterline at y = 0, keel 0.5 m below
  return g;
}
