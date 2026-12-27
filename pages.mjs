import { groups, rooms, sets, pages } from './data.mjs'
import { e,lines,selectedProduct,variantHref } from './public/ui.mjs'
import { link,calc,contact,contacts,faq,crumbs,editorial,header,frontHeader,drawer,footer,home,mobileNav } from './shell.mjs'
import { listing } from './catalog-page.mjs'
import { product } from './product-page.mjs'
import { renderCustom, renderInteriors, renderDesigners } from './studio-pages.mjs'
export function render({ s, ps, features, dev, url, origin, admin }) {
  const parts = url.pathname.split('/').filter(Boolean),
    [key, id, n] = parts,
    q = url.searchParams
  let title = '',
    body = '',
    status = 200,
    index = false,
    json,
    productImage
  const g = groups.find((a) => a.id === id)
  const p = ps.find((x) => x.id === id)
  const privatePages = { cart: 'Корзина', compare: 'Сравнение', favorites: 'Избранное' }
  if (!key) {
    title = 'Мебель для дома · ' + s.city
    body = home(s, ps, features)
    index = true
  } else if (
    key === 'catalog' &&
    parts.length <= 3 &&
    (!id || (g && (!n || (/^\d+$/.test(n) && g.subs[n - 1]))))
  ) {
    title =
      (n && g.subs[n - 1]) ||
      g?.name ||
      (q.get('q') && 'Поиск «' + q.get('q') + '»') ||
      q.get('room') ||
      (/^\d$/.test(q.get('set')) && sets[q.get('set')]) ||
      'Каталог мебели'
    body = listing(ps, g, +n || 0, q, title, s)
    index = !body.includes('class="empty"') && !q.size
  } else if (key === 'product' && p && parts.length === 2) {
    title = p.name
    body = product(p, ps, s, q)
    index = !p.demo
    const visible=selectedProduct(p,q.get('variant')||'')
    productImage = visible.selectedVariant?.image || p.images[0]
    if (index)
      json = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: title,
        image: [...new Set([productImage,...p.images].filter(Boolean))].map(x=>origin+x),
        description: p.description,
        material: visible.material,
        color: visible.color,
        ...(visible.price
          ? {
              offers: {
                '@type': 'Offer',
                price: visible.price,
                priceCurrency: 'RUB',
                url: origin + variantHref(p,visible.variantId),
              },
            }
          : {}),
      }
  } else if (key === 'custom' && !id) {
    title = 'Мебель на заказ'
    index = true
    body = crumbs(title) + renderCustom(s, ps, q)
  } else if (key === 'interiors' && !id) {
    title = 'Интерьеры'
    body = crumbs(title) + renderInteriors(s, ps, features, dev)
    index = !dev && !!s.interiorScenes?.length
  } else if (key === 'designers' && !id) {
    title = 'Дизайнерам'
    body = crumbs(title) + renderDesigners(s, ps, features)
    index = true
  } else if (!id && Object.hasOwn(privatePages, key)) {
    title = privatePages[key]
    body = crumbs(title) + `<h1>${title}</h1><div id="saved"></div>`
  } else if (!id && Object.hasOwn(pages, key)) {
    title = pages[key][0]
    index = key !== 'privacy'
    body =
      crumbs(title) +
      `<div class="info"><h1>${title}</h1><p>${e(s[key])}</p>${key === 'contacts' ? `<div>${contacts(s)}<p>${e(s.legal)}</p></div>` : ''}
   ${key === 'help' ? faq(s) : ''}<div class="ctas">${contact}${calc}</div></div>${key === 'about' ? editorial(features.filter((x) => x.kind === 'factory')) : ''}`
  } else if (key === 'admin' && !id) {
    title = 'Управление магазином'
    body = '<div id="admin"></div>'
  } else {
    status = 404
    title = 'Страница не найдена'
    body = `<div class="empty"><h1>404</h1><p>${title}</p>${link('/catalog', 'Каталог', 'btn')}</div>`
  }
  let description = (
    p?.description ||
    (s[key] && Object.hasOwn(pages, key) && s[key]) ||
    title + '. ' + s.subtitle
  ).slice(0, 200)
  if (!key)
    json = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: s.brand,
      url: origin,
      ...(s.phone ? { telephone: s.phone } : {}),
    }
  const script = (o) => JSON.stringify(o).replaceAll('<', '\\u003c')
  const state = {
    dev,
    groups,
    rooms,
    sets,
    regions: lines(s.regions),
    city: s.city,
    enabled: dev || (s.acceptLeads && !!s.privacy && !!s.legal),
    metrika: dev ? '' : s.metrika,
    actionsText: s.actionsText || {},
    // Only public catalog records and whitelisted customer-facing fields go to the storefront.
    ps: admin ? [] : ps.map(p => Object.fromEntries([
      ...['id','name','description','sku','images','price','size','color','material','style','features','collection','rooms','sets','demo','paths','variants','attributes','imageLabels','body','facade','handles','mirror','filling','configuration'].filter(k => Object.hasOwn(p,k)).map(k => [k,p[k]]),
      ['group', (p.paths?.[0] || '').split(':')[0]]
    ])),

  }
  return [
    status,
    `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>${e(title)} — ${e(s.brand)}</title><meta name="description" content="${e(description)}">
 ${!index || dev ? '<meta name="robots" content="noindex,follow">' : ''}
 ${s.verification ? `<meta name="yandex-verification" content="${e(s.verification)}">` : ''}
 <link rel="canonical" href="${e(origin + url.pathname)}"><meta property="og:title" content="${e(title)}"><meta property="og:image" content="${e(origin + (productImage || s.cover || '/img/interior.webp'))}">
 <link rel="icon" href="${e(s.favicon || '/img/icon.svg')}"><link rel="preload" href="/img/cyrillic.woff2" as="font" type="font/woff2" crossorigin>
 <link rel="stylesheet" href="/img/style.css"><style>:root{--ink:${s.primary};--paper:${s.paper};--accent:${s.accent}}</style>
 ${key ? '' : '<link rel="preload" href="/img/prata-cyrillic.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/img/front.css">'}
 ${admin ? '' : '<link rel="stylesheet" href="/img/shell.css"><link rel="stylesheet" href="/img/product.css"><link rel="stylesheet" href="/img/search.css"><link rel="stylesheet" href="/img/boards.css">' + (['custom','interiors','designers'].includes(key) ? '<link rel="stylesheet" href="/img/studio.css">' : '')}
 ${json ? `<script type="application/ld+json">${script(json)}</script>` : ''}</head>
 <body class="${admin ? 'admin-page' : ['catalog', 'product'].includes(key) ? 'catalog-page' : 'dark-page'}">${admin ? '' : (key ? header(s) : frontHeader(s)) + drawer(s,ps)}<main class="${key ? 'wrap inner' : ''}">${body}</main>${admin ? '' : footer(s,ps,features) + mobileNav(url.pathname,s)}
 <dialog id="modal"></dialog><div class="toast" role="status" hidden></div>
 <script type="application/json" id="state">${script(state)}</script><script type="module" src="/img/${admin ? 'admin' : 'shop'}.mjs"></script></body></html>`,
  ]
}
