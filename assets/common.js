// Shared helpers for all assets: materials (style-bible palette), mesh add, triangle count, seeded random.
import * as THREE from '../vendor/three.module.js';
import { ERA } from '../src/style.js';
export { THREE, ERA };
const CACHE = {};
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  return CACHE[k] || (CACHE[k] = new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o }));
}
export function add(parent, geo, m, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  const o = new THREE.Mesh(geo, m); o.position.set(...pos); o.rotation.set(...rot); o.scale.set(...scl);
  o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
export function triCount(obj) {
  let n = 0;
  obj.traverse(o => { if (!o.isMesh) return; const g = o.geometry, c = g.index ? g.index.count : g.attributes.position.count;
    n += (c / 3) * (o.isInstancedMesh ? o.count : 1); });
  return Math.round(n);
}
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export const palette = (era) => ERA[era >= 1997 ? 1997 : era >= 1866 ? 1866 : 1805];

// merge simple geometries (position + normal [+ uv] + index) into one draw call
export function merge(list) {
  let pos = [], nor = [], uv = [], idx = [], off = 0;
  for (const g0 of list) { const g = g0.index ? g0 : g0.toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off); else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// box geometry placed/rotated in a parent frame (for merging)
export function boxAt(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); g.translate(x, y, z); return g;
}
// beam between two points (square section)
export function beam(a, b, t = 0.3) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.BoxGeometry(t, L, t);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))); return g;
}
// procedural canvas texture
const TEX = {};
export function canvasTex(key, w, h, draw, repeat = [1, 1]) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return (TEX[key] = t);
}
