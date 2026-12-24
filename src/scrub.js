// Ползунок праворуч: звукова доріжка, поставлена вертикально. Біля поточного місця риски ростуть у хвилю.
// Тягнути можна з будь-якої точки, клік веде до розділу, стрілки працюють з клавіатури
const MARKS = [[0, 'Огляд'], [1.35, 'Вибір звуку'], [3.32, 'Як це працює'], [6.75, 'Демо'], [8.1, 'Показ екрана'], [9.75, 'Порівняння'], [11.1, 'Тарифи'], [12.35, 'Завантаження']]
const N = 71, clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export function initScrub({ END, now, goTo, glide, drag, busy }) {
  const el = document.querySelector('#scrub'), cv = el.querySelector('canvas'), tip = el.querySelector('span'), c = cv.getContext('2d')
  const marks = MARKS.map(([t, name]) => ({ t: Math.min(t, END), name, i: Math.round(Math.min(t, END) / END * (N - 1)) }))
  let W = 0, H = 0, pad = 0, r = 1, v = 0, hot = 0, want = 0, hover = null, held = false, moved = false, y0 = 0, drawn = '', aria = -1, name = ''
  const size = () => { r = devicePixelRatio; W = cv.offsetWidth; H = cv.offsetHeight; pad = H * 0.035; cv.width = Math.round(W * r); cv.height = Math.round(H * r); drawn = '' }
  const at = (e) => { const b = cv.getBoundingClientRect(); return clamp((e.clientY - b.top - pad) / (H - pad * 2), 0, 1) * END }
  // розділ, у якому лежить точка; поруч із міткою притягується до неї
  const part = (t) => marks.reduce((a, m) => (m.t <= t + 0.22 ? m : a), marks[0])
  const near = (t) => marks.find((m) => Math.abs(m.t - t) < 0.24)
  const say = (t) => { const m = part(t); if (m.name !== name) tip.textContent = name = m.name; tip.style.transform = `translate3d(0,${(pad + t / END * (H - pad * 2)).toFixed(1)}px,0) translateY(-50%)` }

  el.addEventListener('pointerenter', (e) => { hover = at(e); say(hover) })
  el.addEventListener('pointerleave', () => { if (!held) hover = null })
  el.addEventListener('pointerdown', (e) => { if (e.button) return; el.setPointerCapture(e.pointerId); held = true; moved = false; y0 = e.clientY; hover = at(e); say(hover); el.classList.add('held') })
  el.addEventListener('pointermove', (e) => {
    hover = at(e); say(hover); if (!held) return
    if (!moved && Math.abs(e.clientY - y0) < 4) return
    moved = true; if (!busy()) drag(hover)
  })
  const drop = (e) => {
    if (!held) return; held = false; el.classList.remove('held')
    if (!moved && e.type === 'pointerup') { const t = at(e); goTo(near(t)?.t ?? t) }
    if (!el.matches(':hover')) hover = null
  }
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop)
  el.addEventListener('keydown', (e) => {
    const n = now(), step = { ArrowDown: 0.4, ArrowRight: 0.4, ArrowUp: -0.4, ArrowLeft: -0.4 }[e.key]
    const to = step ? clamp(n + step, 0, END) : e.key === 'Home' ? 0 : e.key === 'End' ? END : e.key === 'PageDown' ? marks.find((m) => m.t > n + 0.1)?.t ?? END : e.key === 'PageUp' ? marks.findLast((m) => m.t < n - 0.1)?.t ?? 0 : null
    if (to == null) return; e.preventDefault(); e.stopPropagation(); if (step) glide(to, 0.5); else goTo(to)
  })
  addEventListener('resize', size); size()

  return (t, dt) => {
    const speed = Math.min(1, Math.abs(t - v) / Math.max(dt, 0.004) / 1.6); v = t
    want = held ? 1 : hover != null ? 0.55 : speed * 0.8; hot += (want - hot) * (1 - Math.exp(-dt * (want > hot ? 12 : 4))); if (hot < 0.004) hot = 0
    const pct = Math.round(t / END * 100); if (pct !== aria) { aria = pct; el.setAttribute('aria-valuenow', pct); el.setAttribute('aria-valuetext', part(t).name) }
    const key = `${t.toFixed(4)}|${hot.toFixed(3)}|${hover?.toFixed(3)}`; if (key === drawn) return; drawn = key
    const p = t / END * (N - 1), q = hover == null ? -99 : hover / END * (N - 1), gap = (H - pad * 2) / (N - 1), th = Math.max(1, Math.round(H * 0.0042 * r)) / r, x1 = W * 0.80, full = W * 0.62
    c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.lineWidth = th
    for (let i = 0; i < N; i++) {
      const d = i - p, wave = Math.exp(-(d * d) / (9 + 9 * hot)) * (0.80 + 0.20 * Math.cos(d * 1.9)), h = Math.exp(-((i - q) ** 2) / 3) * 0.16, m = marks.some((k) => k.i === i)
      const len = full * clamp((m ? 0.30 : 0.13) + wave * (0.62 + 0.25 * hot) + h, 0, 1), a = clamp((i <= p + 0.5 ? 0.62 : 0.26) + (m ? 0.16 : 0) + wave * 0.6 + h, 0, 1)
      const y = Math.round((pad + i * gap) * r) / r + (th * r % 2 ? 0.5 / r : 0); c.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; c.beginPath(); c.moveTo(x1 - len, y); c.lineTo(x1, y); c.stroke()
    }
  }
}
