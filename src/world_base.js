// Shared renderer / sky / lights / fog per era.  1 world unit = 1 metre.
import * as THREE from '../vendor/three.module.js';
import { ERA, CAMERA } from './style.js';

export function sunDir(az, el) { // az from north clockwise, +x = east, -z = north
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}

const CLOUD = { 1805: { cover: 0.42, tint: '#F6E6C6', shade: '#B89A72', disc: 1.4, glow: 0.22 }, 1866: { cover: 0.5, tint: '#D98A6E', shade: '#33375A', disc: 0.3, glow: 0.08 }, 1997: { cover: 0.38, tint: '#FFFFFF', shade: '#AFC3D8', disc: 1.6, glow: 0.25 } };
export function makeSky(era) {
  const P = ERA[era], d = sunDir(P.sun.az, P.sun.el), C = CLOUD[era] || CLOUD[1997];
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(P.skyTop) }, hor: { value: new THREE.Color(P.skyHorizon) },
      sunC: { value: new THREE.Color(P.sun.color) }, sunD: { value: d }, fogC: { value: new THREE.Color(P.fog) },
      cTint: { value: new THREE.Color(C.tint) }, cShade: { value: new THREE.Color(C.shade) }, cover: { value: C.cover }, uTime: { value: 0 }, disc: { value: C.disc }, glow: { value: C.glow } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 top,hor,sunC,sunD,fogC,cTint,cShade; uniform float cover,uTime,disc,glow; varying vec3 vD;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*noise(p); p = p*2.03 + 17.1; a *= .5; } return s; }
      void main(){
        vec3 D = normalize(vD); float h = clamp(D.y, 0., 1.);
        vec3 c = mix(hor, top, pow(h, 0.55));
        float s = max(dot(D, normalize(sunD)), 0.);
        c += sunC * (pow(s, 12.) * glow + pow(s, 90.) * glow * 1.2);
        // cloud deck: project the view ray onto a plane, drift with time
        if (D.y > 0.0) {
          vec2 uv = D.xz / (D.y + 0.12) * 1.6 + vec2(uTime * 0.004, uTime * 0.0015);
          float n = fbm(uv * 1.3) * 0.75 + fbm(uv * 4.1) * 0.25;
          float cl = smoothstep(1.0 - cover, 1.0 - cover + 0.28, n) * smoothstep(0.0, 0.18, D.y);
          float lit = clamp(0.55 + 0.45 * dot(normalize(vec3(D.x, 0.4, D.z)), normalize(sunD)), 0., 1.);
          vec3 cc = mix(cShade, cTint, lit) + sunC * pow(s, 6.) * glow * 1.6;
          c = mix(c, cc, cl * 0.92);
        }
        c += sunC * pow(s, 2200.) * disc; // sun disc
        c = mix(fogC, c, D.y < 0. ? 0. : smoothstep(0.0, 0.12, D.y));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3500, 48, 24), m);
  sky.userData.setTime = (t) => { m.uniforms.uTime.value = t; };
  return sky;
}

export function makeRenderer(W, H, canvas) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, canvas });
  r.setPixelRatio(1); r.setSize(W, H, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
  return r;
}

export function makeEra(scene, renderer, era, { shadowBox = 120 } = {}) {
  const P = ERA[era];
  renderer.toneMappingExposure = P.exposure;
  scene.fog = new THREE.FogExp2(P.fog, P.fogDensity);
  const sky = makeSky(era); scene.add(sky);
  // env map for water / metal reflections: sky only, rendered once
  const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene();
  envScene.add(makeSky(era));
  const env = pm.fromScene(envScene, 0.02).texture;
  const hemi = new THREE.HemisphereLight(P.hemi.sky, P.hemi.ground, P.hemi.intensity); scene.add(hemi);
  const sun = new THREE.DirectionalLight(P.sun.color, P.sun.intensity);
  sun.position.copy(sunDir(P.sun.az, P.sun.el).multiplyScalar(300));
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = P.shadowRadius;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -shadowBox, right: shadowBox, top: shadowBox, bottom: -shadowBox, near: 1, far: 800 });
  scene.add(sun, sun.target);
  return { P, sky, env, hemi, sun };
}

export function makeCamera(W, H, fov = CAMERA.fovMid) {
  return new THREE.PerspectiveCamera(fov, W / H, CAMERA.near, CAMERA.far);
}
