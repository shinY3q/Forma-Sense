// 24 аркуші на вертикальному екрані. Кожна побудова прив'язана до свого місця у верстці.
// S.f: 0 хвиля у вікні, 1 хвиля за мікрофоном, 2 хвиля стає сторінками, 3 стос, 4 сітка аналізу, 5 хвиля мовлення, 6 сторінка 8, 7 посадка в демо
import { S, HOT } from './scene.js'
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (t) => t * t * (3 - 2 * t), step = (a, b, v) => smooth(clamp((v - a) / (b - a)))
const EDGE = Math.PI / 2 // аркуш ребром до глядача: це риска хвилі
const N = 24, HP = 1.414

export function mobileScene(slot, height) {
  let k = null; const A = {}
  // прямокутник у пікселях → центр і розміри у світі
  const world = (b) => { const [x, y] = k.px(b.x + b.w / 2, b.y + b.h / 2); return { x, y, w: b.w * k.PXW, h: b.h * k.PXW } }
  const measure = (ctx) => { k = ctx; for (const n of ['hero', 'mic', 'parts', 'ribbon', 'pile', 'list', 'talk', 'page', 'card', 'logo', 'wide']) A[n] = world(slot(n)) }
  const amp = (i, t, power) => {
    const c = (i - 11.5) / 11.5, v = Math.abs(Math.sin(i * 1.7 + t * 2.9) * 0.6 + Math.sin(i * 0.63 - t * 2.1) * 0.55)
    return (0.1 + v * 0.9 * (0.55 + power * 1.3)) * (0.2 + 0.8 * Math.exp(-c * c * 2.4))
  }
  // риска: ширина й висота у світових одиницях
  const bar = (x, y, z, w, h, o) => ({ x, y, z, rx: 0, ry: EDGE, rz: 0, sx: 0.06, sy: Math.max(h, w) / HP, sz: w / (2 * k.half[0]), dim: 1, edge: 1, glow: 1, cap: 1, a: 1, ...o })
  const sheet = (o) => ({ rx: 0, ry: 0, rz: 0, sz: 1, dim: 1, edge: 0.2, glow: 0, cap: 0, a: 1, ...o })
  const row = (b, i, pad = 0) => b.x + (0.5 - (i + 0.5) / N) * b.w * (1 - pad) // аркуш 0 праворуч: порядок глибини однаковий у всіх побудовах
  const U = () => k.PXW * parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 // 1 px концепту
  let u = 1
  const FORM = [
    (i, t) => { const b = A.hero; return bar(row(b, i), b.y - (S.hy || 0) * k.PXW, 0, 2.8 * u, amp(i, t, 0.3) * b.h, { a: S.wave }) },
    (i, t) => { const b = A.mic, w = A.wide; return bar(row(w, i), b.y, -0.9, 5 * u, amp(i, t, S.level) * b.h * 0.62, { a: S.waveDim }) },
    (i, t) => {
      const b = A.ribbon, p = i / (N - 1), q = 1 - p, big = Math.pow(q, 1.7)
      const env = 0.16 + 0.3 * Math.abs(Math.sin(q * 9.5 + 0.7)) * (1 - big), s = b.h * lerp(env * 0.62, 0.8, big) / HP
      return sheet({ x: b.x + b.w * lerp(-0.47, 0.25, Math.pow(q, 1.12)), y: b.y + Math.sin(t * 1.1 + i * 0.3) * 0.02, z: 0, ry: 0.86, sx: s * lerp(0.05, 1, step(0.12, 0.62, q)), sy: s, sz: lerp(2.2, 0.8, q), dim: lerp(0.75, 1, q), edge: lerp(1, 0.55, q), glow: 0.8 * step(0.55, 0.12, q), cap: step(0.4, 0.1, q) })
    },
    (i, t) => {
      const b = A.pile, s = Math.min(b.h * 0.84 / HP, b.w * 0.62), n = Math.min(i, 9)
      return sheet({ x: b.x + n * 0.004, y: b.y + Math.sin(t * 0.9) * 0.015 - n * 0.003, d: -i * 0.014, rx: -0.16, ry: -0.24 + S.mx * 0.08, rz: i === 0 ? 0 : (i % 2 ? 1 : -1) * (0.05 + 0.02 * n), sx: s, sy: s, dim: 1, edge: i === 0 ? 0.55 : 0.4 })
    },
    (i) => {
      const b = A.list, c = i % 6, r = (i / 6) | 0, s = Math.min(b.w / 6 * 0.84, b.h / 4 * 0.86 / HP)
      return sheet({ x: b.x + (c - 2.5) * s * 1.16, y: b.y + (1.5 - r) * s * HP * 1.1, d: -i * 0.004, sx: s, sy: s, edge: 0.3, a: S.grid })
    },
    (i, t) => { const b = A.talk; return bar(row(b, i), b.y, 0, 5.5 * u, amp(i, t, 0.62) * b.h * 0.74) },
    (i, t) => {
      if (i === HOT) { const b = A.page, w = Math.min(b.w * 0.88, b.h / (HP * 0.74)); return sheet({ x: b.x, y: b.y + b.h / 2 - w * HP / 2 + Math.sin(t * 0.9) * 0.012, z: 0.1, ry: -0.15 + S.mx * 0.08, sx: w, sy: w, edge: 0.4 }) }
      const b = A.page, c = i - HOT; return sheet({ x: b.x + c * 0.17, y: b.y - 0.1, z: -1.9 - Math.abs(c) * 0.1, ry: -0.85, sx: 0.95, sy: 0.95, dim: 0.36, edge: 0.2 })
    },
    (i) => {
      const b = A.card
      if (i === HOT) { const s = b.h * 0.86 / HP; return sheet({ x: b.x, y: b.y, z: 0, sx: s, sy: s, edge: 0.4 }) }
      const g = FORM[6](i, 0); return { ...g, y: g.y - 0.8, a: 0 }
    },
  ]
  const KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz', 'dim', 'edge', 'glow', 'cap', 'a']
  const nrm = (o) => [Math.sin(o.ry), -Math.sin(o.rx) * Math.cos(o.ry), Math.cos(o.rx) * Math.cos(o.ry)]
  const depth = (o) => { if (o.d !== undefined && o.z === undefined) o.z = 0; const n = nrm(o); return o.d ?? n[0] * o.x + n[1] * o.y + n[2] * o.z }

  function sheets(list, t, { haloU, halo, uTime }) {
    u = U(); uTime.value = t % 600
    const F = Math.min(Math.floor(S.f), FORM.length - 2), fr = S.f - F
    list.forEach(({ o, u: q, mt }, i) => {
      const hot = i === HOT, a = FORM[F](i, t), b = fr > 0 ? FORM[F + 1](i, t) : a, da = depth(a), db = depth(b)
      const e = smooth(fr), v = {}; for (const n of KEYS) v[n] = lerp(a[n], b[n], e)
      let alpha = v.a, dv = lerp(da, db, e)
      if (F === 1) { v.glow = lerp(a.glow, b.glow, step(0, 0.5, fr)); v.cap = lerp(a.cap, b.cap, step(0, 0.35, fr)); v.sx = lerp(a.sx, b.sx, step(0.35, 1, fr)); v.ry = lerp(a.ry, b.ry, step(0, 0.75, fr)) }
      // сітка й сторінка 8 не перелітають крізь інші аркуші: стара побудова тане, нова проявляється
      if (F === 4 || F === 5) {
        const old = fr < 0.45, src = old ? a : b, z = old ? step(0, 0.45, fr) : 1 - step(0.45, 1, fr)
        for (const n of KEYS) v[n] = src[n]; dv = depth(src); alpha = src.a * (1 - z)
        if (F === 4) v.sy *= old ? 1 : lerp(0.15, 1, 1 - z); else if (old) v.sy *= 1 - z * 0.9; else v.y -= z * (hot ? 0.75 : 0.35)
      }
      if (F === 6) alpha = hot ? 1 - step(0.62, 1, fr) : 1 - step(0, 0.35, fr)
      const vis = S.wave > 0.002 && S.f < 6.999 && alpha > 0.004; o.visible = vis; if (hot) halo.visible = vis && S.lit > 0.002; if (!vis) return
      o.position.set(v.x, v.y, v.z); o.rotation.set(v.rx, v.ry, v.rz); o.scale.set(v.sx, v.sy, v.sz)
      if (F < 4 && F > 0) { // спільна нормаль і сталий порядок глибини: аркуші не перетинаються
        const n = nrm(v), fix = dv - (n[0] * v.x + n[1] * v.y + n[2] * v.z); o.position.x += n[0] * fix; o.position.y += n[1] * fix; o.position.z += n[2] * fix
      } else if (F === 4) { const n = nrm(v); o.position.z += (dv - (n[0] * v.x + n[1] * v.y + n[2] * v.z)) * n[2] }
      q.uFade.value = clamp(alpha); o.castShadow = v.cap < 0.5 && alpha > 0.6
      q.uDim.value = v.dim; mt.envMapIntensity = v.dim * 0.12; q.uEdge.value = v.edge; q.uGlow.value = v.glow * 0.96; q.uBend.value = 0
      q.uCap.value.set(k.half[0] * v.sz, k.half[1] * v.sy, v.cap)
      if (hot) { q.uLit.value = haloU.uLit.value = S.lit; q.uHl.value = S.hl; o.renderOrder = halo.visible ? 2 : 0 }
    })
  }
  // мікрофон і логотип стають на свої місця у верстці; S.k: 0 цілий, 1 розкритий
  function place() {
    const a = A.mic, b = A.parts, e = S.k, Z = 11 / 12, sa = a.h / 3.02 * Z, sb = b.h / 5.6 * Z, m = S.mic
    m.s = lerp(sa, sb, e); m.x = lerp(a.x, b.x - b.w * 0.29, e) * Z; m.y = lerp(a.y, b.y + 0.15 * sb, e) * Z + S.fly * (k.H * k.PXW)
    m.ex = S.k2; S.wx = S.mic.on ? m.x : 0; S.wy = S.mic.on ? lerp(a.y, b.y, e) : A.page.y
    if (S.logo.mode === 1) { S.logo.y = A.logo.y; S.logo.s = Math.min(A.logo.h / 1.5, A.logo.w * 0.62 / 1.75) }
  }
  // де починається колонка підписів біля розкритого мікрофона, у пікселях
  const colX = () => { const b = slot('parts'); return b.x + b.w * 0.46 }
  return { measure, sheets, place, height, colX, A }
}
