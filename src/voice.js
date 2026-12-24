// Справжній мікрофон: рівень голосу рухає хвилю. Звук нікуди не надсилається
import { S } from './scene.js'
const $ = (s, r = document) => r.querySelector(s)
export function initVoice() {
  const micBtn = $('#micBtn'); let audio = null
  micBtn.addEventListener('click', async () => {
    const lab = $('span', micBtn), note = $('#micNote')
    if (audio) { audio.s.getTracks().forEach((t) => t.stop()); audio.c.close(); audio = null; S.level = 0; lab.textContent = 'Увімкнути мікрофон'; micBtn.classList.remove('live'); return }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true }), c = new AudioContext(), a = c.createAnalyser(); a.fftSize = 512; c.createMediaStreamSource(s).connect(a)
      audio = { s, c, a, d: new Uint8Array(a.fftSize) }; lab.textContent = 'Вимкнути'; micBtn.classList.add('live'); note.textContent = 'Слухаю. Говоріть, хвиля позаду мікрофона рухається від вашого голосу.'
    } catch { note.textContent = 'Немає доступу до мікрофона. Дозвольте його в налаштуваннях браузера.' }
  })
  return (dt) => {
    if (!audio) return
    audio.a.getByteTimeDomainData(audio.d); let e = 0; for (const v of audio.d) e += ((v - 128) / 128) ** 2
    const l = Math.min(1, Math.sqrt(e / audio.d.length) * 7); S.level += (l - S.level) * Math.min(1, dt * (l > S.level ? 22 : 6))
  }
}
