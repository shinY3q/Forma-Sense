// Фактура матового металу: зерно після піскоструменю. Все рахується тут, без готових карт
import * as THREE from 'three'

const N = 512
function field(seed, passes) {
  let q = seed, a = new Float32Array(N * N)
  for (let i = 0; i < a.length; i++) { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; a[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  // розмиття із загортанням країв, тому плитка не має швів
  for (let n = 0; n < passes; n++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const b = new Float32Array(N * N)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) b[y * N + x] = (a[((y - dy + N) % N) * N + (x - dx + N) % N] + 2 * a[y * N + x] + a[((y + dy) % N) * N + (x + dx) % N]) / 4
    a = b
  }
  let m = 0, v = 0; for (const z of a) m += z; m /= a.length; for (const z of a) v += (z - m) ** 2; v = Math.sqrt(v / a.length)
  return a.map((z) => (z - m) / v)
}
// r, g: нахил поверхні; b: дрібна висота; a: повільна зміна тону
function map(aniso) {
  const f = field(7, 1), c = field(31, 5), slow = field(53, 420), h = f.map((z, i) => z * 0.8 + c[i] * 0.35), d = new Uint8Array(N * N * 4), u8 = (z) => Math.max(0, Math.min(255, Math.round(127.5 + z * 127.5)))
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x
    d[i * 4] = u8((h[y * N + (x + N - 1) % N] - h[y * N + (x + 1) % N]) * 0.3); d[i * 4 + 1] = u8((h[((y + N - 1) % N) * N + x] - h[((y + 1) % N) * N + x]) * 0.3)
    d[i * 4 + 2] = u8(h[i] * 0.3); d[i * 4 + 3] = u8(slow[i] * 0.3)
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t
}
export function blasted(aniso) {
  const tex = { value: map(aniso) }
  return (m, amount) => {
    const amt = { value: amount }
    m.onBeforeCompile = (s) => {
      s.uniforms.uGrain = tex; s.uniforms.uAmt = amt
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMp; varying vec3 vMn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMp=position; vMn=normal;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vMp; varying vec3 vMn; uniform sampler2D uGrain; uniform float uAmt; uniform mat3 normalMatrix;
        vec4 gX,gY,gZ; vec3 gW;`)
        // три проєкції замість розгортки; міпрівні гасять зерно вдалині, тому воно не рябить
        .replace('#include <color_fragment>', `#include <color_fragment>
        gW=pow(abs(normalize(vMn)),vec3(4.)); gW/=gW.x+gW.y+gW.z; vec3 gp=vMp*1.15;
        gX=texture2D(uGrain,gp.zy,.8)*2.-1.; gY=texture2D(uGrain,gp.xz,.8)*2.-1.; gZ=texture2D(uGrain,gp.xy,.8)*2.-1.;
        vec2 gT=gX.ba*gW.x+gY.ba*gW.y+gZ.ba*gW.z; diffuseColor.rgb*=1.+uAmt*(gT.x*1.1+gT.y*.35);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(1.-uAmt*(gT.x*.7+gT.y*.4)),.05,1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize(normal+normalMatrix*(vec3(0.,gX.g,gX.r)*gW.x+vec3(gY.r,0.,gY.g)*gW.y+vec3(gZ.r,gZ.g,0.)*gW.z)*uAmt*.55);`)
    }
    m.customProgramCacheKey = () => 'blasted'
  }
}
