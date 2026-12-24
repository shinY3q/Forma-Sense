// Вибір програми, яку слухає Forma. Приклад на сайті: звук не записується, хвиля лише показує характер джерела
import { S } from './scene.js'
export function initVoice() {
  const list = [...document.querySelectorAll('#srcs button')], calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let gate = 1
  const pick = (b) => { const i = list.indexOf(b); if (i === S.dev.src) return; S.dev.src = i; gate = 0; list.forEach((x) => x.setAttribute('aria-pressed', x === b)) }
  list.forEach((b) => b.addEventListener('click', () => pick(b)))
  // розмова йде фразами, лекція рівніше, у Meet двоє говорять по черзі
  const loud = [(t) => 0.45 + 0.35 * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1) + 0.12 * Math.sin(t * 7.1), (t) => 0.46 + 0.14 * Math.sin(t * 3.1), (t) => 0.52 + 0.22 * Math.sin(t * 2.7) * Math.sin(t * 1.1 + 2) + 0.1 * Math.sin(t * 6.3)]
  return (dt, t) => {
    if (calm) { S.level = 0.5; return }
    gate = Math.min(1, gate + dt * 1.8); const l = Math.max(0, loud[S.dev.src](t)) * gate * gate
    S.level += (l - S.level) * Math.min(1, dt * 9)
  }
}
