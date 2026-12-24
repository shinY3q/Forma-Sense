// Верстка сторінок документа. Один макет використовують і WebGL-аркуші, і переглядач у демо.
import { QA, PAGES, TOPICS } from './doc.js'
export const PW = 600, PH = 848
const F = (w, s) => `${w} ${s}px "Onest Variable"`
const m = document.createElement('canvas').getContext('2d')
function wrap(text, font, width) {
  m.font = font; const out = []; let l = ''
  for (const w of text.split(' ')) { const t = l ? l + ' ' + w : w; if (m.measureText(t).width > width && l) { out.push(l); l = w } else l = t }
  out.push(l); return out
}
const cache = {}
export function layout(p) {
  if (cache[p]) return cache[p]
  const L = [], hl = {}, X = 56, WD = PW - 112
  const put = (t, x, y, font, lv, align = 'left') => L.push({ t, x, y, font, lv, align })
  if (p === 1) {
    for (let k = 0; k < 4; k++) L.push({ bar: [X + k * 26, 70, 9, 44, 20] })
    wrap('Захист курсової', F(600, 74), WD).forEach((t, i) => put(t, X, 420 + i * 80, F(600, 74), 1))
    put('Голосовий пошук у документах', X, 560, F(400, 25), 0.6)
    put('42 запитання з відповідями', X, 772, F(400, 21), 0.45)
  } else {
    put('Захист курсової', X, 66, F(400, 17), 0.38); put(`${p} / ${PAGES}`, PW - X, 66, F(400, 17), 0.38, 'right')
    L.push({ rule: [X, 86, WD] })
    if (p === 2) {
      put('Зміст', X, 176, F(600, 48), 1)
      TOPICS.forEach(([t, n], i) => { const y = 262 + i * 72; put(t, X, y, F(400, 25), 0.78); put(String(n), PW - X, y, F(400, 25), 0.5, 'right'); L.push({ rule: [X, y + 24, WD] }) })
    } else {
      const items = QA.filter((x) => x.page === p), big = items.length < 3
      const ft = F(600, big ? 33 : 29), fa = F(400, big ? 26 : 24), lt = big ? 42 : 37, la = big ? 40 : 36
      let y = big ? 158 : 146
      for (const it of items) {
        wrap(`${it.n}. ${it.q}`, ft, WD).forEach((t) => { put(t, X, y, ft, 1); y += lt })
        y += 8; hl[it.n] = []
        wrap(it.a, fa, WD - 14).forEach((t) => { m.font = fa; hl[it.n].push([X - 6, y - la * 0.73, m.measureText(t).width + 14, la * 0.98]); put(t, X, y, fa, 0.74); y += la })
        y += big ? 56 : 40
      }
    }
  }
  return (cache[p] = { L, hl })
}
function paint(c, W, p, ink) {
  const k = W / PW, { L } = layout(p); c.save(); c.scale(k, k); c.textBaseline = 'alphabetic'
  for (const o of L) {
    if (o.t) { c.font = o.font; c.fillStyle = ink(o.lv); c.textAlign = o.align; c.fillText(o.t, o.x, o.y) }
    else if (o.rule) { c.fillStyle = ink(0.16); c.fillRect(o.rule[0], o.rule[1], o.rule[2], 1.4) }
    else { const [x, y, w, h, s] = o.bar; c.fillStyle = ink(1); c.beginPath(); c.moveTo(x + s, y); c.lineTo(x + s + w, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill() }
  }
  c.restore()
}
// маска тексту для WebGL (канал R)
export function maskCanvas(p, W) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.round(W * PH / PW)
  const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height)
  paint(c, W, p, (l) => `rgb(${Math.round(l * 255)},0,0)`); return cv
}
export function viewCanvas(p, W) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.round(W * PH / PW)
  const c = cv.getContext('2d'); c.fillStyle = '#121212'; c.fillRect(0, 0, cv.width, cv.height)
  paint(c, W, p, (l) => { const v = Math.round(18 + l * 226); return `rgb(${v},${v},${v})` }); return cv
}
