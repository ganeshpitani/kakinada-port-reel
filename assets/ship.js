// 1805-era three-mast merchant sailing ship (original generic design, East-Indiaman-like proportions).
//   createSailingShip({ era: 1805, scale: 1, sails: 'set' | 'furled' })
// ~42 m hull (+ bowsprit), mainmast truck ~35 m above the waterline, draft ~2.6 m (stylised). Bow points +x.
import { THREE, mat, add, palette } from './common.js';

function hullGeo(L = 42, B = 10, H = 7) {
  const s = new THREE.Shape();
  s.moveTo(-L / 2, -B * 0.36);
  s.bezierCurveTo(-L * 0.1, -B / 2, L * 0.22, -B / 2, L / 2, 0);
  s.bezierCurveTo(L * 0.22, B / 2, -L * 0.1, B / 2, -L / 2, B * 0.36);
  s.lineTo(-L / 2, -B * 0.36);
  const g = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false, curveSegments: 16, steps: 5 });
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const t = Math.min(1, Math.max(0, v.y / H)), u = v.x / (L / 2);
    v.z *= 0.38 + 0.62 * Math.pow(t, 0.55);
    v.y += t * (0.9 * u * u + (u < 0 ? 1.4 * u * u : 0));
    v.y -= 2.6;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
function sailGeo(w, h, bulge) {
  const g = new THREE.PlaneGeometry(w, h, 6, 5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2); p.setZ(i, bulge * (1 - x * x) * (0.75 + 0.25 * (1 - y * y))); }
  g.computeVertexNormals(); return g;
}

export function createSailingShip({ era = 1805, scale = 1, sails = 'set', palette: P0 } = {}) {
  const P = P0 || palette(era), g = new THREE.Group(); g.name = 'sailing_ship';
  const wood = mat(P.wood), woodL = mat(P.woodLight), sail = mat(P.sail, { side: THREE.DoubleSide, roughness: 0.95 }), dark = mat(P.rope);
  add(g, hullGeo(), wood);
  const band = add(g, hullGeo(42.3, 10.25, 7), woodL); band.scale.set(1, 0.16, 1); band.position.y = 2.15;
  // gun-port style dark squares along the band (decorative, merchant ships also carried them)
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) add(g, new THREE.BoxGeometry(0.9, 0.7, 0.2), dark, [-14 + i * 3.4, 2.5, s * (4.55 - Math.abs(-14 + i * 3.4 - 2) * 0.03)]);
  add(g, new THREE.BoxGeometry(38, 0.4, 7.6), woodL, [-1, 4.1, 0]);
  add(g, new THREE.BoxGeometry(8, 2.4, 7.4), wood, [-16.5, 5.4, 0]);
  add(g, new THREE.BoxGeometry(6, 1.4, 6.0), wood, [14, 5.0, 0]);
  for (let i = -2; i <= 2; i++) add(g, new THREE.BoxGeometry(0.2, 0.7, 0.8), mat(P.accent, { emissive: P.accent, emissiveIntensity: 0.15 }), [-20.55, 5.6, i * 1.4]);
  const masts = [[-9, 26], [2, 31], [12, 24]];
  masts.forEach(([x, h], mi) => {
    add(g, new THREE.CylinderGeometry(0.28, 0.42, h, 8), wood, [x, 4 + h / 2, 0]);
    [[0.34, 1.0], [0.66, 0.74]].forEach(([f, s]) => {
      const yw = 13 * s * (mi === 1 ? 1.05 : 0.9), y = 4 + h * f + (s < 1 ? 1.8 : 0);
      add(g, new THREE.CylinderGeometry(0.16, 0.16, yw, 6), dark, [x, y + 5.6 * s, 0], [Math.PI / 2, 0, 0]);
      if (sails === 'set') add(g, sailGeo(yw * 0.95, 10.5 * s, 1.5 * s), sail, [x + 0.4, y, 0], [0, Math.PI / 2, 0]);
      else add(g, new THREE.CylinderGeometry(0.42, 0.42, yw * 0.9, 6), sail, [x + 0.25, y + 5.6 * s - 0.45, 0], [Math.PI / 2, 0, 0]); // furled on the yard
    });
    add(g, new THREE.PlaneGeometry(3.2, 0.7), mat(P.accent, { side: THREE.DoubleSide }), [x - 1.6, 4 + h + 0.2, 0]);
  });
  add(g, new THREE.CylinderGeometry(0.2, 0.3, 14, 6), wood, [25.5, 7.4, 0], [0, 0, -Math.PI / 2 + 0.32]);
  if (sails === 'set') { const jib = add(g, new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(31.5, 9.6, 0), new THREE.Vector3(13, 24, 0), new THREE.Vector3(15, 6.5, 0)]), sail); jib.geometry.computeVertexNormals(); }
  const rig = [];
  masts.forEach(([x, h]) => { const top = new THREE.Vector3(x, 4 + h, 0);
    rig.push(top, new THREE.Vector3(x - 4, 4.6, 4.6), top, new THREE.Vector3(x - 4, 4.6, -4.6)); });
  rig.push(new THREE.Vector3(2, 35, 0), new THREE.Vector3(31.5, 9.6, 0), new THREE.Vector3(-9, 30, 0), new THREE.Vector3(2, 35, 0));
  if (sails === 'furled') rig.push(new THREE.Vector3(24, 3.2, 1.2), new THREE.Vector3(30, -2.5, 3)); // anchor cable from the bow
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rig), new THREE.LineBasicMaterial({ color: P.rope })));
  g.scale.setScalar(scale);
  g.userData = { mastTop: new THREE.Vector3(2, 35, 0).multiplyScalar(scale), length: 56 * scale, height: 35 * scale, draft: 2.6 * scale, kind: 'sailing_ship' };
  return g;
}
