// Мобільна сторінка: звичайна прокрутка, без Three.js і GSAP. Анімація довантажується лише за натисканням
import { restorePlan, savePlan, planById, handoffLink } from './plans.js'
import { initMobileDemo } from './mobile-demo.js'
import { track } from './track.js'
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)]
initMobileDemo()

// ---------- меню
const btn = $('#mMenuBtn'), menu = $('#mMenu')
const setMenu = (on, back) => { menu.hidden = !on; btn.setAttribute('aria-expanded', on); if (back) btn.focus() }
btn.onclick = () => setMenu(menu.hidden)
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false) })
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false, true) })
document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !e.target.closest('.m-head')) setMenu(false) })
menu.addEventListener('focusout', (e) => { if (e.relatedTarget && !e.relatedTarget.closest('.m-head')) setMenu(false) })

// ---------- тарифи
const form = $('#mPlans'); let plan = restorePlan()
const paint = () => { const s = `${plan.name} · ${plan.price}`; $('#mSum').textContent = s; $('#mSheetPlan').textContent = s }
form.elements.plan.value = plan.id; paint()
form.addEventListener('change', () => { plan = planById(form.elements.plan.value); paint(); savePlan(plan.id); track('plan_select', { plan: plan.id }) })
form.addEventListener('submit', (e) => e.preventDefault())
const seen = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { seen.disconnect(); track('pricing_view', { plan: plan.id }) } }, { threshold: 0.3 })
seen.observe($('#mPlans fieldset'))

// ---------- «Зберегти для ПК»
const sheet = $('#mSheet'), stat = $('#mStat'), url = $('#mUrl'); let from = null
const link = () => handoffLink(plan.id, new URL(import.meta.env.BASE_URL, location.href))
const openSheet = (b) => {
  from = b; stat.textContent = ''; url.hidden = true; url.value = link(); $('#mShare').hidden = !navigator.share
  if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', '')
  history.pushState({ ...history.state, sheet: true }, '')
}
const shut = () => { if (!sheet.open) return; if (sheet.close) sheet.close(); else sheet.removeAttribute('open'); from?.focus({ preventScroll: true }) }
const back = () => { if (history.state?.sheet) history.back(); else shut() } // хрестик і Escape йдуть тим самим шляхом, що й кнопка «Назад»
$$('[data-save]').forEach((b) => { b.onclick = () => openSheet(b) })
$('#mSheetX').onclick = back
sheet.addEventListener('cancel', (e) => { e.preventDefault(); back() })
sheet.addEventListener('close', () => { if (history.state?.sheet) history.back() })
sheet.addEventListener('click', (e) => { if (e.target === sheet) back() })
addEventListener('popstate', () => { if (!history.state?.sheet) shut() })
if (history.state?.sheet) { const { sheet: _, ...rest } = history.state; history.replaceState(rest, '') } // перезавантаження з відкритою панеллю
$('#mShare').onclick = async () => {
  stat.textContent = ''; track('share_open', { plan: plan.id })
  try { await navigator.share({ title: 'Forma Sense', text: `Forma Sense для Windows: ${plan.name}, ${plan.price}`, url: link() }) }
  catch (e) { if (e.name !== 'AbortError') manual('Не вдалося відкрити меню. Скопіюйте посилання.') } // закрите меню не є ні успіхом, ні помилкою
}
const manual = (s) => { stat.textContent = s; url.hidden = false; url.focus(); url.select() }
$('#mCopy').onclick = async () => {
  stat.textContent = ''
  try { await navigator.clipboard.writeText(link()); stat.textContent = 'Посилання скопійовано.'; track('copy_success', { plan: plan.id }) }
  catch { manual('Браузер не дав скопіювати. Виділіть посилання й скопіюйте вручну.') }
}
url.onclick = () => url.select()

// ---------- анімація за бажанням
const stage = $('#mStage'), play = $('#mPlay'), ctl = $('#mCtl'), note = $('#mStageNote'), poster = $('#mPoster'), pauseB = $('#mPause')
const calm = matchMedia('(prefers-reduced-motion: reduce)'); let story = null, busy = false, still = poster.getAttribute('src')
const steps = $$('#mSteps li'), step = (k) => steps.forEach((l, i) => l.classList.toggle('on', i === k))
const icon = (on) => { pauseB.querySelector('use').setAttribute('href', on ? '#i-pause' : '#i-play'); pauseB.setAttribute('aria-label', on ? 'Пауза' : 'Продовжити') }
const label = (s) => { play.querySelector('span').textContent = s }
// без руху або без WebGL показується той самий фінал одним кадром
const frame = (s) => { const last = poster.dataset.last; poster.src = last ? still : './media/page-poster.webp'; poster.alt = last ? 'Мікрофон Forma Sense з матового металу' : 'Сторінка 8 документа з виділеною відповіддю'; if (last) delete poster.dataset.last; else poster.dataset.last = 1; label(last ? 'Показати результат' : 'Показати мікрофон'); note.textContent = s || '' }
const modeLabel = () => { if (!story && !busy && !poster.dataset.last) label(calm.matches ? 'Показати результат' : 'Переглянути анімацію') }
modeLabel(); calm.addEventListener('change', modeLabel)
const close = (focus) => {
  busy = false; story?.dispose(); story = null; stage.classList.remove('run'); ctl.hidden = $('#mBar').hidden = true; play.hidden = false; step(-1); modeLabel(); if (focus) play.focus({ preventScroll: true })
}
let broken = false
play.onclick = async () => {
  if (busy) return
  if (calm.matches || broken || poster.dataset.last) return frame()
  busy = true; note.textContent = ''; label('Завантаження…'); play.setAttribute('aria-busy', 'true')
  try {
    const { createStory } = await import('./story.js')
    const s = await createStory(stage, { step, bar: $('#mBar'), state: icon, lost: () => { broken = true; close(); frame('Анімація зупинилася. Ось її останній кадр.') } })
    story = s; stage.classList.add('run'); play.hidden = true; ctl.hidden = $('#mBar').hidden = false; pauseB.focus({ preventScroll: true })
    if (onScreen) s.play()
  } catch (e) { console.warn('Анімація недоступна', e); broken = true; busy = false; close(); frame('Анімація недоступна на цьому пристрої. Ось її останній кадр.') }
  busy = false; play.removeAttribute('aria-busy'); if (!story && !broken) modeLabel()
}
pauseB.onclick = () => story?.toggle(); $('#mAgain').onclick = () => story?.restart(); $('#mClose').onclick = () => close(true)
let onScreen = true
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (!onScreen) story?.pause() }, { threshold: 0.15 }).observe(stage)
document.addEventListener('visibilitychange', () => { if (document.hidden) story?.pause() })
addEventListener('pagehide', () => story?.pause())

document.documentElement.dataset.ready = '1'
if (import.meta.env.DEV) import('./track.js').then((m) => { window.__fsm = { log: m.log, get story() { return story }, link } })
