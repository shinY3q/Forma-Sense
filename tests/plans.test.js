import test from 'node:test'
import assert from 'node:assert/strict'
import { PLANS, planFromQuery, handoffLink, isHandoff } from '../src/plans.js'
import { clean } from '../src/track.js'

test('п’ять стабільних ідентифікаторів', () => assert.deepEqual(PLANS.map((p) => p.id), ['trial', '24h', '7d', '30d', 'lifetime']))
test('посилання має лише from, plan і якір, без чужих параметрів', () => {
  const base = 'https://shiny3q.github.io/Forma-Sense/index.html?q=secret&utm_source=x#demo'
  assert.equal(handoffLink('7d', base), 'https://shiny3q.github.io/Forma-Sense/?from=mobile&plan=7d#pricing')
  assert.equal(handoffLink('<script>', base), 'https://shiny3q.github.io/Forma-Sense/?from=mobile&plan=trial#pricing')
})
test('план із посилання читається назад, некоректний ігнорується', () => {
  for (const p of PLANS) { const u = new URL(handoffLink(p.id, 'http://localhost/')); assert.equal(planFromQuery(u.search), p); assert.ok(isHandoff(u.search)) }
  for (const q of ['', '?plan=', '?plan=99d', '?plan=__proto__', '?plan=7D', '?from=mobile']) assert.equal(planFromQuery(q), null, q)
})
test('у подію не потрапляють текст, файл і невідомі значення', () => {
  const e = clean({ kind: 'custom', plan: '7d', text: 'моє запитання', doc: 'файл.pdf', source: 'https://x', ui: 'mobile' })
  assert.deepEqual(e, { plan: '7d', kind: 'custom', ui: 'mobile' })
})
