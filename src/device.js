// Вікно програми як предмет: скляний екран зі звуковою хвилею, плата, лоток зі сторінками.
// Усе, що намальовано на склі, рахує шейдер від відстані до краю, тому лінії рівні під будь-яким кутом
import * as THREE from 'three'
import { brushed } from './metal.js'

export const BARS = 19
// подвійний ромб: дві фрази поспіль. Частка висоти для кожної риски
const SHAPE = Array.from({ length: BARS }, (_, i) => { const q = Math.abs(Math.abs(i - 9) - 4.6) / 4.6; return (0.09 + 0.91 * Math.max(0, 1 - q) ** 1.35) * (i % 2 ? 0.93 : 1) })
const lerp = (a, b, t) => a + (b - a) * t

const GLASS = `
  varying vec3 vP; varying vec3 vV; uniform float uB[${BARS}]; uniform float uSheen,uOn;
  float cap(vec2 p, vec2 a, vec2 b, float r){ vec2 q=p-a, d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
  float ink(float d, float w){ return 1.-smoothstep(-w*1.15,w*1.15,d); }
  float bars(vec2 p, float w){ float s=.1, k=clamp(floor(p.x/s+9.5),0.,${BARS - 1}.), h=0.; for(int i=0;i<${BARS};i++) if(float(i)==k) h=uB[i];
    float x=p.x-(k-9.)*s; return ink(cap(vec2(x,p.y),vec2(0.,-h),vec2(0.,h),.0265),w); }`
const GLASS_DRAW = `
  vec2 p=vP.xy; vec2 dx=dFdx(p), dy=dFdy(p); float w=max(sqrt(max(dot(dx,dx),dot(dy,dy))),1e-4), front=smoothstep(.6,.95,normalize(vNo).z);
  vec3 v=normalize(vV); vec2 par=v.xy/max(v.z,.25);                          // напрям погляду в осях екрана
  float top=smoothstep(.700-w,.700+w,p.y), line=exp(-pow((p.y-.700)/max(.0045,w*.8),2.))*min(1.,.0045/(w*.8)+.25);
  float c=.010+top*.020+line*.13;
  for(int i=0;i<4;i++){ float x=-.86+float(i)*.082; c=max(c,.92*ink(cap(p,vec2(x-.026,.845),vec2(x+.026,.955),.0125),w)); }
  c=max(c,.80*ink(cap(p,vec2(.505,.90),vec2(.585,.90),.0065),w));
  vec2 b=abs(p-vec2(.715,.90))-.036; c=max(c,.80*ink(abs(length(max(b,0.))+min(max(b.x,b.y),0.))-.0065,w));
  c=max(c,.80*max(ink(cap(p,vec2(.845,.864),vec2(.917,.936),.0065),w),ink(cap(p,vec2(.845,.936),vec2(.917,.864),.0065),w)));
  vec2 q=p-vec2(0.,-.16);
  float body=bars(q,w), deep=bars(q-par*.055,w+.02);                         // друге, слабше зображення лежить глибше за скло
  c+=deep*.055*(1.-body); c=mix(c,mix(.50,.90,smoothstep(-.62,.62,q.y+q.x*.12)),body);
  float glow=exp(-dot(q*vec2(.8,1.5),q*vec2(.8,1.5))*2.2)*.022; c+=glow;
  // відблиск вікна студії: широка смуга з м'яким краєм, повільно їде за курсором
  float d=dot(p,normalize(vec2(1.,-.62)))+uSheen; float sh=smoothstep(.10,.02,d)*smoothstep(-1.5,-.1,d);
  float sheen=sh*.050*smoothstep(-1.1,1.1,p.y)+.018*smoothstep(-.4,1.2,p.y)*smoothstep(1.6,-.2,d);
  totalEmissiveRadiance=vec3(pow(max(c,0.),1.9)*uOn+sheen*sheen*4.+sheen*.18)*front; float gk=mix(.05,.26,smoothstep(.11,.01,d)*smoothstep(-1.7,-.2,d));`

export function createDevice(root, tex, aniso) {
  const at = (n) => root.getObjectByName(n), P = { screen: at('g_screen'), board: at('g_board'), pages: at('g_pages'), tray: at('g_tray') }, base = {}
  for (const k in P) base[k] = P[k].position.clone()
  tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = aniso; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.needsUpdate = true
  const uB = { value: new Float32Array(BARS) }, uSheen = { value: 0 }, uOn = { value: 1 }, uTex = { value: tex }, uPulse = { value: 0 }, mats = {}
  root.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !/^(pins|smd|ics|screws|cross|chip_|pcb_top|page_top|slot_rim)/.test(o.name); mats[o.material.name] ??= o.material; o.material = mats[o.material.name] } })
  // [шорсткість, металевість, колір, сила відбиттів]
  const Q = { rim: [0.50, 1, 0xb4b4b7, 1], shell: [0.47, 1, 0x58585b, 1], inner: [0.6, 0.6, 0x141414, 0.5], screen: [0.13, 0, 0x020202, 0.16], pcb: [0.5, 0.3, 0x101011, 0.6], pcb_edge: [0.5, 1, 0x6c6c6f, 0.9], chip: [0.5, 0.1, 0x131314, 0.6], lid: [0.42, 1, 0xb8b8bb, 1], pin: [0.55, 0.9, 0x8e8e91, 1], paper: [0.85, 0, 0xc9c9cb, 0.25], paper_top: [0.85, 0, 0xb9b9bb, 0.25] }
  for (const n in Q) { const m = mats[n], q = Q[n]; if (!m) continue; m.roughness = q[0]; m.metalness = q[1]; m.color.set(q[2]); m.envMapIntensity = q[3]; m.dithering = true }
  mats.paper.emissive.set(0xffffff); mats.paper.emissiveIntensity = 0.12 // торці сторінок читаються крізь проріз
  brushed(aniso)(mats.shell, 0.09); brushed(aniso)(mats.lid, 0.07, true)
  const hook = (m, key, u, head, vert, frag, end = '') => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u)
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec3 vV;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvP=position; vNo=normal; vV=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vNo; ${head}`).replace('#include <color_fragment>', `#include <color_fragment>\n${vert}`).replace('#include <emissivemap_fragment>', frag).replace('#include <opaque_fragment>', `${end}\n#include <opaque_fragment>`)
    }
    m.customProgramCacheKey = () => key
  }
  hook(mats.screen, 'dev-screen', { uB, uSheen, uOn }, GLASS, '', GLASS_DRAW,
    'outgoingLight=totalEmissiveRadiance+(outgoingLight-totalEmissiveRadiance)*gk;') // студія відбивається у склі лише під смугою відблиску, решта лишається чорною
  // плата: доріжки й затінення з карти, від процесора розходиться слабкий імпульс
  hook(mats.pcb, 'dev-pcb', { uTex, uPulse }, 'varying vec3 vP; uniform sampler2D uTex; uniform float uPulse;',
    `vec4 mp=texture2D(uTex,vP.xy/2.14+.5); float ao=mix(.25,1.,mp.b*mp.b); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42),mp.r)*ao;`,
    `float rr=length(vP.xy); float wv=exp(-pow((rr-uPulse*1.9)/.16,2.))*smoothstep(1.5,.5,rr); totalEmissiveRadiance+=vec3(mp.r*ao*(.035+.34*wv));`)
  mats.pcb.metalness = 0.55
  hook(mats.paper_top, 'dev-page', { uTex }, 'varying vec3 vP; uniform sampler2D uTex;',
    `float ik=texture2D(uTex,vP.xy/1.98+.5).g; diffuseColor.rgb*=mix(1.,.012,smoothstep(0.,1.,ik)*.35+ik*.65);`, 'totalEmissiveRadiance+=vec3(0.);')
  const h = new Float32Array(BARS).fill(0.05); let first = true
  // src: характер звуку (0 розмова, 1 лекція, 2 двоє по черзі, 3 замкнений цикл для відео за фазою ph), level: гучність
  const wave = (t, dt, src, level, ph) => {
    const k = first || src === 3 ? 1 : Math.min(1, dt * 9); first = false
    for (let i = 0; i < BARS; i++) {
      const p = ph * Math.PI * 2, a = src === 3 ? Math.sin(i * 1.7 + p * 3) * 0.5 + Math.sin(i * 0.63 - p * 2) * 0.5 : Math.sin(i * 1.7 + t * 3.1) * 0.5 + Math.sin(i * 0.63 - t * 2.3) * 0.5
      const v = src === 2 ? (0.58 + 0.42 * Math.tanh(Math.sin(t * 0.95) * 3) * (i < 9 ? 1 : -1)) * (0.82 + 0.18 * a) : src === 1 ? 0.66 + 0.2 * a : 0.80 + 0.20 * a
      const form = src === 2 ? 0.10 + 0.82 * Math.exp(-(((i - (i < 9 ? 4 : 14)) / 2.7) ** 2)) * (i % 2 ? 0.86 : 1) : src === 1 ? 0.16 + 0.62 * Math.exp(-(((i - 9) / 5.2) ** 2)) : SHAPE[i]
      h[i] += (Math.max(0.012, form * 0.66 * v * (0.66 + 0.34 * level)) - h[i]) * k; uB.value[i] = h[i]
    }
  }
  return { root, P, uOn, update(t, dt, s, mx) {
    const e = s.ex; P.screen.position.z = base.screen.z + e * 1.72; P.board.position.z = base.board.z + e * 0.42; P.pages.position.z = base.pages.z - e * 0.86; P.tray.position.z = base.tray.z - e * 0.90
    uSheen.value = mx * 0.35 + Math.sin(t * 0.35) * 0.12 + s.ry * 0.25; uPulse.value = (t * 0.42) % 1.6; wave(t, dt, s.src, s.lv, s.ph)
  } }
}
