// Ships at anchor in the bay: the 1805 ship reused at different sizes, sails furled, all lying head-to-wind
// (same heading +-10 deg, as anchored ships swing together).
//   createAnchoredFleet({ era: 1805, count: 4, seed: 3, spread: 160, heading: -0.55 })
import { THREE, rng } from './common.js';
import { createSailingShip } from './ship.js';

export function createAnchoredFleet({ era = 1805, count = 4, seed = 3, spread = 160, heading = -0.55, sizes = [1.0, 0.82, 0.7, 0.9, 0.62] } = {}) {
  const r = rng(seed), g = new THREE.Group(); g.name = 'anchored_fleet'; g.userData.ships = [];
  const placed = [];
  for (let i = 0; i < count; i++) {
    const s = createSailingShip({ era, scale: sizes[i % sizes.length], sails: 'furled' });
    let x, z, ok, tries = 0;
    do { x = (r() - .5) * spread * 2; z = (r() - .5) * spread; ok = placed.every(([px, pz]) => Math.hypot(px - x, pz - z) > 70); } while (!ok && tries++ < 50);
    placed.push([x, z]); s.position.set(x, 0, z); s.rotation.y = heading + (r() - .5) * 0.35;
    g.add(s); g.userData.ships.push(s);
  }
  return g;
}
