// Мобільна сторінка: звичайна прокрутка, без Three.js і GSAP. Моделі показано готовими кадрами й короткими відео
import { restorePlan, savePlan, planById, handoffLink } from './plans.js'
import { createSheet } from './mobile-sheet.js'
import { createDemo } from './mobile-demo.js'
import { createSteps } from './mobile-steps.js'
import { createWave, createEq } from './mobile-wave.js'
import { track } from './track.js'
import { keepPlace } from './place.js'
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)]
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)'), OUT = 'cubic-bezier(.22,1,.36,1)'
if ((navigator.deviceMemory ?? 8) <= 3 || (navigator.hardwareConcurrency ?? 8) <= 4) root.classList.add('lite') // слабкий телефон: тло темніє без розмиття

// якщо перше відкриття панелі не встигає за екраном, розмиття вимикається до кінця візиту
let rated = root.classList.contains('lite')
const rate = () => {
  if (rated || calm.matches) return; rated = true; const t = []; let n = 0
  const f = (now) => { t.push(now); if (++n < 24) requestAnimationFrame(f); else { const d = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b); if (d[17] > 25) root.classList.add('lite') } }
  requestAnimationFrame(f)
}

// ---------- рух у кадрі: усе, чого не видно, стоїть
const wave = createWave($('#mWave')), eq = createEq($('#mEq')), seen = new Set(); let sheet
const quiet = () => document.hidden || !!sheet?.name
// кадр лежить під відео, тому картинку видно одразу, а відео проступає, щойно справді пішло
for (const v of $$('.m-film video')) v.addEventListener('playing', () => { const on = () => v.classList.add('live'); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(on) : setTimeout(on, 120) })
const film = (v) => { if (!v || calm.matches || navigator.connection?.saveData) return; if (!v.src) v.src = `./media/${v.dataset.film}.mp4`; v.play().catch(() => {}) } // без автовідтворення лишається перший кадр
const sync = () => {
  const q = quiet(); wave?.run(!q && seen.has('mScene')); eq.run(!document.hidden && sheet?.name === 'voice')
  for (const v of $$('video')) { const on = !q && (v.closest('#mTrack') ? seen.has('mTrack') && v === steps.video : seen.has(v.closest('section').id)); if (on) film(v); else if (!v.paused) v.pause() }
}
// після оновлення сторінка лишається на тому самому місці й кроці
const kept = keepPlace('fs-place-m', () => ({ y: scrollY, step: steps.cur }))
const steps = createSteps(() => { if (sheet) sync() }, kept?.step)
const io = new IntersectionObserver((l) => { for (const e of l) e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id); sync() })
document.addEventListener('visibilitychange', sync)
// відео кроків завантажуються, коли розділ уже близько, а не після натискання вкладки; перший екран вони не затримують: чекаємо на перший рух
let warm = false
const near = new IntersectionObserver((l) => {
  if (warm || !l.some((e) => e.isIntersecting)) return; warm = true; near.disconnect()
  for (const i of $$('.m-film img')) i.decode?.().catch(() => {})
  if (!calm.matches && !navigator.connection?.saveData) for (const v of $$('.m-film video')) if (!v.src) { v.preload = 'auto'; v.src = `./media/${v.dataset.film}.mp4`; v.load() }
}, { rootMargin: '90% 0px' })
for (const e of ['scroll', 'pointerdown']) addEventListener(e, () => near.observe($('#mTrack')), { passive: true, once: true })

// ---------- тарифи
const form = $('#mPlans'); let plan = restorePlan(), viewed = false
const link = () => handoffLink(plan.id, new URL(import.meta.env.BASE_URL, location.href))
const paint = () => { $('#mPlanNote').textContent = plan.short || plan.desc; $('#mChosen').textContent = `${plan.name} · ${plan.price}`; $('#mUrl').value = link() }
form.elements.plan.value = plan.id; paint()
form.addEventListener('change', () => { plan = planById(form.elements.plan.value); paint(); if (!calm.matches) $('#mPlanNote').animate([{ opacity: 0 }, { opacity: 1 }], 300); savePlan(plan.id); track('plan_select', { plan: plan.id }) })
form.addEventListener('submit', (e) => e.preventDefault())

// ---------- панелі
sheet = createSheet({
  onOpen: (id) => { sync(); rate(); if (id === 'save') tell(); if (id === 'plans' && !viewed) { viewed = true; track('pricing_view', { plan: plan.id }) } },
  onClose: sync,
})
const demo = createDemo(sheet)
$$('[data-sheet]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); sheet.open(b.dataset.sheet, b) }))

// ---------- «Зберегти для ПК»
const stat = $('#mStat'), url = $('#mUrl'), copy = $('#mCopy'); let done = 0
const face = (ok) => { copy.querySelector('span').textContent = ok ? 'Посилання скопійовано' : 'Скопіювати посилання'; copy.querySelector('use').setAttribute('href', ok ? '#i-ok' : '#i-link') }
const tell = (s) => { clearTimeout(done); face(false); stat.textContent = s || 'Тариф збережено в посиланні. Оплати немає.' }
const manual = (s) => { tell(s); url.focus({ preventScroll: true }); url.select() }
copy.onclick = async () => {
  try { await navigator.clipboard.writeText(link()); tell('Посилання скопійовано. Відкрийте його на комп’ютері.'); face(true); done = setTimeout(() => face(false), 2400); track('copy_success', { plan: plan.id }) }
  catch { manual('Браузер не дав скопіювати. Скопіюйте посилання вручну.') }
}
url.onclick = () => url.select()
$('#mShare').hidden = !navigator.share
$('#mShare').onclick = async () => {
  track('share_open', { plan: plan.id })
  try { await navigator.share({ title: 'Forma Sense', text: `Forma Sense для Windows: ${plan.name}, ${plan.price}`, url: link() }) }
  catch (e) { if (e.name !== 'AbortError') manual('Не вдалося відкрити меню. Скопіюйте посилання.') } // закрите меню не є ні успіхом, ні помилкою
}

// ---------- приклад на першому екрані
const cases = $$('.m-case'), spin = $('#mSpin .ic'); let k = 0
const mark = (c) => { if (!calm.matches) c.querySelector('mark').animate([{ backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%' }], { duration: 700, delay: 280, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' }) }
$('#mSpin').onclick = () => { k++; cases.forEach((c, i) => { const on = i === k % cases.length; c.classList.toggle('on', on); on ? c.removeAttribute('aria-hidden') : c.setAttribute('aria-hidden', true) }); spin.style.transform = `rotate(${k * 180}deg)`; mark(cases[k % cases.length]) }
$('#mOwn').onclick = (e) => { demo.set(cases[k % cases.length].dataset.q); sheet.open('demo', e.currentTarget) }
mark(cases[0])

// ---------- переходи: за панеллю сторінка стає на місце одразу, далека ціль відкривається через згасання
const main = $('#mMain')
const show = (el) => el.querySelectorAll('.m-rv').forEach((r) => r.classList.add('in'))
const leap = (el) => {
  const y = Math.max(0, Math.min(el.offsetTop, root.scrollHeight - innerHeight)), far = Math.abs(y - scrollY) > innerHeight * 1.4
  if (calm.matches || sheet.name) { scrollTo({ top: y, behavior: 'instant' }); show(el); return }
  if (!far) return scrollTo({ top: y, behavior: 'smooth' })
  main.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-out', fill: 'forwards' }).onfinish = (e) => { scrollTo({ top: y, behavior: 'instant' }); show(el); e.target.cancel(); main.animate([{ opacity: 0, transform: 'translate3d(0,18px,0)' }, { opacity: 1, transform: 'none' }], { duration: 620, easing: OUT }) }
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a || a.dataset.sheet || e.defaultPrevented) return
  const el = document.getElementById(a.hash.slice(1)); if (!el) return
  e.preventDefault(); leap(el); if (sheet.name) sheet.close()
})

// ---------- часті запитання: блоки нижче з'їжджають цілими шарами, без перерахунку сторінки на кожному кадрі
const list = $$('#mFaq details'), tail = [$('#mFinal'), $('#mFoot')]
list.forEach((d, i) => {
  d.classList.toggle('up', d.open); const text = d.querySelector('p'); let run = []
  d.querySelector('summary').onclick = (e) => {
    e.preventDefault(); const up = !d.classList.contains('up'), below = [...list.slice(i + 1), ...tail]; d.classList.toggle('up', up)
    if (calm.matches) { d.open = up; return }
    // перерваний рух продовжується з поточного місця
    const from = run.length && d.open ? new DOMMatrix(getComputedStyle(below[0]).transform).m42 : 0, was = run.length > 0; run.forEach((a) => a.cancel()); d.open = true
    const h = text.offsetHeight + parseFloat(getComputedStyle(text).marginTop), a = was ? from : up ? -h : 0, b = up ? 0 : -h, o = { duration: up ? 520 : 420, easing: OUT, fill: 'both' }
    run = below.map((el) => el.animate([{ transform: `translate3d(0,${a}px,0)` }, { transform: `translate3d(0,${b}px,0)` }], o))
    run.push(text.animate([{ opacity: up ? 0 : 1 }, { opacity: up ? 1 : 0 }], { duration: up ? 420 : 160, delay: up ? 90 : 0, fill: 'both' }), d.animate([{ clipPath: `inset(0 0 ${-a}px 0)` }, { clipPath: `inset(0 0 ${-b}px 0)` }], o))
    const mine = run; run[0].onfinish = () => { if (mine !== run) return; d.open = up; mine.forEach((x) => x.cancel()); run = [] }
  }
})

// ---------- поява блоків
if (!calm.matches) {
  const rv = new IntersectionObserver((l) => { let n = 0; for (const e of l) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.style.setProperty('--i', n++); e.target.classList.add('in'); rv.unobserve(e.target); if (e.target.matches('.m-btn')) setTimeout(() => e.target.classList.add('done'), 1400) } }, { rootMargin: '0px 0px -2% 0px' })
  $$('.m-rv').forEach((e) => rv.observe(e))
}
for (const id of ['mScene', 'mTrack', 'mVeil', 'mFinal']) io.observe(document.getElementById(id))

// ---------- адреса з якорем: тарифи, демо й голос тепер у панелях
const PANEL = { '#pricing': 'plans', '#demo': 'demo', '#voice': 'voice' }
if (kept) requestAnimationFrame(() => { if (Math.abs(scrollY - kept.y) > 2) scrollTo({ top: kept.y, behavior: 'instant' }) })
else if (PANEL[location.hash]) sheet.open(PANEL[location.hash], $('.m-burger'))
else if (location.hash.length > 1) { const el = document.getElementById(location.hash.slice(1)); if (el) requestAnimationFrame(() => { scrollTo({ top: el.offsetTop, behavior: 'instant' }); show(el) }) }

root.dataset.ready = '1'
if (import.meta.env.DEV) import('./track.js').then((m) => { window.__fsm = { log: m.log, link, sheet, steps, wave, demo } })
