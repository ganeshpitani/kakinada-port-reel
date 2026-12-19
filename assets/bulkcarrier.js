// Generic Supramax-class bulk carrier (~50,000 DWT): 190 m LOA, 32 m beam, 17 m depth, ~11 m draft. Bow +x, waterline y = 0.
//   createBulkCarrier({ era: 1997 })  -> group; userData { draft, length, beam, deckY, bollards:{bow,stern} }
import { THREE, mat, add, merge, boxAt, canvasTex } from './common.js';

const L = 190, B = 32, KEEL = -11, DECK = 6;
function halfBeam(x) { // plan-view half breadth at deck level
  const u = (x + L / 2) / L;            // 0 stern .. 1 bow
  if (u > 0.78) { const k = (u - 0.78) / 0.22; return (B / 2) * Math.sqrt(Math.max(0, 1 - k * k * 0.98)); }
  if (u < 0.10) { const k = (0.10 - u) / 0.10; return (B / 2) * (1 - 0.18 * k * k); }
  return B / 2;
}
function hullGeometry() {
  const NX = 64, NR = 14, pos = [], col = [], idx = [];
  const cTop = new THREE.Color('#22304A'), cBoot = new THREE.Color('#B0392C'), cBottom = new THREE.Color('#6E2420'), cWhite = new THREE.Color('#EDEBE6');
  for (let i = 0; i <= NX; i++) {
    const x = -L / 2 + (i / NX) * L, u = i / NX, hb = halfBeam(x);
    const bowRise = u > 0.85 ? Math.pow((u - 0.85) / 0.15, 2) * 3.2 : 0, stern = u < 0.06 ? (0.06 - u) / 0.06 : 0;
    const keel = KEEL + (u > 0.9 ? Math.pow((u - 0.9) / 0.1, 1.5) * 4 : 0) + stern * 5.5; // forefoot + stern rake
    const bulb = u > 0.93 ? Math.sin(Math.PI * (u - 0.93) / 0.07) * 1.8 : 0;
    for (let j = 0; j <= NR; j++) { // half section: centreline bottom -> bilge -> side -> deck edge (mirrored later)
      const v = j / NR; let z, y;
      if (v < 0.35) { const a = v / 0.35; z = hb * 0.82 * a; y = keel; }
      else if (v < 0.55) { const a = (v - 0.35) / 0.2, ang = a * Math.PI / 2; z = hb * 0.82 + hb * 0.18 * Math.sin(ang); y = keel + (hb * 0.18 + 0.6) * (1 - Math.cos(ang)); }
      else { const a = (v - 0.55) / 0.45; z = hb * (1 + 0.04 * a * (u > 0.8 ? 1 : 0)); y = keel + hb * 0.18 + 0.6 + a * (DECK + bowRise - (keel + hb * 0.18 + 0.6)); }
      if (u > 0.93 && y < -5) z = Math.max(z, bulb * (1 - Math.abs(y + 8) / 4));
      pos.push(x, y, z);
      const c = y > DECK - 0.6 + bowRise ? cWhite : y > 0.6 ? cTop : y > -1.4 ? cBoot : cBottom; col.push(c.r, c.g, c.b);
    }
  }
  const half = pos.length / 3;
  for (let k = 0; k < half; k++) { pos.push(pos[k * 3], pos[k * 3 + 1], -pos[k * 3 + 2]); col.push(col[k * 3], col[k * 3 + 1], col[k * 3 + 2]); }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NR; j++) {
    const a = i * (NR + 1) + j, b = a + NR + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);                                       // starboard (+z)
    idx.push(a + half, b + half, a + 1 + half, b + half, b + 1 + half, a + 1 + half); // port (-z)
  }
  // transom
  const st = [], sc = NR + 1; for (let j = 0; j <= NR; j++) st.push(j);
  for (let j = 0; j < NR; j++) idx.push(st[j], st[j] + half, st[j + 1], st[j + 1], st[j] + half, st[j + 1] + half);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
function deckGeometry() {
  const s = new THREE.Shape(), N = 50;
  for (let i = 0; i <= N; i++) { const x = -L / 2 + i / N * L; i ? s.lineTo(x, halfBeam(x) - 0.3) : s.moveTo(x, halfBeam(x) - 0.3); }
  for (let i = N; i >= 0; i--) { const x = -L / 2 + i / N * L; s.lineTo(x, -halfBeam(x) + 0.3); }
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, DECK - 0.05, 0); return g;
}
const windowsTex = () => canvasTex('bc_windows', 256, 128, (c, w, h) => {
  c.fillStyle = '#EDEBE6'; c.fillRect(0, 0, w, h); c.fillStyle = '#1C2533';
  for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) c.fillRect(6 + i * 15.5, 14 + r * 30, 9, 11);
}, [1, 1]);
const hatchTex = () => canvasTex('bc_hatch', 64, 256, (c, w, h) => {
  c.fillStyle = '#8E3A2C'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < h; i += 16) c.fillRect(0, i, w, 4);
  c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 8; i < h; i += 16) c.fillRect(0, i, w, 2);
}, [1, 1]);

export function createBulkCarrier({ era = 1997 } = {}) {
  const g = new THREE.Group(); g.name = 'bulk_carrier';
  add(g, hullGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide }));
  add(g, deckGeometry(), mat('#7A4436', { roughness: 0.8 }));
  // hatch coamings + covers (7 holds)
  const hm = new THREE.MeshStandardMaterial({ map: hatchTex(), roughness: 0.6 }), coam = mat('#C8C2B6', { roughness: 0.7 });
  for (let i = 0; i < 7; i++) { const x = 58 - i * 19.5;
    add(g, new THREE.BoxGeometry(15, 1.6, 21), coam, [x, DECK + 0.8, 0]);
    add(g, new THREE.BoxGeometry(14.4, 1.1, 20.4), hm, [x, DECK + 2.1, 0]);
    add(g, new THREE.BoxGeometry(14.6, 0.3, 0.6), mat('#5A2A22'), [x, DECK + 2.7, 0]); }
  // 4 deck cranes between holds (pedestal + house + jib resting fore-aft)
  const cw = mat('#E9E6DE', { roughness: 0.5 }), cj = mat('#D9A23A', { roughness: 0.5 });
  [48.2, 9.2, -29.8, -68.8].forEach((x, i) => { const c = new THREE.Group(); c.position.set(x, DECK, i % 2 ? 6 : -6); g.add(c);
    add(c, new THREE.CylinderGeometry(1.6, 1.9, 9, 12), cw, [0, 4.5, 0]); add(c, new THREE.BoxGeometry(5, 4, 4.4), cw, [0, 11, 0]);
    const jib = add(c, new THREE.BoxGeometry(26, 1.1, 1.1), cj, [12.5, 13.2, 0]); jib.rotation.z = 0.12;
    add(c, new THREE.CylinderGeometry(0.06, 0.06, 10, 4), mat('#222'), [24.8, 9.4, 0]); });
  // forecastle + windlasses + bow mast
  add(g, new THREE.BoxGeometry(20, 2.6, 26), mat('#EDEBE6', { roughness: 0.6 }), [84, DECK + 2.6, 0]);
  for (const z of [-5, 5]) add(g, new THREE.CylinderGeometry(1.1, 1.1, 2.2, 10), mat('#2E3A4F'), [86, DECK + 4.6, z], [Math.PI / 2, 0, 0]);
  add(g, new THREE.CylinderGeometry(0.25, 0.3, 9, 6), mat('#EDEBE6'), [88, DECK + 7, 0]);
  // superstructure aft: 5 tiers with window bands, bridge + wings, funnel with company band, radar mast, lifeboat
  const wt = windowsTex(), sw = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.5 }), plain = mat('#EDEBE6', { roughness: 0.55 });
  const tiers = [[24, 26], [22, 25], [20, 24], [18, 23], [16, 22]];
  tiers.forEach(([lx, bz], i) => add(g, new THREE.BoxGeometry(lx, 2.8, bz), [plain, plain, plain, plain, sw, sw], [-79 + i * 0.4, DECK + 1.4 + i * 2.8, 0]));
  add(g, new THREE.BoxGeometry(12, 2.6, 34), [plain, plain, plain, plain, sw, sw], [-77, DECK + 15.4, 0]);                // bridge + wings
  add(g, new THREE.BoxGeometry(12.4, 0.4, 34.4), mat('#2E3A4F'), [-77, DECK + 16.9, 0]);
  const fun = add(g, new THREE.CylinderGeometry(3.2, 3.6, 10, 16), mat('#2E3A4F', { roughness: 0.5 }), [-88, DECK + 19, 0]); fun.scale.set(1.25, 1, 0.85);
  add(g, new THREE.CylinderGeometry(3.42, 3.42, 2.2, 16), mat('#E8B22F', { roughness: 0.5 }), [-88, DECK + 18, 0], [0, 0, 0], [1.25, 1, 0.86]);
  add(g, new THREE.CylinderGeometry(0.18, 0.22, 8, 6), plain, [-75, DECK + 21, 0]); add(g, new THREE.BoxGeometry(0.4, 0.3, 5), mat('#222'), [-75, DECK + 24, 0]);
  for (const z of [-14.5, 14.5]) { add(g, new THREE.CapsuleGeometry(1.4, 5.5, 4, 8), mat('#F2701E', { roughness: 0.6 }), [-84, DECK + 7.2, z], [0, 0, Math.PI / 2]); }
  // hull name panel area / draft marks (abstract, no real ship name)
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) add(g, new THREE.BoxGeometry(0.4, 0.5, 0.05), mat('#EDEBE6'), [92, -k * 2 + 0.5, s * (halfBeam(92) + 0.03)]);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { kind: 'bulk_carrier', draft: 11, length: L, beam: B, deckY: DECK, bollards: { bow: new THREE.Vector3(80, DECK + 1, -(B / 2 - 1)), stern: new THREE.Vector3(-82, DECK + 1, -(B / 2 - 1)) } };
  return g;
}
