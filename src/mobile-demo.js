// Текстове демо в панелі. Усе, що видно в картці, повертає search()
import { PAGES } from './doc.js'
import { search } from './search.js'
import { START } from './examples.js'
import { track } from './track.js'
const $ = (s) => document.querySelector(s)
const KEY = 'fs-demo' // лише в цій вкладці: щоб перезавантаження не губило запитання

export function createDemo(sheet) {
  const q = $('#mQ'), other = $('#mOther'), more = $('#mMore'), hit = $('#mHit'), mark = $('#mQuote'), rows = [...document.querySelectorAll('#mEx [data-q]')], calm = matchMedia('(prefers-reduced-motion: reduce)')
  let list = [], at = 0, asked = 0, useful = 0
  const anim = (e, k, o) => { if (!calm.matches) e.animate(k, o) }
  const others = (on) => { other.hidden = !on; $('#mEx').hidden = on; more.setAttribute('aria-expanded', on) }
  function show(i) {
    at = i; const x = list[i]; $('#mPage').textContent = `с. ${x.page} із ${PAGES}`; $('#mHead').textContent = `${x.n}. ${x.q}`; mark.textContent = x.a
    other.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-current', k === i))
  }
  function fill(text) {
    const r = search(text), found = r.found
    list = found ? r.results.filter((x, i) => !i || x.score > Math.max(0.1, r.results[0].score * 0.15)) : []
    hit.hidden = !found; $('#mNone').hidden = found; more.hidden = list.length < 2; others(false)
    other.replaceChildren(...list.map((x, i) => {
      const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('span'), p = document.createElement('em')
      b.type = 'button'; t.textContent = `${x.n}. ${x.q}`; p.textContent = `с. ${x.page}`; b.append(t, p); b.onclick = () => { if (i !== at) { sheet.morph(() => show(i)); glow(); say() } }; li.append(b); return li
    }))
    if (found) show(0); else $('#mPage').textContent = $('#mHead').textContent = mark.textContent = ''
    // два приклади, яких зараз немає в полі
    let n = 0; rows.forEach((b) => { b.hidden = b.dataset.q === text || n++ > 1 }); return found
  }
  const say = () => { const x = list[at]; $('#mLive').textContent = x ? `Сторінка ${x.page}. ${x.q} ${x.a}` : 'Не знайшли збігу. Спробуйте інші слова або виберіть запитання з прикладів.' }
  const glow = () => {
    if (!list.length) return anim($('#mNone'), [{ opacity: 0, transform: 'translate3d(0,10px,0)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' })
    for (const e of [$('#mHead'), $('#mPage')]) anim(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' })
    anim(mark, [{ backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%' }], { duration: 560, easing: 'cubic-bezier(.3,.7,.2,1)' })
  }
  function ask(text, kind) {
    text = text.replace(/\s+/g, ' ').trim(); if (!text) return q.focus()
    if (!asked++) track('demo_start', { kind })
    let found; sheet.morph(() => { q.value = text; found = fill(text) }); say(); glow()
    if (found) { track('demo_result', { kind }); if (useful++) track('demo_repeat', { kind }) } else track('demo_no_match', { kind })
    try { sessionStorage.setItem(KEY, text) } catch { /* сховище закрите */ }
  }
  rows.forEach((b) => { b.onclick = () => ask(b.dataset.q, 'example') })
  $('#mForm').addEventListener('submit', (e) => { e.preventDefault(); if (!q.value.trim()) return q.focus(); ask(q.value, rows.some((b) => b.dataset.q === q.value.trim()) ? 'example' : 'custom'); q.blur() })
  more.onclick = () => {
    const on = other.hidden; sheet.morph(() => others(on))
    ;[...(on ? other.children : $('#mEx').children)].forEach((e, i) => anim(e, [{ opacity: 0, transform: 'translate3d(0,14px,0)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: i * 40, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }))
  }
  let old = null; try { old = sessionStorage.getItem(KEY) } catch { /* сховище закрите */ }
  const set = (text) => { q.value = text; fill(text) }
  set(old || START); return { set } // приклад із першого екрана не вважається дією відвідувача
}
