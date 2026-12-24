// Коротка 3D-сцена для блоку «Як це працює»: мікрофон → хвиля → документ → виділена відповідь.
// Модуль і моделі завантажуються лише після натискання. Поза екраном і на паузі рендер зупинено.
import { gsap } from 'gsap'
import { createScene, S, HOT } from './scene.js'
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (t) => t * t * (3 - 2 * t), step = (a, b, v) => smooth(clamp((v - a) / (b - a)))
const N = 24, HP = 1.414, EDGE = Math.PI / 2 // аркуш ребром до глядача: це риска хвилі
export const LENGTH = 12.5

function forms() {
  let k = null, w = 1, h = 1
  const amp = (i, t) => { const c = (i - 11.5) / 11.5, v = Math.abs(Math.sin(i * 1.7 + t * 2.9) * 0.6 + Math.sin(i * 0.63 - t * 2.1) * 0.55); return (0.1 + v * 0.9 * (0.55 + S.level * 1.3)) * (0.2 + 0.8 * Math.exp(-c * c * 2.4)) }
  const sheet = (o) => ({ rx: 0, ry: 0, rz: 0, sz: 1, dim: 1, edge: 0.2, glow: 0, cap: 0, a: 1, ...o })
  const FORM = [
    (i, t) => { const bw = 4.2 * k.PXW, bh = amp(i, t) * h * 0.6; return sheet({ x: (0.5 - (i + 0.5) / N) * w * 0.94, y: 0, z: -0.9, ry: EDGE, sx: 0.06, sy: Math.max(bh, bw) / HP, sz: bw / (2 * k.half[0]), edge: 1, glow: 1, cap: 1, a: S.waveDim }) },
    (i, t) => {
      const q = 1 - i / (N - 1), big = Math.pow(q, 1.7), env = 0.16 + 0.3 * Math.abs(Math.sin(q * 9.5 + 0.7)) * (1 - big), s = h * lerp(env * 0.62, 0.78, big) / HP
      return sheet({ x: w * lerp(-0.46, 0.25, Math.pow(q, 1.12)), y: Math.sin(t * 1.1 + i * 0.3) * 0.02, z: 0, ry: 0.86, sx: s * lerp(0.05, 1, step(0.12, 0.62, q)), sy: s, sz: lerp(2.2, 0.8, q), dim: lerp(0.75, 1, q), edge: lerp(1, 0.55, q), glow: 0.8 * step(0.55, 0.12, q), cap: step(0.4, 0.1, q) })
    },
    // верх сторінки 8 із відповіддю займає весь кадр
    (i, t) => { if (i !== HOT) return sheet({ ...FORM[1](i, t), a: 0 }); const s = Math.min(w * 0.66, 1.62); return sheet({ x: 0, y: h * 0.4 - s * HP / 2 + Math.sin(t * 0.9) * 0.01, z: 0.35, ry: -0.13, sx: s, sy: s, edge: 0.4 }) },
  ]
  const KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz', 'dim', 'edge', 'glow', 'cap', 'a']
  const nrm = (o) => [Math.sin(o.ry), -Math.sin(o.rx) * Math.cos(o.ry), Math.cos(o.rx) * Math.cos(o.ry)]
  const depth = (o) => { const n = nrm(o); return n[0] * o.x + n[1] * o.y + n[2] * o.z }
  function sheets(list, t, { haloU, halo, uTime }) {
    uTime.value = t % 600; const F = Math.min(Math.floor(S.f), 1), fr = S.f - F
    list.forEach(({ o, u: q, mt }, i) => {
      const hot = i === HOT, a = FORM[F](i, t), b = fr > 0 ? FORM[F + 1](i, t) : a, e = F === 1 && hot ? smooth(clamp((fr - 0.3) / 0.7)) : smooth(fr), v = {}; for (const n of KEYS) v[n] = lerp(a[n], b[n], e)
      if (F === 0) { v.glow = lerp(a.glow, b.glow, step(0, 0.5, fr)); v.cap = lerp(a.cap, b.cap, step(0, 0.35, fr)); v.sx = lerp(a.sx, b.sx, step(0.35, 1, fr)); v.ry = lerp(a.ry, b.ry, step(0, 0.75, fr)) }
      if (F === 1 && !hot) v.a = 1 - step(0, 0.38, fr) // сусіди тануть раніше, ніж сторінка 8 рушає, тому вона не проходить крізь них
      const vis = v.a > 0.004; o.visible = vis; if (hot) halo.visible = vis && S.lit > 0.002; if (!vis) return
      o.position.set(v.x, v.y, v.z); o.rotation.set(v.rx, v.ry, v.rz); o.scale.set(v.sx, v.sy, v.sz)
      // спільна нормаль і сталий порядок глибини: аркуші не перетинаються
      if (F === 0) { const n = nrm(v), fix = lerp(depth(a), depth(b), e) - depth(v); o.position.x += n[0] * fix; o.position.y += n[1] * fix; o.position.z += n[2] * fix } else if (hot) o.position.z += Math.sin(e * Math.PI) * 0.5
      q.uFade.value = clamp(v.a); o.castShadow = v.cap < 0.5 && v.a > 0.6; // напівпрозорі сусіди малюються від дальнього до ближнього й не вирізають сторінку 8
      o.renderOrder = F === 1 ? 2 + N - i : 0; mt.depthWrite = F === 0 || hot
      q.uDim.value = v.dim; mt.envMapIntensity = v.dim * 0.12; q.uEdge.value = v.edge; q.uGlow.value = v.glow * 0.96; q.uBend.value = 0
      q.uCap.value.set(k.half[0] * v.sz, k.half[1] * v.sy, v.cap)
      if (hot) { q.uLit.value = haloU.uLit.value = S.lit; q.uHl.value = S.hl }
    })
  }
  const measure = (c) => { k = c; w = c.W * c.PXW; h = c.H * c.PXW }
  const place = () => { S.mic.s = h * 0.86 / 3.02 * 11 / 12; S.mic.x = 0; S.mic.y = S.fly * h }
  return { measure, sheets, place }
}

export async function createStory(stage, { step: mark, bar, state, lost }) {
  Object.assign(S, { f: 0, wave: 1, waveDim: 0, lit: 0, hl: 0, wall: 0.9, wx: 0, wy: 0, level: 0.2, mx: 0, my: 0, fly: 0 }); Object.assign(S.mic, { on: 1, ry: -0.4, ex: 0 }); S.logo.on = 0
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); stage.querySelector('img').after(canvas) // під кнопками керування
  const f = forms(); let world
  try { world = await createScene(canvas, null, { ...f, width: () => stage.clientWidth, height: () => stage.clientHeight }) } catch (e) { canvas.remove(); throw e }
  const T = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } })
  T.fromTo(S.mic, { ry: -0.4 }, { ry: 0.55, duration: 4.8 }, 0).fromTo(S, { waveDim: 0 }, { waveDim: 0.85, duration: 0.9 }, 0.3)
    .fromTo(S, { level: 0.2 }, { level: 0.8, duration: 0.7, repeat: 5, yoyo: true }, 0.3)
    .fromTo(S, { fly: 0 }, { fly: -1.25, duration: 1.2, ease: 'power2.in' }, 4).set(S.mic, { on: 0 }, 5.25).to(S, { waveDim: 1, duration: 0.8 }, 4.2)
    .fromTo(S, { f: 0 }, { f: 1, duration: 2, ease: 'power1.inOut' }, 4.7).to(S, { f: 2, duration: 1.7, ease: 'power1.inOut' }, 7.1)
    .fromTo(S, { lit: 0 }, { lit: 1, duration: 1.4 }, 8.7).fromTo(S, { hl: 0 }, { hl: 1, duration: 1 }, 9.9).set({}, {}, LENGTH)
  let on = false, dead = false, last = 0, pos = 0
  const draw = (dt) => { T.time(pos); mark(pos < 4.4 ? 0 : pos < 8 ? 1 : 2); bar.style.transform = `scaleX(${pos / LENGTH})`; f.place(); world.render(pos + 1, dt) }
  const frame = () => {
    if (!on || dead) return
    const now = document.timeline.currentTime, ms = Math.max(0, now - last); last = now; pos = Math.min(LENGTH, pos + Math.min(ms, 100) / 1000)
    world.adapt(ms); draw(ms / 1000); if (pos >= LENGTH) pause(); else requestAnimationFrame(frame)
  }
  const play = () => { if (on || dead) return; if (pos >= LENGTH) pos = 0; on = true; last = document.timeline.currentTime; state(true); requestAnimationFrame(frame) }
  const pause = () => { on = false; state(false) }
  const ro = new ResizeObserver(() => { if (dead) return; world.resize(); draw(0) }); ro.observe(stage)
  const dispose = () => { if (dead) return; dead = true; on = false; ro.disconnect(); T.kill(); canvas.removeEventListener('webglcontextlost', gone); world.dispose(); canvas.remove() }
  const gone = (e) => { e.preventDefault(); lost() }; canvas.addEventListener('webglcontextlost', gone)
  draw(0)
  return { play, pause, dispose, toggle: () => on ? pause() : play(), restart: () => { pause(); pos = 0; play() }, seek: (t) => { pause(); pos = t; draw(0.1) }, get pos() { return pos }, get on() { return on } }
}
