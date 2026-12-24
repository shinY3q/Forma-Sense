// «Як це працює»: гортання веде сам браузер (scroll-snap), скрипт лише рухає позначки й запускає відео
const $ = (s) => document.querySelector(s)
export function createSteps(film, first = 0) {
  const track = $('#mTrack'), slides = [...track.children], tabs = [...document.querySelectorAll('#mTabs button')], pill = $('#mTabs i'), dots = [...document.querySelectorAll('#mDots i')], bead = $('#mDots b')
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); let cur = 0, w = 1, tick = 0, hop = 0
  const paint = () => {
    tick = 0; const p = Math.min(4, Math.max(0, track.scrollLeft / w))
    pill.style.transform = `translate3d(${p * 100}%,0,0)`; bead.style.transform = `translate3d(${p * 12}px,0,0)`
    dots.forEach((d, i) => { d.style.transform = `translate3d(${i * 12 + 14 * Math.min(1, Math.max(0, i - p))}px,0,0)` })
    const k = Math.round(p); if (k !== cur) set(k)
  }
  const set = (k) => {
    cur = k; slides.forEach((s, i) => { s.classList.toggle('on', i === k); s.inert = i !== k }); tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === k); t.tabIndex = i === k ? 0 : -1 }); film(slides[k].querySelector('video'))
  }
  // сусідній крок гортається, далекий змінюється через коротке згасання, щоб не проїжджати решту
  const go = (i) => {
    i = (i + 5) % 5; clearTimeout(hop); track.classList.remove('hop'); if (i === cur) return
    if (Math.abs(i - cur) === 1 && !calm.matches) return track.scrollTo({ left: i * w, behavior: 'smooth' })
    track.classList.add('hop'); hop = setTimeout(() => { track.scrollTo({ left: i * w, behavior: 'instant' }); paint(); requestAnimationFrame(() => track.classList.remove('hop')) }, calm.matches ? 0 : 160)
  }
  track.addEventListener('scroll', () => { tick ||= requestAnimationFrame(paint) }, { passive: true })
  tabs.forEach((t, i) => { t.onclick = () => go(i) })
  $('#mTabs').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const i = (cur + d + 5) % 5; go(i); tabs[i].focus() } })
  $('#mPrev').onclick = () => go(cur - 1); $('#mNext').onclick = () => go(cur + 1)
  new ResizeObserver(() => { const k = cur; w = track.clientWidth || 1; track.scrollTo({ left: k * w, behavior: 'instant' }); paint() }).observe(track)
  set(first); return { go, get cur() { return cur }, get video() { return slides[cur].querySelector('video') } }
}
