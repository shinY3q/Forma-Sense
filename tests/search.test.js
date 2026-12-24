import test from 'node:test'
import assert from 'node:assert/strict'
import { search } from '../src/search.js'
import { QA } from '../src/doc.js'
import { START, EXAMPLES } from '../src/examples.js'
import { POSITIVE, NEGATIVE, POSITIVE_HOLDOUT, NEGATIVE_HOLDOUT, POSITIVE_LIVE, NEGATIVE_LIVE } from './search-cases.js'
const hit = ([q, n]) => { const r = search(q); return r.found && [n].flat().includes(r.results[0].n) }

test('приклади на сторінці ведуть до потрібних сторінок', () => {
  const at = (q) => { const r = search(q); assert.ok(r.found, q); return [r.results[0].n, r.results[0].page] }
  assert.deepEqual(at(START), [14, 8]); assert.deepEqual(at(EXAMPLES[0]), [34, 18]); assert.deepEqual(at(EXAMPLES[1]), [33, 17])
})
test('перефразовані запитання знаходять відповідь', () => assert.deepEqual(POSITIVE.filter((c) => !hit(c)), []))
test('кожен заголовок документа знаходить сам себе', () => assert.deepEqual(QA.filter((x) => !hit([x.q, x.n])).map((x) => x.q), []))
test('запитання не за темою не мають збігу', () => assert.deepEqual([...NEGATIVE, ...NEGATIVE_HOLDOUT].filter((q) => search(q).found), []))
test('контрольний набір: не менше 80% правильних', () => { const ok = POSITIVE_HOLDOUT.filter(hit).length; assert.ok(ok / POSITIVE_HOLDOUT.length >= 0.8, `${ok} із ${POSITIVE_HOLDOUT.length}`) })
test('порожнє запитання і самі службові слова не мають збігу', () => { for (const q of ['', '   ', '???', 'а як це', 'Скільки треба?']) assert.equal(search(q).found, false, q) })
test('живі запитання: не менше 94% правильних, сторонні майже не проходять', () => {
  const miss = POSITIVE_LIVE.filter((c) => !hit(c)), extra = NEGATIVE_LIVE.filter((q) => search(q).found)
  assert.ok(miss.length <= POSITIVE_LIVE.length * 0.06, JSON.stringify(miss)); assert.ok(extra.length <= 1, JSON.stringify(extra))
})
