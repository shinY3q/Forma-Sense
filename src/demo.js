import { gsap } from 'gsap'
import { PAGES } from './doc.js'
import { search } from './search.js'
import { viewCanvas, layout, PW, PH } from './pages.js'
const $ = (s) => document.querySelector(s)
export function initDemo() {
  const book = $('#book'), chips = $('#chips'), list = $('#matches'), input = $('#q')
  let page = 8, busy = 0, lit = 14, res = () => Math.round(book.offsetWidth * Math.min(2, Math.max(1.25, devicePixelRatio)))
  let cache = new Map(); const pic = (p) => { if (!cache.has(p)) cache.set(p, viewCanvas(p, res())); return cache.get(p) }
  const leaf = (p) => { const d = document.createElement('div'); d.className = 'leaf'; const cv = document.createElement('canvas'), s = pic(p); cv.width = s.width; cv.height = s.height; cv.getContext('2d').drawImage(s, 0, 0); d.append(cv); const sh = document.createElement('div'); sh.className = 'sh'; d.append(sh); d.dataset.p = p; return d }
  function mark(n, dur = 0.35, delay = 0) {
    const l = book.lastElementChild; l.querySelectorAll('.mk').forEach((m) => m.remove()); const R = layout(+l.dataset.p).hl[n]; if (!R) return
    R.forEach((r, i) => { const m = document.createElement('i'); m.className = 'mk'; m.style.cssText = `left:${r[0] / PW * 100}%;top:${r[1] / PH * 100}%;width:${r[2] / PW * 100}%;height:${r[3] / PH * 100}%`; l.append(m); gsap.to(m, { scaleX: 1, duration: dur, delay: delay + i * dur * 0.8, ease: 'power2.inOut' }) })
  }
  // гортання: кілька аркушів летять один за одним
  function flip(to, n) {
    lit = n || 0
    const id = ++busy; if (to === page) { gsap.killTweensOf(book.children); settle(to); if (n) mark(n); return }
    const dir = Math.sign(to - page), dist = Math.abs(to - page), cnt = Math.min(dist, 6), seq = []
    for (let k = 1; k <= cnt; k++) seq.push(k === cnt ? to : page + dir * Math.round(k * dist / cnt))
    settle(page); const from = page; page = to; const o = { v: from }
    gsap.to(o, { v: to, duration: 0.35 + cnt * 0.09, ease: 'power2.inOut', onUpdate: () => { if (id === busy) $('#vPage').textContent = `${Math.round(o.v)} / ${PAGES}` } })
    if (dir > 0) { // поточні аркуші відгортаються ліворуч
      const top = book.lastElementChild, under = seq.map(leaf).reverse(); under.forEach((l) => book.insertBefore(l, top))
      const fly = [top, ...under.slice().reverse()].slice(0, cnt)
      fly.forEach((l, k) => { gsap.to(l, { rotateY: -118, duration: 0.62, delay: k * 0.085, ease: 'power2.inOut' }); gsap.to(l.querySelector('.sh'), { opacity: 0.75, duration: 0.5, delay: k * 0.085 }); gsap.to(l, { opacity: 0, duration: 0.16, delay: 0.42 + k * 0.085 }) })
    } else seq.forEach((p, k) => { const l = leaf(p); book.append(l); gsap.fromTo(l, { rotateY: -118 }, { rotateY: 0, duration: 0.62, delay: k * 0.085, ease: 'power2.inOut' }); gsap.fromTo(l, { opacity: 0 }, { opacity: 1, duration: 0.1, delay: 0.1 + k * 0.085 }); gsap.fromTo(l.querySelector('.sh'), { opacity: 0.75 }, { opacity: 0, duration: 0.6, delay: k * 0.085 }) })
    gsap.delayedCall(0.62 + cnt * 0.085, () => { if (id !== busy) return; settle(to); if (n) mark(n) })
  }
  function settle(p) { gsap.killTweensOf([...book.querySelectorAll('.leaf,.sh')]); book.replaceChildren(leaf(p)); $('#vPage').textContent = `${p} / ${PAGES}` }
  function ask(text) {
    const q = text.trim(); if (!q) { input.focus(); return }
    const r = search(q); $('#ms').textContent = `${r.ms < 0.1 ? 'менше 0,1' : r.ms.toFixed(1).replace('.', ',')} мс`; list.replaceChildren()
    chips.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.textContent === q))
    if (!r.found) { $('#ms').textContent = ''; const li = document.createElement('li'), p = document.createElement('p'); p.textContent = 'У документі немає відповіді на це запитання, тому сторінка не змінилася.'; li.append(p); list.append(li); $('#live').textContent = p.textContent; return }
    const best = r.results[0].score
    r.results.filter((x) => x.score > 0.08).forEach((x, i) => {
      const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('span'), e = document.createElement('em'), bar = document.createElement('i')
      t.textContent = `${x.n}. ${x.q}`; e.textContent = `с. ${x.page}`; b.append(bar, t, e); b.onclick = () => flip(x.page, x.n); li.append(b); list.append(li)
      gsap.to(bar, { scaleX: x.score / best * Math.min(1, 0.55 + best * 0.4), duration: 0.6, delay: i * 0.07, ease: 'power3.out' }); gsap.from([t, e], { opacity: 0, y: 10, duration: 0.4, delay: i * 0.07 })
    })
    const w = r.results[0]; $('#live').textContent = `Сторінка ${w.page}. ${w.q} ${w.a}`; flip(w.page, w.n)
  }
  ;['Програма може щось вигадати?', 'А якщо інтернет зникне?', 'Навіщо донавчати нейромережу?', 'Які недоліки вашої роботи?'].forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { input.value = t; ask(t) }; chips.append(b) })
  input.addEventListener('click', () => { if (input.dataset.fresh !== input.value) input.select(); input.dataset.fresh = input.value })
  input.addEventListener('blur', () => { delete input.dataset.fresh })
  $('#askForm').addEventListener('submit', (e) => { e.preventDefault(); ask(input.value) })
  $('#vPrev').onclick = () => page > 1 && flip(page - 1); $('#vNext').onclick = () => page < PAGES && flip(page + 1)
  settle(8); mark(14, 0)
  // стартовий стан збігається з тим, що щойно показала 3D-сцена
  input.value = 'А чому ви вирішили використати саме цю модель?'; ask(input.value)
  return { resize() { cache = new Map(); busy++; settle(page); if (lit) mark(lit, 0) } }
}
