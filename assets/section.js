// Cut-away diagrams (Batch 3, preview grade).
//   createSection('A')  shallow approach, side view: sea floor rises to the shore (depth drawn x2.5, NO numbers)
//   createSection('B')  12 m dredged channel, cross-section, bulk carrier bow-on (true scale)
// Returns { scene, camera(t,lt), update(lt), points: {...} } ; lt = seconds since shot start.
import { THREE, mat, add, palette } from './common.js';
import { createSailingShip } from './ship.js';
import { makeBulkCarrier } from '../src/world.js';
import { makeSky } from '../src/world_base.js';
import { spring, softBack, popIn, lerp } from '../web/lib.js';

function extrudeProfile(pts, depth, m) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], -60); pts.forEach(([x, y]) => s.lineTo(x, y)); s.lineTo(pts[pts.length - 1][0], -60);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2);
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}

export function createSection(kind, W = 540, H = 960) {
  const era = kind === 'A' ? 1805 : 1997, P = palette(era), scene = new THREE.Scene();
  scene.add(makeSky(era)); scene.fog = null;
  scene.add(new THREE.HemisphereLight(P.hemi.sky, P.hemi.ground, 1.2));
  const sun = new THREE.DirectionalLight(P.sun.color, 2.2); sun.position.set(60, 120, 140); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 120, bottom: -80, near: 1, far: 500 }); sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(36, W / H, 1, 8000);
  const sand = mat(P.sand, { roughness: 1 }), sandCut = mat(new THREE.Color(P.sand).multiplyScalar(0.78).getStyle(), { roughness: 1 });
  const waterM = new THREE.MeshStandardMaterial({ color: P.sea, transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const R = { scene, cam, points: {} };
  if (kind === 'A') {
    const ex = 2.5, depthAt = (x) => x < -40 ? -10 : x < 25 ? -10 + (x + 40) * (9.2 / 65) : x < 32 ? -0.8 + (x - 25) * (3.8 / 7) : 3;
    const prof = []; for (let x = -140; x <= 90; x += 2.5) prof.push([x, depthAt(x) < 0 ? depthAt(x) * ex : depthAt(x)]);
    const floor = extrudeProfile(prof, 60, sand); scene.add(floor);
    const face = extrudeProfile(prof, 0.6, sandCut); face.position.z = 30.4; scene.add(face);                // cut face
    add(scene, new THREE.BoxGeometry(230, 25.5, 60), waterM, [-25, -12.7, 0]);                              // water volume
    add(scene, new THREE.BoxGeometry(40, 1.6, 10), mat(P.wood), [48, 3.6, 12]);                               // jetty on shore
    for (let i = 0; i < 5; i++) add(scene, new THREE.BoxGeometry(5, 4, 5), mat(P.sand), [44 + i * 7, 5, -14]);
    // red shallow band: where the sea floor is above the ship's keel line
    const keelY = -2.6, xs = prof.filter(([x, y]) => y > keelY - 0.4 && y < 0).map(p => p[0]), x0 = Math.min(...xs);
    const band = add(scene, new THREE.BoxGeometry(32 - x0, 2.2, 0.4), new THREE.MeshBasicMaterial({ color: '#E2463A', transparent: true, opacity: 0 }), [(x0 + 32) / 2, keelY + 0.2, 30.8]);
    const keelLine = add(scene, new THREE.BoxGeometry(120, 0.25, 0.3), new THREE.MeshBasicMaterial({ color: '#E2463A', transparent: true, opacity: 0 }), [-30, keelY, 30.9]);
    const ship = createSailingShip({ era, sails: 'set' }); ship.position.set(-90, 0, 4); scene.add(ship);
    const stopX = x0 - 22;                                                                                   // bow forefoot meets the shallow band
    R.points = { shore: new THREE.Vector3(34, 3.5, 30), shallow: new THREE.Vector3((x0 + 32) / 2, keelY, 30), surface: new THREE.Vector3(24, 0, 30), floor: new THREE.Vector3(24, depthAt(24) * ex, 30) };
    R.subject = ship;
    R.update = (lt, T) => { // T = shot start; beats: 41.56 band, 42.49 stop, 43.4 X
      const g = T + lt, arrive = spring(Math.max(0, (g - 40.36) / 2.3));
      ship.position.x = lerp(-90, stopX, Math.min(1, arrive)) + (g > 42.49 ? Math.sin((g - 42.49) * 9) * Math.exp(-(g - 42.49) * 3) * 0.8 : 0);
      ship.rotation.z = g > 42.49 ? -Math.sin((g - 42.49) * 7) * Math.exp(-(g - 42.49) * 2.5) * 0.04 : 0;
      band.material.opacity = 0.55 * popIn(g, 41.56, 0.5) * (0.8 + 0.2 * Math.sin(g * 6));
      keelLine.material.opacity = 0.9 * popIn(g, 41.56, 0.5);
      const u = softBack((g - 40.36) / 4.4); cam.position.set(lerp(-6, -2, u), lerp(10, 6, u), lerp(205, 182, u)); cam.lookAt(2, 4, 0); cam.userData.target = new THREE.Vector3(2, 4, 0);
    };
  } else {
    const floorY = (x, d) => { const a = Math.abs(x); return a < 26 ? d : a < 46 ? lerp(d, -4, (a - 26) / 20) : -4; };
    let floor = null, face = null;
    const build = (d) => { if (floor) { scene.remove(floor, face); }
      const prof = []; for (let x = -160; x <= 160; x += 2) prof.push([x, floorY(x, d)]);
      floor = extrudeProfile(prof, 300, sand); face = extrudeProfile(prof, 0.6, sandCut); face.position.z = 150.4; scene.add(floor, face); };
    build(-4);
    add(scene, new THREE.BoxGeometry(320, 12.2, 300), waterM, [0, -6.05, 0]);
    const bc = makeBulkCarrier(P); bc.rotation.y = -Math.PI / 2; bc.position.set(0, 0, -400); scene.add(bc);
    R.points = { surface: new THREE.Vector3(34, 0, 150), floor: new THREE.Vector3(34, -12, 150), keel: new THREE.Vector3(0, -11, 150) };
    R.subject = bc; let lastD = -4;
    R.update = (lt, T) => { // 63.0 dredge, 63.99 stamp, ship arrives 63.4-64.6
      const g = T + lt, d = Math.round(lerp(-4, -12, Math.min(1.08, spring(Math.max(0, (g - 63.0) / 0.9)))) * 8) / 8; // quantised -> repeatable
      if (d !== lastD) { build(d); lastD = d; }
      bc.position.z = lerp(-400, 40, Math.min(1, spring(Math.max(0, (g - 63.35) / 1.3)))); bc.position.y = Math.sin(g * 1.3) * 0.15;
      const u = softBack((g - 62.28) / 2.86); cam.position.set(lerp(30, 18, u), lerp(-1, -2, u), lerp(255, 225, u)); cam.lookAt(4, 2, 40); cam.userData.target = new THREE.Vector3(4, 2, 40);
    };
  }
  return R;
}
