import { defineConfig } from 'vite'
import { PLANS } from './src/plans.js'
import { PAGES } from './src/doc.js'
import { search } from './src/search.js'
import { START, EXAMPLES } from './src/examples.js'

// Ціни й стартовий приклад потрапляють у HTML під час збірки з тих самих даних, які використовує код
const each = (list, f) => list.map(f).join('\n      ')
const content = () => {
  const r = search(START).results[0]
  return {
    'plans-desktop': each(PLANS, (p, i) => `<button class="plan${i ? '' : ' on'}" data-plan="${p.id}" style="--h:${p.h}%"><span class="sk"></span><span class="pi"><span class="pn">${p.name}</span><strong>${p.price}</strong><span class="pd">${p.desc}</span></span></button>`),
    'plans-mobile': each(PLANS, (p, i) => `<label class="m-plan"><input type="radio" name="plan" value="${p.id}"${i ? '' : ' checked'}><i aria-hidden="true"></i><b>${p.name}</b><strong>${p.price}</strong><span>${p.desc}</span></label>`),
    'examples': each(EXAMPLES, (q) => `<button type="button" class="m-row" data-q="${q}"><span>${q}</span><svg class="ic" aria-hidden="true"><use href="#i-right"/></svg></button>`),
    'start-q': START, 'start-page': `Сторінка ${r.page} з ${PAGES}`, 'start-head': `${r.n}. ${r.q}`, 'start-quote': r.a,
    'first-plan': `${PLANS[0].name} · ${PLANS[0].price}`,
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
