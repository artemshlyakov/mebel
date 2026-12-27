import { groups, pages } from './data.mjs'
import { e, map, card, variantFor, productViewContent } from './public/ui.mjs'

const section=(title,ps)=>ps.length?`<section class="product-related"><h2>${e(title)}</h2><div class="grid">${map(ps,card)}</div></section>`:''
export function product(p, ps, s={}, q = new URLSearchParams()) {
  const g=groups.find(a=>p.paths?.[0]?.startsWith(a.id+':'))
  const id=variantFor(p,q.get('variant'))?.id || ''
  const delivery=s.delivery && s.delivery!==pages.delivery[1] ? s.delivery : ''
  const pool=ps.filter(x=>x.id!==p.id && (!p.live || !x.demo))
  const collection=p.collection?pool.filter(x=>x.collection===p.collection).slice(0,4):[]
  const used=new Set(collection.map(x=>x.id))
  const similar=pool.filter(x=>!used.has(x.id) && x.paths?.some(k=>p.paths?.includes(k))).slice(0,4)
  similar.forEach(x=>used.add(x.id))
  const related=pool.filter(x=>!used.has(x.id) && x.rooms?.some(r=>p.rooms?.includes(r))).slice(0,4)
  return `<div class="crumbs"><a href="/">Главная</a> / <a href="/catalog">Каталог</a>${g?` / <a href="/catalog/${e(g.id)}">${e(g.name)}</a>`:''} / ${e(p.name)}</div>
  <div class="product-detail" data-product-panel="${e(p.id)}" data-selected-variant="${e(id)}" data-delivery="${e(delivery)}" data-product-preview="${p.live===false?'true':'false'}">
  ${productViewContent(p,id,delivery)}
  </div>
  ${section('Похожие модели',similar)}
  ${section('Мебель из коллекции',collection)}
  ${section('Для того же интерьера',related)}
  <div id="recent-products"></div>`
}
