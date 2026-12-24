// «Сховати від демонстрації»: спалах, око сліпне, і вікно Forma зникає з картинки для глядачів.
// Спрацьовує саме, коли сцена стала на місце, а перемикач дозволяє повторити
import { gsap } from 'gsap'
import { S } from './scene.js'
export function initVeil(calm) {
  const box = document.querySelector('.veil'), sw = document.querySelector('#veilSw'), scr = document.querySelector('.scr.they'), b0 = document.querySelector('.scr.you'); let on = false, armed = true, tw = null
  const set = (v) => { if (v === on) return; on = v; sw.setAttribute('aria-checked', v); box.classList.toggle('hid', v); tw?.kill(); tw = gsap.to(S.eye, { b: v ? 1 : 0, duration: calm ? 0 : v ? 0.95 : 0.7, ease: v ? 'power1.out' : 'sine.inOut' }) }
  sw.addEventListener('click', () => { armed = false; set(!on) })
  return (n) => {
    if (n < 7.2 || n > 9.1) { if (n < 7.2 || n > 9.1) armed = true; if (n < 7.2) set(false); return }
    if (armed && n > 7.72) { armed = false; set(true) }
    // погляд: спершу на екран глядачів, він нижче праворуч
    S.eye.lx = 0.05; S.eye.ly = -0.04
  }
}
