import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { createScene, S } from './scene.js'
import { initHero, drawHeroWave } from './hero.js'
import { initDemo } from './demo.js'
import { planLight } from './light.js'
import { initVoice } from './voice.js'
import { planFromQuery, planById, isHandoff } from './plans.js'
import { track } from './track.js'
import { keepPlace } from './place.js'
import { initVeil } from './veil.js'
import { initScrub } from './scrub.js'

gsap.registerPlugin(ScrollTrigger, SplitText)
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
history.scrollRestoration = 'manual'
const END = 12.35
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
// посилання з телефона: ?from=mobile&plan=7d#pricing. Без дійсного плану сайт відкривається як завжди
const linked = planFromQuery(location.search), PRICE = 11.1

const bar = $('.loader i')
// оновлення сторінки повертає на те саме місце; поки сайт завантажується, збережене не чіпаємо
let begun = false; const kept = keepPlace('fs-place', () => begun ? trip ? trip.t : +pos.toFixed(4) : null)
await Promise.all([400, 500, 600].map((w) => document.fonts.load(`${w} 20px "Onest Variable"`, 'Яїє Aa1')))
// Місця в DOM, до яких 3D прив’язується піксель у піксель (без урахування трансформацій)
const box = (el) => { let x = 0, y = 0, e = el; while (e && !e.classList.contains('stage')) { x += e.offsetLeft + (e.clientLeft && e !== el ? e.clientLeft : 0); y += e.offsetTop + (e.clientTop && e !== el ? e.clientTop : 0); e = e.offsetParent } return { x, y, w: el.offsetWidth, h: el.offsetHeight } }
const world = await createScene($('#gl'), { wave: () => box($('#heroWave')), view: () => box($('#book')), eye: () => box($('#eyeBox')) })

// ---------- плавний скрол
const lenis = new Lenis({ lerp: calm ? 1 : 0.075, wheelMultiplier: 0.9, autoRaf: false })
lenis.on('scroll', ScrollTrigger.update)
lenis.stop()
const glide = (t, dur) => { const cur = scrollY / innerHeight, d = Math.abs(t - cur); lenis.scrollTo(t * innerHeight, { duration: calm ? 0 : dur ?? gsap.utils.clamp(0.9, 3.2, 0.7 + d * 0.38), easing: (x) => x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2 }) }
// миттєво стати на позицію t без проходження сцен
const jump = (t) => { const y = rail0.start + (rail0.end - rail0.start) * t / END; scrollTo(0, y); lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); pos = t; T.time(t) }
// Навігація до далекого розділу: риски логотипа закривають екран, під ними сторінка стає на місце, і розділ проявляється власною появою.
// Сусідній крок просто догортається.
let trip = null
const goTo = (t) => {
  if (trip) { if (!trip.landed) trip.t = t; return }
  if (Math.abs(t - pos) < 0.9) return glide(t)
  if (calm) return jump(t)
  const bars = $$('.wipe i'); trip = { t, landed: false }; lenis.stop()
  gsap.timeline({ onComplete: () => { gsap.set('.wipe', { visibility: 'hidden' }); trip = null } })
    .set('.wipe', { visibility: 'visible' }).fromTo(bars, { x: '118vw' }, { x: 0, duration: 0.5, stagger: 0.055, ease: 'power3.inOut' }, 0)
    .call(() => { trip.landed = true; jump(trip.t + (trip.t ? -0.2 : 0.12)) }).to({}, { duration: 0.09 }) // кадр нового місця готується під рисками
    .call(() => { lenis.start(); lenis.scrollTo(trip.t * innerHeight, { duration: 1.15, easing: (x) => 1 - (1 - x) ** 3 }) })
    .to(bars, { x: '-118vw', duration: 0.62, stagger: 0.055, ease: 'power3.inOut' })
}
$$('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goTo(+a.dataset.go) }))
let toastT; const toast = (s) => { const t = $('#toast'); $('span', t).textContent = s; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200) }
$$('[data-soon]').forEach((b) => b.addEventListener('click', () => toast(b.dataset.soon)))

// ---------- головний таймлайн: 1 одиниця = 1 висота екрана
const T = gsap.timeline({ defaults: { ease: 'none' }, paused: true })
// ScrollTrigger задає межі, а позицію веде власне згладжування: вбудований scrub перезапускає твін на кожну подію і смикається
const rail0 = ScrollTrigger.create({ trigger: '#main', start: 'top top', end: 'bottom bottom' })
let pos = 0, rz = 0
const follow = (dt) => {
  if (rz) return
  const goal = gsap.utils.clamp(0, END, (lenis.animatedScroll - rail0.start) / Math.max(1, rail0.end - rail0.start) * END), d = goal - pos
  if (calm || Math.abs(d) < 0.00004) { if (pos === goal) return; pos = goal } else pos += d * (1 - Math.exp(-dt * 8.5))
  T.time(pos)
}
// Смуга прогресу: при прокрутці показує позицію, а під час переходу рушає одразу з кліком і м'яко доїжджає до нового місця
const prog = $('#prog'); let far = false, bar0 = -1, vel = 0, soft = 0
const progress = (dt) => {
  let v = pos
  if (trip) { far = true; soft = 0.36 } else if (far) soft = Math.max(0.05, soft - dt * 0.5)
  if (far && dt) { // пружина без перельоту: плавний початок, плавний кінець, ціль можна змінити на ходу
    const goal = trip ? trip.t : pos, w = 2 / soft, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x ** 3), d = bar0 - goal, q = (vel + w * d) * dt
    vel = (vel - w * q) * k; v = goal + (d + q) * k
    if (!trip && Math.abs(v - pos) < 0.003) { far = false; vel = 0; v = pos }
  } else if (far) v = bar0
  if (v !== bar0) { bar0 = v; prog.style.transform = `scaleX(${gsap.utils.clamp(0, 1, v / END)})` }
}
const splits = new Map($$('.split').map((h) => [h, new SplitText(h, { type: 'lines', mask: 'lines' }).lines]))
const head = (h, tin, tout, d = 0.2) => {
  const l = splits.get(typeof h === 'string' ? $(h) : h)
  if (tin != null) T.fromTo(l, { yPercent: 126 }, { yPercent: 0, duration: d, stagger: d * 0.28, ease: 'power3.out' }, tin)
  if (tout != null) T.to(l, { yPercent: -112, duration: d * 0.8, stagger: d * 0.18, ease: 'power2.in' }, tout)
}
const show = (el, tin, d = 0.12, y = 34) => T.fromTo(el, { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, duration: d, ease: 'power2.out' }, tin)
const hide = (el, t, d = 0.1, y = -26) => T.to(el, { autoAlpha: 0, y, duration: d, ease: 'power2.in' }, t)

// 1. Огляд: хвиля виривається з вікна
T.to('.hero-copy', { x: -140, autoAlpha: 0, duration: 0.34, ease: 'power2.in' }, 0.06)
  .to('#overview .facts', { autoAlpha: 0, y: 60, duration: 0.2 }, 0.04)
  .to('.win-wrap', { xPercent: -26, scale: 1.55, duration: 0.6, ease: 'power2.in' }, 0.05)
  .to('.win-wrap', { autoAlpha: 0, duration: 0.2 }, 0.32)
  .to(S, { wave: 1, duration: 0.18 }, 0.14)
  .to(S, { f: 1, duration: 0.55, ease: 'power2.inOut' }, 0.22)
  .fromTo('#v1', { scale: 1, autoAlpha: 1 }, { scale: 1.5, autoAlpha: 0, duration: 0.6, ease: 'power1.in' }, 0.1)

// 2. Голос: вікно програми розкривається на екран, плату і сторінки
T.set(S.dev, { on: 1 }, 0.5)
  .fromTo(S.dev, { y: -6.2, ry: -1.35, rx: -0.5 }, { y: 0.02, ry: 0.36, rx: -0.3, duration: 0.62, ease: 'power3.out' }, 0.52)
  .to(S, { waveDim: 0, clear: 1, duration: 0.4, ease: 'sine.inOut' }, 0.6).to(S, { wall: 1, duration: 0.5 }, 0.62).to(S, { wall: 0, duration: 0.35 }, 2.42).to(S, { wall: 0.8, duration: 0.4 }, 3.1).to(S, { wall: 0, duration: 0.24 }, 6.18)
head('.voice-a .split', 0.86, 1.62)
const words = new SplitText('#speech', { type: 'words' }).words
show('#speech', 0.92, 0.1); T.to(words, { opacity: 1, duration: 0.05, stagger: 0.026 }, 1.02); hide('#speech', 1.62)
show('.srcrow', 1.02); hide('.srcrow', 1.6)
// один безперервний поворот на весь епізод: два накладені твіни давали ривок на початку розкриття
T.fromTo(S.dev, { ry: 0.36, rz: 0 }, { ry: 0.1, rz: -0.24, duration: 0.94, ease: 'sine.inOut', immediateRender: false }, 1.15)
  .fromTo(S.dev, { rx: -0.3 }, { rx: -1.0, duration: 0.86, ease: 'sine.inOut', immediateRender: false }, 1.22)
  .to(S.dev, { ex: 1, s: 0.96, x: 0.42, y: -0.28, duration: 0.58, ease: 'sine.inOut' }, 1.5)
head('.voice-b .split', 1.84, 2.36); show('.voice-b .lead', 1.94); hide('.voice-b .lead', 2.34)
const tags = $$('.tag'); T.set('.tags', { autoAlpha: 1 }, 1.8)
tags.forEach((t, i) => {
  T.fromTo($('i', t), { scaleX: 0 }, { scaleX: 1, duration: 0.1, ease: 'power2.out' }, 1.9 + i * 0.06).fromTo($('p', t), { autoAlpha: 0, x: -20 }, { autoAlpha: 1, x: 0, duration: 0.1, ease: 'power2.out' }, 1.94 + i * 0.06)
    .to(t, { autoAlpha: 0, duration: 0.08 }, 2.32 + i * 0.02)
})
T.to(S.dev, { ex: 0, duration: 0.34, ease: 'sine.inOut' }, 2.34)
  .to(S.dev, { y: 6.6, rx: -1.35, rz: 0.25, duration: 0.36, ease: 'power2.in' }, 2.44).set(S.dev, { on: 0 }, 2.84)
  .to(S, { waveDim: 1, clear: 0, duration: 0.18 }, 2.47)
// хвиля обертається і стає сторінками
  .to(S, { f: 2, duration: 0.42, ease: 'power1.inOut' }, 2.52)
head('.reveal', 2.5, null, 0.16)
// заголовок цілим заїжджає за сторінки: у цей час 3D-сцена лежить над текстом
T.to('.reveal', { yPercent: -270, duration: 0.24, ease: 'sine.in' }, 2.79).set('.reveal', { autoAlpha: 0 }, 3.03)

// 3. Як це працює
const steps = $$('.step'), at = [3.12, 3.72, 4.36, 4.98, 5.72], rail = $$('.rail li')
// крок зникає повністю, за мить з'являється наступний: час відходу рахується від кількості рядків заголовка
const out = steps.map((s, i) => i < 4 ? at[i + 1] - 0.03 - 0.128 - (splits.get($('.split', s)).length - 1) * 0.0288 : 6.24)
show('.rail', 3.1, 0.14); hide('.rail', 6.24, 0.1, 30)
steps.forEach((s, i) => {
  head($('.split', s), at[i], out[i], 0.16)
  ;[...s.children].slice(1).forEach((c, k) => { show(c, at[i] + 0.07 + k * 0.04); hide(c, out[i]) })
  T.fromTo(rail[i], { '--p': 0 }, { '--p': 1, duration: (at[i + 1] ?? out[i]) - at[i] }, at[i])
})
T.to(S, { f: 3, duration: 0.34, ease: 'power1.inOut' }, 3.0)
  .to(S, { f: 4, duration: 0.42, ease: 'power1.inOut' }, 3.6)
  .to(S, { f: 5, duration: 0.42, ease: 'power1.inOut' }, 4.24)
  .to(S, { f: 6, duration: 0.3, ease: 'power1.inOut' }, 5.12)
$$('.pair').forEach((p, i) => T.fromTo(p.children[0], { opacity: 0 }, { opacity: 1, duration: 0.06 }, 5.12 + i * 0.09)
  .fromTo(p.children[1], { scaleX: 0 }, { scaleX: 1, duration: 0.14, ease: 'power2.inOut' }, 5.15 + i * 0.09)
  .fromTo(p.children[2], { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: 0.08 }, 5.25 + i * 0.09))
T.to(S, { lit: 1, duration: 0.46, ease: 'sine.inOut' }, 5.36)
  .to(S, { f: 7, duration: 0.42, ease: 'power1.inOut' }, 5.58)
  .to(S, { hl: 1, duration: 0.24 }, 5.96)

// 4. Демо: та сама сторінка сідає у вікно застосунку
// перспектива стала: якщо її анімувати від нуля, вікно на старті різко вивертає
gsap.set('#demoWin', { transformPerspective: 1800 })
// сторінка летить поверх вікна, сідає рівно на своє місце, світло гасне вже там, і лише тоді її непомітно змінює жива копія
// заміна мусить скінчитися до 6.75: там зупиняються кнопка «Демо» й повзунок, інакше 3D-сторінка закриває живий документ
T.to(S, { f: 8, duration: 0.4, ease: 'sine.inOut' }, 6.2)
  .to(S, { lit: 0, duration: 0.2, ease: 'sine.inOut' }, 6.42)
  .fromTo('#demoWin', { autoAlpha: 0, scale: 0.94, y: 60 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.2, ease: 'power2.out' }, 6.37)
  .fromTo('#book', { opacity: 0 }, { opacity: 1, duration: 0.01 }, 6.62).to(S, { hotOn: 0, duration: 0.1, ease: 'sine.inOut' }, 6.63)
head('.demo-head .split', 6.4, 6.98)
// вікно Forma лишається перед вами, а глядачі його не бачать
T.to('#demoWin', { autoAlpha: 0, y: -70, scale: 0.95, duration: 0.15, ease: 'power1.in' }, 6.98)
  .set(S.eye, { on: 1 }, 7.12).fromTo(S.eye, { y: -6, ry: -1.1, open: 0 }, { y: 0, ry: -0.16, duration: 0.46, ease: 'power3.out' }, 7.12).to(S.eye, { open: 1, duration: 0.18, ease: 'sine.out' }, 7.4)
  .to(S, { wall: 0.36, duration: 0.4 }, 7.12).to(S, { wall: 0, duration: 0.3 }, 8.5)
head('.veil .split', 7.24); show('.veil .lead', 7.32); show('.veil .sw', 7.38); show('.veil .note', 7.42)
T.fromTo('.scr', { autoAlpha: 0, y: 90 }, { autoAlpha: 1, y: 0, duration: 0.22, stagger: 0.05, ease: 'power3.out' }, 7.24)
// чотири риски логотипа змітають екран
T.set(S.logo, { on: 1, mode: 0 }, 8.62).fromTo(S.logo, { p: 0 }, { p: 1, duration: 0.72, ease: 'power1.inOut' }, 8.63).set(S.logo, { on: 0 }, 9.36)
  .to('.veil', { xPercent: -4, duration: 0.5, ease: 'sine.in' }, 8.5).set('.veil', { autoAlpha: 0 }, 8.95).set(S.eye, { on: 0 }, 8.95)

// 5. Порівняння: грає у власному темпі, а не шматками від коліщатка
const C = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } }), cmpLines = splits.get($('#compare .split'))
C.fromTo(cmpLines, { yPercent: 126 }, { yPercent: 0, duration: 1.3 }, 0)
  .fromTo('.ch > div', { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: 1.3, stagger: 0.12 }, 0.12)
  .fromTo('.cmp', { '--bg': 0 }, { '--bg': 1, duration: 1.5, ease: 'expo.inOut' }, 0.2)
$$('.cmp > .cr:not(.ch)').forEach((r, i) => C.fromTo(r, { '--l': 0 }, { '--l': 1, duration: 1.3, ease: 'expo.inOut' }, 0.25 + i * 0.08)
  .fromTo(r.children, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.06 }, 0.6 + i * 0.09))
T.to('#compare .stage', { autoAlpha: 0, y: -90, duration: 0.24, ease: 'power1.in' }, 10.42)

// 6. Тарифи і фінал
T.fromTo('#v2', { autoAlpha: 0, yPercent: 26 }, { autoAlpha: 0.75, yPercent: 0, duration: 0.6, ease: 'power2.out' }, 10.4)
head('.price-head .split', 10.62, 11.44)
if (linked) { show('#handoff', 10.7); hide('#handoff', 11.44) } else $('#handoff').hidden = true
T.fromTo('.plan', { yPercent: 130 }, { yPercent: 0, duration: 0.3, stagger: 0.045, ease: 'power3.out' }, 10.54)
  .to('.plan', { yPercent: 150, duration: 0.24, stagger: { each: 0.03, from: 'end' }, ease: 'power2.in' }, 11.42)
  .set('.price-wrap', { autoAlpha: 0 }, 11.8)
  .set(S.logo, { on: 1, mode: 1, y: 1.28, s: 1.62, p: 0, ry: -1.3 }, 11.52).fromTo(S.logo, { p: 0, ry: -1.3 }, { p: 1, ry: 0, duration: 0.62, ease: 'sine.out', immediateRender: false }, 11.52)
  .to('#v2', { scale: 1.12, autoAlpha: 1, duration: 0.6 }, 11.5)
head('.final .split', 11.86, null, 0.26)
show('.final .cta', 12, 0.18); show('.final .note', 12.06, 0.18); show('.final .facts', 12.02, 0.2, 60)
T.fromTo('.nav', { '--sh': 0 }, { '--sh': 1, duration: 0.3 }, 0.4)
T.set({}, {}, END)

// ---------- живе порівняння: вигадані відповіді щоразу інші
const fakes = ['Whisper обрано, бо він розуміє мову котів.', 'Whisper написали за одну ніч у потязі.', 'Whisper працює без звуку, лише по погляду.', 'Whisper створили в Полтаві у 1987 році.']
let fk = 0
setInterval(() => {
  if (now() < 9.3 || now() > 10.4 || document.hidden || calm) return
  gsap.timeline().to('#fake', { opacity: 0, y: -12, duration: 0.5, ease: 'power2.in' }).call(() => { $('#fake').textContent = fakes[fk++ % 4] }).fromTo('#fake', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' })
}, 4200)

// ---------- тарифи
const plans = $$('.plan'); const pick = (p) => {
  plans.forEach((x) => { x.classList.toggle('on', x === p); x.setAttribute('aria-pressed', x === p) })
  if (linked) { const q = planById(p.dataset.plan); $('#handoff b').textContent = `${q.name} · ${q.price}` }
}
// за посиланням картка може опинитися під нерухомим курсором: вибір змінює лише справжній рух миші
let moved = !linked, at0 = null
if (linked) addEventListener('pointermove', (e) => { if (!at0) at0 = [e.screenX, e.screenY]; else if (Math.hypot(e.screenX - at0[0], e.screenY - at0[1]) > 4) moved = true }, { capture: true })
plans.forEach((p) => { p.addEventListener('pointerenter', () => { if (moved) pick(p) }); p.addEventListener('focus', () => pick(p)); p.addEventListener('click', () => { pick(p); glide(END) }) }); pick(plans.find((p) => p.dataset.plan === linked?.id) || plans[0])
const shine = planLight(plans)

// ---------- вибір програми, яку слухати
const level = initVoice()

// ---------- кадр
const now = () => pos
const scrub = initScrub({ END, now, goTo, glide, busy: () => !!trip, drag: (t) => lenis.scrollTo(rail0.start + (rail0.end - rail0.start) * t / END, { lerp: calm ? 1 : 0.16 }) })
const gl = $('#gl'), hero = $('#heroWin'), navs = $$('.nav nav a'), v1 = $('#v1'), v2 = $('#v2')
let px = 0, py = 0
addEventListener('pointermove', (e) => { px = e.clientX / innerWidth * 2 - 1; py = 1 - e.clientY / innerHeight * 2 })
const play = (v, on) => { if (calm) return; if (on && v.paused) v.play().catch(() => {}); else if (!on && !v.paused) v.pause() }
initHero(); const demo = initDemo(), veil = initVeil(calm)
gsap.ticker.lagSmoothing(0)
let last = document.timeline.currentTime
gsap.ticker.add(() => {
  // час саме цього кадру: Date.now() у тикері плаває на кілька мілісекунд, і рух тремтить
  const stamp = document.timeline.currentTime, ms = Math.max(0, stamp - last), t = stamp / 1000; last = stamp
  const dt = Math.min(ms / 1000, 0.1); lenis.raf(stamp); follow(dt); progress(dt); scrub(bar0, dt); const n = now()
  S.mx += (px - S.mx) * Math.min(1, dt * 5); S.my += (py - S.my) * Math.min(1, dt * 5); level(dt, t)
  if (n < 0.6) { hero.style.transform = `rotateY(${S.mx * 5 - n * 26}deg) rotateX(${S.my * 4}deg)`; drawHeroWave(t) }
  play(v1, n < 0.75); play(v2, n > 10.35)
  if (n > 1.75 && n < 2.5) tags.forEach((g) => { const c = g.dataset.part, [x, y] = world.project(c, [c === 'board' ? 1.07 : 1.2, 0, c === 'tray' ? 0 : c === 'board' ? 0.08 : 0.25]); g.style.transform = `translate(${x}px,${y}px) translateY(-50%)`
    // біля правого краю лінія коротшає, щоб підпис не заходив під повзунок
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize); g.style.setProperty('--tl', gsap.utils.clamp(1.4, 6.4, (innerWidth - x) / rem - 5.3 - 1.2 - 14.6).toFixed(2) + 'rem') })
  const sec = n < 2.8 ? 0 : n < 6.3 ? 1 : n > 10.45 ? 2 : -1; navs.forEach((a, i) => a.classList.toggle('on', i === sec))
  const st = at.findLastIndex((a) => n >= a - 0.02); rail.forEach((r, i) => r.classList.toggle('on', i === st))
  if (n > 9) { if (C.paused() || C.reversed()) n > 10.7 ? C.progress(1).pause().timeScale(1) : C.play() } else if (n < 8.94 && C.progress() > 0) C.progress(0).pause()
  veil(n); if (n > 10.4 && n < 11.82) shine(t, dt, calm)
  world.adapt(ms)
  gl.style.zIndex = (n > 2.77 && n < 3.05) || (n > 6.37 && n < 6.74) || (n > 8.6 && n < 9.38) ? 3 : 1 // над заголовком «Ця хвиля…»; над вікном: політ сторінки 8 і риски логотипа
  world.render(t, dt)
})
// зміна розміру вікна не переносить в інший розділ: позиція чекає, поки сторінка перерахується
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { rz = 0; world.resize(); demo.resize(); ScrollTrigger.refresh(); if (!trip && begun) jump(pos) }, 120) })

// ---------- вхід
// прогрів під заставкою: пройти таймлайн один раз, щоб шейдери й тіні були готові до першого скролу
for (const at of [0.47, 1.3, 2.1, 3.4, 5.5, 6.5, 7.8, 9, 12.1]) { T.time(at); world.render(1, 0.016); await new Promise((r) => requestAnimationFrame(r)) }
T.time(0); await new Promise((r) => requestAnimationFrame(r))
// смуга весь час іде анімацією CSS, тому не завмирає, коли браузер зайнятий моделями; тут вона плавно доходить до кінця
const full = bar.animate([{ transform: getComputedStyle(bar).transform }, { transform: 'scaleX(1)' }], { duration: calm ? 1 : 520, easing: 'cubic-bezier(.35,0,.15,1)', fill: 'forwards' })
await Promise.race([full.finished, new Promise((r) => setTimeout(r, 900))])
document.body.classList.remove('loading'); scrollTo(0, 0); ScrollTrigger.refresh()
begun = true
if (kept > 0.02) jump(Math.min(kept, END))
else if (linked) { // одразу до тарифів, ще під заставкою: проміжні сцени не показуються
  jump(PRICE)
  if (isHandoff(location.search)) track('desktop_handoff_open', { plan: linked.id })
}
gsap.timeline({ onComplete: () => $('.loader').remove() })
  .to('.loader svg', { scale: 0.7, autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, 0.15).to(bar, { autoAlpha: 0, duration: 0.2 }, 0.15)
  .to('.loader', { autoAlpha: 0, duration: 0.5 }, 0.55)
  .from('.bg', { opacity: 0, duration: 1.6, ease: 'power2.out' }, 0.6)
  .from(new SplitText('h1', { type: 'chars', mask: 'chars' }).chars, { yPercent: 110, duration: 1, stagger: 0.035, ease: 'power4.out' }, 0.65)
  .from(['.kicker', '.hero-copy .lead', '.hero-copy .cta', '.hero-copy .note'], { opacity: 0, y: 26, duration: 0.9, stagger: 0.09, ease: 'power3.out' }, 0.8)
  .from('#heroWin', { opacity: 0, duration: 0.9, ease: 'power2.out' }, 0.75)
  .call(() => { lenis.start(); document.documentElement.dataset.ready = '1' }, null, 1.0)
if (import.meta.env.DEV) window.__fs = { S, T, lenis, world, goTo, now }
