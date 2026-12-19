// Rounded 3D characters, ~4.6 heads tall, 1.76 m. Real volumes only (lathe / cylinder / sphere / capsule),
// jointed hierarchy, shared material set.  Faces +z, feet at y = 0.
//   const c = createCharacter('officer' | 'boatman' | 'engineer', { expression: 'neutral' })
//   c.root  -> add to scene;  c.setPose('idle'|'walk'|'point'|'telescope'|'carry'|'lift', t);  c.setExpression('smile')
import * as THREE from '../vendor/three.module.js';

// ---------- shared material set (colours harmonised with style_bible.md) ----------
export const CHAR_COLORS = {
  skinLight: '#E6C2A0', skinMid: '#B47E58', skinDark: '#8A5A3C',
  hairBrown: '#5A4030', hairBlack: '#1E1A18', eye: '#1A1412', lip: '#7A3E32',
  navyCoat: '#34405A', cream: '#EDE3CC', boot: '#2A2018', hatBlack: '#2A2420', brass: '#B8893A',
  indigo: '#4A5C78', dhoti: '#E9DEC5', madder: '#A8452F', jute: '#B89A64', juteDark: '#8C7248',
  shirtBlue: '#A9C6E8', trouserNavy: '#2C3A55', hiVis: '#FF7A1A', reflect: '#D8DEE4', hardHat: '#F2A31B',
  bootBrown: '#5A3A24', board: '#8A5A34', paper: '#F4F1EA',
};
const MAT = {};
export function mat(name, o = {}) {
  const key = name + JSON.stringify(o);
  if (!MAT[key]) MAT[key] = new THREE.MeshStandardMaterial({ color: CHAR_COLORS[name] || name, roughness: 0.78, ...o });
  return MAT[key];
}

// ---------- geometry helpers ----------
const SEG = 18;
function mesh(geo, m, parent, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  const o = new THREE.Mesh(geo, m); o.position.set(...pos); o.rotation.set(...rot); o.scale.set(...scl);
  o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
}
const sphere = (r) => new THREE.SphereGeometry(r, SEG, 12);
// hair cap: top of a sphere, tilted back so the hairline sits high on the forehead and low on the nape
const hairCap = (r, len = 1.35) => new THREE.SphereGeometry(r, SEG, 12, 0, Math.PI * 2, 0, len);
const hairBack = (r, len = 2.05) => new THREE.SphereGeometry(r, SEG, 12, Math.PI - 0.3, Math.PI + 0.6, 0, len);
function hair(parent, m, r = 0.196, top = 1.05, back = 2.0) {
  mesh(hairCap(r, top), m, parent, [0, 0.17, 0], [-0.12, 0, 0], [0.96, 1, 1]);
  mesh(hairBack(r * 0.995, back), m, parent, [0, 0.17, -0.004], [0, 0, 0], [0.96, 1, 1]);
}
const cyl = (r0, r1, h) => new THREE.CylinderGeometry(r0, r1, h, SEG);
function lathe(profile, phiStart = 0, phiLen = Math.PI * 2) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28, phiStart, phiLen);
}
function joint(name, parent, pos, J) { const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); J[name] = g; return g; }
// limb hanging down from its joint: tapered cylinder + rounded end
function limb(parent, len, r0, r1, m) {
  mesh(cyl(r0 * 0.96, r1, len), m, parent, [0, -len / 2, 0]);
  mesh(sphere(r0 * 0.96), m, parent, [0, 0, 0]);
  mesh(sphere(r1), m, parent, [0, -len, 0]);
}
// torso profile (radius, y) from waist (0) to shoulder top
const TORSO = [[0, -0.02], [0.15, -0.02], [0.158, 0.06], [0.172, 0.16], [0.192, 0.27], [0.2, 0.34], [0.175, 0.4], [0.11, 0.445], [0.05, 0.46], [0, 0.46]];
const grow = (prof, d) => prof.map(([r, y]) => [r === 0 ? 0 : r + d, y]);

// ---------- character specs ----------
const SPECS = {
  officer: {
    label: 'Colonial officer (1805)', skin: 'skinLight', hair: 'hairBrown', build: 1.0,
    torso: 'navyCoat', sleeve: 'navyCoat', thigh: 'cream', shin: 'boot', foot: 'boot', hands: 'skinLight',
    extras(c) {
      const { J } = c;
      // white waistcoat front + cravat
      mesh(lathe(grow(TORSO, 0.006).slice(1, 8), -0.55, 1.1), mat('cream'), J.chestBody, [0, 0, 0], [0, 0, 0], [1, 1, 0.66]);
      mesh(sphere(0.06), mat('cream'), J.chest, [0, 0.235, 0.075], [0, 0, 0], [1.2, 0.8, 0.7]);
      // coat collar
      mesh(new THREE.TorusGeometry(0.085, 0.03, 8, 20), mat('navyCoat'), J.chest, [0, 0.245, -0.01], [Math.PI / 2 - 0.25, 0, 0]);
      // coat tails (back half lathe) hang from the hips to the knees
      for (const [a0, al] of [[Math.PI * 0.7, Math.PI * 0.29], [Math.PI * 1.01, Math.PI * 0.29]])
        mesh(lathe([[0.16, 0.1], [0.175, 0.0], [0.19, -0.14], [0.205, -0.3], [0.21, -0.42]], a0, al), mat('navyCoat', { side: THREE.DoubleSide }), J.hips, [0, 0.06, 0], [0, 0, 0], [1, 1, 0.74]);
      mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.07, SEG, 1, true, Math.PI / 2, Math.PI), mat('navyCoat', { side: THREE.DoubleSide }), J.hips, [0, 0.1, 0], [0, 0, 0], [1, 1, 0.74]);
      // brass buttons
      for (let i = 0; i < 3; i++) mesh(sphere(0.012), mat('brass', { metalness: .6, roughness: .35 }), J.chestBody, [0.035, 0.08 + i * 0.075, 0.118 + i * 0.004]);
      // cuffs
      for (const s of ['L', 'R']) mesh(cyl(0.05, 0.05, 0.05), mat('cream'), J['wr' + s], [0, 0.03, 0]);
      // top hat
      const hat = joint('hat', J.head, [0, 0.33, -0.005], J);
      mesh(cyl(0.135, 0.125, 0.2), mat('hatBlack'), hat, [0, 0.08, 0]);
      mesh(cyl(0.21, 0.21, 0.018), mat('hatBlack'), hat, [0, -0.02, 0], [0, 0, 0], [1, 1, 0.9]);
      mesh(cyl(0.128, 0.128, 0.035), mat('madder'), hat, [0, 0.0, 0]);
      // hair: short, sideburns
      hair(J.head, mat('hairBrown'), 0.197, 1.0, 1.95);
      for (const x of [-1, 1]) mesh(sphere(0.03), mat('hairBrown'), J.head, [x * 0.175, 0.13, 0.02], [0, 0, 0], [0.6, 1.6, 1]);
    },
    poses: ['idle', 'walk', 'point', 'telescope'],
  },
  boatman: {
    label: 'Boatman / cargo carrier (19th c.)', skin: 'skinDark', hair: 'hairBlack', build: 0.96,
    torso: 'indigo', sleeve: 'skinDark', thigh: 'skinDark', shin: 'skinDark', foot: 'skinDark', hands: 'skinDark', bareFoot: true,
    extras(c) {
      const { J } = c;
      // dhoti: knee-length wrap from the waist, plus front pleat
      mesh(lathe([[0.155, 0.1], [0.17, 0.02], [0.2, -0.12], [0.22, -0.26], [0.225, -0.36], [0.2, -0.37]]), mat('dhoti', { side: THREE.DoubleSide }), J.hips, [0, 0, 0], [0, 0, 0], [1, 1, 0.8]);
      mesh(cyl(0.01, 0.03, 0.3), mat('#D8CBAE'), J.hips, [0, -0.16, 0.158], [0.1, 0, 0], [1, 1, 0.5]);
      mesh(cyl(0.158, 0.158, 0.05), mat('#D8CBAE'), J.hips, [0, 0.08, 0], [0, 0, 0], [1, 1, 0.82]);
      // shoulder cloth (angavastram) across the chest
      mesh(new THREE.TorusGeometry(0.188, 0.035, 8, 28), mat('madder'), J.chest, [0, 0.1, 0], [Math.PI / 2, 0.55, 0], [1, 0.66, 1]);
      // head cloth (talapaga) + knot
      mesh(new THREE.TorusGeometry(0.16, 0.05, 10, 28), mat('madder'), J.head, [0, 0.27, -0.01], [Math.PI / 2 + 0.12, 0, 0]);
      mesh(sphere(0.155), mat('madder'), J.head, [0, 0.29, -0.015], [0, 0, 0], [1, 0.55, 1]);
      mesh(sphere(0.045), mat('madder'), J.head, [0.12, 0.3, -0.1]);
      // moustache + hair at back
      mesh(new THREE.CapsuleGeometry(0.012, 0.06, 4, 8), mat('hairBlack'), J.head, [0, 0.105, 0.176], [0, 0, Math.PI / 2], [1, 1, 0.6]);
      hair(J.head, mat('hairBlack'), 0.194, 0.9, 2.0);
    },
    poses: ['idle', 'walk', 'carry', 'lift'],
  },
  engineer: {
    label: 'Port engineer (1997+)', skin: 'skinMid', hair: 'hairBlack', build: 0.94, female: true,
    torso: 'shirtBlue', sleeve: 'shirtBlue', thigh: 'trouserNavy', shin: 'trouserNavy', foot: 'bootBrown', hands: 'skinMid',
    extras(c) {
      const { J } = c;
      // hi-vis vest (front + back open sides) with reflective bands
      const vest = grow(TORSO, 0.012).slice(1, 8);
      mesh(lathe(vest, -1.25, 2.5), mat('hiVis'), J.chestBody, [0, 0, 0], [0, 0, 0], [1, 1, 0.68]);
      mesh(lathe(vest, Math.PI - 1.25, 2.5), mat('hiVis'), J.chestBody, [0, 0, 0], [0, 0, 0], [1, 1, 0.68]);
      for (const y of [0.1, 0.22]) for (const a0 of [-1.25, Math.PI - 1.25]) mesh(new THREE.CylinderGeometry(0.19 + y * 0.075, 0.19 + y * 0.075, 0.025, 28, 1, true, a0, 2.5), mat('reflect', { metalness: .5, roughness: .3, side: THREE.DoubleSide }), J.chestBody, [0, y, 0], [0, 0, 0], [1, 1, 0.68]);
      // collar
      mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 20), mat('shirtBlue'), J.chest, [0, 0.245, 0], [Math.PI / 2 - 0.2, 0, 0]);
      // hair, low braid, hard hat
      hair(J.head, mat('hairBlack'), 0.197, 1.0, 2.05);
      [[0.06, -0.17], [0.0, -0.15], [-0.06, -0.138], [-0.12, -0.13], [-0.18, -0.13]].forEach(([y, z], i) => mesh(sphere(0.04 - i * 0.004), mat('hairBlack'), J.head, [0, y, z], [0, 0, 0], [1, 1.15, 0.85]));
      const hat = joint('hat', J.head, [0, 0.27, 0], J);
      mesh(new THREE.SphereGeometry(0.2, SEG, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('hardHat', { roughness: .45 }), hat, [0, 0, 0], [0, 0, 0], [1, 0.85, 1.08]);
      mesh(cyl(0.215, 0.215, 0.016), mat('hardHat', { roughness: .45 }), hat, [0, 0.005, 0.03], [0, 0, 0], [1, 1, 1.2]);
      mesh(new THREE.TorusGeometry(0.2, 0.016, 6, 24, Math.PI), mat('hardHat', { roughness: .45 }), hat, [0, 0, 0], [0, Math.PI / 2, 0], [1, 0.85, 1.08]);
      // shirt cuffs + trouser cuffs
      for (const s of ['L', 'R']) mesh(cyl(0.05, 0.05, 0.04), mat('shirtBlue'), J['wr' + s], [0, 0.03, 0]);
    },
    poses: ['idle', 'walk', 'point'],
  },
};

// ---------- builder ----------
export function createCharacter(type, opts = {}) {
  const S = SPECS[type]; if (!S) throw new Error('unknown character ' + type);
  const J = {}, root = new THREE.Group(); root.name = 'char_' + type;
  const skin = mat(S.skin), b = S.build;
  const hips = joint('hips', root, [0, 0.86, 0], J);
  // pelvis volume
  mesh(lathe([[0, -0.075], [0.08, -0.07], [0.128, -0.045], [0.148, -0.005], [0.146, 0.02], [0.128, 0.1], [0, 0.1]]), mat(S.thigh), hips, [0, 0, 0], [0, 0, 0], [b * 0.92, 1, 0.74]);
  const spine = joint('spine', hips, [0, 0.06, 0], J);
  const chest = joint('chest', spine, [0, 0.18, 0], J);
  const chestBody = joint('chestBody', chest, [0, -0.16, 0], J); // breathing scale pivot
  const torsoProf = S.female ? TORSO.map(([r, y]) => [r * (y > 0.3 ? 0.92 : y < 0.1 ? 1.02 : 0.95), y]) : TORSO;
  mesh(lathe(torsoProf), mat(S.torso), chestBody, [0, 0, 0], [0, 0, 0], [b, 1, 0.66]);
  // neck + head
  const neck = joint('neck', chest, [0, 0.27, 0], J);
  mesh(cyl(0.055, 0.06, 0.1), skin, neck, [0, 0.03, 0]);
  const head = joint('head', neck, [0, 0.06, 0], J);
  mesh(sphere(0.19), skin, head, [0, 0.17, 0], [0, 0, 0], [0.94, 1, 0.98]);
  for (const x of [-1, 1]) mesh(sphere(0.035), skin, head, [x * 0.178, 0.15, -0.005], [0, 0, 0], [0.5, 1, 0.8]); // ears
  // face (one style for everyone): oval eyes + catch-light, brows, nose, mouth
  const face = joint('face', head, [0, 0.17, 0], J);
  const eyeM = mat('eye', { roughness: .3 }), hl = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  c_face(face, eyeM, hl, mat(S.hair), skin, J);
  // arms
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1;
    const sh = joint('sh' + s, chest, [x * 0.205 * b, 0.19, 0], J);
    limb(sh, 0.27, 0.058, 0.046, mat(S.sleeve));
    const el = joint('el' + s, sh, [0, -0.27, 0], J);
    limb(el, 0.24, 0.046, 0.04, mat(S.sleeve));
    const wr = joint('wr' + s, el, [0, -0.24, 0], J);
    mesh(sphere(0.052), mat(S.hands), wr, [0, -0.055, 0.005], [0, 0, 0], [0.82, 1.15, 0.62]);           // mitten hand
    mesh(new THREE.CapsuleGeometry(0.016, 0.035, 4, 8), mat(S.hands), wr, [-x * 0.03, -0.04, 0.03], [0.5, 0, x * 0.5]); // thumb
    const fin = mesh(new THREE.CapsuleGeometry(0.014, 0.06, 4, 8), mat(S.hands), wr, [0, -0.125, 0.01]);  // pointing finger
    fin.visible = false; J['finger' + s] = fin;
  }
  // legs
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1;
    const hp = joint('hip' + s, hips, [x * 0.092 * b, -0.04, 0], J);
    limb(hp, 0.37, 0.082, 0.062, mat(S.thigh));
    const kn = joint('kn' + s, hp, [0, -0.37, 0], J);
    limb(kn, 0.37, 0.062, 0.048, mat(S.shin));
    const an = joint('an' + s, kn, [0, -0.37, 0], J);
    if (S.bareFoot) mesh(sphere(0.06), mat(S.foot), an, [0, -0.045, 0.06], [0, 0, 0], [0.8, 0.45, 1.75]);
    else {
      mesh(new THREE.CapsuleGeometry(0.058, 0.13, 6, 12), mat(S.foot, { roughness: .55 }), an, [0, -0.04, 0.06], [Math.PI / 2, 0, 0], [1, 1, 0.62]);
    }
  }
  const c = { type, label: S.label, root, J, poses: S.poses, expression: 'neutral', props: {} };
  S.extras(c);
  // props
  c.props.telescope = makeTelescope(); J.head.add(c.props.telescope); c.props.telescope.position.set(-0.066, 0.185, 0.2); c.props.telescope.visible = false;
  c.props.sack = makeSack(); root.add(c.props.sack); c.props.sack.visible = false;
  c.props.clipboard = makeClipboard(); J.wrL.add(c.props.clipboard); c.props.clipboard.visible = type === 'engineer';
  // contact shadow
  root.add(contactShadow());
  root.traverse(o => { if (o.isMesh && o.userData.noShadow) o.castShadow = false; });
  c.setExpression = (e) => setExpression(c, e);
  c.setPose = (name, t = 0, opt = {}) => applyPose(c, name, t, opt);
  c.setExpression(opts.expression || 'neutral');
  c.setPose('idle', 0);
  return c;
}

function c_face(face, eyeM, hl, browM, skin, J) {
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1;
    const e = mesh(sphere(0.024), eyeM, face, [x * 0.066, 0.015, 0.17], [0, 0, 0], [0.85, 1.25, 0.6]); J['eye' + s] = e;
    const h = mesh(new THREE.SphereGeometry(0.007, 8, 6), hl, e, [x * -0.25 + 0.3, 0.35, 0.8]); h.castShadow = false;
    const br = mesh(new THREE.CapsuleGeometry(0.009, 0.045, 4, 8), browM, face, [x * 0.07, 0.075, 0.158], [0, 0, Math.PI / 2]); J['brow' + s] = br;
  }
  mesh(sphere(0.026), skin, face, [0, -0.025, 0.183], [0, 0, 0], [0.8, 1.05, 0.9]);              // nose
  J.mouth = mesh(new THREE.TorusGeometry(0.038, 0.009, 6, 16, Math.PI * 0.7), mat('lip'), face, [0, -0.07, 0.168]);
  J.mouthO = mesh(sphere(0.022), mat('lip'), face, [0, -0.08, 0.172], [0, 0, 0], [0.9, 1.15, 0.4]); J.mouthO.visible = false;
}

export const EXPRESSIONS = {
  neutral:   { mouthArc: 0.45, mouthY: -0.07, browY: 0.075, browTilt: 0, o: false },
  smile:     { mouthArc: 0.85, mouthY: -0.065, browY: 0.08, browTilt: -0.08, o: false },
  surprised: { mouthArc: 0, mouthY: -0.08, browY: 0.1, browTilt: 0.05, o: true },
  worried:   { mouthArc: -0.35, mouthY: -0.085, browY: 0.08, browTilt: 0.3, o: false },
  proud:     { mouthArc: 0.65, mouthY: -0.068, browY: 0.072, browTilt: -0.15, o: false },
};
function setExpression(c, name) {
  const E = EXPRESSIONS[name] || EXPRESSIONS.neutral, J = c.J; c.expression = name;
  const arc = Math.abs(E.mouthArc) * Math.PI + 0.25;
  J.mouth.geometry.dispose(); J.mouth.geometry = new THREE.TorusGeometry(0.038, 0.009, 6, 16, Math.min(arc, Math.PI));
  // torus arc starts at +x and goes CCW: rotate so it is centred at the bottom (smile) or top (frown)
  J.mouth.rotation.z = E.mouthArc >= 0 ? Math.PI * 1.5 - arc / 2 : Math.PI * 0.5 - arc / 2;
  J.mouth.position.y = E.mouthY + (E.mouthArc >= 0 ? 0.038 : -0.038) * (E.mouthArc >= 0 ? 1 : 1);
  J.mouth.visible = !E.o; J.mouthO.visible = E.o;
  for (const s of ['L', 'R']) { const x = s === 'L' ? 1 : -1;
    J['brow' + s].position.y = E.browY; J['brow' + s].rotation.z = Math.PI / 2 + x * E.browTilt; }
}

// ---------- props ----------
function makeTelescope() {
  const g = new THREE.Group(), br = mat('brass', { metalness: .7, roughness: .3 }), dk = mat('#2A2018');
  const t = new THREE.Group(); t.rotation.x = Math.PI / 2; g.add(t);   // tube along +z (forward)
  mesh(cyl(0.022, 0.026, 0.22), dk, t, [0, 0.05, 0]); mesh(cyl(0.03, 0.03, 0.2), br, t, [0, 0.24, 0]);
  mesh(cyl(0.036, 0.036, 0.03), br, t, [0, 0.35, 0]); mesh(cyl(0.017, 0.017, 0.03), br, t, [0, -0.07, 0]);
  return g;
}
function makeSack() {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(0.2, 22, 16), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
    const n = 1 + 0.06 * Math.sin(v.x * 40) * Math.sin(v.y * 33) + 0.04 * Math.sin(v.z * 51);
    v.y *= v.y > 0 ? 1.25 : 0.9; v.multiplyScalar(n); v.x *= 1.35; p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  mesh(geo, mat('jute', { roughness: 1 }), g);
  mesh(cyl(0.035, 0.07, 0.07), mat('juteDark', { roughness: 1 }), g, [0, 0.26, 0]);
  mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), mat('juteDark'), g, [0, 0.24, 0], [Math.PI / 2, 0, 0]);
  return g;
}
function makeClipboard() {
  const g = new THREE.Group();
  mesh(new THREE.BoxGeometry(0.2, 0.27, 0.012), mat('board'), g, [0, 0, 0]);
  mesh(new THREE.BoxGeometry(0.17, 0.22, 0.004), mat('paper'), g, [0, -0.015, 0.008]);
  mesh(new THREE.BoxGeometry(0.08, 0.025, 0.02), mat('#9AA6B2', { metalness: .6, roughness: .3 }), g, [0, 0.13, 0.01]);
  g.position.set(0.035, -0.12, 0.03); g.rotation.set(0.05, Math.PI / 2, 0.12);
  return g;
}
function contactShadow() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.004; m.userData.noShadow = true; m.renderOrder = -1; return m;
}

// ---------- poses ----------
// Rotations in radians (x, y, z). Shoulder x < 0 swings the arm forward; elbow x < 0 bends forward;
// hip x < 0 swings the thigh forward; knee x > 0 bends the shin back.
const R0 = { hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  shL: [0, 0, 0.09], elL: [-0.12, 0, 0], wrL: [0, 0, 0], shR: [0, 0, -0.09], elR: [-0.12, 0, 0], wrR: [0, 0, 0],
  hipL: [0, 0, 0], knL: [0, 0, 0], anL: [0, 0, 0], hipR: [0, 0, 0], knR: [0, 0, 0], anR: [0, 0, 0] };
export const POSES = {
  idle: { },
  point: { spine: [0, -0.1, 0], head: [0.05, -0.22, 0], shR: [-1.5, 0.15, -0.25], elR: [-0.08, 0, 0], wrR: [0.1, 0, 0],
    shL: [0.05, 0, 0.12], elL: [-0.25, 0, 0], hipL: [-0.05, 0, 0.02], hipR: [0.06, 0, -0.04] },
  telescope: { spine: [-0.04, 0, 0], head: [-0.06, 0, 0], shR: [-1.55, 0.3, 0.22], elR: [-1.55, 0.2, 0], wrR: [0.3, 0, -0.25],
    shL: [-1.7, -0.4, -0.2], elL: [-0.55, -0.1, 0], wrL: [0.2, 0, 0], hipL: [-0.12, 0, 0.03], knL: [0.08, 0, 0], hipR: [0.08, 0, -0.03] },
  carry: { spine: [0.08, 0, 0.05], head: [0.1, 0, 0.12], shR: [-0.15, 0, -2.6], elR: [0, 0, -1.3], wrR: [0, 0, -0.4],
    shL: [0.1, 0, 0.18], elL: [-0.3, 0, 0] },
  lift: { hipsY: -0.16, hips: [0.3, 0, 0], spine: [0.35, 0, 0], chest: [0.05, 0, 0], head: [-0.55, 0, 0], shL: [-0.75, 0, 0.14], elL: [-0.2, 0, 0],
    shR: [-0.75, 0, -0.14], elR: [-0.2, 0, 0], hipL: [-0.95, 0, 0.2], knL: [1.2, 0, 0], anL: [-0.55, 0, 0],
    hipR: [-0.95, 0, -0.2], knR: [1.2, 0, 0], anR: [-0.55, 0, 0] },
};

function applyPose(c, name, t, opt) {
  const J = c.J, P = POSES[name] || {}, rot = {};
  for (const k in R0) rot[k] = (P[k] || R0[k]).slice();
  let hipsY = 0.86 + (P.hipsY || 0);
  if (name === 'walk') {
    const p = t * Math.PI * 2 * (opt.cadence || 1), s = Math.sin(p), co = Math.cos(p);
    const sw = opt.swing || 0.42;
    rot.hipL = [-sw * s, 0, 0.02]; rot.hipR = [sw * s, 0, -0.02];
    rot.knL = [0.1 + 0.75 * Math.max(0, co), 0, 0]; rot.knR = [0.1 + 0.75 * Math.max(0, -co), 0, 0];
    rot.anL = [-0.25 * Math.max(0, co) + 0.15 * s, 0, 0]; rot.anR = [-0.25 * Math.max(0, -co) - 0.15 * s, 0, 0];
    rot.shL = [0.38 * s, 0, 0.09]; rot.shR = [-0.38 * s, 0, -0.09];
    rot.elL = [-0.3 - 0.15 * Math.max(0, -s), 0, 0]; rot.elR = [-0.3 - 0.15 * Math.max(0, s), 0, 0];
    rot.hips = [0, 0.09 * s, 0.03 * co]; rot.chest = [0.04, -0.14 * s, 0]; rot.head = [0, 0.05 * s, 0];
    hipsY = 0.86 - 0.012 + 0.022 * Math.cos(2 * p);
    if (opt.carrying) { Object.assign(rot, { shR: POSES.carry.shR, elR: POSES.carry.elR }); }
  } else {
    // idle life: breathing + tiny sway (every pose keeps moving, never a frozen frame)
    rot.chest[0] += 0.015 * Math.sin(t * 2.2); rot.head[1] += 0.04 * Math.sin(t * 0.7); rot.hips[2] += 0.012 * Math.sin(t * 0.9);
    if (name === 'idle') { rot.shL[2] += 0.02 * Math.sin(t * 2.2); rot.shR[2] -= 0.02 * Math.sin(t * 2.2); }
  }
  for (const k in rot) J[k].rotation.set(...rot[k]);
  J.hips.position.y = hipsY;
  J.chestBody.scale.set(1, 1 + 0.012 * Math.sin(t * 2.2), 1 + 0.02 * Math.sin(t * 2.2));
  // blink every ~3.1 s
  const bl = (t % 3.1) < 0.12 ? 0.15 : 1; J.eyeL.scale.y = J.eyeR.scale.y = 1.25 * bl;
  // props per pose
  J.fingerR.visible = name === 'point'; J.fingerL.visible = false;
  c.props.telescope.visible = name === 'telescope';
  const carrying = name === 'carry' || (name === 'walk' && opt.carrying), lifting = name === 'lift';
  c.props.sack.visible = carrying || lifting;
  if (carrying) { if (c.props.sack.parent !== J.chest) J.chest.add(c.props.sack); c.props.sack.position.set(-0.2, 0.42, -0.02); c.props.sack.rotation.set(0, Math.PI / 2, 0.5); c.props.sack.scale.setScalar(0.85); }
  if (lifting) { if (c.props.sack.parent !== c.root) c.root.add(c.props.sack); c.props.sack.position.set(0, 0.24, 0.52); c.props.sack.rotation.set(0, 0, 0); c.props.sack.scale.setScalar(1); }
  if (c.type === 'engineer') c.props.clipboard.visible = name !== 'point' || true;
}
