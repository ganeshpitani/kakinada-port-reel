// Generic 3-mast 19th-century sailing merchant ship (original design). ~42 m long, bow toward +x.
import * as THREE from '../vendor/three.module.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });

function hullGeo(L = 42, B = 10, H = 7) {
  const s = new THREE.Shape(); // top-down outline, x = length, y = beam
  s.moveTo(-L / 2, -B * 0.36);
  s.bezierCurveTo(-L * 0.1, -B / 2, L * 0.22, -B / 2, L / 2, 0);
  s.bezierCurveTo(L * 0.22, B / 2, -L * 0.1, B / 2, -L / 2, B * 0.36);
  s.lineTo(-L / 2, -B * 0.36);
  const g = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false, curveSegments: 24, steps: 6 });
  g.rotateX(-Math.PI / 2); // extrusion now along +y, outline in x/-z
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const t = Math.min(1, Math.max(0, v.y / H));                                // 0 keel .. 1 rail
    v.z *= 0.38 + 0.62 * Math.pow(t, 0.55);              // round the bilge
    const u = v.x / (L / 2);
    v.y += t * (0.9 * u * u + (u < 0 ? 1.4 * u * u : 0)); // sheer: bow & stern rise
    v.y -= 2.6;                                          // draft
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

function sailGeo(w, h, bulge) {
  const g = new THREE.PlaneGeometry(w, h, 10, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2);
    p.setZ(i, bulge * (1 - x * x) * (0.75 + 0.25 * (1 - y * y)));
  }
  g.computeVertexNormals();
  return g;
}

export function makeShip(P) {
  const g = new THREE.Group();
  const wood = std(P.wood), woodL = std(P.woodLight), sail = std(P.sail, { side: THREE.DoubleSide, roughness: 0.95 });
  const dark = std(P.rope);
  const hull = new THREE.Mesh(hullGeo(), wood); g.add(hull);
  // light stripe band along the gun deck
  const band = new THREE.Mesh(hullGeo(42.3, 10.25, 7), woodL);
  band.scale.set(1, 0.16, 1); band.position.y = 2.15; g.add(band);
  hull.geometry.computeBoundingBox();
  // deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(38, 0.4, 7.6), woodL); deck.position.set(-1, 4.1, 0); g.add(deck);
  // stern castle + forecastle
  const stern = new THREE.Mesh(new THREE.BoxGeometry(8, 2.4, 7.4), wood); stern.position.set(-16.5, 5.4, 0); g.add(stern);
  const fore = new THREE.Mesh(new THREE.BoxGeometry(6, 1.4, 6.0), wood); fore.position.set(14, 5.0, 0); g.add(fore);
  // windows on stern
  for (let i = -2; i <= 2; i++) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.8), std(P.accent, { emissive: P.accent, emissiveIntensity: 0.15 }));
    w.position.set(-20.55, 5.6, i * 1.4); g.add(w);
  }
  // masts, yards, sails
  const masts = [[-9, 26], [2, 31], [12, 24]];
  masts.forEach(([x, h], mi) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, h, 10), wood); m.position.set(x, 4 + h / 2, 0); g.add(m);
    [[0.34, 1.0], [0.66, 0.74]].forEach(([f, s], k) => {
      const yw = 13 * s * (mi === 1 ? 1.05 : 0.9), y = 4 + h * f + (k ? 1.8 : 0);
      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, yw, 8), dark);
      yard.rotation.x = Math.PI / 2; yard.position.set(x, y + 5.6 * s, 0); g.add(yard);
      const sl = new THREE.Mesh(sailGeo(yw * 0.95, 10.5 * s, 1.5 * s), sail);
      sl.rotation.y = Math.PI / 2; sl.position.set(x + 0.4, y, 0); sl.castShadow = true; g.add(sl);
    });
    // pennant
    const pen = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), std(P.accent, { side: THREE.DoubleSide }));
    pen.position.set(x - 1.6, 4 + h + 0.2, 0); g.add(pen);
  });
  // bowsprit + jib
  const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 14, 8), wood);
  bs.rotation.z = -Math.PI / 2 + 0.32; bs.position.set(25.5, 7.4, 0); g.add(bs);
  const jib = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(31.5, 9.6, 0), new THREE.Vector3(13, 24, 0), new THREE.Vector3(15, 6.5, 0)]), sail);
  jib.geometry.computeVertexNormals(); g.add(jib);
  // rigging lines
  const rig = [];
  masts.forEach(([x, h]) => { const top = new THREE.Vector3(x, 4 + h, 0);
    rig.push(top, new THREE.Vector3(x - 4, 4.6, 4.6), top, new THREE.Vector3(x - 4, 4.6, -4.6)); });
  rig.push(new THREE.Vector3(2, 35, 0), new THREE.Vector3(31.5, 9.6, 0), new THREE.Vector3(-9, 30, 0), new THREE.Vector3(2, 35, 0));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rig), new THREE.LineBasicMaterial({ color: P.rope })));
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData.mastTop = new THREE.Vector3(2, 35, 0);
  return g;
}
