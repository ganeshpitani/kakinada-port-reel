// Cinematic post chain (v2): Render -> GTAO (contact/ambient occlusion) -> Unreal bloom -> era grade + vignette + grain
// -> Output (ACES + sRGB) -> SMAA.  Everything is a pure function of (scene, camera, era, t) -> repeatable frames.
import * as THREE from '../vendor/three.module.js';
import { EffectComposer } from '../vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/addons/postprocessing/RenderPass.js';
import { GTAOPass } from '../vendor/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from '../vendor/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../vendor/addons/postprocessing/ShaderPass.js';
import { OutputPass } from '../vendor/addons/postprocessing/OutputPass.js';
import { SMAAPass } from '../vendor/addons/postprocessing/SMAAPass.js';

// per-era grade (applied in linear HDR, before tone mapping)
export const GRADE = {
  1805: { sat: 0.78, sepia: 0.30, lift: [0.020, 0.012, 0.000], gain: [1.05, 1.00, 0.90], vig: 0.42, grain: 0.035, bloom: [0.28, 0.55, 1.05] },
  1866: { sat: 1.05, sepia: 0.00, lift: [0.000, 0.006, 0.022], gain: [1.06, 0.98, 0.96], vig: 0.50, grain: 0.030, bloom: [0.55, 0.65, 0.95] },
  1997: { sat: 1.12, sepia: 0.00, lift: [0.000, 0.004, 0.012], gain: [1.02, 1.01, 1.00], vig: 0.30, grain: 0.018, bloom: [0.25, 0.5, 1.05] },
};

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1 }, sepia: { value: 0 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) },
    vig: { value: 0.4 }, grain: { value: 0.03 }, seed: { value: 0 }, aspect: { value: 9 / 16 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, sepia, vig, grain, seed, aspect; uniform vec3 lift, gain; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, sat);
      vec3 sep = vec3(dot(col, vec3(.393,.769,.189)), dot(col, vec3(.349,.686,.168)), dot(col, vec3(.272,.534,.131)));
      col = mix(col, sep, sepia);
      col = col * gain + lift * (1.0 - clamp(l, 0.0, 1.0));
      vec2 q = (vUv - 0.5) * vec2(aspect, 1.0) * 1.9; col *= 1.0 - vig * smoothstep(0.35, 1.15, dot(q, q));
      col += (h(vUv * 1000.0) - 0.5) * grain * (0.4 + l);
      gl_FragColor = vec4(max(col, 0.0), c.a);
    }`,
};

// replaces NaN/Inf pixels (degenerate normals, overflowing highlights) with their neighbours' average and caps extreme HDR
// values, so one bad pixel can never be smeared over the whole frame by the bloom blur
const SanitizeShader = {
  uniforms: { tDiffuse: { value: null }, texel: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 texel; varying vec2 vUv;
    bool bad(vec3 c){ return any(isnan(c)) || any(isinf(c)); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      if (bad(c.rgb)) { vec3 s = vec3(0.); float n = 0.;
        for (int i = 0; i < 4; i++) { vec2 o = i == 0 ? vec2(texel.x, 0.) : i == 1 ? vec2(-texel.x, 0.) : i == 2 ? vec2(0., texel.y) : vec2(0., -texel.y);
          vec3 q = texture2D(tDiffuse, vUv + o).rgb; if (!bad(q)) { s += q; n += 1.; } }
        c.rgb = n > 0. ? s / n : vec3(0.); }
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 48.0), 1.0);
    }`,
};

export function makePost(R, W, H) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(R, rt); composer.setPixelRatio(1); composer.setSize(W, H);
  const dummyScene = new THREE.Scene(), dummyCam = new THREE.PerspectiveCamera();
  const render = new RenderPass(dummyScene, dummyCam);
  const gtao = new GTAOPass(dummyScene, dummyCam, W, H);
  gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = 0.85;
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.6, 0.92);
  const sanitize = new ShaderPass(SanitizeShader); sanitize.uniforms.texel.value.set(1 / W, 1 / H);
  const grade = new ShaderPass(GradeShader);
  const out = new OutputPass();
  const smaa = new SMAAPass(W, H);
  composer.addPass(render); composer.addPass(gtao); composer.addPass(sanitize); composer.addPass(bloom); composer.addPass(grade); composer.addPass(out); composer.addPass(smaa);
  let aoKey = '';
  return {
    composer,
    render(scene, cam, { era = 1997, t = 0, aoRadius = 2, aoOn = true } = {}) {
      render.scene = gtao.scene = scene; render.camera = gtao.camera = cam;
      gtao.enabled = aoOn;
      const key = aoRadius.toFixed(2);
      if (aoOn && key !== aoKey) { gtao.updateGtaoMaterial({ radius: aoRadius, distanceExponent: 1.6, thickness: aoRadius * 0.6, scale: 1.0, samples: 12 }); gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 }); aoKey = key; }
      const G = GRADE[era] || GRADE[1997];
      bloom.strength = G.bloom[0]; bloom.radius = G.bloom[1]; bloom.threshold = G.bloom[2];
      const u = grade.uniforms; u.sat.value = G.sat; u.sepia.value = G.sepia; u.lift.value.set(...G.lift); u.gain.value.set(...G.gain);
      u.vig.value = G.vig; u.grain.value = G.grain; u.seed.value = (Math.round(t * 30) % 997) * 1.618; u.aspect.value = W / H;
      composer.render();
    },
  };
}
