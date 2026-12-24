import { gsap } from 'gsap'
import { QA, PAGES } from './doc.js'
const $ = (s) => document.querySelector(s)
let cur = 13, energy = 1, c, cv, W, H
const node = (x, act) => { const d = document.createElement('div'); d.className = 'hq' + (act ? ' act' : ''); d.innerHTML = `<p class="t">${x.n}. ${x.q}</p>` + (act ? `<p class="a"><span>${x.a}</span></p>` : ''); return d }
let nodes = []
function place(i, dir = 0, animate = true) {
  const host = $('#heroDoc'), old = nodes, r = parseFloat(getComputedStyle(document.documentElement).fontSize)
  nodes = [i - 1, i, i + 1].map((k) => QA[k] ? node(QA[k], k === i) : null)
  nodes.forEach((n) => n && host.append(n))
  const top = 1.15 * r, mid = QA[i - 1] ? 3.7 * r : top, a = nodes[1], ys = [top, mid, mid + a.offsetHeight + 1.05 * r]
  if (nodes[2] && ys[2] > 12.6 * r) ys[2] = 14 * r
  $('#hPage').textContent = `${QA[i].page} / ${PAGES}`
  const s = a.querySelector('span'), line = a.querySelector('.a')
  if (!animate) { nodes.forEach((n, k) => n && gsap.set(n, { y: ys[k] })); old.forEach((n) => n?.remove()); return }
  old.forEach((n) => n && gsap.to(n, { y: `-=${dir * 5 * r}`, opacity: 0, duration: 0.45, ease: 'power3.inOut', onComplete: () => n.remove() }))
  nodes.forEach((n, k) => n && gsap.fromTo(n, { y: ys[k] + dir * 5 * r, opacity: 0 }, { y: ys[k], opacity: 1, duration: 0.55, ease: 'power3.out', delay: 0.12 }))
  gsap.fromTo(line, { '--b': 0 }, { '--b': 1, duration: 0.4, delay: 0.5, ease: 'power2.out' }); gsap.fromTo(s, { '--s': '0%' }, { '--s': '100%', duration: 0.7, delay: 0.55, ease: 'power2.inOut' })
}
const go = (i) => { i = Math.max(0, Math.min(QA.length - 1, i)); if (i === cur) return; const d = Math.sign(i - cur); cur = i; place(i, d) }
const script = [['Чому ви обрали саме Whisper?', 13], ['А якщо інтернету не буде?', 33], ['Програма може щось вигадати?', 32], ['Як ви відсіюєте паузи?', 12]]
let paused = false
function listen(k) {
  const [q, i] = script[k % script.length], el = $('#heroQ'), st = $('#heroState'), o = { n: 0 }
  if (paused || document.hidden || scrollY > innerHeight * 0.5) return gsap.delayedCall(1, listen, [k])
  st.textContent = 'Слухаю'; gsap.to(el, { opacity: 0, duration: 0.25 }); gsap.to({}, { duration: 0.3, onComplete: () => { el.textContent = ''; el.style.opacity = 1 } })
  gsap.to(o, { n: q.length, duration: q.length * 0.05, delay: 0.5, ease: 'none', onStart: () => { energy = 1.25 }, onUpdate: () => { el.textContent = q.slice(0, Math.round(o.n)) },
    onComplete: () => { energy = 0.25; st.textContent = 'Знайдено'; go(i); gsap.delayedCall(4.2, () => { energy = 0.8; listen(k + 1) }) } })
}
export function initHero() {
  cv = $('#heroWave'); c = cv.getContext('2d'); size(); addEventListener('resize', () => { size(); place(cur, 0, false) })
  $('#heroQ').textContent = script[0][0]; place(cur, 0, false)
  const hand = (d) => () => { paused = true; clearTimeout(hand.t); hand.t = setTimeout(() => { paused = false }, 9000); go(cur + d) }
  $('#hPrev').onclick = hand(-1); $('#hNext').onclick = hand(1)
  gsap.delayedCall(5, listen, [1])
  // вибір програми: хвиля на мить стихає і повертається вже з нового вікна
  const btn = $('#heroSrc'), box = btn.parentNode, items = [...document.querySelectorAll('#heroMenu button')]
  const open = (v) => { box.classList.toggle('open', v); btn.setAttribute('aria-expanded', v) }
  btn.onclick = () => open(!box.classList.contains('open'))
  items.forEach((b) => { b.onclick = () => { items.forEach((x) => x.setAttribute('aria-pressed', x === b)); btn.querySelector('b').textContent = b.textContent; open(false); btn.focus({ preventScroll: true }); e = 0.02 } })
  addEventListener('pointerdown', (ev) => { if (!box.contains(ev.target)) open(false) }); box.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { open(false); btn.focus() } })
}
function size() { const r = Math.min(devicePixelRatio, 2); W = cv.offsetWidth; H = cv.offsetHeight; cv.width = W * r; cv.height = H * r; c.setTransform(r, 0, 0, r, 0, 0) }
let e = 1
export function drawHeroWave(t) {
  e += (energy - e) * 0.06; c.clearRect(0, 0, W, H); const N = 64, s = W / N
  for (let i = 0; i < N; i++) {
    const q = (i - N / 2 + 0.5) / (N / 2), env = Math.exp(-q * q * 3.2)
    const a = Math.abs(Math.sin(i * 0.82 + t * 3.1) * 0.5 + Math.sin(i * 0.37 - t * 2.2) * 0.6) * env * e, h = Math.max(3, a * H * 0.92)
    c.fillStyle = `rgba(255,255,255,${0.10 + 0.9 * Math.min(1, env * 1.15)})`; c.beginPath(); c.roundRect(i * s + s / 2 - 1.4, H / 2 - h / 2, 2.8, h, 1.4); c.fill()
  }
}
