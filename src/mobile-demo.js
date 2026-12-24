// Демо пошуку на телефоні: картка відповіді, інші збіги, стан без відповіді
import { gsap } from 'gsap'
import { QA, PAGES } from './doc.js'
import { search } from './search.js'
const $ = (s) => document.querySelector(s)
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
const icon = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'ic'); u.setAttribute('href', '#i-' + n); s.append(u); return s }

export function initMobileDemo() {
  const card = $('#mdCard'), body = $('#mdBody'), input = $('#mdQ'), more = $('#mdMore'), other = $('#mdOther'), list = $('#mdTry ul')
  let cur = 13, others = []
  const open = (v) => { more.setAttribute('aria-expanded', v); card.classList.toggle('open', v); $('#md').classList.toggle('wide', v) }
  // відповідь з'являється так само, як у застосунку: риска, потім виділення
  function answer(i, dir = 0, animate = true) {
    cur = i; const x = QA[i], h = el('h3', '', `${x.n}. ${x.q}`), p = el('p', 'ans'), s = el('span', '', x.a); p.append(s)
    card.classList.remove('none'); $('#mdPage').textContent = `Сторінка ${x.page} з ${PAGES}`; body.replaceChildren(h, p)
    if (!animate) return
    gsap.fromTo(body.children, { opacity: 0, x: dir * 36, y: dir ? 0 : 14 }, { opacity: 1, x: 0, y: 0, duration: 0.45, stagger: 0.05, ease: 'power3.out' })
    gsap.fromTo(p, { '--b': 0 }, { '--b': 1, duration: 0.35, delay: 0.15, ease: 'power2.out' }); gsap.fromTo(s, { '--s': '0%' }, { '--s': '100%', duration: 0.6, delay: 0.2, ease: 'power2.inOut' })
  }
  function ask(text, animate = true) {
    const q = text.trim(); if (!q) { input.focus(); return }
    const r = search(q, 4); open(false)
    if (!r.found) {
      card.classList.add('none'); body.replaceChildren(icon('find'), el('h3', '', 'У документі немає відповіді на це запитання'), el('p', '', 'Спробуйте запитати про модель, розпізнавання або пошук.'))
      gsap.fromTo(body.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' }); return
    }
    answer(QA.findIndex((x) => x.n === r.results[0].n), 0, animate)
    others = r.results.slice(1).filter((x) => x.score > 0.08).slice(0, 3); more.hidden = !others.length
    other.replaceChildren(...others.map((x) => { const li = el('li'), b = el('button'); b.type = 'button'; b.append(el('span', '', `${x.n}. ${x.q}`), el('em', '', `с. ${x.page}`)); b.onclick = () => { open(false); answer(QA.findIndex((z) => z.n === x.n), 1) }; li.append(b); return li }))
  }
  const go = (d) => { const i = Math.max(0, Math.min(QA.length - 1, cur + d)); if (i !== cur) { open(false); answer(i, d) } }
  $('#mdPrev').onclick = () => go(-1); $('#mdNext').onclick = () => go(1); more.onclick = () => open(more.getAttribute('aria-expanded') !== 'true')
  const pool = ['Програма може щось вигадати?', 'Які недоліки вашої роботи?', 'А якщо інтернет зникне?', 'Навіщо донавчати нейромережу?']
  let k = 0; const fill = () => list.replaceChildren(...[0, 1].map((n) => { const t = pool[(k + n) % pool.length], li = el('li'), b = el('button', '', t); b.type = 'button'; b.append(icon('out')); b.onclick = () => { input.value = t; ask(t); k = (k + 2) % pool.length; fill(); gsap.fromTo(list.children, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.06 }) }; li.append(b); return li })); fill()
  $('#mdForm').addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); input.blur() })
  input.addEventListener('focus', () => requestAnimationFrame(() => input.select()))
  input.value = 'А чому ви вирішили використати саме цю модель?'; ask(input.value, false)
}
