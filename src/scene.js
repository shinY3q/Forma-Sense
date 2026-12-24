import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import { maskCanvas, layout, PW, PH } from './pages.js'
import { PAGES } from './doc.js'
import { inked } from './metal.js'
import { createDevice } from './device.js'
import { createEye } from './eye.js'
import { LIGHT } from './light.js'

export const HOT = 7 // сторінка 8
// Стан сцени. Ним керує GSAP, а рендер лише читає.
export const S = {
  f: 0, wave: 0, waveDim: 1, clear: 0, lit: 0, hl: 0, hotOn: 1,
  dev: { on: 0, x: 1.95, y: -6, rx: -0.24, ry: 0.42, rz: 0, s: 1.2, ex: 0, src: 0, lv: 1 },
  eye: { on: 0, b: 0, open: 1, y: 0, s: 1, lx: 0, ly: 0, ry: 0 },
  logo: { on: 0, mode: 0, p: 0, y: 0, s: 1, ry: 0 },
  level: 0, mx: 0, my: 0, wall: 0,
}
const BASE = import.meta.env.BASE_URL
// тінь без шуму: рушій бере 5 випадкових проб на піксель, і м'який край рябить. Тут 16 сталих проб із плавною вагою
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/float phi = interleavedGradientNoise[^;]*;[\s\S]*?\) \* 0\.2;/, `shadow=0.; for(int i=0;i<16;i++) shadow+=texture(shadowMap,vec3(shadowCoord.xy+vogelDiskSample(i,16,.6)*radius,shadowCoord.z)); shadow*=.0625;`)
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)

export async function createScene(canvas, anchors, mob = null) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1.6, 0.1, 60); cam.position.z = 12
  const draco = new DRACOLoader().setDecoderPath(BASE + 'models/'), gltf = new GLTFLoader().setDRACOLoader(draco)
  const [device, eyeM, page, logo, hdr, devTex] = await Promise.all([
    gltf.loadAsync(BASE + 'models/device.glb'), gltf.loadAsync(BASE + 'models/eye.glb'), gltf.loadAsync(BASE + 'models/page.glb'),
    gltf.loadAsync(BASE + 'models/logo.glb?v=2'), new HDRLoader().loadAsync(BASE + 'tex/studio.hdr'), new THREE.TextureLoader().loadAsync(BASE + 'tex/device.webp')])
  draco.dispose()
  const pm = new THREE.PMREMGenerator(renderer); hdr.mapping = THREE.EquirectangularReflectionMapping
  scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose(); pm.dispose()
  scene.environmentIntensity = 0.9
  // головне світло: прожектор ліворуч згори, як на шовку. Від нього всі тіні
  const key = new THREE.SpotLight(0xffffff, 420, 0, 0.52, 1, 2); key.position.set(-5, 6.5, 9); key.target.position.set(1.2, -0.1, -0.5)
  key.castShadow = true; key.shadow.mapSize.setScalar(mob ? 1024 : 2048); key.shadow.camera.near = 4; key.shadow.camera.far = 22; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.024; key.shadow.radius = 10
  scene.add(key, key.target)
  // стіна зі світловою плямою: приймає тіні й тримає об'єкти в просторі
  const wallM = new THREE.MeshStandardMaterial({ color: 0x4c4c4c, roughness: 0.95, metalness: 0, transparent: true, envMapIntensity: 0, depthWrite: false, dithering: true })
  const wallU = { uC: { value: new THREE.Vector2(0.5, 0.5) }, uA: { value: 0 }, uR: { value: mob ? 2.5 : 4.6 } }
  wallM.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, wallU)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xy;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform vec2 uC; uniform float uA,uR;')
      .replace('#include <map_fragment>', 'float rd=length((vW-uC)*vec2(.8,1.)); diffuseColor.a*=uA*pow(smoothstep(uR,0.,rd),1.5);')
  }
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), wallM); wall.position.z = -3.4; wall.receiveShadow = true; wall.renderOrder = -2; scene.add(wall)
  // невидима похила площина у фіналі: тінь логотипа лягає на шовк
  const silkSh = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.ShadowMaterial({ opacity: 0.75, transparent: true, depthWrite: false })); silkSh.position.set(0, -0.75, -0.35); silkSh.rotation.x = -0.85; silkSh.receiveShadow = true; silkSh.renderOrder = -1; scene.add(silkSh)

  // --- вікно програми
  const devG = new THREE.Group(), dev = createDevice(device.scene, devTex, renderer.capabilities.getMaxAnisotropy()), P = dev.P; devG.add(device.scene); scene.add(devG)

  // --- око
  const eyeG = new THREE.Group(), eye = createEye(eyeM.scene, renderer.capabilities.getMaxAnisotropy()); eyeG.add(eyeM.scene); scene.add(eyeG)

  // --- логотип
  const L = logo.scene, bars = [0, 1, 2, 3].map((k) => L.getObjectByName('bar' + k)); scene.add(L)
  const barX = [-0.6, -0.2, 0.2, 0.6]; bars.forEach((b, k) => { b.geometry.translate(-barX[k], 0, 0); b.castShadow = b.receiveShadow = true; b.material.roughness = 0.38 }) // кожна риска обертається навколо власної осі
  const ink = inked(bars[0].material); bars.forEach((b) => { b.material = bars[0].material })

  // --- 24 аркуші
  const rects = (hot) => { const R = hot ? layout(HOT + 1).hl[14] : []; return [0, 1, 2, 3].map((i) => R[i] ? new THREE.Vector4(R[i][0] / PW, R[i][1] / PH, R[i][2] / PW, R[i][3] / PH) : new THREE.Vector4(0, 0, 0, 0)) }
  // одноканальна текстура: у 4 рази легша, тому роздільність можна взяти вищу
  const maskTexture = (p, w) => {
    const cv = maskCanvas(p, w), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, a = new Uint8Array(cv.width * cv.height); for (let k = 0; k < a.length; k++) a[k] = d[k * 4]
    const t = new THREE.DataTexture(a, cv.width, cv.height, THREE.RedFormat); t.unpackAlignment = 1; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t
  }
  const geo = page.scene.getObjectByName('page').geometry, half = (geo.computeBoundingBox(), [geo.boundingBox.max.z, geo.boundingBox.max.y]), sheets = [], aniso = renderer.capabilities.getMaxAnisotropy()
  const uTime = { value: 0 }
  for (let i = 0; i < PAGES; i++) {
    const hot = i === HOT, tex = maskTexture(i + 1, mob ? (hot ? 1536 : 640) : hot ? 2048 : 1280)
    tex.anisotropy = aniso
    const u = { uTex: { value: tex }, uLit: { value: 0 }, uHl: { value: 0 }, uDim: { value: 1 }, uEdge: { value: 0 }, uBend: { value: 0 }, uBs: { value: new THREE.Vector2(0, 1) }, uGlow: { value: 0 }, uCap: { value: new THREE.Vector3() }, uFade: { value: 1 }, uTime, uR: { value: rects(hot) } }
    const mt = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0, envMapIntensity: 0.12, transparent: true })
    mt.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBend; uniform vec2 uBs; varying vec2 vPg; varying vec3 vPn; varying vec2 vLp;')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvPn=normal; vPg=uv; vLp=position.zy; objectNormal=normalize(objectNormal-vec3(2.*uBend*(uBs.x+position.x*uBs.y)*uBs.y*sign(normal.z)*abs(normal.z),0.,0.));')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat bx=uBs.x+position.x*uBs.y; transformed.z+=uBend*(bx*bx-.08);')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uTex; uniform float uLit,uHl,uDim,uEdge,uGlow; uniform vec4 uR[4]; uniform vec3 uCap; uniform float uFade,uTime; varying vec2 vPg; varying vec3 vPn; varying vec2 vLp;
        const vec2 HALF=vec2(${half[0].toFixed(5)},${half[1].toFixed(5)});
        ${LIGHT}`)
        .replace('#include <emissivemap_fragment>', `
        vec3 pg=texture2D(uTex,vPg).rgb; float fr=step(.5,vPn.z), ed=1.-smoothstep(.3,.8,abs(vPn.z));
        float run=uHl*(uR[0].z+uR[1].z+uR[2].z+uR[3].z), h=0.;
        for(int i=0;i<4;i++){ vec2 q=vPg-uR[i].xy; float w=min(uR[i].z,run), e=.005; h+=smoothstep(-e,e,q.x)*(1.-smoothstep(w-e,w+e,q.x))*smoothstep(-e*.5,e*.5,q.y)*(1.-smoothstep(uR[i].w*1.022-e*.5,uR[i].w*1.022+e*.5,q.y)); run-=uR[i].z; if(run<=0.) break; }
        h=min(h,1.);
        float sh=dot(vPg-.5,vec2(-.35,-.94)), l=0., lb=(uLit*1.46-vPg.y)/.74;
        if(uLit>0.) l=lightFill(vPg.x,lb,uTime)*smoothstep(0.,.05,uLit);
        vec2 lc=(vPg-vec2(.36,.30))/vec2(.75,.5); float core=exp(-dot(lc,lc));
        // літери перемикаються швидше за тло, тому текст читається і всередині переходу
        float c=mix(mix(.105+sh*.05+h*.18, .775+core*.10-h*.20, l), mix(.905,.06,smoothstep(.40,.60,l)), pow(pg.r,mix(1.,.62,l)));
        // контур рахується від форми картки, тому лишається рівним на будь-якій відстані
        vec2 bq=abs(vPg-.5)*vec2(1.,1.414)-vec2(.465,.672); float sd=length(max(bq,0.))+min(max(bq.x,bq.y),0.)-.035, fw=fwidth(sd);
        float ln=smoothstep(-.005-fw*2.2,-.002,sd), gl=exp(min(sd,0.)*26.)*(1.-l), rim=mix(.23,.66,uEdge);
        c+=gl*mix(.02,.09,uEdge); c=mix(c, max(c,mix(rim,.8,l)), ln*.8);
        float side=mix(rim*.75,.72,l); c=mix(mix(.06,.4,l), c, fr); c=mix(c, side, ed);
        vec3 lin=vec3(pow(c,2.2))*uDim*uDim;
        diffuseColor.a*=uFade;
        // риски хвилі: округлі торці зі згладженим краєм
        if(uCap.z>0.){ vec2 he=uCap.xy; float r=min(he.x,he.y)*uCap.z; vec2 cq=abs(vLp)*he/HALF-he+r; float cd=length(max(cq,0.))+min(max(cq.x,cq.y),0.)-r;
          float cw=max(length(vec2(dFdx(cd),dFdy(cd))),1e-5); diffuseColor.a*=1.-smoothstep(-cw*1.5,cw*.25,cd); if(diffuseColor.a<.01) discard; }
        diffuseColor.rgb=lin*(1.-uGlow); totalEmissiveRadiance=mix(lin*mix(.42,.3,l), vec3(uGlow*uGlow), step(.01,uGlow));`)
    }
    const g = geo.clone(); const o = new THREE.Mesh(g, mt); o.castShadow = o.receiveShadow = true; scene.add(o); sheets.push({ o, u, mt })
  }

  // ореол навколо сторінки 8: світло виходить за край і теж розсипається
  const haloU = { uLit: { value: 0 }, uTime }, halo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.0), new THREE.ShaderMaterial({ uniforms: haloU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float uLit,uTime; ${LIGHT}
      void main(){ vec2 q=abs(v)-vec2(.465,.672); float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-.035, y=.707-v.y;
        float on=uLit*uLit*(3.-2.*uLit)*mix(1.,.35,smoothstep(.3,1.4,y)), o=max(sd,0.), end=1.-smoothstep(0.,.72,o); // розгоряється з нуля разом із заливкою
        float glow=(.06*exp(-o*5.)+.05*exp(-o*1.8))*end;
        gl_FragColor=vec4(vec3(1.),max(0.,glow*on*(1.+(lh(gl_FragCoord.xy)-.5)*.12))); }` }))
  halo.position.z = -0.02; halo.renderOrder = 1; halo.visible = false; sheets[HOT].o.add(halo)

  let W = 1, H = 1, PXW = 1, SH = 0, dpr = devicePixelRatio, tier = 0, ratio = 1 // PXW: світових одиниць на піксель у площині z=0; SH: зсув композиції на широких екранах
  const RIGHT = [0, 0, 0, 1, 1, 1, 1, 1, 0]
  const px = (x, y) => [(x - W / 2) * PXW, (H / 2 - y) * PXW]
  const A = { wave: null, view: null, eye: null }
  function resize() {
    W = mob ? mob.width() : innerWidth; H = mob ? mob.height() : innerHeight; dpr = devicePixelRatio
    // рівно 2 (або 1.5, або 1) точки рендеру на точку екрана: дробове стиснення дає рябь на тонких лініях
    const S0 = W * H * dpr * dpr, k = dpr >= 2 ? [1.5, 1.25, 1] : [2, 1.5, 1], fit = k.findIndex((q) => S0 * q * q < 9.5e6); ratio = mob ? Math.min(dpr, 2) : dpr * k[fit < 0 ? 2 : Math.min(2, fit + tier)]; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false)
    const cs = getComputedStyle(document.documentElement), rem = parseFloat(cs.fontSize), m = mob ? 0 : document.querySelector('.nav').offsetLeft
    PXW = 5.984 / 945 * 16 / rem; cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(H * PXW / 24)); cam.aspect = W / H; cam.updateProjectionMatrix()
    SH = Math.max(0, W / 2 - m - 41.25 * rem) * PXW * 0.7
    if (mob) mob.measure({ px, PXW, half, W, H }); else { A.wave = anchors.wave(); A.view = anchors.view(); A.eye = anchors.eye() }
  }
  const amp = (i, t) => {
    const c = (i - 11.5) / 11.5
    const v = Math.abs(Math.sin(i * 1.7 + t * 2.9) * 0.6 + Math.sin(i * 0.63 - t * 2.1) * 0.55)
    return (0.10 + v * 0.9 * 0.6) * (0.25 + 0.75 * Math.exp(-c * c * 2.2))
  }
  // Побудови: кожна повертає [x,y,z, rx,ry,rz, sx,sy, dim, edge]
  const aim = (x, z) => Math.PI / 2 - Math.atan2(x, 12 - z)
  const FORM = [
    (i, t) => { const a = A.wave, [x0] = px(a.x, 0), [x1, y] = px(a.x + a.w, a.y + a.h / 2), x = lerp(x0, x1, i / 23); return [x, y, 0, 0, aim(x, 0), 0, 0.02, 0.05 + amp(i, t) * 0.32, 1, 1] },
    (i, t) => { const x = (i - 11.5) * 0.41, z = -1.6; return [x, 0.05, z, 0, aim(x, z), 0, 0.1, 0.12 + amp(i, t) * 1.9, 1, 1] },
    (i, t) => { const c = i - 11.5; return [c * 0.37, 0.15 + Math.sin(t * 1.2 + i * 0.35) * 0.06, -Math.abs(c) * 0.12, 0, -0.8, 0, 1.45, 1.45, 0.95, 0.25] },
    (i, t) => { const k = 11.5 - i, y = Math.sin(t * 0.9) * 0.05; return [2.05 + k * 0.004, 0.05 + k * 0.052 + y, k * 0.03, -1.02, 0, 0.42, 2.15, 2.15, 1, 0.12] },
    (i, t) => { const c = i % 6, r = (i / 6) | 0; return [0.12 + c * 0.72, 1.62 - r * 1.05 + Math.sin(t + c * 0.6 + r) * 0.03, -0.92 + c * 0.2215, 0, -0.3, 0, 0.67, 0.67, 1, 0.2] },
    (i, t) => { const c = i - 9; return [2.05 + c * 0.245, -0.75 + amp(i, t) * 1.75, -c * 0.30 - 0.6, 0, -0.98, 0, 1.5, 1.5, 1, 0.95] },
    (i, t) => { const c = i - 9, h = i === HOT; return [2.05 + c * 0.245 + (h ? 0.45 : 0), h ? 0.98 : -1.02, -c * 0.30 - 0.6 + (h ? 0.7 : 0), 0, h ? -0.35 : -0.98, 0, h ? 1.36 : 1.25, h ? 1.36 : 1.25, h ? 1 : 0.42, h ? 0.5 : 0.16] },
    (i, t) => { const c = i - 9, h = i === HOT; return h ? [2.0, 0.12 + Math.sin(t * 0.9) * 0.025, 1.6, 0, -0.2 + S.mx * 0.1, 0.0, 2.36, 2.36, 1, 0.3] : [2.6 + c * 0.42, -0.6, -4.5 - c * 0.3, 0, -0.78, 0, 1.55, 1.55, 0.46, 0.18] },
    (i) => { const a = A.view, [x, y] = px(a.x + a.w / 2, a.y + a.h / 2), h = i === HOT, s = (a.w * PXW); return h ? [x, y, 0, 0, 0, 0, s, a.h * PXW / 1.414, 1, 0] : [3 + (i - 11.5) * 0.9, -7.5, -5, 0.5, -0.8, 0.3, 1.55, 1.55, 0.05, 0] },
  ]
  const MID = [0, 0, 0, 2.05, 1.92, 2.66], axis = new THREE.Vector3()
  let hidden = false, wasFin = false
  function render(t, dt) {
    const pagesOn = S.wave > 0.002 && S.f < 8.001 && !(S.f > 7.999 && !S.hotOn), any = pagesOn || S.dev.on || S.eye.on || S.logo.on
    if (!any) { if (!hidden) { renderer.clear(); hidden = true } return }
    hidden = false
    // аркуші
    const F0 = Math.min(Math.floor(S.f), FORM.length - 2), fr = S.f - F0
    if (mob) mob.sheets(sheets, t, { haloU, halo, uTime })
    else sheets.forEach(({ o, u, mt }, i) => {
      o.visible = pagesOn && !(i === HOT && !S.hotOn && S.f > 7.9); if (!o.visible) return
      const st = 0.55, ord = F0 === 1 ? Math.abs(i - 11.5) / 11.5 : F0 >= 5 ? Math.abs(i - HOT) / 16 : i / 23
      const k = F0 === 7 && i === HOT ? fr : F0 === 5 ? ease(clamp(fr / 0.6)) : F0 === 6 ? ease(clamp(fr * 1.5 - 0.12 * ord)) : ease(clamp(fr * (1 + st) - st * ord)), a = FORM[F0](i, t), b = k > 0 || (F0 >= 2 && F0 <= 4) ? FORM[F0 + 1](i, t) : a
      // сторінка 8 спершу повністю виходить з ряду і лише тоді повертається, тому не перетинає сусідів
      let ky = k, kr = k, kw = k, kt = k
      // риски хвилі спершу повертаються вузькими, потім розгортаються в сторінки
      if (F0 === 1) { const raw = clamp(fr * (1 + st) - st * ord); kt = ease(clamp(raw / 0.52)); kw = ease(clamp((raw - 0.44) / 0.56)) }
      if (F0 === 5) { ky = i === HOT ? ease(clamp(fr / 0.68)) : k; kr = i === HOT ? ease(clamp((fr - 0.62) / 0.38)) : k }
      if (F0 === 6 && i === HOT) { kr = ease(clamp((fr - 0.22) / 0.78)); ky = ease(clamp((fr - 0.42) / 0.58)) }
      // у віялі, стосі, сітці й ряді всі аркуші повертаються разом: паралельні площини не можуть перетнутися
      const par = F0 >= 2 && F0 <= 4, kc = par ? ease(fr) : k; u.uBs.value.set(0, 1)
      const v = (n) => lerp(a[n], b[n], n === 1 ? ky : n > 2 && n < 8 && par ? kc : n === 4 && F0 === 1 ? kt : n === 6 && F0 === 1 ? kw : i === HOT ? kr : k), arc = Math.sin(k * Math.PI)
      o.position.set(v(0) + SH * lerp(RIGHT[F0], RIGHT[F0 + 1], k), v(1) + arc * (F0 === 3 ? 0.2 : 0), v(2) + arc * (F0 >= 2 && F0 < 5 ? 0.9 : 0))
      o.rotation.set(v(3) + (F0 > 1 ? S.my * 0.03 : 0), v(4) + (F0 > 1 ? S.mx * 0.05 : 0), v(5)); o.scale.set(v(6), v(7), F0 < 1 ? lerp(1.5, 6, k) : F0 === 1 ? lerp(6, 1, k) : 1)
      if (F0 === 7 && i === HOT) { o.rotation.x -= S.my * 0.03 * k; o.rotation.y -= S.mx * 0.05 * k } // у вікно сідає рівно, без нахилу за курсором
      if (F0 < 1) o.rotation.y = aim(o.position.x, o.position.z)
      if (par) {
        // глибина вздовж спільної нормалі тримає порядок сторінок, тому жодна не проходить крізь іншу
        const nrm = (x, y) => [Math.sin(y), -Math.sin(x) * Math.cos(y), Math.cos(x) * Math.cos(y)], P = o.position, N = nrm(o.rotation.x, o.rotation.y)
        const depth = (f, r) => { const q = nrm(f[3] + S.my * 0.03, f[4] + S.mx * 0.05); return q[0] * (f[0] + SH * RIGHT[r]) + q[1] * f[1] + q[2] * f[2] }
        const fix = lerp(depth(a, F0), depth(b, F0 + 1), kc) + Math.sin(kc * Math.PI) * (F0 === 2 ? 0.1 : 0.7) * N[2] - (N[0] * P.x + N[1] * P.y + N[2] * P.z)
          + (11.5 - i) * 0.045 * clamp(fr / 0.1) * clamp((1 - fr) / 0.1) // у русі між сусідами завжди є проміжок
        P.x += N[0] * fix; P.y += N[1] * fix; P.z += N[2] * fix
        // усі аркуші лежать на одній вигнутій поверхні: вигин спільний, тому краї не заходять один в одного
        axis.set(1, 0, 0).applyQuaternion(o.quaternion); const mid = lerp(MID[F0], MID[F0 + 1], kc) + SH * lerp(RIGHT[F0], RIGHT[F0 + 1], kc)
        u.uBs.value.set((P.x - mid) * axis.x + P.y * axis.y + P.z * axis.z, o.scale.x)
      }
      const wv = F0 < 1 ? S.wave : 1, wd = F0 <= 1 ? lerp(S.waveDim * (1 - S.clear * clamp((1.1 - o.position.x) / 0.8)), 1, F0 === 1 ? k : 0) : 1, lv = F0 <= 1 ? Math.max(0.62, wd) : 1, d = v(8) * lv
      // риски хвилі гаснуть прозорістю: колір тримається, тому вони не чорніють і не зникають ривком
      const fade = F0 <= 1 ? clamp(wd / 0.62) * wv : F0 === 7 ? (i === HOT ? S.hotOn : clamp(1 - fr / 0.38)) : 1
      u.uFade.value = fade * fade * (3 - 2 * fade); o.castShadow = S.f > 1.02
      u.uDim.value = d; mt.envMapIntensity = d * 0.12; u.uEdge.value = v(9) * lv; u.uGlow.value = (F0 < 1 ? 1 : F0 === 1 ? 1 - Math.min(1, k * 2.2) : 0) * lv * 0.96; u.uBend.value = F0 < 1 ? 0 : par ? Math.sin(kc * Math.PI) * 0.07 : Math.sin(kc * Math.PI) * 0.32 / o.scale.z
      u.uCap.value.set(half[0] * o.scale.z, half[1] * o.scale.y, F0 < 1 ? 1 : F0 === 1 ? 1 - Math.min(1, k * 2.2) : 0)
      if (F0 <= 1 || F0 === 7) o.visible = u.uFade.value > 0.002
      if (i === HOT) { u.uLit.value = haloU.uLit.value = S.lit; u.uHl.value = S.hl; halo.visible = S.lit > 0.002; o.renderOrder = halo.visible ? 2 : 0; uTime.value = t % 600 }
    })
    // вікно програми
    const m = S.dev; devG.visible = !!m.on
    if (m.on) {
      devG.position.set(m.x + SH, m.y + Math.sin(t * 0.8) * 0.03, 1); devG.scale.setScalar(m.s)
      devG.rotation.set(m.rx - S.my * 0.07, m.ry + S.mx * 0.2, m.rz)
      m.lv = 0.35 + S.level; dev.update(t, dt, m, S.mx)
    }
    // око стоїть у своєму місці сторінки; на телефоні місце задає генератор кадрів
    const ye = S.eye; eyeG.visible = !!ye.on; let ex = 0
    if (ye.on) {
      const a = A.eye, [x, y] = a ? px(a.x + a.w / 2, a.y + a.h / 2) : [0, 0], r = a ? Math.min(a.w, a.h) * PXW / 2.2 : 1; ex = x
      eyeG.position.set(x, y + ye.y + Math.sin(t * 0.7) * 0.02, 0.6); eyeG.scale.setScalar(r * ye.s * 11.4 / 12); eyeG.rotation.set(0.04 - S.my * 0.08, ye.ry + S.mx * 0.16, 0)
      eye.update(t, dt, ye, S.mx, S.my)
    }
    // логотип: режим 0 пролітає крізь кадр, режим 1 збирається у фіналі
    const g = S.logo; L.visible = !!g.on; ink.uInk.value = g.mode === 1 ? 1 : 0; ink.uSheen.value = S.mx * 0.22 + Math.sin(t * 0.45) * 0.16
    if (g.on) bars.forEach((b, k) => {
      if (g.mode === 0) {
        const q = clamp(g.p * 1.36 - k * 0.12), x = mob ? lerp(7.5, -7.5, q) : lerp(16, -16, q)
        L.scale.setScalar(1); L.position.set(0, 0, 0); L.rotation.set(0, 0, 0)
        b.position.set(x, 0, 2 + k * 0.4); b.scale.set(mob ? 6 : 14, 9, 3); b.rotation.y = lerp(0.9, -0.9, q)
      } else {
        const q = ease(clamp(g.p * 1.45 - k * 0.15)); L.scale.setScalar(g.s); L.position.set(0, g.y, 0)
        L.rotation.set(0.1 - S.my * 0.14, g.ry - 0.34 + S.mx * 0.45, 0)
        b.position.set(barX[k] , lerp(-4 - k, 0, q), 0); b.scale.set(1, 1, 1); b.rotation.y = lerp(2.4, Math.sin(t * 0.7 + k * 0.5) * 0.10, q)
      }
    })
    // світло трохи йде за курсором, тіні рухаються разом із ним
    const fin = !!g.on && g.mode === 1, wipe = g.on && g.mode === 0
    // перехід до фіналу відбувається, поки логотип ще за кадром: світло стає на місце одразу, а не доїжджає
    const q3 = fin === wasFin ? Math.min(1, dt * 3) : 1; wasFin = fin; key.position.x += ((fin ? 3.2 : -5) + S.mx * 1.6 - key.position.x) * q3; key.position.y += ((fin ? 9.5 : 6.5) + S.my * 1.2 - key.position.y) * q3; key.position.z += ((fin ? 5.5 : 9) - key.position.z) * q3
    key.target.position.set(fin || mob ? 0 : 1.2 + SH, fin ? 0.6 : -0.1, -0.5); key.intensity = fin ? 300 : wipe ? 160 : 420
    wall.visible = S.wall > 0.01; wallU.uA.value = S.wall; mob ? wallU.uC.value.set(S.wx ?? 0, S.wy ?? 0) : ye.on ? wallU.uC.value.set(ex * 1.28, 0.9) : wallU.uC.value.set((m.on ? m.x * 1.25 : 2.3) + SH, 0.25)
    silkSh.visible = !!fin; key.shadow.radius = fin ? 16 : 10; silkSh.material.opacity = 0.5 * clamp(g.p * 1.4 - 0.3)
    scene.environmentRotation.y = S.mx * 0.3 + Math.sin(t * 0.12) * 0.25
    renderer.render(scene, cam)
  }
  resize()
  // прогріти шейдери й текстури до першого скролу
  devG.visible = eyeG.visible = L.visible = true; sheets.forEach((s) => { s.o.visible = true; renderer.initTexture(s.u.uTex.value) }); renderer.compile(scene, cam); renderer.render(scene, cam); renderer.clear()
  const v3 = new THREE.Vector3()
  const project = (name, off = [0, 0, 0]) => { P[name].updateWorldMatrix(true, false); v3.set(...off).applyMatrix4(P[name].matrixWorld).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H] }
  // якщо відеокарта не встигає, роздільність 3D плавно знижується
  let slow = 0, seen = 0
  const adapt = (ms) => { if (document.hidden || hidden || ++seen < 90) return; slow = slow * 0.95 + (ms > 21 ? 1 : 0) * 0.05; if (slow > 0.6 && tier < 2) { tier++; slow = 0; seen = 0; resize() } }
  // сцена на телефоні закривається: пам'ять відеокарти звільняється повністю
  const dispose = () => {
    scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose() } })
    sheets.forEach((s) => s.u.uTex.value.dispose()); scene.environment?.dispose(); key.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss()
  }
  return { render, resize, project, adapt, dispose, sheets, get ratio() { return ratio }, info: renderer.info }
}
