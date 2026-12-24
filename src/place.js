// Місце на сторінці переживає оновлення. Нове відкриття сайту починається спочатку
const again = ['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type)
export function keepPlace(key, read) {
  let old = null; try { old = again ? JSON.parse(sessionStorage.getItem(key)) : null } catch { /* сховище закрите */ }
  addEventListener('pagehide', () => { const v = read(); if (v != null) try { sessionStorage.setItem(key, JSON.stringify(v)) } catch { /* сховище закрите */ } })
  return old
}
