// Тарифи: єдине джерело назв і цін для обох версій сайту та для посилань з телефона
export const PLANS = [
  { id: 'trial', name: '15 хвилин', price: '$0', desc: 'Пробна версія. Картка не потрібна.', h: 52 },
  { id: '24h', name: '24 години', price: '$1,99', desc: 'Якщо захист або виступ уже завтра.', h: 61 },
  { id: '7d', name: '7 днів', price: '$4,99', desc: 'Близько $0,71 на день. Вистачить на тиждень репетицій.', short: 'Близько $0,71 на день.', h: 71 },
  { id: '30d', name: '30 днів', price: '$9,99', desc: 'Близько $0,33 на день. Вистачить на всю сесію.', short: 'Близько $0,33 на день.', h: 83 },
  { id: 'lifetime', name: 'Безстроково', price: '$39,99', desc: 'Один платіж, ліцензія без терміну дії.', h: 100 },
]
export const planById = (id) => PLANS.find((p) => p.id === id) || null
// невідомий план у посиланні просто ігнорується
export const planFromQuery = (query) => planById(new URLSearchParams(query).get('plan'))
export const isHandoff = (query) => new URLSearchParams(query).get('from') === 'mobile'
// Посилання збирається з адреси сайту, а не з поточного рядка: сторонні параметри сюди не потрапляють
export function handoffLink(id, base) {
  const p = planById(id) || PLANS[0], u = new URL('./', base)
  u.search = new URLSearchParams({ from: 'mobile', plan: p.id }); u.hash = 'pricing'; return u.href
}

// Вибір на телефоні: посилання → збережене → безкоштовна версія
const KEY = 'fs-plan'
const store = () => { try { const s = window.localStorage; s.getItem(KEY); return s } catch { return null } }
export function restorePlan() {
  let saved = null; try { saved = store()?.getItem(KEY) } catch { /* сховище закрите */ }
  return planFromQuery(location.search) || planById(saved) || planById(history.state?.plan) || PLANS[0]
}
export function savePlan(id) {
  try { store()?.setItem(KEY, id) } catch { /* сховище закрите */ }
  // запис в історії вкладки працює і без сховища, а план у рядку адреси не має перебивати новий вибір
  const u = new URL(location.href); if (u.searchParams.has('plan')) u.searchParams.set('plan', id)
  history.replaceState({ ...history.state, plan: id }, '', u)
}
