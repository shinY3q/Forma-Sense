// Локальний адаптер подій. Нічого не надсилає: події лишаються у вкладці, їх може підхопити майбутня аналітика.
// Вимкнути: localStorage['fs-track'] = 'off' або Do Not Track / Global Privacy Control у браузері.
const EVENTS = new Set(['demo_start', 'demo_result', 'demo_no_match', 'demo_repeat', 'pricing_view', 'plan_select', 'share_open', 'copy_success', 'desktop_handoff_open'])
const ALLOW = { source: ['direct', 'mobile'], plan: ['trial', '24h', '7d', '30d', 'lifetime'], kind: ['example', 'custom'], ui: ['mobile', 'desktop'] }
const off = () => { try { return navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true || localStorage.getItem('fs-track') === 'off' } catch { return false } }
// лишаються тільки дозволені поля з дозволеними значеннями: текст запитання чи назва файлу сюди не пройдуть
export const clean = (data) => Object.fromEntries(Object.entries(ALLOW).filter(([k, v]) => v.includes(data[k])).map(([k]) => [k, data[k]]))
export const log = []
export function track(name, data = {}) {
  if (!EVENTS.has(name) || off()) return
  const source = new URLSearchParams(location.search).get('from') === 'mobile' ? 'mobile' : 'direct'
  const e = { name, ...clean({ source, ui: document.documentElement.classList.contains('mob') ? 'mobile' : 'desktop', ...data }) }
  log.push(e); if (log.length > 200) log.shift()
  dispatchEvent(new CustomEvent('forma:event', { detail: e }))
}
