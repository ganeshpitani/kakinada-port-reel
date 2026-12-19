// Vakalapudi Lighthouse.  Generic, respectful reconstructions (no claim about the exact historic form):
//   createLighthouse({ kind: 'beacon' | 'tower', era, lit })
//   beacon (1866): lamp in a glazed lantern on a 14 m timber trestle; warm glow when lit (no "oil lamp" text label).
//   tower  (masonry, completed 1878-79): 30 m tapered white-washed masonry tower, gallery, lantern, keeper's hut.
import { THREE, mat, add, palette } from './common.js';

export function createLighthouse({ kind = 'beacon', era = 1866, lit = era === 1866 } = {}) {
  const P = palette(era), g = new THREE.Group(); g.name = 'lighthouse_' + kind;
  const glass = new THREE.MeshStandardMaterial({ color: '#FFE2A0', emissive: '#FFC35A', emissiveIntensity: lit ? 2.4 : 0.25, roughness: 0.25, transparent: true, opacity: 0.9 }); glass.userData.on = lit ? 2.4 : 0.25;
  if (kind === 'beacon') {
    const wood = mat(P.wood), woodL = mat(P.woodLight);
    add(g, new THREE.BoxGeometry(6, 0.8, 6), mat('#8A7F70'), [0, 0.4, 0]);                      // stone footing
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, new THREE.CylinderGeometry(0.16, 0.24, 14.2, 6), wood, [x * 1.45, 7.4, z * 1.45], [z * 0.07, 0, -x * 0.07]);
    for (let y = 3; y < 13.5; y += 3.4) {                                                       // rings + cross braces
      const w = 3.6 - y * 0.1; add(g, new THREE.BoxGeometry(w, 0.18, w), woodL, [0, y, 0]);
      for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(0.12, 3.6, 0.12), wood, [s * w / 2, y + 1.7, 0], [0, 0, s * 0.75]); add(g, new THREE.BoxGeometry(0.12, 3.6, 0.12), wood, [0, y + 1.7, s * w / 2], [s * 0.75, 0, 0]); }
    }
    add(g, new THREE.CylinderGeometry(0.12, 0.12, 12, 5), woodL, [1.2, 7, 1.6], [0, 0, 0.03]);        // ladder rail
    add(g, new THREE.BoxGeometry(3.2, 0.35, 3.2), woodL, [0, 14.6, 0]);                              // platform
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, new THREE.BoxGeometry(0.1, 1, 0.1), wood, [x * 1.5, 15.2, z * 1.5]);
    add(g, new THREE.CylinderGeometry(0.85, 0.85, 1.5, 8), glass, [0, 15.6, 0]);                     // lantern
    add(g, new THREE.ConeGeometry(1.15, 0.9, 8), mat(P.rope), [0, 16.8, 0]);
    add(g, new THREE.SphereGeometry(0.16, 6, 4), mat(P.rope), [0, 17.35, 0]);
    g.userData.lampY = 15.6;
  } else {
    const white = mat(era >= 1997 ? '#F2EEE6' : '#E8DFCC', { roughness: 0.9 });
    add(g, new THREE.CylinderGeometry(5.2, 5.6, 1.2, 16), mat('#9A9082'), [0, 0.6, 0]);
    add(g, new THREE.LatheGeometry([[4.2, 0], [4.0, 2], [3.25, 18], [2.8, 29], [0, 29]].map(([r, y]) => new THREE.Vector2(r, y)), 18), white, [0, 1.2, 0]);
    for (const [y, r] of [[8, 3.775], [16, 3.4], [23, 3.09]]) add(g, new THREE.BoxGeometry(0.8, 1.3, 0.12), mat(P.rope), [0, y, r + 0.02], [-0.047, 0, 0]);   // windows flush on the taper
    add(g, new THREE.BoxGeometry(1.4, 2.4, 0.3), mat(P.wood), [0, 2.4, 4.15]);                                         // door
    add(g, new THREE.CylinderGeometry(3.7, 3.4, 0.5, 18), mat('#3A3A3A'), [0, 30.4, 0]);                              // gallery
    add(g, new THREE.CylinderGeometry(3.7, 3.7, 0.9, 18, 1, true), mat('#3A3A3A', { side: THREE.DoubleSide, wireframe: false }), [0, 31.1, 0]);
    add(g, new THREE.CylinderGeometry(1.7, 1.7, 2.8, 12), glass, [0, 32.1, 0]);
    add(g, new THREE.ConeGeometry(2.1, 1.7, 12), mat(era >= 1997 ? '#B8403A' : '#3A3A3A'), [0, 34.4, 0]);
    add(g, new THREE.SphereGeometry(0.3, 6, 4), mat('#3A3A3A'), [0, 35.4, 0]);
    add(g, new THREE.BoxGeometry(7, 3.6, 5), mat(era >= 1997 ? '#E8E2D6' : P.sand), [7.5, 1.8, 0]);                       // keeper's hut
    add(g, new THREE.ConeGeometry(5, 1.6, 4), mat(era >= 1997 ? '#B8403A' : '#A0583A'), [7.5, 4.4, 0], [0, Math.PI / 4, 0], [1, 1, 0.75]);
    g.userData.lampY = 32.1;
  }
  g.userData.glass = glass;
  if (lit) {
    const L = new THREE.PointLight('#FFC35A', 500, 300, 1.6); L.position.y = g.userData.lampY; g.add(L); g.userData.light = L;
    const halo = new THREE.Mesh(new THREE.SphereGeometry(kind === 'beacon' ? 5 : 6, 16, 10), new THREE.MeshBasicMaterial({ color: '#FFD27A', transparent: true, opacity: 0.22, depthWrite: false, fog: false }));
    halo.position.y = g.userData.lampY; g.add(halo); g.userData.halo = halo;
  }
  g.userData.height = kind === 'beacon' ? 17.5 : 35.7; g.userData.kind = kind;
  return g;
}
