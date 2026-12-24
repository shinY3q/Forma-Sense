import { defineConfig } from 'vite'
import { PLANS } from './src/plans.js'
import { PAGES } from './src/doc.js'
import { search } from './src/search.js'
import { START, EXAMPLES } from './src/examples.js'

// Ціни й стартовий приклад потрапляють у HTML під час збірки з тих самих даних, які використовує код
const each = (list, f) => list.map(f).join('\n      ')
const icon = (id) => `<svg class="ic" aria-hidden="true"><use href="#i-${id}"/></svg>`
const content = () => {
  const first = (q) => search(q).results[0], r = first(START)
  return {
    'plans-desktop': each(PLANS, (p, i) => `<button class="plan${i ? '' : ' on'}" data-plan="${p.id}" style="--h:${p.h}%"><span class="sk"></span><span class="pi"><span class="pn">${p.name}</span><strong>${p.price}</strong><span class="pd">${p.desc}</span></span></button>`),
    'plans-mobile': each(PLANS, (p, i) => `<label class="m-plan"><input type="radio" name="plan" value="${p.id}"${i ? '' : ' checked'}><i aria-hidden="true"></i><span>${p.name}</span><strong>${p.price}</strong>${icon('ok')}</label>`),
    // усі приклади лежать один на одному, тому зміна прикладу не рухає сторінку
    'cases': each([START, ...EXAMPLES], (q, i) => { const x = first(q); return `<article class="m-case${i ? '' : ' on'}" data-q="${q}"${i ? ' aria-hidden="true"' : ''}><h3>${icon('voice')}${q}</h3><p class="m-file">${icon('doc')}<span>Захист курсової.pdf</span><b>с. ${x.page}</b></p><blockquote><mark>${x.a}</mark></blockquote></article>` }),
    'examples': each([START, ...EXAMPLES], (q) => `<button type="button" class="m-row" data-q="${q}">${q}${icon('right')}</button>`),
    'pages-grid': Array.from({ length: PAGES }, (_, i) => `<i${i + 1 === r.page ? ' class="hot"' : ''}>${i + 1}</i>`).join(''),
    'paper': `<p class="m-file">${icon('doc')}<span>Захист курсової.pdf</span><b>${r.page} / ${PAGES}</b></p><p class="m-ht">${r.n}. ${r.q}</p><blockquote><mark>${r.a}</mark></blockquote>`,
    'start-q': START, 'first-plan': `${PLANS[0].name} · ${PLANS[0].price}`,
  }
}
export default defineConfig({
  base: './',
  plugins: [{
    name: 'forma-content',
    transformIndexHtml: { order: 'pre', handler: (html) => { const c = content(); return html.replace(/<!--@([a-z-]+)-->/g, (_, k) => { if (!(k in c)) throw new Error(`Немає даних для ${k}`); return c[k] }) } },
  }],
  server: { host: '127.0.0.1', port: 5190, strictPort: false },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
})
