// Мобільне демо: одна форма й одна картка відповіді. Усе, що видно в картці, повертає search()
import { PAGES } from './doc.js'
import { search } from './search.js'
import { START } from './examples.js'
import { track } from './track.js'
const $ = (s) => document.querySelector(s)
const KEY = 'fs-demo' // лише в цій вкладці: щоб «Назад» і перезавантаження не губили результат

export function initMobileDemo() {
  const q = $('#mQ'), other = $('#mOther'), more = $('#mMore'), rows = [...document.querySelectorAll('#mTries [data-q]')]
  let list = [], at = 0, asked = 0, useful = 0
  const fit = () => { q.style.height = 'auto'; q.style.height = q.scrollHeight + 'px' }
  const open = (on) => { other.hidden = !on; more.setAttribute('aria-expanded', on) }

  function show(i) {
    at = i; const x = list[i]
    $('#mPage').textContent = `Сторінка ${x.page} з ${PAGES}`; $('#mTitle').textContent = `${x.n}. ${x.q}`; $('#mQuote').textContent = x.a
    $('#mPos').textContent = `${i + 1} / ${list.length}`; $('#mPrev').disabled = i === 0; $('#mNext').disabled = i === list.length - 1
    other.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-current', k === i))
  }
  function fill(found, results) {
    list = found ? results.filter((x, i) => !i || x.score > Math.max(0.1, results[0].score * 0.15)) : []
    $('#mFound').hidden = $('#mNav').hidden = !found; $('#mNone').hidden = found
    other.replaceChildren(...list.map((x, i) => {
      const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('span'), p = document.createElement('em')
      b.type = 'button'; t.textContent = `${x.n}. ${x.q}`; p.textContent = `с. ${x.page}`; b.append(t, p); b.onclick = () => { show(i); say() }; li.append(b); return li
    }))
    more.hidden = $('#mPos').hidden = $('#mPrev').hidden = $('#mNext').hidden = list.length < 2
    if (list.length < 2) open(false)
    if (found) show(0); else { $('#mPage').textContent = $('#mTitle').textContent = $('#mQuote').textContent = $('#mPos').textContent = ''; open(false) }
  }
  const say = () => { const x = list[at]; $('#mLive').textContent = x ? `Сторінка ${x.page}. ${x.q} ${x.a}` : 'У документі немає відповіді на це запитання. Сторінку не відкрито.' }
  const glow = () => { if (list.length) $('#mQuote').animate([{ backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 420, easing: 'cubic-bezier(.3,.7,.2,1)' }) }

  function ask(text, kind) {
    text = text.replace(/\s+/g, ' ').trim(); if (!text) { q.focus(); return }
    if (!asked++) track('demo_start', { kind })
    q.value = text; fit(); $('#mQLabel').textContent = 'Ваше запитання'
    rows.forEach((b) => b.setAttribute('aria-pressed', b.dataset.q === text))
    const r = search(text); fill(r.found, r.results); say(); glow()
    if (r.found) { track('demo_result', { kind }); if (useful++) track('demo_repeat', { kind }); $('#mAfter').hidden = false } else track('demo_no_match', { kind })
    try { sessionStorage.setItem(KEY, JSON.stringify({ text, useful: useful > 0 })) } catch { /* сховище закрите */ }
  }

  rows.forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.onclick = () => { ask(b.dataset.q, 'example'); see() } })
  $('#mOwn').onclick = () => { q.value = ''; fit(); $('#mQLabel').textContent = 'Ваше запитання'; q.focus() }
  $('#mForm').addEventListener('submit', (e) => {
    e.preventDefault(); if (!q.value.trim()) { q.focus(); return }
    ask(q.value, rows.some((b) => b.dataset.q === q.value.trim()) ? 'example' : 'custom'); q.blur(); see()
  })
  // після закриття клавіатури відповідь має бути видна: сторінка рухається лише тоді, коли картка справді за краєм
  function see() {
    const v = window.visualViewport, card = $('#mCard'), go = () => {
      const r = card.getBoundingClientRect(), top = $('.m-head').offsetHeight + 8, h = v?.height ?? innerHeight
      if (r.top < top || (r.bottom > h && r.top > top + 8)) scrollBy({ top: r.bottom > h && r.height > h - top ? r.top - top : r.top < top ? r.top - top : r.bottom - h + 8 })
    }
    if (v && v.height < innerHeight - 120) { const once = () => { v.removeEventListener('resize', once); clearTimeout(t); go() }, t = setTimeout(once, 500); v.addEventListener('resize', once) } else go()
  }
  q.addEventListener('input', fit)
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#mForm').requestSubmit() } })
  q.addEventListener('beforeinput', (e) => { if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') { e.preventDefault(); $('#mForm').requestSubmit() } })
  more.onclick = () => open(other.hidden)
  $('#mPrev').onclick = () => { show(at - 1); say(); if (at === 0) $('#mNext').focus({ preventScroll: true }) }
  $('#mNext').onclick = () => { show(at + 1); say(); if (at === list.length - 1) $('#mPrev').focus({ preventScroll: true }) }
  addEventListener('resize', fit); document.fonts?.ready.then(fit)

  // стартовий приклад не вважається дією відвідувача
  let old = null; try { old = JSON.parse(sessionStorage.getItem(KEY)) } catch { /* немає збереженого */ }
  const text = typeof old?.text === 'string' && old.text ? old.text : START, r = search(text)
  q.value = text; fill(r.found, r.results); fit()
  if (text !== START || old) { $('#mQLabel').textContent = 'Ваше запитання'; $('#mAfter').hidden = !old?.useful; rows.forEach((b) => b.setAttribute('aria-pressed', b.dataset.q === text)) }
}
