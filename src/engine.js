// Timeline engine: renderAt(t) for the whole reel.  Reads data/shots.json + data/timings.json + data/anchors.json.
import * as THREE from '../vendor/three.module.js';
import { ERA, UI } from './style.js';
import { makeRenderer } from './world_base.js';
import { createWorld } from './world.js';
import { createCharacter } from './characters.js';
import { createSailingShip } from '../assets/ship.js';
import { createCountryBoat, createSack } from '../assets/boat.js';
import { createSection } from '../assets/section.js';
import { spring, softBack, popIn, easeOutBack, clamp, lerp } from '../web/lib.js';
import { injectCSS, makeOverlay, screenBox } from './overlay.js';
import { makePost } from './post.js';

const V = (a) => new THREE.Vector3(...a);
const eraKey = (e) => String(e).split('->');
// within-shot era dissolves
const DISSOLVE = { S04: 9.78, S16: 52.6, S21: 70.9 };
const XFADE = 0.6;

export async function createEngine({ W, H, canvas, stage }) {
  const [shots, timings, script] = await Promise.all(['../data/shots.json', '../data/timings.json', '../data/script.txt'].map(async (u, i) => {
    const r = await fetch(new URL(u, import.meta.url)); return i === 2 ? r.text() : r.json(); }));
  const KEYS = (script.match(/^KEYS:(.*)$/m)?.[1] || '').split(',').map(s => s.trim()).filter(Boolean);
  const R = makeRenderer(W, H, canvas);
  const post = makePost(R, W, H);
  const rtA = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), rtB = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { a: { value: rtA.texture }, b: { value: rtB.texture }, k: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D a,b; uniform float k, flash; varying vec2 vUv; void main(){ vec4 c = mix(texture2D(a,vUv), texture2D(b,vUv), k); gl_FragColor = vec4(c.rgb, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.), flash); }',
    depthTest: false, depthWrite: false }));
  const mix = document.createElement('canvas'); mix.width = W; mix.height = H; Object.assign(mix.style, { position: 'absolute', left: 0, top: 0, width: W + 'px', height: H + 'px', pointerEvents: 'none', display: 'none' });
  canvas.after(mix); const mctx = mix.getContext('2d');
  const flashEl = document.createElement('div'); Object.assign(flashEl.style, { position: 'absolute', inset: 0, background: '#fff', opacity: 0, pointerEvents: 'none' }); mix.after(flashEl);
  const quadScene = new THREE.Scene(); quadScene.add(quad); const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // RT textures hold linear values already tone mapped? No: render targets get linear HDR -> we tone-map in the main pass only.
  // Simpler: render scenes to RTs with tone mapping applied by three (outputColorSpace on RT is linear); set quad to output as-is.

  // ---------- worlds (one per era, built once) ----------
  const worlds = {};
  for (const e of [1805, 1866, 1997]) {
    const scene = new THREE.Scene(); const w = await createWorld({ renderer: R, scene, era: e }); w.scene = scene; worlds[e] = w;
  }
  const sections = { A: createSection('A', W, H), B: createSection('B', W, H) };

  // ---------- shot props (created once, shown only in their shots) ----------
  const P = (e) => worlds[e].props, A = (e, k) => worlds[e].A(k);
  const extras = {};
  const addTo = (e, obj, shotsVisible) => { worlds[e].scene.add(obj); obj.userData.shots = shotsVisible; (extras[e] ||= []).push(obj); return obj; };
  // S01-S02 open-sea ship
  const seaShip = addTo(1805, createSailingShip({ era: 1805 }), ['S01', 'S02']); seaShip.rotation.y = -1.2;
  // S05-S07 jetty scene
  const jetty = new THREE.Group(); addTo(1805, jetty, ['S05', 'S06', 'S07']);
  const officer = createCharacter('officer', { expression: 'proud' }); officer.root.position.set(8, 2.25, -1.4); officer.root.rotation.y = 0.9; jetty.add(officer.root);
  const carrier = createCharacter('boatman'); carrier.root.position.set(2, 2.25, 1.3); carrier.root.rotation.y = Math.PI / 2; jetty.add(carrier.root);
  const pile = new THREE.Group(); pile.position.set(11.5, 2.25, 0.2); jetty.add(pile);
  for (let i = 0; i < 9; i++) { const s = createSack(i % 3 === 2 ? 'cotton' : 'rice'); s.position.set((i % 3) * 0.95 - 1, Math.floor(i / 3) * 0.33, (i % 2) * 0.5); s.rotation.y = i * 0.3; pile.add(s); }
  const loadBoat = createCountryBoat({ era: 1805, cargo: 'mixed', seed: 4 }); loadBoat.position.set(24, 0, 5.5); jetty.add(loadBoat);
  const rower = createCharacter('boatman'); rower.root.position.set(-2.6, 0.36, 0); rower.root.rotation.y = Math.PI / 2; loadBoat.add(rower.root);
  // S09 surf on the seaward side of the spit
  const geo = worlds[1805].geo, surfPts = geo.pts.filter((_, i) => i % 6 === 0).map(p => new THREE.Vector3(p.x + 70, 0.5, p.z));
  const surf = addTo(1805, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(surfPts), 120, 6, 4), new THREE.MeshBasicMaterial({ color: '#F4EAD4', transparent: true, opacity: 0.7, depthWrite: false })), ['S09', 'S08']);
  surf.scale.y = 0.15;
  // S10-S12 dusk ships
  const duskShip = addTo(1866, createSailingShip({ era: 1866 }), ['S10']); duskShip.position.set(-70, 0, -1112); duskShip.rotation.y = Math.PI - 0.35; duskShip.scale.setScalar(0.85);
  const tipShip = addTo(1866, createSailingShip({ era: 1866 }), ['S12']); tipShip.position.set(470, 0, -1150); tipShip.rotation.y = -2.2;
  const officer2 = createCharacter('officer'); const lh66 = P(1866).userData.lighthouse;
  officer2.root.position.copy(lh66.position).add(new THREE.Vector3(4.5, 0.8, 4.5)); officer2.root.rotation.y = Math.PI / 2 - 0.3; addTo(1866, officer2.root, ['S11']);
  // S15 boat alongside the anchored ship + boats heading to shore
  const aShip = P(1805).userData.anchorShip, side = new THREE.Vector3(Math.sin(aShip.rotation.y), 0, Math.cos(aShip.rotation.y));
  const sideBoat = addTo(1805, createCountryBoat({ era: 1805, cargo: 'rice', seed: 9 }), ['S15']);
  sideBoat.position.copy(aShip.position).addScaledVector(side, 8.5).setY(0); sideBoat.rotation.y = aShip.rotation.y;
  const lifter = createCharacter('boatman'); lifter.root.position.set(1.5, 0.36, 0); lifter.root.rotation.y = 0; sideBoat.add(lifter.root);
  const ferry = [0, 1, 2].map(i => { const b = addTo(1805, createCountryBoat({ era: 1805, cargo: ['rice', 'cotton', 'mixed'][i], seed: 20 + i }), ['S15', 'S14']);
    b.userData.path = [aShip.position.clone().add(new THREE.Vector3(-20 - i * 25, 0, 25 + i * 18)), A(1805, 'quay').add(new THREE.Vector3(80 + i * 12, 0, -10 - i * 14))]; return b; });
  // S18 engineer on the wharf
  const eng = createCharacter('engineer', { expression: 'proud' }); eng.root.position.set(40, 3.3, 10); eng.root.rotation.y = 0.75; addTo(1997, eng.root, ['S18']);
  const PH = P(1997).userData.heaps, hRice = PH.rice, hFert = PH.fert, hCoal = PH.coal;
  // bulk carrier path for S20
  const bc = P(1997).userData.bulkCarrier, berth = bc.position.clone(), berthRot = bc.rotation.y;

  // ---------- overlay ----------
  injectCSS(W);
  const { ov, svg } = makeOverlay(stage);
  const u = W / 1080;
  const css = document.createElement('style'); css.textContent = `
    .title{position:absolute;left:0;right:0;text-align:center;font:900 ${118 * u}px/1 Inter;color:#fff;-webkit-text-stroke:${9 * u}px ${UI.ink};paint-order:stroke fill;letter-spacing:.02em;text-shadow:0 ${8 * u}px ${24 * u}px rgba(0,0,0,.5)}
    .gauge{position:absolute;width:${30 * u}px;border:${4 * u}px solid ${UI.ink};background:rgba(255,255,255,.85);box-sizing:border-box}
    .gauge i{position:absolute;left:-${4 * u}px;width:${34 * u}px;height:${4 * u}px;background:${UI.ink}}
    .gtxt{position:absolute;font:900 ${54 * u}px Inter;color:#fff;-webkit-text-stroke:${6 * u}px ${UI.ink};paint-order:stroke fill;white-space:nowrap}
    .bigx{position:absolute;font:900 ${150 * u}px/1 Inter;color:#E2463A;-webkit-text-stroke:${8 * u}px ${UI.ink};paint-order:stroke fill;transform:translate(-50%,-50%)}`;
  document.head.appendChild(css);

  const phrases = timings.lines.flatMap(L => L.phrases.map((p, i) => ({ ...p, line: L.line, words: L.words, next: L.phrases[i + 1]?.start ?? L.end + 0.25 })));
  const keyTok = KEYS.map(k => k.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' '));
  function subtitleHTML(t) {
    const ph = phrases.find(p => t >= p.start - 0.05 && t < Math.max(p.end + 0.2, p.next - 0.02)); if (!ph) return null;
    const toks = ph.text.split(' '), bare = toks.map(w => w.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const isKey = new Array(toks.length).fill(false);
    for (const k of keyTok) for (let i = 0; i + k.length <= bare.length; i++) if (k.every((w, j) => bare[i + j] === w.replace(/,/g, ''))) for (let j = 0; j < k.length; j++) isKey[i + j] = true;
    const ws = ph.words.filter(w => w.s >= ph.start - 0.01 && w.s < ph.end + 0.01);
    return toks.map((w, i) => { if (!isKey[i]) return w; const wt = ws[i]?.s ?? ph.start, lt = t - wt;
      const bump = lt < 0 ? 0 : Math.sin(Math.min(1, lt / 0.16) * Math.PI / 2) * Math.exp(-3.5 * Math.max(0, lt - 0.16));
      return `<span class="k" style="transform:scale(${1 + 0.12 * bump})">${w}</span>`; }).join(' ');
  }

  // ---------- helpers ----------
  const shotAt = (t) => shots.find(s => t >= s.start && t < s.end) || shots[shots.length - 1];
  const prevOf = (s) => shots[shots.indexOf(s) - 1];
  const isXfadeIn = (s) => /dissolve|zoom-through/.test(s.transition_in) && prevOf(s);
  const camFor = (s, t, cam) => {
    const lt = clamp((t - s.start) / s.dur), k = softBack(lt), c = s.cam;
    cam.fov = c.fov; cam.aspect = W / H; cam.near = 0.3; cam.far = 20000;
    cam.position.copy(V(c.from_).lerp(V(c.to), k));
    const kt = c.hold ? softBack(clamp((lt - c.hold) / (1 - c.hold))) : k;
    // pans: blend the VIEW DIRECTION (quaternion slerp), not the look-at point -> even angular speed, no 2-frame whip
    const t0 = V(c.target_from), t1 = V(c.target_to);
    let tgt;
    if (s.id === 'S20') tgt = bc.position.clone().setY(8);
    else {
      const up0 = Math.abs(t0.clone().sub(cam.position).normalize().y) > 0.97 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
      const m = new THREE.Matrix4(), q0 = new THREE.Quaternion().setFromRotationMatrix(m.lookAt(cam.position, t0, up0)), q1 = new THREE.Quaternion().setFromRotationMatrix(m.lookAt(cam.position, t1, up0));
      const q = q0.slerp(q1, kt), dist = lerp(cam.position.distanceTo(t0), cam.position.distanceTo(t1), kt);
      tgt = cam.position.clone().add(new THREE.Vector3(0, 0, -1).applyQuaternion(q).multiplyScalar(dist));
    }
    const dir = tgt.clone().sub(cam.position).normalize();
    cam.up.set(0, 1, 0); if (Math.abs(dir.y) > 0.97) cam.up.set(0, 0, -1);
    // near plane scales with height above the ground: keeps depth precision for water vs low land (no z-fighting from 4 km up)
    const hag = Math.max(1, cam.position.y - Math.max(0, worlds[1805].heightAt(cam.position.x, cam.position.z)));
    cam.near = clamp(hag * 0.02, 0.3, 120); cam.far = Math.max(20000, hag * 6);
    cam.lookAt(tgt); cam.updateProjectionMatrix(); cam.userData.target = tgt;
    // S16 question push / S07 question push handled by the eased path; tiny impact shake on S13 "problem"
    return cam;
  };

  // scene state for a shot at time t -> returns { scene, cam, world|null, subjects:[{name, obj|points}] }
  const cams = {};
  function stageShot(s, t, eraOverride) {
    const lt = t - s.start, cam = (cams[s.id] ||= new THREE.PerspectiveCamera());
    if (s.section) { const S = sections[s.section]; S.update(lt, s.start); S.cam.aspect = W / H; S.cam.updateProjectionMatrix();
      return { scene: S.scene, cam: S.cam, section: S, subjects: [{ name: s.section === 'A' ? 'ship hull' : 'bulk carrier', obj: S.subject.children[0] }] }; }
    const eras = eraKey(s.era).map(Number), e = eraOverride ?? eras[0], w = worlds[e];
    camFor(s, t, cam);
    for (const [ek, list] of Object.entries(extras)) for (const o of list) o.visible = o.userData.shots.includes(s.id);
    const props = w.props.userData;
    // defaults: everything full size
    if (props.lighthouse) props.lighthouse.scale.set(1, 1, 1);
    for (const c of props.cranes || []) c.scale.set(1, 1, 1);
    if (props.containers) props.containers.scale.set(1, 1, 1);
    for (const sl of props.silos || []) sl.scale.set(1, 1, 1);
    if (props.bulkCarrier) { props.bulkCarrier.position.copy(berth); props.bulkCarrier.rotation.y = berthRot; }
    const subjects = [];
    // per-shot animation
    const g = t;
    switch (s.id) {
      case 'S01': case 'S02': { seaShip.position.set(1500 + g * 0.79, 0, -200 + g * 2.05); subjects.push({ name: 'ship', obj: seaShip, minFrac: 0.004 }); if (s.id === 'S02') subjects.length = 0, subjects.push({ name: 'Hope Island', points: [w.A('island_mid'), V([815, 2, -300])], from: 0.9 }); break; }
      case 'S03': subjects.push({ name: 'jetty', points: [w.A('quay'), V([40, 2, 0]), V([-50, 9, -40])] }); break;
      case 'S04': case 'S16': subjects.push({ name: 'port', points: [w.A('quay'), V([40, 3, -120])] }); break;
      case 'S05': subjects.push({ name: 'jetty', points: [w.A('quay'), V([30, 2, 0]), V([-50, 9, -10])] }); officer.setPose('idle', lt); carrier.setPose('walk', lt, { carrying: true }); carrier.root.position.x = 2 + lt * 1.2; rower.setPose('idle', lt); break;
      case 'S06': { officer.setPose(lt > 1.84 ? 'point' : 'idle', lt); officer.setExpression(lt > 1.84 ? 'smile' : 'proud');
        carrier.root.position.x = 8.5 + clamp(lt / 2.4) * 2.2; carrier.setPose(lt < 2.4 ? 'walk' : 'carry', lt, { carrying: true }); rower.setPose('idle', lt);
        pile.scale.setScalar(Math.max(0.001, popIn(lt, 1.1, 0.6)));
        subjects.push({ name: 'officer', obj: officer.root }, { name: 'boatman', obj: carrier.root }); break; }
      case 'S07': { const k = softBack(lt / s.dur); loadBoat.position.set(lerp(24, 70, k), 0, lerp(5.5, 2, k)); rower.setPose('idle', lt);
        subjects.push({ name: 'boat', obj: loadBoat, until: 1.5 }); break; }
      case 'S08': subjects.push({ name: 'Hope Island', points: [w.A('island_tip'), V([790, 2, 500]), w.A('island_mid')] }); break;
      case 'S09': surf.material.opacity = 0.45 + 0.35 * Math.abs(Math.sin(g * 2.1)); subjects.push({ name: 'Hope Island', points: [V([812, 3, 150]), V([815, 3, 90])] }); break;
      case 'S10': { props.lighthouse.scale.set(1, Math.max(0.001, popIn(g, 32.9, 0.8)), 1); duskShip.position.x = -70 - lt * 3;
        setLamp(props.lighthouse, 0); subjects.push({ name: 'beacon', obj: props.lighthouse, minFrac: 0.0 }); break; }
      case 'S11': setLamp(props.lighthouse, popIn(g, 36.46, 0.6)); officer2.setPose('telescope', lt); subjects.push({ name: 'beacon', obj: props.lighthouse }); break;
      case 'S12': setLamp(props.lighthouse, 1); { const k = softBack(lt / s.dur); tipShip.position.set(lerp(470, 400, k), 0, lerp(-1150, -1050, k)); tipShip.rotation.y = -2.2; }
        subjects.push({ name: 'ship', obj: tipShip }); break;
      case 'S14': subjects.push({ name: 'anchored ship', obj: props.anchorShip }); ferry.forEach((b, i) => { b.position.copy(b.userData.path[0]).lerp(b.userData.path[1], 0.15 + i * 0.2); b.rotation.y = 2.4; }); break;
      case 'S15': { lifter.setPose(lt < 1.3 ? 'lift' : 'carry', lt); ferry.forEach((b, i) => { const k = clamp(0.1 + i * 0.12 + softBack(lt / s.dur) * 0.25); b.position.copy(b.userData.path[0]).lerp(b.userData.path[1], k); b.rotation.y = 2.4; });
        subjects.push({ name: 'boat', obj: sideBoat, until: 1.5 }); break; }
      case 'S17': { for (const c of props.cranes) c.scale.setScalar(Math.max(0.001, popIn(g, 55.3, 0.8)));
        props.containers.scale.set(1, Math.max(0.001, popIn(g, 57.2, 0.6)), 1); for (const sl of props.silos) sl.scale.set(1, 0.001, 1);
        subjects.push({ name: 'wharf', points: [V([38, 35, -180]), V([38, 35, 60]), V([30, 3, -60])] }); break; }
      case 'S18': { eng.setPose('idle', lt); for (const sl of props.silos) sl.scale.set(1, Math.max(0.001, popIn(g, 60.54, 0.7)), 1);
        /* cranes animate themselves (port kit) */ subjects.push({ name: 'engineer', obj: eng.root, until: 1.6 }); break; }
      case 'S20': { const k = Math.min(1, spring(Math.max(0, (g - 65.14) / 1.6)));
        bc.position.set(berth.x + lerp(55, 0, k), 0, berth.z + lerp(-260, 0, k)); bc.rotation.y = berthRot + lerp(0.25, 0, k);
        subjects.push({ name: 'bulk carrier', obj: bc }); break; }
      case 'S21': setLamp(props.lighthouse, e === 1866 ? 1 : 0.2); subjects.push({ name: 'lighthouse', obj: props.lighthouse }); break;
      case 'S22': { hRice.scale.setScalar(Math.max(0.001, popIn(g, 72.6, 0.7))); hFert.scale.setScalar(Math.max(0.001, popIn(g, 73.4, 0.7))); hCoal.scale.setScalar(Math.max(0.001, popIn(g, 74.09, 0.7)));
        subjects.push(lt < 1.2 ? { name: 'lighthouse', obj: w.props.userData.lighthouse } : { name: 'port', points: [w.A('quay'), V([-55, 8, -300])] }); break; }
    }
    // fog + shadows tuned to camera distance
    const dist = cam.position.distanceTo(cam.userData.target);
    w.setFogScale(clamp(60 / Math.max(dist, 1), 0.035, 0.4));
    const c0 = s.cam, dmax = Math.max(V(c0.from_).distanceTo(V(c0.target_from)), V(c0.to).distanceTo(V(c0.target_to)));
    const sh = clamp(dmax * 0.9, 50, 1400); // constant per shot -> no shadow resizing mid-shot
    w.focusShadow(cam.userData.target, sh); // every frame -> output depends only on t (repeatable, resumable)
    if (props.portUpdate) props.portUpdate(t);
    if (props.moorings) props.moorings.visible = s.id !== 'S20' || t > 66.6;
    if (props.tugs) props.tugs.forEach((tg, i) => { tg.visible = s.id === 'S20'; if (tg.visible) { tg.position.set(bc.position.x + 30, 0, bc.position.z + (i ? 70 : -70)); tg.rotation.y = Math.PI / 2 + (i ? 0.3 : -0.3); } });
    w.update(t, cam);
    // keep floating extras on the water
    for (const o of [seaShip, duskShip, tipShip, sideBoat, ...ferry, loadBoat]) if (o.visible) o.position.y = w.water.userData.heightAt(o.position.x, o.position.z, t) * (o.userData.kind === 'sailing_ship' ? 0.5 : 0.8);
    return { scene: w.scene, cam, world: w, subjects };
  }
  function setLamp(lh, k) {
    if (!lh?.userData.glass) return; const gl = lh.userData.glass; gl.emissiveIntensity = 0.25 + (gl.userData.on || 2.4) * k;
    if (lh.userData.halo) { lh.userData.halo.visible = k > 0.02; lh.userData.halo.scale.setScalar(0.3 + 0.7 * k); }
    if (lh.userData.light) lh.userData.light.intensity = 500 * k;
  }

  // ---------- overlay per frame ----------
  const anchorPoint = (name, st, s) => {
    const w = st.world;
    switch (name) {
      case 'jetty_cargo': return new THREE.Vector3(12, 3.2, 0.6);
      case 'wharf_crane': return new THREE.Vector3(38, 30, -60);
      case 'town_view': return new THREE.Vector3(-150, 10, -150);
      case 'godowns': return new THREE.Vector3(-50, 10, -10);
      case 'sea_ahead': { const c = st.cam, d = c.userData.target.clone().sub(c.position).setY(0).normalize(); return c.userData.target.clone().addScaledVector(d, 160).setY(0); }
      case 'lighthouse_lamp': { const lh = w.props.userData.lighthouse; return lh.position.clone().add(new THREE.Vector3(0, lh.userData.lampY ?? 15, 0)); }
      case 'engineer': return eng.root.position.clone().add(new THREE.Vector3(0, 1.9, 0));
      case 'bulk_carrier': return bc.position.clone().add(new THREE.Vector3(-60, 22, 0));
      case 'cargo_piles': return new THREE.Vector3(-60, 14, -250);
      default: return w ? w.A(name) : new THREE.Vector3();
    }
  };
  function drawOverlay(s, t, st) {
    ov.querySelectorAll('.lab,.stamp,.title,.gauge,.gtxt,.bigx,.sub').forEach(e => e.remove()); svg.innerHTML = '';
    const lt = t - s.start, rects = { labels: [], stamps: [], subtitle: null, subjects: [] };
    const boxes = st.subjects.filter(x => !(x.until && lt > x.until) && !(x.from && lt < x.from)).map(x => { let b;
      if (x.obj) { x.obj.updateMatrixWorld(true); b = screenBox(x.obj, st.cam, W, H); } else { b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
        for (const p of x.points) { const v = p.clone().project(st.cam); const sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H; b.x0 = Math.min(b.x0, sx); b.x1 = Math.max(b.x1, sx); b.y0 = Math.min(b.y0, sy); b.y1 = Math.max(b.y1, sy); } }
      const vis = x.obj ? isInFront(x.obj, st.cam) : true; return { name: x.name, ...b, vis }; });
    rects.subjects = boxes;
    const placed = [];
    for (const L of s.labels) {
      const k = popIn(t, L.t, 0.55); if (k <= 0 || (L.until && t >= L.until)) continue;
      if (L.kind === 'label' && L.anchor) {
        const el = document.createElement('div'); el.className = 'lab'; el.innerHTML = L.text + (L.sub ? `<small>${L.sub}</small>` : ''); el.style.setProperty('--acc', ERA[Number(eraKey(s.era).slice(-1)[0])]?.accent || UI.key); ov.appendChild(el);
        const lw = el.offsetWidth, lh = el.offsetHeight, a = anchorPoint(L.anchor, st, s).project(st.cam);
        const ax = (a.x + 1) / 2 * W, ay = (1 - a.y) / 2 * H;
        const zone = { x0: W * UI.safeSide, x1: W * (1 - UI.safeSide), y0: H * UI.safeTop, y1: H * (1 - UI.safeBottom - 0.16) }, pad = 0.025 * W, gap = 0.07 * W;
        const cand = [[ax - lw / 2, ay - gap - lh], [ax - gap - lw, ay - lh / 2], [ax + gap, ay - lh / 2], [ax - lw / 2, ay + gap], [ax - lw / 2, zone.y0]];
        let best = null;
        for (let [x, y] of cand) { x = clamp(x, zone.x0, zone.x1 - lw); y = clamp(y, zone.y0, zone.y1 - lh); const r = { x0: x, y0: y, x1: x + lw, y1: y + lh };
          const rp = { x0: x - pad, y0: y - pad, x1: x + lw + pad, y1: y + lh + pad };
          if (!boxes.some(b => hit(rp, b)) && !placed.some(p => hit(rp, p))) { best = r; break; } }
        best ||= (() => { const x = clamp(ax - lw / 2, zone.x0, zone.x1 - lw); return { x0: x, y0: zone.y0, x1: x + lw, y1: zone.y0 + lh }; })();
        el.style.left = best.x0 + 'px'; el.style.top = best.y0 + 'px'; el.style.transform = `scale(${k})`; el.style.transformOrigin = '50% 100%';
        const ex = clamp(ax, best.x0, best.x1), ey = clamp(ay, best.y0, best.y1);
        if (Math.hypot(ex - ax, ey - ay) > 6) svg.innerHTML += `<line x1="${ex}" y1="${ey}" x2="${ax}" y2="${ay}" stroke="#fff" stroke-width="${W / 360}" stroke-linecap="round" opacity="${Math.min(1, k)}"/><circle cx="${ax}" cy="${ay}" r="${W / 120}" fill="${UI.key}" stroke="${UI.ink}" stroke-width="${W / 540}"/>`;
        placed.push(best); rects.labels.push({ text: L.text, ...best, anchorIn: ax >= 0 && ax <= W && ay >= 0 && ay <= H });
      } else if (L.kind === 'stamp') {
        const el = document.createElement('div'); el.className = 'stamp'; el.textContent = L.text; ov.appendChild(el);
        const out = t > L.t + 1.6 ? clamp((t - L.t - 1.6) / 0.25) : 0;
        el.style.left = W * 0.075 + 'px'; el.style.top = H * 0.135 + 'px'; el.style.transform = `scale(${easeOutBack((t - L.t) / 0.45) * (1 - out)})`; el.style.transformOrigin = '0 50%'; el.style.opacity = 1 - out;
        const r = { x0: W * 0.075, y0: H * 0.135, x1: W * 0.075 + el.offsetWidth, y1: H * 0.135 + el.offsetHeight };
        if (out < 1) rects.stamps.push({ text: L.text, ...r });
      } else if (L.kind === 'title') {
        const el = document.createElement('div'); el.className = 'title'; el.innerHTML = `<span>${L.text}</span>`; ov.appendChild(el);
        el.style.top = (L.zone.includes('centre') ? H * 0.3 : H * 0.15) + 'px'; { const fit = Math.min(1, W * 0.86 / el.firstChild.offsetWidth); el.style.fontSize = (118 * u * fit) + 'px'; } el.style.transform = `scale(${easeOutBack((t - L.t) / 0.5)})`;
        const tw = el.firstChild.offsetWidth;
        rects.stamps.push({ text: L.text, x0: (W - tw) / 2, y0: parseFloat(el.style.top), x1: (W + tw) / 2, y1: parseFloat(el.style.top) + el.offsetHeight });
      } else if (L.kind === 'gauge') {
        const sec = st.section, top = sec.points.surface.clone().project(st.cam), bot = sec.points.floor.clone().project(st.cam);
        const y0 = (1 - top.y) / 2 * H, y1 = (1 - bot.y) / 2 * H, x = s.section === 'A' ? (top.x + 1) / 2 * W : W * 0.74;
        const el = document.createElement('div'); el.className = 'gauge'; el.style.left = x + 'px'; el.style.top = y0 + 'px'; el.style.height = (y1 - y0) * k + 'px'; ov.appendChild(el);
        const ticks = s.section === 'B' ? 6 : 0; for (let i = 1; i <= ticks; i++) { const tk = document.createElement('i'); tk.style.top = ((y1 - y0) * k * i / ticks - 2) + 'px'; el.appendChild(tk); }
        const tx = document.createElement('div'); tx.className = 'gtxt'; tx.textContent = s.section === 'B' ? '~12 m' : 'too shallow'; ov.appendChild(tx);
        tx.style.left = (s.section === 'B' ? x - tx.offsetWidth - W * 0.02 : clamp(x - tx.offsetWidth / 2, W * 0.06, W * 0.94 - tx.offsetWidth)) + 'px';
        tx.style.top = (s.section === 'B' ? (y0 + y1) / 2 - tx.offsetHeight / 2 : y1 + W * 0.09) + 'px'; tx.style.opacity = k;
        rects.labels.push({ text: 'gauge', x0: x, y0, x1: x + 20 * u, y1 }, { text: tx.textContent, x0: parseFloat(tx.style.left), y0: parseFloat(tx.style.top), x1: parseFloat(tx.style.left) + tx.offsetWidth, y1: parseFloat(tx.style.top) + tx.offsetHeight });
      } else if (L.kind === 'fx' && L.text === 'X') {
        const p = st.section.points.shore.clone().project(st.cam), el = document.createElement('div'); el.className = 'bigx'; el.textContent = '✕';
        el.style.left = (p.x + 1) / 2 * W + 'px'; el.style.top = Math.min((1 - p.y) / 2 * H - W * 0.1, H * 0.6) + 'px'; el.style.transform += ` scale(${k})`; ov.appendChild(el);
      } else if (L.kind === 'fx' && s.id === 'S08') {
        const w = st.world, pts = w.geo.pts.filter((_, i) => i % 10 === 0).map(p => { const v = p.clone().setY(3).project(st.cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; });
        const draw = clamp((t - 24.0) / 1.2);
        svg.innerHTML += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${UI.key}" stroke-width="${W / 120}" stroke-linecap="round" pathLength="1" stroke-dasharray="${draw} 1"/>`;
        const kk = popIn(t, 26.91, 0.6);
        if (kk > 0) for (const z of [-500, 0, 500]) { const s0 = new THREE.Vector3(1500, 3, z).project(st.cam), s1 = new THREE.Vector3(lerp(1500, 900, kk), 3, z).project(st.cam);
          const p0 = [(s0.x + 1) / 2 * W, (1 - s0.y) / 2 * H], p1 = [(s1.x + 1) / 2 * W, (1 - s1.y) / 2 * H];
          svg.innerHTML += `<line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="#E2463A" stroke-width="${W / 80}" stroke-linecap="round"/><circle cx="${p1[0]}" cy="${p1[1]}" r="${W / 60}" fill="#E2463A" stroke="${UI.ink}" stroke-width="${W / 360}"/>`; }
      }
    }
    // dashed ship -> jetty line (S14)
    if (s.id === 'S14') { const a = st.world.A('anchorage').project(st.cam), b = st.world.A('quay').project(st.cam), d = clamp((t - 46.2) / 0.8);
      svg.innerHTML += `<line x1="${(a.x + 1) / 2 * W}" y1="${(1 - a.y) / 2 * H}" x2="${(lerp(a.x, b.x, d) + 1) / 2 * W}" y2="${(1 - lerp(a.y, b.y, d)) / 2 * H}" stroke="#fff" stroke-width="${W / 180}" stroke-dasharray="${W / 50} ${W / 70}"/>`; }
    // subtitle
    const html = subtitleHTML(t);
    if (html) { const el = document.createElement('div'); el.className = 'sub'; el.innerHTML = `<span>${html}</span>`; ov.appendChild(el);
      const r = el.firstChild.getBoundingClientRect(), sr = stage.getBoundingClientRect(); rects.subtitle = { x0: r.left - sr.left, y0: r.top - sr.top, x1: r.right - sr.left, y1: r.bottom - sr.top, lines: Math.round(el.offsetHeight / (64 * u * 1.15)) }; }
    return rects;
  }
  function localBox(o) { if (o.userData._lb) return o.userData._lb; const b = new THREE.Box3(), inv = new THREE.Matrix4(); o.updateMatrixWorld(true); inv.copy(o.matrixWorld).invert();
    o.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.visible) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))); } });
    return (o.userData._lb = b); }
  function isInFront(obj, cam) { const p = new THREE.Vector3(); obj.getWorldPosition(p); return p.clone().applyMatrix4(cam.matrixWorldInverse).z < 0; }
  const hit = (a, b) => !(a.x1 < b.x0 || a.x0 > b.x1 || a.y1 < b.y0 || a.y0 > b.y1);

  // ---------- render ----------
  let lastInfo = null;
  let lastT = 0;
  function renderAt(t) {
    lastT = t; const s = shotAt(t), lt = t - s.start;
    let A1 = null, B1 = null, k = 0, ovStage = null;
    const nxt = shots[shots.indexOf(s) + 1];
    if (isXfadeIn(s) && lt < XFADE / 2) {
      const p = prevOf(s); k = clamp(0.5 + lt / XFADE);
      A1 = stageShot(p, t, Number(eraKey(p.era).slice(-1)[0])); renderTo(A1, rtA); B1 = stageShot(s, t); renderTo(B1, rtB);
    } else if (nxt && isXfadeIn(nxt) && s.end - t < XFADE / 2) {
      k = clamp(0.5 - (s.end - t) / XFADE);
      A1 = stageShot(s, t, Number(eraKey(s.era).slice(-1)[0])); renderTo(A1, rtA); ovStage = A1; B1 = stageShot(nxt, t); renderTo(B1, rtB);
    } else if (DISSOLVE[s.id] !== undefined) {
      const [e0, e1] = eraKey(s.era).map(Number), d = DISSOLVE[s.id]; k = clamp((t - (d - XFADE / 2)) / XFADE);
      if (k > 0 && k < 1) { A1 = stageShot(s, t, e0); renderTo(A1, rtA); B1 = stageShot(s, t, e1); renderTo(B1, rtB); }
      else B1 = stageShot(s, t, k >= 1 ? e1 : e0);
    } else B1 = stageShot(s, t);
    // flashes on question beats
    const fl = 0; // white question flashes removed (they read as blinking); the push-in stays
    flashEl.style.opacity = fl;
    mix.style.display = 'none';
    if (!A1) draw(B1, t);
    if (A1) { mix.style.display = 'block'; mix.style.opacity = 1 - k; mix.style.filter = 'none'; }
    // impact shake on "Oka problem undedi!" via CSS
    const shake = s.id === 'S13' && t > 40.36 && t < 40.66 ? Math.sin(t * 90) * 5 * (1 - (t - 40.36) / 0.3) : 0;
    canvas.style.transform = mix.style.transform = `translate(${shake * W / 540}px, 0)`;
    canvas.style.filter = 'none'; // era grade now lives in the post chain
    const rects = drawOverlay(s, t, ovStage || B1);
    lastInfo = { shot: s.id, t, era: B1.world?.era ?? (s.section === 'A' ? 1805 : 1997), cam: B1.cam.position.toArray(), rects, k };
    return lastInfo;
  }
  function applyEra(st) { if (st.world) R.toneMappingExposure = st.world.P.exposure; else R.toneMappingExposure = 1.0; }
  function draw(st, t) { applyEra(st); const d = st.cam.position.distanceTo(st.cam.userData.target || new THREE.Vector3());
    post.render(st.scene, st.cam, { era: st.world?.era ?? (st.section === sections.A ? 1805 : 1997), t, aoRadius: clamp(d * 0.012, 0.4, 25) }); }
  function renderTo(st, rt) { draw(st, lastT);
    if (rt === rtA) { mctx.globalAlpha = 1; mctx.clearRect(0, 0, W, H); mctx.drawImage(canvas, 0, 0, W, H); mixEra = st.world?.era ?? (st.section ? null : null); mixSection = !!st.section; } }
  let mixEra = null, mixSection = false;

  // ---------- QA (camera inside geometry / below water) ----------
  function cameraQA(t) {
    const s = shotAt(t); if (s.section) return { ok: true, note: 'section stage' };
    const st = stageShot(s, t), p = st.cam.position, w = st.world;
    const water = w.water.userData.heightAt(p.x, p.z, t), ground = w.heightAt(p.x, p.z);
    const out = { below_water: p.y < water + 0.8, below_ground: p.y < ground + 1.2, inside: [] };
    const cands = [...w.props.children, ...(extras[w.era] || []).filter(o => o.visible)];
    for (const o of cands) { if (o.isInstancedMesh) continue; const lb = localBox(o); if (lb.isEmpty()) continue; o.updateMatrixWorld(true); if (lb.containsPoint(o.worldToLocal(p.clone()))) out.inside.push(o.name || o.type); }
    out.ok = !out.below_water && !out.below_ground && out.inside.length === 0; out.y = +p.y.toFixed(2); out.water = +water.toFixed(2); out.ground = +ground.toFixed(2);
    return out;
  }
  return { renderAt, cameraQA, shots, timings, worlds, info: () => lastInfo, R, post };
}
