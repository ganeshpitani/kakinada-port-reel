// Fast water: MeshStandardMaterial + 4 summed sine waves in WORLD space (analytic normals).
// The grid is dense at its centre and follows the camera, so close-ups get small waves while the
// sea still reaches the horizon. Reflections come from the PMREM env map of the era sky (one draw call).
// Wave amplitude is masked: calm inside the bay, bigger outside Hope Island (x > seaX).
import * as THREE from '../vendor/three.module.js';

const WAVES = [[0.8, 0.6, 38, 1], [-0.45, 0.89, 21, 0.55], [0.97, -0.24, 11, 0.3], [-0.7, -0.71, 6.5, 0.16]];

export function makeWater({ radius = 6000, seg = 300, color, amp = 0.2, ampSea = 0.55, seaX = 1e6, speed = 0.6, envMap, opacity = 1, follow = true, height = null, shallow = '#5FB7B0', foam = '#F4F1E8', maxL = 2.5 } = {}) {
  // non-uniform grid in the XZ plane: |u|^2.4 spacing -> ~0.5 m cells near the centre, ~100 m at the rim
  const geo = new THREE.PlaneGeometry(2, 2, seg, seg); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const f = (u) => Math.sign(u) * Math.pow(Math.abs(u), 2.4) * radius;
    p.setXYZ(i, f(p.getX(i)), 0, f(p.getZ(i)));
  }
  geo.computeBoundingSphere(); geo.boundingSphere.radius = radius * 1.5;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.0, envMap, envMapIntensity: 1.35,
    transparent: opacity < 1, opacity, depthWrite: true });
  const U = { uTime: { value: 0 }, uAmp: { value: amp }, uAmpSea: { value: ampSea }, uSeaX: { value: seaX }, uSpeed: { value: speed },
    uHeight: { value: height?.tex || null }, uBounds: { value: new THREE.Vector4(...(height?.bounds || [0, 0, 1, 1])) }, uHasH: { value: height ? 1 : 0 },
    uShallow: { value: new THREE.Color(shallow) }, uFoam: { value: new THREE.Color(foam) }, uMaxL: { value: maxL } };
  const glslW = WAVES.map(([x, z, L, w], i) => `const vec4 W${i} = vec4(${x.toFixed(2)}, ${z.toFixed(2)}, ${L.toFixed(1)}, ${w.toFixed(2)});`).join('\n');
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uAmp, uAmpSea, uSeaX, uSpeed;
        ${glslW}
        vec3 waveAt(vec2 p){ // (height, dh/dx, dh/dz) in world xz
          float a0 = mix(uAmp, uAmpSea, smoothstep(uSeaX - 60.0, uSeaX + 260.0, p.x));
          vec3 r = vec3(0.0); vec4 Ws[4]; Ws[0]=W0; Ws[1]=W1; Ws[2]=W2; Ws[3]=W3;
          for(int i=0;i<4;i++){
            vec2 d = normalize(Ws[i].xy); float k = 6.2831853/Ws[i].z; float a = a0*Ws[i].w;
            float ph = k*dot(d,p) + uTime*uSpeed*sqrt(9.8*k);
            r.x += a*sin(ph); r.yz += a*k*cos(ph)*d;
          }
          return r;
        }`)
      .replace('#include <beginnormal_vertex>', `vec3 wpos = (modelMatrix * vec4(position, 1.0)).xyz;
        float fade = 1.0 - smoothstep(600.0, 2500.0, length(position.xz)); // flatten far rings (no aliasing)
        vec3 wv = waveAt(wpos.xz) * fade;
        vec3 objectNormal = normalize(vec3(-wv.y, 1.0, -wv.z));`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position.x, wv.x, position.z); vWP = wpos + vec3(0., wv.x, 0.);`)
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP; uniform float uTime, uHasH, uMaxL; uniform sampler2D uHeight; uniform vec4 uBounds; uniform vec3 uShallow, uFoam;
        float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float wn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f); return mix(mix(wh(i), wh(i+vec2(1,0)), u.x), mix(wh(i+vec2(0,1)), wh(i+vec2(1,1)), u.x), u.y); }
        float depthHere(){ if (uHasH < .5) return 50.; vec2 uv = (vWP.xz - uBounds.xy) / uBounds.zw; if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return 50.; return -texture2D(uHeight, uv).r; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dep = depthHere();
        float shallowK = 1.0 - smoothstep(0.3, 7.0, dep);
        diffuseColor.rgb = mix(diffuseColor.rgb, uShallow, shallowK * 0.75);
        float fn = wn(vWP.xz * 0.35 + vec2(uTime * 0.25, -uTime * 0.18)) * 0.6 + wn(vWP.xz * 1.7 - uTime * 0.4) * 0.4;
        float band = 1.0 - smoothstep(0.0, 1.1 + fn * 0.9, dep);
        float surge = 0.5 + 0.5 * sin(dep * 5.0 - uTime * 2.2 + fn * 3.0);
        float foamK = clamp(band * (0.55 + 0.45 * surge) * smoothstep(0.25, 0.6, fn + band * 0.4), 0., 1.) * step(0.0, dep + 0.4);
        diffuseColor.rgb = mix(diffuseColor.rgb, uFoam, foamK * 0.9);
        diffuseColor.a = mix(diffuseColor.a, 1.0, max(foamK, (1.0 - shallowK) * 0.6));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.85, foamK);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float fd = 1.0 - smoothstep(30.0, 600.0, length(vViewPosition)); vec2 p = vWP.xz; float e = 0.35;
          float n0 = wn(p * 0.9 + uTime * vec2(0.35, 0.12)) + wn(p * 2.3 - uTime * vec2(0.2, 0.5)) * 0.5;
          float nx = wn((p + vec2(e, 0.)) * 0.9 + uTime * vec2(0.35, 0.12)) + wn((p + vec2(e, 0.)) * 2.3 - uTime * vec2(0.2, 0.5)) * 0.5;
          float nz = wn((p + vec2(0., e)) * 0.9 + uTime * vec2(0.35, 0.12)) + wn((p + vec2(0., e)) * 2.3 - uTime * vec2(0.2, 0.5)) * 0.5;
          vec3 pert = vec3(n0 - nx, 0., n0 - nz) * 0.55 * fd;
          normal = normalize(normal + (viewMatrix * vec4(pert, 0.)).xyz); }`)
      .replace('#include <opaque_fragment>', `outgoingLight = min(outgoingLight, vec3(uMaxL)); // cap sun glint (no blown-out bloom)
        #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 1;
  mesh.userData.setTime = (t) => { U.uTime.value = t; };
  mesh.userData.follow = (cam) => { if (!follow) return; mesh.position.set(Math.round(cam.position.x / 8) * 8, 0, Math.round(cam.position.z / 8) * 8); };
  mesh.userData.uniforms = U;
  // CPU copy of the same waves so floating props bob on the real surface
  mesh.userData.heightAt = (x, z, t) => {
    const a0 = THREE.MathUtils.lerp(U.uAmp.value, U.uAmpSea.value, THREE.MathUtils.smoothstep(x, U.uSeaX.value - 60, U.uSeaX.value + 260));
    let h = 0;
    for (const [dx, dz, L, w] of WAVES) {
      const n = Math.hypot(dx, dz), k = 2 * Math.PI / L;
      h += a0 * w * Math.sin(k * (dx / n * x + dz / n * z) + t * U.uSpeed.value * Math.sqrt(9.8 * k));
    }
    return h;
  };
  return mesh;
}
