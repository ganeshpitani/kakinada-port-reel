// Modern deep-water bulk port (1997+). Generic, not a survey of the real terminal.
//   createModernPort({ P, quay: Vector3 }) -> group; userData { cranes[], containers, silos[], heaps{rice,fert,coal}, moorings, tugs[], update(t) }
// Coordinates relative to the world (quay anchor at x 0): wharf deck x 10..50 (top y 3.3), back-up yard x -150..10 (top y 3.0).
import { THREE, mat, add, merge, boxAt, beam, canvasTex, rng } from './common.js';
import { createBulkCarrier } from './bulkcarrier.js';

const Y_W = 3.3, Y_Y = 3.0, Z0 = -320, Z1 = 230;
const tex = {
  concrete: () => canvasTex('p_conc', 256, 256, (c, w, h) => { c.fillStyle = '#B9B5AD'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '60,55,50' : '255,255,255'},${Math.random() * .08})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    c.strokeStyle = 'rgba(60,55,50,.35)'; c.lineWidth = 2; c.strokeRect(0, 0, w, h); }, [6, 80]),
  asphalt: () => canvasTex('p_asph', 256, 256, (c, w, h) => { c.fillStyle = '#5E5F60'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '20,20,20' : '200,200,200'},${Math.random() * .1})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    c.fillStyle = 'rgba(240,240,230,.75)'; for (let y = 0; y < h; y += 32) c.fillRect(w / 2 - 2, y, 4, 16); }, [4, 30]),
  corrugated: (key, base) => canvasTex('p_corr_' + key, 128, 64, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + 4, 0, 2, h); } }, [8, 1]),
  container: () => canvasTex('p_cont', 128, 32, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x, 0, 2, h); } c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, w, 2); c.fillRect(0, h - 2, w, 2); }, [1, 1]),
};

// level-luffing harbour crane on rails: portal, slewing house, A-frame, lattice boom, hoist rope + clamshell grab
function createHarbourCrane(seed = 1) {
  const g = new THREE.Group(); g.name = 'harbour_crane';
  const Yel = mat('#E8A320', { roughness: 0.45, metalness: 0.2 }), Wh = mat('#EEECE6', { roughness: 0.5 }), Dk = mat('#2A2D33', { roughness: 0.6 }), Rd = mat('#C8392E', { roughness: 0.5 });
  const portal = []; // legs straddle the rails (x 22 & 44 -> local -11 / +11)
  for (const x of [-11, 11]) for (const z of [-6, 6]) portal.push(boxAt(1.3, 13, 1.3, x, 6.5, z));
  for (const z of [-6, 6]) portal.push(boxAt(23.3, 1.4, 1.3, 0, 13, z), beam([-11, 1.5, z], [11, 12.5, z], 0.5), beam([11, 1.5, z], [-11, 12.5, z], 0.5));
  for (const x of [-11, 11]) portal.push(boxAt(1.3, 1.4, 13.3, x, 13, 0), boxAt(2.2, 1.2, 3, x, 0.6, -6), boxAt(2.2, 1.2, 3, x, 0.6, 6));
  portal.push(boxAt(9, 1.2, 9, 0, 14.2, 0));
  add(g, merge(portal), Yel);
  const slew = new THREE.Group(); slew.position.y = 14.8; g.add(slew); g.userData.slew = slew;
  add(slew, new THREE.CylinderGeometry(3.6, 3.6, 1, 16), Dk, [0, 0.5, 0]);
  add(slew, new THREE.BoxGeometry(11, 5.5, 7.5), Wh, [-2.5, 3.8, 0]);
  add(slew, new THREE.BoxGeometry(5, 3.5, 6.5), Dk, [-8.5, 2.6, 0]);                                   // counterweight
  add(slew, new THREE.BoxGeometry(2.6, 2.4, 2.4), mat('#9FC3E0', { roughness: 0.2, metalness: 0.3 }), [3.6, 3.2, 3.2]); // cab
  const frame = [beam([-3, 6.5, -2.8], [0, 20, 0], 0.7), beam([-3, 6.5, 2.8], [0, 20, 0], 0.7), beam([3, 6.5, -2.8], [0, 20, 0], 0.7), beam([3, 6.5, 2.8], [0, 20, 0], 0.7)];
  add(slew, merge(frame), Yel);
  // lattice boom: two chords + zigzag bracing, pivot at (3, 6.5), tip ~ (38, 22)
  const boom = [], P0 = [3, 6.5], P1 = [38, 22], N = 9;
  for (const z of [-1.4, 1.4]) { boom.push(beam([P0[0], P0[1], z], [P1[0], P1[1], z], 0.45), beam([P0[0], P0[1] + 1.6, z * 0.8], [P1[0], P1[1] + 0.6, z * 0.5], 0.35)); }
  for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, xa = P0[0] + (P1[0] - P0[0]) * a, ya = P0[1] + (P1[1] - P0[1]) * a, xb = P0[0] + (P1[0] - P0[0]) * b, yb = P0[1] + (P1[1] - P0[1]) * b;
    for (const z of [-1.4, 1.4]) boom.push(beam([xa, ya, z], [xb, yb + 1.2, z * 0.8], 0.18));
    boom.push(beam([xa, ya, -1.4], [xa, ya, 1.4], 0.16)); }
  add(slew, merge(boom), Yel);
  add(slew, new THREE.BoxGeometry(2.4, 1.6, 2.6), Rd, [38.5, 22.3, 0]);                                // boom tip (red/white)
  add(slew, merge([beam([0, 20, 0], [38, 23, 0], 0.12), beam([0, 20, 0], [-8, 5, 0], 0.12)]), Dk);     // stays
  const rope = add(slew, new THREE.CylinderGeometry(0.06, 0.06, 1, 4), Dk, [38.5, 0, 0]);
  const grab = new THREE.Group(); slew.add(grab);
  for (const s of [-1, 1]) add(grab, new THREE.SphereGeometry(1.7, 10, 6, 0, Math.PI, 0, Math.PI / 2), Yel, [0, 0, s * 0.05], [Math.PI / 2 * s, 0, 0]);
  add(grab, new THREE.BoxGeometry(1.2, 1.6, 1.2), Dk, [0, 1.2, 0]);
  g.userData.grab = grab; g.userData.rope = rope; g.userData.phase = seed * 1.7;
  g.userData.anim = (t) => { // slow work cycle: slew over the ship and back, grab dips and rises
    const ph = t * 0.22 + g.userData.phase, s = Math.sin(ph);
    slew.rotation.y = 0.35 * s; const gy = 10 + 6 * Math.sin(ph * 2 + 1);   // grab height (slew space)
    grab.position.set(38.5, gy, 0); rope.position.set(38.5, (22 + gy + 2) / 2, 0); rope.scale.y = 22 - gy;
  };
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

function truck(color) {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(2.6, 2.6, 2.4), mat(color, { roughness: 0.5 }), [5.2, 1.9, 0]);
  add(g, new THREE.BoxGeometry(0.1, 1.0, 2.0), mat('#1C2533', { roughness: 0.2 }), [6.55, 2.4, 0]);
  add(g, new THREE.BoxGeometry(9, 2.4, 2.5), mat('#8C8A84', { roughness: 0.7 }), [-0.8, 1.9, 0]);
  for (const x of [-4, -2.6, 4.6]) for (const z of [-1.1, 1.1]) add(g, new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10), mat('#1A1A1A'), [x, 0.5, z], [Math.PI / 2, 0, 0]);
  return g;
}
export function createTug() {
  const g = new THREE.Group(); g.name = 'tug';
  const hull = new THREE.Shape(); hull.moveTo(-12, -4.5); hull.lineTo(6, -4.5); hull.quadraticCurveTo(13, -4.5, 13, 0); hull.quadraticCurveTo(13, 4.5, 6, 4.5); hull.lineTo(-12, 4.5); hull.lineTo(-12, -4.5);
  const hg = new THREE.ExtrudeGeometry(hull, { depth: 4.5, bevelEnabled: false }); hg.rotateX(-Math.PI / 2); hg.translate(0, -2.5, 0);
  add(g, hg, mat('#1E2A3C', { roughness: 0.5 }));
  add(g, new THREE.BoxGeometry(25.5, 0.8, 9.6), mat('#C8392E'), [0.3, 1.6, 0]);
  add(g, new THREE.BoxGeometry(8, 3.2, 6.5), mat('#EEECE6'), [1, 3.6, 0]); add(g, new THREE.BoxGeometry(5, 2.2, 5.5), mat('#EEECE6'), [1.5, 6.3, 0]);
  add(g, new THREE.BoxGeometry(5.1, 0.8, 5.6), mat('#1C2533', { roughness: 0.2 }), [1.5, 6.6, 0]);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) add(g, new THREE.TorusGeometry(0.55, 0.25, 6, 10), mat('#111'), [-9 + i * 3, 1.3, s * 4.7]);
  g.userData = { kind: 'tug', draft: 2.5 };
  return g;
}

export function createModernPort({ P, quay }) {
  const r = rng(77), g = new THREE.Group(); g.name = 'modern_port';
  const qx = quay.x, qz = quay.z, zc = (Z0 + Z1) / 2, len = Z1 - Z0;
  // wharf deck + face + kerb + safety line + crane rails
  const conc = new THREE.MeshStandardMaterial({ map: tex.concrete(), roughness: 0.92 });
  add(g, new THREE.BoxGeometry(40, 5, len), conc, [qx + 30, Y_W - 2.5, qz + zc]);
  add(g, new THREE.BoxGeometry(1.2, 9, len), mat('#8F8B84', { roughness: 0.95 }), [qx + 50, -1.2, qz + zc]);          // quay wall
  add(g, new THREE.BoxGeometry(0.6, 0.35, len), mat('#E8B22F'), [qx + 47, Y_W + 0.02, qz + zc]);
  for (const x of [22, 44]) add(g, new THREE.BoxGeometry(0.5, 0.18, len), mat('#4A4D52', { metalness: 0.5, roughness: 0.4 }), [qx + x, Y_W + 0.05, qz + zc]);
  // bollards + rubber fenders + light masts
  const bol = [], fen = [];
  for (let z = Z0 + 10; z < Z1; z += 18) { bol.push(new THREE.CylinderGeometry(0.45, 0.55, 1.0, 10).translate(qx + 48.6, Y_W + 0.5, qz + z), new THREE.CylinderGeometry(0.75, 0.75, 0.25, 10).translate(qx + 48.6, Y_W + 1.05, qz + z)); }
  for (let z = Z0 + 6; z < Z1; z += 12) fen.push(new THREE.CylinderGeometry(0.9, 0.9, 4.2, 10).translate(qx + 51.1, 0.8, qz + z));
  add(g, merge(bol), mat('#2A2D33', { roughness: 0.5 })); add(g, merge(fen), mat('#141414', { roughness: 0.9 }));
  const masts = [];
  for (let z = Z0 + 40; z < Z1; z += 95) { masts.push(new THREE.CylinderGeometry(0.35, 0.55, 30, 8).translate(qx + 13, Y_W + 15, qz + z), new THREE.BoxGeometry(3.4, 1.2, 1.4).translate(qx + 13, Y_W + 30.5, qz + z)); }
  add(g, merge(masts), mat('#9AA0A6', { metalness: 0.5, roughness: 0.4 }));
  // back-up yard (asphalt) with access road
  add(g, new THREE.BoxGeometry(160, 4, len + 60), new THREE.MeshStandardMaterial({ map: tex.asphalt(), roughness: 0.95 }), [qx - 70, Y_Y - 2, qz + zc]);
  // cranes on the rails
  g.userData.cranes = [-180, -60, 60].map((z, i) => { const c = createHarbourCrane(i + 1); c.position.set(qx + 33, Y_W, qz + z); c.rotation.y = 0; g.add(c); return c; });
  // container block (fewer, corrugated)
  const cg = new THREE.BoxGeometry(12, 2.6, 2.45); cg.translate(0, 1.3, 0);
  const items = []; for (let row = 0; row < 8; row++) for (let col = 0; col < 14; col++) { const h = 1 + Math.floor(r() * 3); for (let k = 0; k < h; k++) items.push([qx - 30 - row * 3, Y_Y + k * 2.6, qz - 150 + col * 13]); }
  const im = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ map: tex.container(), roughness: 0.6, metalness: 0.2 }), items.length), o = new THREE.Object3D();
  const cols = P.container || ['#D2452F', '#2F6FD2', '#2FA36B', '#E8B22F'];
  items.forEach((p, i) => { o.position.set(...p); o.rotation.y = Math.PI / 2; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color(cols[Math.floor(r() * cols.length)])); });
  im.castShadow = im.receiveShadow = true; g.add(im); g.userData.containers = im;
  // warehouses (rice / fertilizer) with corrugated walls + gable roofs
  const shed = (x, z, w, d, colr, roof) => { const s = new THREE.Group(); s.position.set(x, Y_Y, z); g.add(s);
    const wm = new THREE.MeshStandardMaterial({ map: tex.corrugated(colr, colr).clone(), roughness: 0.7, metalness: 0.15 }); wm.map.repeat.set(w / 6, 1); wm.map.needsUpdate = true;
    add(s, new THREE.BoxGeometry(w, 12, d), wm, [0, 6, 0]);
    const rg = new THREE.CylinderGeometry(d * 0.62, d * 0.62, w, 3, 1); rg.rotateZ(Math.PI / 2); add(s, rg, new THREE.MeshStandardMaterial({ map: tex.corrugated('r' + roof, roof), roughness: 0.6, metalness: 0.2 }), [0, 12 + d * 0.3, 0], [0, 0, 0], [1, 0.5, 1]);
    for (let i = 0; i < 3; i++) add(s, new THREE.BoxGeometry(0.3, 7, 6), mat('#3A3F46'), [w / 2 + 0.05, 3.5, -d / 3 + i * d / 3]);
    return s; };
  shed(qx - 75, qz + 120, 60, 34, '#C9D3DA', '#7D8B96'); shed(qx - 75, qz + 175, 60, 34, '#D8CFC0', '#8C6E5A');
  // silos + conveyor gallery to the wharf
  g.userData.silos = [];
  for (let i = 0; i < 6; i++) { const s = add(g, new THREE.CylinderGeometry(8, 8, 30, 24), mat('#D9D5CC', { roughness: 0.6 }), [qx - 125, Y_Y + 15, qz + 100 + i * 21]); g.userData.silos.push(s);
    add(g, new THREE.ConeGeometry(8.2, 4, 24), mat('#B8B3A8'), [qx - 125, Y_Y + 32, qz + 100 + i * 21]); }
  const conv = [boxAt(3.2, 2.6, 2.8, 0, 0, 0)]; const cv = new THREE.Group(); g.add(cv);
  const a = new THREE.Vector3(qx + 28, Y_W + 9, qz + 140), b = new THREE.Vector3(qx - 118, Y_Y + 33, qz + 140), n = 14;
  for (let i = 0; i < n; i++) { const p0 = a.clone().lerp(b, i / n), p1 = a.clone().lerp(b, (i + 1) / n); cv.add(new THREE.Mesh(beam(p0.toArray(), p1.toArray(), 2.6), mat('#9CA3AA', { metalness: 0.4, roughness: 0.5 })));
    if (i % 2 === 0 && i > 0) { cv.add(new THREE.Mesh(beam([p0.x, Y_Y, p0.z - 1.6], p0.toArray(), 0.5), mat('#7E858C'))); cv.add(new THREE.Mesh(beam([p0.x, Y_Y, p0.z + 1.6], p0.toArray(), 0.5), mat('#7E858C'))); } }
  add(g, new THREE.BoxGeometry(8, 7, 8), mat('#8C949B', { metalness: 0.3 }), [qx + 28, Y_W + 5, qz + 140]);                                 // hopper on the wharf
  cv.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  // stockpiles (north yard): coal ridge, fertilizer and rice bag stacks under open sheds
  const ridge = (lenR, wid, hgt, color, seed) => { const geo = new THREE.CylinderGeometry(1, 1, lenR, 18, 6, false, 0, Math.PI); geo.rotateZ(Math.PI / 2); geo.rotateX(Math.PI);
    const p = geo.attributes.position, rr = rng(seed); for (let i = 0; i < p.count; i++) { const n = 0.85 + rr() * 0.3; p.setY(i, Math.max(0, -p.getY(i)) * hgt * n); p.setZ(i, p.getZ(i) * wid); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true })); m.castShadow = m.receiveShadow = true; return m; };
  const heaps = {};
  heaps.coal = new THREE.Group(); heaps.coal.position.set(qx - 95, Y_Y, qz - 300); heaps.coal.add(ridge(70, 16, 11, '#232428', 3)); g.add(heaps.coal);
  const bagStack = (x, z, color, roofC) => { const h = new THREE.Group(); h.position.set(x, Y_Y, z); g.add(h);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) add(h, new THREE.BoxGeometry(14, 4.5 - i * 0.8, 9), mat(color, { roughness: 1 }), [-15 + i * 15, (4.5 - i * 0.8) / 2, -6 + j * 12]);
    for (const xx of [-23, 23]) for (const zz of [-12, 12]) add(h, new THREE.CylinderGeometry(0.35, 0.35, 11, 6), mat('#6C7378'), [xx, 5.5, zz]);
    add(h, new THREE.BoxGeometry(50, 0.6, 28), new THREE.MeshStandardMaterial({ map: tex.corrugated('rs' + roofC, roofC), roughness: 0.6 }), [0, 11.2, 0]); return h; };
  heaps.rice = bagStack(qx - 50, qz - 250, '#C8B080', '#7D8B96'); heaps.fert = bagStack(qx - 50, qz - 205, '#ECEAE2', '#8C6E5A');
  g.userData.heaps = heaps;
  // rail siding with hopper wagons + trucks on the yard road
  const rails = [boxAt(0.25, 0.2, len, qx - 142, Y_Y + 0.1, qz + zc), boxAt(0.25, 0.2, len, qx - 140.5, Y_Y + 0.1, qz + zc)];
  add(g, merge(rails), mat('#45484C', { metalness: 0.6 }));
  const wag = []; for (let i = 0; i < 16; i++) { const z = qz - 280 + i * 15; wag.push(boxAt(2.9, 3.2, 13.5, qx - 141.2, Y_Y + 2.3, z), boxAt(2.4, 1.2, 12, qx - 141.2, Y_Y + 0.6, z)); }
  add(g, merge(wag), mat('#6B4A3A', { roughness: 0.8 }));
  const trucks = []; const tc = ['#2F6FD2', '#E8E2D6', '#C8392E', '#2FA36B', '#E8B22F', '#E8E2D6'];
  for (let i = 0; i < 10; i++) { const tr = truck(tc[i % tc.length]); g.add(tr); trucks.push(tr); }
  // mooring lines (shown only while the carrier is at the berth)
  const moor = new THREE.Group(); moor.name = 'moorings'; g.add(moor); g.userData.moorings = moor;
  const tugs = [createTug(), createTug()]; tugs.forEach(t => g.add(t)); g.userData.tugs = tugs;
  g.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // animation
  const loop = new THREE.CatmullRomCurve3([[qx + 5, qz - 300], [qx + 5, qz + 210], [qx - 10, qz + 225], [qx - 148, qz + 225], [qx - 150, qz - 310], [qx - 10, qz - 318]].map(([x, z]) => new THREE.Vector3(x, Y_Y, z)), true);
  g.userData.update = (t) => {
    for (const c of g.userData.cranes) c.userData.anim(t);
    trucks.forEach((tr, i) => { const u = ((t * 6) / loop.getLength() + i / trucks.length) % 1, p = loop.getPointAt(u), q = loop.getTangentAt(u);
      tr.position.copy(p); tr.rotation.y = Math.atan2(-q.z, q.x); });
  };
  g.userData.makeMoorings = (carrier) => { // lines from the carrier's bow/stern to wharf bollards
    moor.clear(); carrier.updateMatrixWorld(true);
    const lineM = new THREE.LineBasicMaterial({ color: '#E8E2C8' });
    for (const [key, dz] of [['bow', 18], ['bow', 30], ['stern', -18], ['stern', -30]]) {
      const a = carrier.userData.bollards[key].clone(), aw = carrier.localToWorld(a.clone());
      const bw = new THREE.Vector3(qx + 48.6, Y_W + 1, aw.z + dz);
      moor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([aw, aw.clone().lerp(bw, 0.5).add(new THREE.Vector3(0, -1.5, 0)), bw]), lineM));
    } };
  return g;
}
