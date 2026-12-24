// Телефон: ті самі шість секцій і ті самі 3D-моделі, але свій сценарій для вертикального екрана
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { createScene, S } from './scene.js'
import { mobileScene } from './mobile-scene.js'
import { initHero, drawHeroWave } from './hero.js'
import { initMobileDemo } from './mobile-demo.js'
import { initVoice } from './voice.js'
import { planLight } from './light.js'
import { QA } from './doc.js'

gsap.registerPlugin(SplitText)
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
history.scrollRestoration = 'manual'
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
Object.assign(S, { k: 0, k2: 0, fly: -1, grid: 1 })

// Екран у сталих одиницях: адресний рядок ховається й з'являється, а верстка не стрибає
const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:100svh;visibility:hidden;pointer-events:none'; document.body.append(probe)
const lvh = probe.cloneNode(); lvh.style.height = '100lvh'; document.body.append(lvh)
let U = probe.offsetHeight || innerHeight
const fit = () => document.documentElement.classList.toggle('short', U / Math.min(innerWidth, U / 1.45) < 1.94)
fit()
$('#v1').poster = './media/silk-mobile.jpg'

// ---------- вміст, якого немає на комп'ютері
$$('[data-m]').forEach((e) => { e.innerHTML = e.dataset.m })
$('#listQ').innerHTML = [12, 13, 14, 15].map((i) => `<li${i === 13 ? ' class="on"' : ''}><span>${QA[i].n}. ${QA[i].q}</span><em>с. ${QA[i].page}</em></li>`).join('')
const cell = $$('.cmp .cr:not(.ch)').map((r) => [...r.children].map((c) => c.textContent)), [bad, us] = $$('.ch > div')
const use = (n) => `<svg class="ic"><use href="#i-${n}"/></svg>`
$('#mcmp').innerHTML = `<div class="mcard"><b>${use('warn')}${$('b', bad).textContent}</b><p class="fk">${$('p', bad).textContent}</p><small>${$('small', bad).textContent}</small></div>
  <div class="mcard good"><b><svg class="lg" viewBox="0 0 40 24"><use href="#logo"/></svg>${$('b', us).textContent}</b><p>${$('p', us).textContent}</p><small>${$('small', us).textContent}</small></div>
  <div class="acc">${cell.map(([h, a, b], i) => `<div class="ac${i ? '' : ' on'}"><button aria-expanded="${!i}" aria-controls="ac${i}">${h}${use('dn')}</button><div id="ac${i}"${i ? ' inert' : ''}><dl><dt>ШІ-асистент</dt><dt>Forma Sense</dt><dd>${a}</dd><dd>${b}</dd></dl></div></div>`).join('')}</div>`
const acs = $$('.ac'); acs.forEach((a) => $('button', a).addEventListener('click', () => { const on = !a.classList.contains('on'); acs.forEach((x) => { const v = x === a && on; x.classList.toggle('on', v); $('button', x).setAttribute('aria-expanded', v); $('div', x).inert = !v }) }))

const bar = $('.loader i')
await Promise.all([400, 500, 600].map((w) => document.fonts.load(`${w} 20px "Onest Variable"`, 'Яїє Aa1')))
// місця у верстці, до яких прив'язане 3D (без трансформацій)
const box = (el) => { let x = 0, y = 0, e = el; while (e && !e.classList.contains('stage')) { x += e.offsetLeft + (e !== el ? e.clientLeft : 0); y += e.offsetTop + (e !== el ? e.clientTop : 0); e = e.offsetParent } return { x, y, w: el.offsetWidth, h: el.offsetHeight } }
const slots = { hero: $('#heroWave'), wide: $('.voice-a .slot') }; $$('[data-slot]').forEach((e) => { slots[e.dataset.slot] = e })
const ms = mobileScene((n) => box(slots[n]), () => lvh.offsetHeight || innerHeight)
const world = await createScene($('#gl'), null, ms)

// ---------- прокрутка: 1 одиниця = 1 висота екрана
const P = { hero: 0, mic: 1.05, parts: 2.1, wave: 3.02, s1: 3.8, s2: 4.74, s3: 5.54, s4: 6.24, s5: 7.12, demo: 7.98, cmp: 8.94, price: 9.88, end: 10.9 }
// де можна зупинитися: між цими проміжками йдуть лише переходи
const HOLD = [[0, 0.03], [0.98, 1.36], [2.02, 2.36], [2.94, 3.2], [3.68, 4.0], [4.64, 4.92], [5.44, 5.68], [6.14, 6.42], [6.98, 7.22], [7.82, 8.2], [8.8, 9.22], [9.72, 10.1], [10.84, 10.9]]
const END = P.end, stops = ['s1', 's2', 's3', 's4', 's5']
const size = () => { U = probe.offsetHeight || innerHeight; fit(); $('#main').style.height = `${END * U + (lvh.offsetHeight || innerHeight)}px` }
size()
const lenis = new Lenis({ lerp: calm ? 1 : 0.1, autoRaf: false }); lenis.stop()
const goTo = (t, dur) => { const d = Math.abs(t - scrollY / U); lenis.scrollTo(t * U, { force: true, duration: calm ? 0 : dur ?? gsap.utils.clamp(0.8, 2.8, 0.75 + d * 0.32), easing: (x) => x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2 }) }
$$('[data-to]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); menu(false); goTo(P[a.dataset.to]) }))
$('.brand').addEventListener('click', (e) => { e.preventDefault(); menu(false); goTo(0) })
let toastT; const toast = (s) => { const t = $('#toast'); t.textContent = s; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800) }
$$('[data-soon]').forEach((b) => b.addEventListener('click', () => toast(b.dataset.soon)))
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const url = location.origin + location.pathname
  try { await navigator.clipboard.writeText(url) } catch { const i = document.createElement('textarea'); i.value = url; i.style.cssText = 'position:fixed;opacity:0'; document.body.append(i); i.select(); document.execCommand('copy'); i.remove() }
  toast('Посилання скопійовано')
}))

// ---------- меню
const burger = $('#burger'), menuEl = $('#menu'), mt = gsap.timeline({ paused: true })
mt.fromTo(menuEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' }, 0)
  .fromTo(['.menu .cap', '.menu li', '.menu .btn', '.menu .mfacts'], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.045, ease: 'power3.out' }, 0.08)
function menu(on) {
  if (on === burger.classList.contains('x')) return
  burger.classList.toggle('x', on); burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? 'Закрити меню' : 'Меню'); menuEl.inert = !on; $('#main').inert = on
  document.documentElement.classList.toggle('lock', on); on ? mt.timeScale(1).play() : mt.timeScale(2).reverse()
}
burger.addEventListener('click', () => menu(!burger.classList.contains('x')))
addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false) })

// ---------- таймлайн
const T = gsap.timeline({ defaults: { ease: 'none' }, paused: true })
const splits = new Map($$('.split').map((h) => [h, new SplitText(h, { type: 'lines', mask: 'lines' }).lines]))
const head = (h, tin, tout, d = 0.2) => {
  const l = splits.get(typeof h === 'string' ? $(h) : h)
  if (tin != null) T.fromTo(l, { yPercent: 126 }, { yPercent: 0, duration: d, stagger: d * 0.25, ease: 'power3.out' }, tin)
  if (tout != null) T.to(l, { yPercent: -112, duration: d * 0.7, stagger: d * 0.12, ease: 'power2.in' }, tout)
}
const show = (el, tin, d = 0.16, y = 30) => T.fromTo(el, { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, duration: d, ease: 'power2.out' }, tin)
const hide = (el, t, d = 0.12, y = -24) => T.to(el, { autoAlpha: 0, y, duration: d, ease: 'power2.in' }, t)

// 1. Огляд: хвиля виривається з вікна
T.to('.hero-copy', { y: -40, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, 0.05)
  .to('#overview .facts', { autoAlpha: 0, y: 30, duration: 0.18 }, 0.04)
  .to('.win-wrap', { scale: 1.16, y: -60, autoAlpha: 0, duration: 0.36, ease: 'power2.in' }, 0.12)
  .to(S, { wave: 1, duration: 0.16 }, 0.16).to(S, { f: 1, duration: 0.56, ease: 'power1.inOut' }, 0.26)
  .to('#v1', { opacity: 0.5, duration: 0.5 }, 0.2)

// 2. Голос
T.set(S.mic, { on: 1 }, 0.4).fromTo(S, { fly: -1 }, { fly: 0, duration: 0.56, ease: 'power3.out' }, 0.42).fromTo(S.mic, { ry: -2 }, { ry: -0.4, duration: 0.6, ease: 'power3.out' }, 0.42)
  .to(S, { waveDim: 0.7, duration: 0.3 }, 0.5).to(S, { wall: 0.9, duration: 0.5 }, 0.5)
head('.voice-a .split', 0.64, 1.38)
const words = new SplitText('#speech', { type: 'words' }).words
show('#speech', 0.72); T.to(words, { opacity: 1, duration: 0.04, stagger: 0.016 }, 0.78); hide('#speech', 1.38)
show('.microw', 0.78); hide('.microw', 1.38); show('.voice-a .next', 0.84); hide('.voice-a .next', 1.38)
T.fromTo(S.mic, { ry: -0.4 }, { ry: 0.5, duration: 1.1, ease: 'sine.inOut', immediateRender: false }, 1.06)
  .to(S, { waveDim: 0, duration: 0.3, ease: 'sine.inOut' }, 1.36).to(S, { k: 1, k2: 1, duration: 0.56, ease: 'sine.inOut' }, 1.4)
head('.voice-b .split', 1.62, 2.4); show('.voice-b .lead', 1.72); hide('.voice-b .lead', 2.38); show('.voice-b .next', 1.84); hide('.voice-b .next', 2.38)
const tags = $$('.tag'); T.set('.tags', { autoAlpha: 1 }, 1.6)
tags.forEach((t, i) => T.fromTo($('i', t), { scaleX: 0 }, { scaleX: 1, duration: 0.1, ease: 'power2.out' }, 1.76 + i * 0.05).fromTo($('p', t), { autoAlpha: 0, x: 14 }, { autoAlpha: 1, x: 0, duration: 0.12, ease: 'power2.out' }, 1.8 + i * 0.05).to(t, { autoAlpha: 0, duration: 0.08 }, 2.36 + i * 0.015))
T.to(S, { k2: 0, duration: 0.28, ease: 'sine.inOut' }, 2.36).to(S, { fly: -1.1, duration: 0.34, ease: 'power2.in' }, 2.44).set(S.mic, { on: 0 }, 2.79).to(S, { wall: 0, duration: 0.3 }, 2.44)
  .to(S, { waveDim: 1, duration: 0.24, ease: 'sine.inOut' }, 2.44).to(S, { f: 2, duration: 0.42, ease: 'power1.inOut' }, 2.52)
head('.reveal', 2.7, 3.22); show('.rv .lead', 2.78); hide('.rv .lead', 3.22); show('.rv .btn', 2.82); hide('.rv .btn', 3.22)

// 3. Як це працює
const steps = $$('.step'), rail = $$('.rail li'), at = [3.36, 4.16, 5.04, 5.78, 6.6], out = [4.02, 4.94, 5.7, 6.44, 7.28]
show(['.stepn', '.rail'], 3.3); show('.foot', 3.36, 0.16, 40); hide(['.stepn', '.rail'], 7.28); hide('.foot', 7.28, 0.12, 40)
steps.forEach((s, i) => {
  head($('.split', s), at[i], out[i]); T.set(s, { autoAlpha: 1 }, at[i] - 0.02).set(s, { autoAlpha: 0 }, out[i] + 0.2)
  ;[...s.children].slice(1).filter((c) => !c.classList.contains('slot')).forEach((c, n) => { show(c, at[i] + 0.08 + n * 0.05); hide(c, out[i]) })
  T.fromTo(rail[i], { '--p': 0 }, { '--p': 1, duration: 0.2, ease: 'power2.inOut' }, at[i])
})
T.to(S, { f: 3, duration: 0.42, ease: 'power1.inOut' }, 3.22).to(S, { f: 4, duration: 0.4, ease: 'power1.inOut' }, 3.98)
// 24 сторінки складаються у список запитань
show('#listCard', 4.38, 0.2, 40); hide('#listCard', 4.94); T.to(S, { grid: 0, duration: 0.18, ease: 'sine.inOut' }, 4.36)
const cnt = { v: 0 }; T.fromTo(cnt, { v: 0 }, { v: 1, duration: 0.2, onUpdate: () => { $('#listN').textContent = `${Math.round(cnt.v * 42)} ${cnt.v > 0.98 ? 'запитання' : 'запитань'}`; $('#listPage').textContent = `${Math.max(1, Math.round(cnt.v * 24))} / 24` } }, 4.42)
  .fromTo('#listBar', { scaleX: 0 }, { scaleX: 1, duration: 0.2 }, 4.42).fromTo('#listOk', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 4.6).fromTo('#listQ li', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.08, stagger: 0.03 }, 4.46)
T.to(S, { f: 5, duration: 0.36, ease: 'power1.inOut' }, 4.92)
T.fromTo(new SplitText('#say', { type: 'words' }).words, { opacity: 0.14 }, { opacity: 1, duration: 0.04, stagger: 0.016 }, 5.26)
T.to(S, { f: 5.45, duration: 0.18 }, 5.68)
$$('.map u').forEach((e, i) => T.fromTo(e, { '--s': '0%' }, { '--s': '100%', duration: 0.1 }, 5.98 + i * 0.06))
$$('.pair').forEach((p, i) => T.fromTo(p.children[0], { opacity: 0 }, { opacity: 1, duration: 0.05 }, 6 + i * 0.06).fromTo(p.children[1], { scaleX: 0 }, { scaleX: 1, duration: 0.1, ease: 'power2.inOut' }, 6.02 + i * 0.06).fromTo(p.children[2], { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.06 }, 6.08 + i * 0.06))
T.to(S, { f: 6, duration: 0.4, ease: 'power1.out' }, 6.44).to(S, { wall: 0.75, duration: 0.3 }, 6.46).to(S, { lit: 1, duration: 0.36, ease: 'sine.inOut' }, 6.54).to(S, { hl: 1, duration: 0.18 }, 6.84)

// 4. Демо: сторінка 8 згортається у картку відповіді
T.to(S, { f: 7, duration: 0.42, ease: 'sine.inOut' }, 7.26).to(S, { wall: 0, duration: 0.2 }, 7.24).to(S, { lit: 0.55, duration: 0.3, ease: 'sine.inOut' }, 7.38)
head('.demo-head .split', 7.4, 8.22)
show('#mdForm', 7.48); T.fromTo('#mdCard', { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: 0.18, ease: 'power2.out' }, 7.5).fromTo('#mdBody', { opacity: 0 }, { opacity: 1, duration: 0.12 }, 7.6)
show('#mdTry', 7.62); show('#md > .note', 7.66); hide('#md', 8.36, 0.08, 0)
// чотири риски логотипа змітають екран
T.set(S.logo, { on: 1, mode: 0 }, 8.16).fromTo(S.logo, { p: 0 }, { p: 1, duration: 0.6, ease: 'power1.inOut' }, 8.17).set(S.logo, { on: 0 }, 8.78)

// 5. Порівняння грає у власному темпі
const C = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
C.fromTo(splits.get($('#compare .split')), { yPercent: 126 }, { yPercent: 0, duration: 1.1 }, 0).fromTo('#mcmp > .mcard', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.12 }, 0.1)
  .fromTo('.ac', { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.06 }, 0.35)
T.to('#compare .stage', { autoAlpha: 0, y: -60, duration: 0.2, ease: 'power1.in' }, 9.24)

// 6. Тарифи і фінал
T.to('#v1', { opacity: 1, duration: 0.3 }, 9.3)
head('.price-head .split', 9.38, 10.12)
T.fromTo('.plan', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.2, stagger: 0.035, ease: 'power3.out' }, 9.42); show('.buy', 9.58)
hide('.buy', 10.1, 0.1, 30); T.to('.plan', { autoAlpha: 0, y: -50, duration: 0.12, stagger: 0.02, ease: 'power2.in' }, 10.12).set('.price-wrap', { autoAlpha: 0 }, 10.36)
  .set(S.logo, { on: 1, mode: 1, p: 0, ry: -1.3 }, 10.2).fromTo(S.logo, { p: 0, ry: -1.3 }, { p: 1, ry: 0, duration: 0.56, ease: 'sine.out', immediateRender: false }, 10.2)
head('.final .split', 10.46, null, 0.24); show('.final .cta', 10.58); show('.final .note', 10.64); show('.final .facts', 10.62, 0.18, 40)
T.fromTo('#prog', { scaleX: 0 }, { scaleX: 1, duration: END }, 0).fromTo('.nav', { '--sh': 0 }, { '--sh': 1, duration: 0.2 }, 0.1); T.set({}, {}, END)

// ---------- тарифи, кроки
const plans = $$('.plan'), pick = (p) => plans.forEach((x) => { x.classList.toggle('on', x === p); x.setAttribute('aria-pressed', x === p) })
plans.forEach((p) => p.addEventListener('click', () => pick(p))); pick(plans[0]); const shine = planLight(plans)
const names = ['Аналіз', 'Розпізнавання', 'Пошук', 'Відповідь', 'Спробувати демо']; let st = 0
$('#stepNext').addEventListener('click', () => goTo(st < 4 ? P[stops[st + 1]] : P.demo)); $('#stepBack').addEventListener('click', () => goTo(st ? P[stops[st - 1]] : P.wave))
rail.forEach((r, i) => { const b = $('button', r); b.setAttribute('aria-label', b.textContent); b.addEventListener('click', () => goTo(P[stops[i]])) })

// ---------- м'яка зупинка: після прокрутки екран сам доходить до найближчого готового кадру
let touch = false, idle = 0, lastY = 0, rest = 0
addEventListener('touchstart', () => { touch = true; if (lenis.isScrolling === 'smooth') { lenis.stop(); lenis.start() } }, { passive: true }); for (const e of ['touchend', 'touchcancel']) addEventListener(e, () => { touch = false; idle = 0 }, { passive: true })
function settle(dt) {
  const y = scrollY; if (touch || Math.abs(y - lastY) > 0.5 || lenis.isScrolling === 'smooth' || calm) { idle = 0; lastY = y; return }
  idle += dt; if (idle < 0.16 || idle > 1) return
  const n = y / U, i = HOLD.findIndex(([a, b]) => n >= a - 0.004 && n <= b + 0.004)
  if (i >= 0 || n >= END - 0.06) { rest = n; return }
  // рух понад 6% екрана веде до наступного кадру в той самий бік, менший повертає назад
  const dir = Math.abs(n - rest) < 0.06 ? Math.sign(rest - n) : Math.sign(n - rest), k = dir > 0 ? HOLD.find(([a]) => a > n) : HOLD.findLast(([, b]) => b < n)
  if (!k) return
  const to = dir > 0 ? k[0] + 0.01 : k[1] - 0.01; idle = 2; rest = to; goTo(to, gsap.utils.clamp(0.5, 1.3, 0.45 + Math.abs(to - n) * 1.1))
}

// ---------- кадр
let pos = 0; const gl = $('#gl'), v1 = $('#v1'), level = initVoice()
const play = (v, on) => { if (calm) return; if (on && v.paused) v.play().catch(() => {}); else if (!on && !v.paused) v.pause() }
initHero(); initMobileDemo()
gsap.ticker.lagSmoothing(0)
const wrap = $('.win-wrap'); let wrapD = 0; const offset = () => { const a = box(slots.hero), b = box(wrap); wrapD = a.y + a.h / 2 - b.y - b.h / 2 }; offset()
let last = document.timeline.currentTime, ready = false
const ptr = { x: 0 }; addEventListener('pointermove', (e) => { ptr.x = e.clientX / innerWidth * 2 - 1 }, { passive: true })
gsap.ticker.add(() => {
  const stamp = document.timeline.currentTime, msec = Math.max(0, stamp - last), t = stamp / 1000; last = stamp
  const dt = Math.min(msec / 1000, 0.1); lenis.raf(stamp)
  const goal = gsap.utils.clamp(0, END, scrollY / U), d = goal - pos
  if (calm || Math.abs(d) < 0.00004) { if (pos !== goal) { pos = goal; T.time(pos) } } else { pos += d * (1 - Math.exp(-dt * 11)); T.time(pos) }
  const n = pos; S.mx += ((touch ? ptr.x : Math.sin(t * 0.5) * 0.5) - S.mx) * Math.min(1, dt * 3); level(dt); if (ready) settle(dt)
  if (n < 0.5) drawHeroWave(t)
  play(v1, n < 0.9 || n > 9.2)
  const s = Math.max(0, at.findLastIndex((a) => n >= a - 0.02)); if (s !== st) { st = s; $('#stepN').textContent = `0${st + 1} / 05`; $('#stepNext span').textContent = names[st] }
  if (n > 8.42) { if (C.paused() || C.reversed()) n > 9.5 ? C.progress(1).pause() : C.play() } else if (n < 8.36 && C.progress() > 0) C.progress(0).pause()
  if (n > 9.3 && n < 10.4) shine(t, dt, calm)
  if (n < 0.9) { const y = +gsap.getProperty(wrap, 'y'), k = +gsap.getProperty(wrap, 'scale'); S.hy = y + wrapD * (k - 1) } // 3D-хвиля їде разом із вікном
  ms.place()
  if (n > 1.6 && n < 2.5) { const col = ms.colX(); tags.forEach((g) => { const c = g.dataset.part, [x, y] = world.project(c, c === 'head' ? [0.5, 0.6, 0] : c === 'core' ? [0.33, -0.62, 0] : [0.5, -0.8, 0]); g.style.transform = `translate(${x}px,${y}px) translateY(-1.1rem)`; g.style.setProperty('--w', `${Math.max(12, col - x)}px`) }) }
  world.adapt(msec); gl.style.zIndex = (n > 7.4 && n < 7.72) || (n > 8.14 && n < 8.8) ? 3 : 1
  world.render(t, dt)
})
// висота змінюється через адресний рядок, тому перебудова лише коли справді змінився екран
let rz, was = [innerWidth, U]; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const now = [innerWidth, probe.offsetHeight]; if (now[0] === was[0] && now[1] === was[1]) return; was = now; const n = pos; size(); offset(); world.resize(); scrollTo(0, n * U) }, 150) })

// ---------- вхід
for (const a of [0.5, 1.2, 2.1, 3, 3.8, 4.3, 5.5, 6.2, 7, 7.5, 7.56, 7.6, 7.66, 8, 8.5, 9.45, 9.55, 9.64, 9.9, 10.8]) { T.time(a); if (a > 9 && a < 10) shine(1, 0.016, calm); ms.place(); world.render(1, 0.016); await new Promise((r) => requestAnimationFrame(r)) }
T.time(0); await new Promise((r) => requestAnimationFrame(r))
const full = bar.animate([{ transform: getComputedStyle(bar).transform }, { transform: 'scaleX(1)' }], { duration: calm ? 1 : 520, easing: 'cubic-bezier(.35,0,.15,1)', fill: 'forwards' })
await Promise.race([full.finished, new Promise((r) => setTimeout(r, 900))])
document.body.classList.remove('loading'); scrollTo(0, 0)
gsap.timeline({ onComplete: () => $('.loader').remove() })
  .to('.loader svg', { scale: 0.7, autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 0.1).to(bar, { autoAlpha: 0, duration: 0.2 }, 0.1).to('.loader', { autoAlpha: 0, duration: 0.45 }, 0.45)
  .from('.bg', { opacity: 0, duration: 1.4, ease: 'power2.out' }, 0.5)
  .from(new SplitText('h1', { type: 'chars', mask: 'chars' }).chars, { yPercent: 110, duration: 0.9, stagger: 0.03, ease: 'power4.out' }, 0.55)
  .from(['.kicker', '.hero-copy .lead', '.hero-copy .cta', '.hero-copy .note'], { opacity: 0, y: 22, duration: 0.8, stagger: 0.07, ease: 'power3.out' }, 0.65)
  .from('#heroWin', { opacity: 0, y: 40, duration: 0.9, ease: 'power3.out' }, 0.7)
  .call(() => { ready = true; lenis.start(); document.documentElement.dataset.ready = '1' }, null, 0.9)
if (import.meta.env.DEV) window.__fs = { S, T, lenis, world, goTo, P, HOLD, get U() { return U }, now: () => pos }
