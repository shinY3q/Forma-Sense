// «Як це працює»: гортання веде сам браузер (scroll-snap), скрипт лише рухає позначки й запускає відео
const $ = (s) => document.querySelector(s)
export function createSteps(film, first = 0) {
  const track = $('#mTrack'), slides = [...track.children], tabs = [...document.querySelectorAll('#mTabs button')], pill = $('#mTabs i'), dots = [...document.querySelectorAll('#mDots i')], bead = $('#mDots b')
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); let cur = 0, w = 1, tick = 0, hop = 0, lead = null, end = 0
  const paint = () => {
    tick = 0; const p = Math.min(4, Math.max(0, track.scrollLeft / w))
    if (lead !== null) return // після натискання позначки вже їдуть самі
    place(p); const k = Math.round(p); if (k !== cur) set(k)
  }
  const place = (p) => {
    pill.style.transform = `translate3d(${p * 100}%,0,0)`; bead.style.transform = `translate3d(${p * 12}px,0,0)`
    dots.forEach((d, i) => { d.style.transform = `translate3d(${i * 12 + 14 * Math.min(1, Math.max(0, i - p))}px,0,0)` })
  }
  const set = (k) => {
    cur = k; slides.forEach((s, i) => { s.classList.toggle('on', i === k); s.inert = i !== k }); tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === k); t.tabIndex = i === k ? 0 : -1 }); film(slides[k].querySelector('video'))
  }
  // натискання: позначки плавно їдуть до цілі своїм ходом, хоч як змінюється картка; палець на картках повертає їм керування
  const root = track.closest('.m-how'), free = () => { clearTimeout(end); lead = null; root.classList.remove('led') }
  const guide = (i) => { clearTimeout(end); lead = i; root.classList.add('led'); place(i); set(i); const done = () => { if (Math.abs(track.scrollLeft / w - i) > 0.02 && ++n < 6) { end = setTimeout(done, 200); return } free(); paint() }; let n = 0; end = setTimeout(done, 560) }
  track.addEventListener('touchstart', () => { if (lead !== null && !track.classList.contains('hop')) free() }, { passive: true })
  // сусідній крок гортається, далекий змінюється через коротке згасання, щоб не проїжджати решту
  const go = (i) => {
    i = (i + 5) % 5; if (i === cur) return; clearTimeout(hop); track.classList.remove('hop')
    const far = Math.abs(i - Math.round(track.scrollLeft / w)) > 1; guide(i)
    if (!far && !calm.matches) return track.scrollTo({ left: i * w, behavior: 'smooth' })
    track.classList.add('hop'); hop = setTimeout(() => { track.scrollTo({ left: i * w, behavior: 'instant' }); requestAnimationFrame(() => track.classList.remove('hop')) }, calm.matches ? 0 : 110)
  }
  track.addEventListener('scroll', () => { tick ||= requestAnimationFrame(paint) }, { passive: true })
  tabs.forEach((t, i) => { t.onclick = () => go(i) })
  $('#mTabs').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const i = (cur + d + 5) % 5; go(i); tabs[i].focus() } })
  $('#mPrev').onclick = () => go(cur - 1); $('#mNext').onclick = () => go(cur + 1)
  new ResizeObserver(() => { const k = cur; free(); w = track.clientWidth || 1; track.scrollTo({ left: k * w, behavior: 'instant' }); paint() }).observe(track)
  set(first); return { go, get cur() { return cur }, get video() { return slides[cur].querySelector('video') } }
}
