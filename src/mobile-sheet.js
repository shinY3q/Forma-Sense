// Панель знизу. Один діалог на всі розділи: відкриття, зміна змісту, зміна висоти й жест пальцем рухають лише transform,
// тому кожен рух можна перервати на півдорозі, і він продовжиться з того самого місця.
const $ = (s) => document.querySelector(s), root = document.documentElement
const EASE = 'cubic-bezier(.32,.72,0,1)', calm = matchMedia('(prefers-reduced-motion: reduce)')

export function createSheet({ onOpen, onClose }) {
  const box = $('#mDialog'), sheet = $('#mSheet'), shade = $('#mShade'), body = $('#mBody'), title = $('#mTitle')
  const panels = Object.fromEntries([...body.querySelectorAll('[data-panel]')].map((p) => [p.dataset.panel, p]))
  let name = null, from = null, timer = 0, kb = 0, raf = 0
  const put = (y, ms = 0, ease = EASE) => { sheet.style.transition = ms && !calm.matches ? `transform ${ms}ms ${ease}` : 'none'; sheet.style.transform = `translate3d(0,${y}px,0)` }
  const veil = (o, ms = 0) => { shade.style.transition = ms && !calm.matches ? `opacity ${ms}ms ease-out` : 'none'; shade.style.opacity = o }
  const now = () => new DOMMatrix(getComputedStyle(sheet).transform).m42
  const fit = () => body.classList.toggle('fit', body.scrollHeight - body.clientHeight < 2)
  const fill = (id) => { for (const k in panels) panels[k].hidden = k !== id; title.textContent = panels[id].dataset.title; name = id; body.scrollTop = 0 }

  // зміст змінюється одразу, а панель плавно доїжджає від старої висоти до нової
  function morph(change, ms = 460) {
    if (!box.open) return change()
    const h = sheet.offsetHeight, y = now(); change(); body.classList.remove('fit'); fit()
    const d = sheet.offsetHeight - h; if (Math.abs(d) < 1 && !y) return
    put(y + d); sheet.offsetHeight; put(0, ms) // eslint-disable-line no-unused-expressions
  }
  function open(id, opener) {
    clearTimeout(timer)
    if (box.open && !box.dataset.going) { // перехід між розділами
      if (id === name) return
      morph(() => fill(id)); if (!calm.matches) for (const e of [panels[id], title]) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' })
      title.focus({ preventScroll: true }); onOpen(id); return
    }
    const mid = box.open; delete box.dataset.going; if (!mid) from = opener
    fill(id); if (!mid) box.showModal(); root.classList.add('held'); body.classList.remove('fit'); fit()
    const go = () => { put(0, 560); veil(1, 320); onOpen(id) }
    // перший кадр малюється на місці майже прозорим: шари готові до початку руху, тому він не смикається
    if (mid || calm.matches) go()
    else {
      sheet.style.opacity = 0.004; put(0); veil(0.004); let n = 0
      const wait = () => { if (++n < 3) return (raf = requestAnimationFrame(wait)); sheet.style.opacity = ''; put(sheet.offsetHeight + 40); sheet.offsetHeight; go() } // eslint-disable-line no-unused-expressions
      raf = requestAnimationFrame(wait)
    }
    if (!history.state?.sheet) { history.scrollRestoration = 'manual'; history.pushState({ ...history.state, sheet: true }, '') }
  }
  function hide(v = 0) { // v: швидкість пальця, px/мс
    if (!box.open || box.dataset.going) return
    cancelAnimationFrame(raf); if (sheet.style.opacity) { sheet.style.opacity = ''; put(sheet.offsetHeight + 40) } // закрито ще до початку руху
    box.dataset.going = 1; const h = sheet.offsetHeight + 40, left = h - now(), ms = v > 0.3 ? Math.min(380, Math.max(160, left / v * 1.6)) : 380
    put(h, ms, v > 0.3 ? 'cubic-bezier(.2,.6,.4,1)' : 'cubic-bezier(.4,0,.5,1)'); veil(0, ms); document.activeElement?.blur?.()
    timer = setTimeout(() => { delete box.dataset.going; box.close(); root.classList.remove('held'); name = null; from?.focus?.({ preventScroll: true }); onClose() }, calm.matches ? 0 : ms)
  }
  // хрестик, Escape, дотик повз і жест ідуть тим самим шляхом, що й системна кнопка «Назад»
  const close = (v) => { hide(v); if (history.state?.sheet) history.back() }
  addEventListener('popstate', () => { if (!history.state?.sheet) { hide(); setTimeout(() => { history.scrollRestoration = 'auto' }) } })
  if (history.state?.sheet) { const { sheet: _, ...rest } = history.state; history.replaceState(rest, ''); history.scrollRestoration = 'auto' } // перезавантаження з відкритою панеллю
  $('#mX').onclick = () => close(); shade.onclick = () => close()
  box.addEventListener('cancel', (e) => { e.preventDefault(); close() })

  // ---------- жест: панель іде за пальцем
  let g = null
  sheet.addEventListener('pointerdown', (e) => {
    if (e.button || box.dataset.going || e.target.closest('input:not([type=radio]),textarea') || (body.contains(e.target) && !body.classList.contains('fit'))) return
    g = { id: e.pointerId, y: e.clientY, on: false, base: 0, p: [[e.timeStamp, e.clientY]] }
  })
  sheet.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return
    const d = e.clientY - g.y
    if (!g.on) { if (Math.abs(d) < 7) return; g.on = true; g.y = e.clientY; g.base = now(); g.h = sheet.offsetHeight; sheet.setPointerCapture(g.id); return }
    const y = g.base + d; put(y < 0 ? -28 * (1 - Math.exp(y / 90)) : y); veil(1 - Math.max(0, y) / g.h * 0.85)
    g.p.push([e.timeStamp, e.clientY]); if (g.p.length > 6) g.p.shift()
  })
  const drop = (e) => {
    if (!g || e.pointerId !== g.id) return
    const q = g; g = null; if (!q.on) return
    addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 60)
    const a = q.p[0], v = e.timeStamp - q.p.at(-1)[0] > 90 ? 0 : (e.clientY - a[1]) / Math.max(1, e.timeStamp - a[0]), y = now()
    if (e.type === 'pointerup' && (v > 0.45 || (y > q.h * 0.36 && v > -0.2))) close(v); else { put(0, 480); veil(1, 300) }
  }
  const stop = (e) => { e.preventDefault(); e.stopPropagation() }
  sheet.addEventListener('pointerup', drop); sheet.addEventListener('pointercancel', drop)

  // ---------- клавіатура: панель стає над нею
  const vv = window.visualViewport
  const seat = () => {
    if (!box.open) { if (kb) { box.style.cssText = ''; kb = 0 } return }
    const k = Math.max(0, Math.round(innerHeight - vv.height * vv.scale)); if (vv.scale > 1.05 || (k < 80 && !kb) || (k === kb && !vv.offsetTop)) return
    const a = sheet.getBoundingClientRect().top; kb = k < 80 ? 0 : k
    box.style.cssText = kb ? `top:${vv.offsetTop}px;height:${vv.height}px;bottom:auto` : ''; body.classList.remove('fit'); fit()
    const d = a - sheet.getBoundingClientRect().top; if (Math.abs(d) > 1) { put(now() + d); sheet.offsetHeight; put(0, 340) } // eslint-disable-line no-unused-expressions
  }
  vv?.addEventListener('resize', seat); vv?.addEventListener('scroll', seat)
  addEventListener('resize', () => { if (box.open) { body.classList.remove('fit'); fit() } })
  return { open, close, morph, get name() { return box.dataset.going ? null : name } }
}
