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

// Шліфований метал: те саме зерно, витягнуте вздовж контуру предмета. Для деталей без розгортки (flat) штрихи йдуть по горизонталі
let shared
export function brushed(aniso) {
  shared ??= { value: map(aniso) }
  return (m, amount, flat = false) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uGrain = shared; s.uniforms.uAmt = { value: amount }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBr;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvBr=${flat ? 'position.xy' : 'uv'};`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBr; uniform sampler2D uGrain; uniform float uAmt;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 g1=texture2D(uGrain,vBr*vec2(.045,.8))*2.-1., g2=texture2D(uGrain,vBr*vec2(.018,.36)+.37)*2.-1.; float gs=g1.b*.7+g2.b*.9;
        diffuseColor.rgb*=1.+uAmt*gs;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(1.-uAmt*gs*.6),.05,1.);')
    }
    m.customProgramCacheKey = () => 'brushed' + flat
  }
}

// Чорний полірований метал для логотипа у фіналі. Блики йдуть по фасці й рахуються від її нормалі:
// товщина лінії не буває меншою за піксель, тому вона рівна й без сходинок під будь-яким кутом
export function inked(m) {
  const u = { uInk: { value: 0 }, uSheen: { value: 0 } }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp; varying vec3 vBn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBp=position; vBn=normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vBp; varying vec3 vBn; uniform float uInk,uSheen;
      float edgeLine(float t,float at,float w,float fw){ float W=max(w,fw*.8), q=(t-at)/W; return exp(-q*q)*w/W; }
      float lobe(vec2 a,vec2 d){ return pow(max(dot(a,d),0.),5.); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(mix(.030,.0045,smoothstep(.25,.95,length(normalize(vBn).xy)))),uInk);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,uInk);')
      .replace('#include <emissivemap_fragment>', `
      if(uInk>0.){
        vec3 n=normalize(vBn); float t=acos(clamp(n.z,-1.,1.)), fw=fwidth(t); vec2 a=n.xy/max(length(n.xy),1e-4);
        float y=vBp.y+.5, L=lobe(a,vec2(-.908,.418)), R=lobe(a,vec2(.908,-.418)), U=lobe(a,vec2(0.,1.)), D=lobe(a,vec2(0.,-1.));
        float run=exp(-pow((y-.62-uSheen*.9)/.34,2.)); // світло повільно йде вздовж ребра
        float front=L*(.34+.95*run)+U*1.15+D*(.42+.5*smoothstep(-.32,-.14,vBp.x))+R*(.07+.13*run);
        float e=edgeLine(t,.74,.13,fw)*front+edgeLine(t,.78,.42,fw)*front*.05+edgeLine(t,2.0,.16,fw)*(R*.10+U*.16);
        e*=smoothstep(.12,.45,dot(normalize(vNormal),normalize(vViewPosition))); // біля самого силуету блик гасне, край лишається чистим
        float d=dot(vBp.xy,normalize(vec2(-.42,1.)))-.03-uSheen*.55, face=smoothstep(.12,.0,t);
        float sheen=(.040*exp(-pow(d/.15,2.))+.010*exp(-pow(d/.42,2.)))*face;
        float side=smoothstep(1.3,1.57,t)*(1.-smoothstep(1.57,1.85,t))*R*(.011+.016*run);
        totalEmissiveRadiance+=uInk*vec3(.97,.985,1.)*(e+sheen+side);
      }`)
      // світло сцени на чорному лише ледь читається, форму тримають блики на ребрах
      .replace('#include <opaque_fragment>', `if(uInk>0.){ float sd=length(normalize(vBn).xy); outgoingLight=mix(outgoingLight,totalEmissiveRadiance+(outgoingLight-totalEmissiveRadiance)*mix(.8,.05,smoothstep(.1,.9,sd)),uInk); }
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'inked'; m.dithering = true
  return u
}
