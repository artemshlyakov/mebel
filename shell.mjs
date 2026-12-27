import { groups, rooms, sets, pages } from './data.mjs'
import { e, icon, map, picture, card, button, lines } from './public/ui.mjs'

export const link = (url, title, c = '', i = '') =>
  `<a class="${c}" href="${e(url)}">${e(title)}${i ? icon(i, 19) : ''}</a>`
export const calc = link('/custom', 'Рассчитать стоимость', 'btn')
export const contact = button('Обсудить проект', 'data-contact', '')
export const heading = (name, action = '') => `<div class="row heading"><h2>${e(name)}</h2>${action}</div>`
export const main = groups.slice(0, 7)
export const custom = { name: 'Мебель на заказ', id: 'custom', pic: 7 }
export const quick = [...main, custom]
export const path = (g) => g === custom ? '/custom' : '/catalog/' + g.id
const action = (s,k,fallback) => e(s.actionsText?.[k] || fallback)
const categoryImage = (s,g) => s.categoryImages?.[g.id] || '/img/' + g.pic + '.webp'
export const tile = (g,s={}) => `<a class="tile" href="${path(g)}">${picture(categoryImage(s,g), g.name)}<span>${e(g.name)}</span></a>`
const confirmedInfo = (s,k) => !!s[k]?.trim() && s[k] !== pages[k]?.[1]
export const navInfo = (s) => map(['about','delivery','payment','contacts','help','designers'], k => {
  const available = ['about','help','designers','contacts'].includes(k) || confirmedInfo(s,k)
  return available ? link('/'+k,pages[k][0]) : ''
}) + link('/interiors','Интерьеры')
export const city = `<button data-city>${icon('pin',16)}<span data-region></span></button>`
export const actions = map(['heart','compare','cart'],(k,i)=>
  `<a class="action ${k}" href="/${['favorites','compare','cart'][i]}" aria-label="${['Избранное','Сравнение','Корзина'][i]}" title="${['Избранное','Сравнение','Корзина'][i]}">${icon(k,24)}<b data-count="${k}"></b></a>`)
export const search = `<form class="search" action="/catalog"><button aria-label="Найти">${icon('search',20)}</button><input name="q" placeholder="Поиск по каталогу" aria-label="Поиск по каталогу" autocomplete="off" maxlength="100"><div class="suggest" hidden></div></form>`
export const brand = s => `<a class="brand" href="/">${s.logo ? picture(s.logo,s.brand) : `${e(s.brand)}<span>${e(s.city)}</span>`}</a>`
export const telephone = s => s.phone ? link('tel:'+s.phone.replace(/[^+0-9]/g,''),s.phone,'tel') : ''
export const header = s => `<div class="top"><div class="wrap row">${city}<nav>${navInfo(s)}</nav></div></div>
<header><div class="wrap row">
 <button class="mobile" data-menu="site" aria-label="Меню">${icon('menu')}</button>${brand(s)}
 <button class="btn menu" data-menu aria-haspopup="dialog">${icon('menu',18)}Каталог</button>
 ${search}${telephone(s)}
 <button class="call" data-contact>${icon('phone',18)}${action(s,'contact','Связаться с нами')}</button>
 <div class="actions"><button class="mobile" data-search aria-label="Поиск">${icon('search')}</button>${actions}</div>
</div></header>
<div class="quick-band"><nav class="wrap row quick">${map(quick,g=>link(path(g),g.name))}</nav></div>`

export const drawer = (s,ps=[]) => `<dialog id="menu" aria-label="Навигация" class="catalog-drawer">
<div class="row"><div class="menu-tabs" role="tablist" aria-label="Разделы">
 <button id="catalog-tab" role="tab" aria-selected="true" aria-controls="catalog-panel">Каталог</button>
 <button id="site-tab" role="tab" aria-selected="false" aria-controls="site-panel" tabindex="-1">Меню сайта</button>
</div><button data-close aria-label="Закрыть">${icon('close')}</button></div>
<div role="tabpanel" id="catalog-panel" aria-labelledby="catalog-tab">
  <div class="catalog-search-row">${search}${link('/catalog','Весь каталог','more')}</div>
  <div class="catalog-mega">
    <div class="catalog-categories" aria-label="Основные категории">
      <p class="menu-eyebrow">01 / Коллекции</p>
      ${map(groups,(g,i)=>`<a href="${path(g)}" data-catalog-category="${e(g.id)}" ${i===0?'aria-current="true"':''} aria-controls="mega-${g.id}">${e(g.name)}</a>`)}
    </div>
    <div class="catalog-content">
      <button class="catalog-back" data-catalog-back type="button">Все категории</button>
      ${map(groups,(g,i)=>`<div class="catalog-section" id="mega-${g.id}" ${i===0?'':'hidden'}>
        <div class="catalog-subcategories">
          <p class="menu-eyebrow">02 / ${e(g.name)}</p><h3>${e(g.name)}</h3>
          ${link(path(g),'Все модели','all-models')}
          ${map(g.subs,(v,j)=>link(path(g)+'/'+(j+1),v))}
        </div><div class="catalog-preview">${picture(categoryImage(s,g),e(g.name)+' · иллюстрация')}<p>${e(g.name)}</p><small>Изображение раздела</small></div>
      </div>`)}
    </div>
  </div>
</div>
<div role="tabpanel" id="site-panel" aria-labelledby="site-tab" hidden>
  <div class="links">${link('/','Главная')}${link('/custom','На заказ')}${link('/compare','Сравнение')}${link('/favorites','Избранное')}${link('/cart','Корзина')}${navInfo(s)}${city}${telephone(s)}</div>
</div></dialog>`
export const contacts = s => `${telephone(s)}${s.email ? link('mailto:'+s.email,s.email):''}${s.address ? `<p>${e(s.address)}</p>`:''}${map(lines(s.social).filter(x=>/^https:\/\//.test(x)),x=>link(x,x.split('/')[2]))}`
export const footer = (s,ps=[],features=[]) => {
  const visible = groups.filter(g=>ps.some(p=>p.paths?.some(x=>x.startsWith(g.id+':'))))
  const footCatalog = visible.length ? visible.slice(0,6) : []
  const about = confirmedInfo(s,'about') || features.some(p=>p.kind==='factory')
  const buyerInfo = ['delivery','payment'].filter(k=>confirmedInfo(s,k))
  return `<footer class="architect-footer"><div class="wrap">
    <div class="foot">
      <div><h3>Каталог</h3>${map(footCatalog,g=>link(path(g),g.name))}${link('/catalog','Весь каталог')}</div>
      <div><h3>Покупателям</h3>${map(buyerInfo,k=>link('/'+k,pages[k][0]))}${s.faq?.trim()?link('/help','Частые вопросы'):''}${link('/custom','Мебель на заказ')}${link('/favorites','Избранное')}${link('/compare','Сравнение')}</div>
      <div><h3>Фабрика</h3>${about?link('/about','О фабрике'):''}${features.some(p=>p.kind==='project') && !(s.sectionHidden||[]).includes('projects')?link('/#projects','Наши проекты'):''}${link('/interiors','Интерьеры')}${link('/designers','Дизайнерам')}</div>
      <div><h3>Контакты</h3><span>${e(s.city)}</span>${contacts(s)}${link('/contacts','Связаться с нами')}</div>
    </div>
    <div class="foot-signature">${s.logo ? picture(s.logo,s.brand||'Мебельная фабрика') : `<p>${e(s.brand||'Мебельная фабрика')}</p>`}
    </div><div class="foot-legal">${s.legal ? `<small>${e(s.legal)}</small>` : ''}${link('/privacy','Обработка персональных данных')}</div></div></footer>`
}
export const faq = s=>`<div class="faq">${map(lines(s.faq).filter(x=>x.includes('|')),item=>{
 let [q,a]=item.split('|');return `<details><summary>${e(q)}${icon('plus')}</summary><p>${e(a)}</p></details>`
})}</div>`
export const crumbs = (t,links='')=>`<div class="crumbs">${link('/','Главная')} / ${links}${e(t)}</div>`
const roomFiles = ['bedroom','living','kitchen','entry','kids','bath','office','closet','balcony']
export const roomImage = (i,s={})=>picture(s.roomImages?.[rooms[i]] || '/img/room-'+roomFiles[i]+'.webp','','diorama')
const roomLinks = s=>`<nav class="room-gallery" aria-labelledby="room-heading">${map(rooms,(name,i)=>`<a class="room room-${i}${s.roomImages?.[name]?' custom-room':''}" href="/catalog?room=${encodeURIComponent(name)}">
  <span class="room-label"><span aria-hidden="true">${String(i+1).padStart(2,'0')}</span>${e(name)}</span>
  <span class="room-art">${roomImage(i,s)}<span class="room-light" aria-hidden="true"></span></span></a>`)}</nav>`
export const grid = ps => `<div class="grid">${map(ps,card)}</div>`
export const editorial = list=>`<div class="grid features">${map(list,p=>`<article>${map(p.images,x=>picture(x,p.name))}<h3>${e(p.name)}</h3><p>${e(p.description)}</p>${e([p.material,p.features].filter(Boolean).join(' · '))}</article>`)}</div>`
export const frontHeader = s=>`<header class="front-header">
  <div class="front-bar">
    <button class="front-menu" data-menu="site" aria-label="Меню">${icon('menu',23)}</button>
    <div class="front-name">${s.logo?'':'<span class="seal" aria-hidden="true"><svg viewBox="0 0 32 32" width="28" height="28"><path d="M5 25V7l11 12L27 7v18M10 25V14m12 11V14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></span>'}${brand(s)}</div>
    <nav aria-label="Основное меню">
      <a href="/" aria-current="page">Главная</a>
      <button data-menu aria-haspopup="dialog">Каталог</button>
      <a href="/custom">На заказ</a>
      <a href="/interiors">Интерьеры</a>
      <a href="/contacts">Контакты</a>
    </nav>
    <div class="front-tools"><button data-search aria-label="Поиск">${icon('search')}</button>${actions}<button class="front-contact" data-contact>${action(s,'contact','Связаться с нами')}</button></div>
  </div></header>`
const furnitureIcons = [
'M5 28V4h22v24H5ZM16 4v24M12.5 14v4m7-4v4M7 28v2m18-2v2M5 10h22',
'M3 28h26V18H3zM3 4h26v8H3zM12 4v8m8-8v8M13 18v10m8-10v10M3 23h10m11-2h1M6 17v-2h3M3 15h26',
'M3 28V4h26v24H3ZM3 9h26M20 9v19m0-7h9m-9-6h9M11 9v4l-5 4v1h10v-1l-5-4M7 24h9'
]
const shortcuts = `<nav class="front-shortcuts" aria-label="Быстрый выбор мебели">${map(main.slice(0,3),(g,i)=>`<a href="${path(g)}"><svg width="32" height="32" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"><path d="${furnitureIcons[i]}"/></svg>${e(g.name)}</a>`)}</nav>`
const sectionTitle = (s,k,fallback)=>s.sectionTitles?.[k] ? e(s.sectionTitles[k]) : fallback
export function home(s,ps,features){
 const projects=features.filter(p=>p.kind==='project')
 const headline = s.slogan==='Мебель, созданная для вас' ? '<span>Мебель,</span><em>созданная</em><span>для вас</span>' : '<span>'+e(s.slogan)+'</span>'
 const sectionOrder = [...new Set([...(Array.isArray(s.sectionOrder)?s.sectionOrder:[]), 'catalog','rooms','sets','projects','faq'])]
 const setsHtml = map(sets,(set,i)=>{let a=ps.filter(p=>p.sets?.includes(set));return a.length?`<section class="set-group"><div class="row heading"><h2>${e(set)}</h2>${link('/catalog?set='+i,'Смотреть все','more')}</div>${grid(a.slice(0,4))}</section>`:''})
 const sections = {
   catalog: `<section id="catalog"><div class="row heading"><h2>${sectionTitle(s,'catalog','Каталог <em>мебели</em>')}</h2>${link('/catalog','Весь каталог','more')}</div><div class="tiles">${map(groups.slice(0,8),g=>tile(g,s))}</div></section>`,
   rooms: `<section id="rooms"><div class="heading"><h2 id="room-heading">${sectionTitle(s,'rooms','Мебель <em>по помещениям</em>')}</h2></div>${roomLinks(s)}</section>`,
   sets: setsHtml ? (s.sectionTitles?.sets ? `<section id="sets"><div class="heading"><h2>${e(s.sectionTitles.sets)}</h2></div>${setsHtml}</section>` : setsHtml) : '',
   projects: projects.length?`<section id="projects"><div class="heading"><h2>${sectionTitle(s,'projects','Реализованные <em>проекты</em>')}</h2></div>${editorial(projects)}</section>`:'',
   faq: s.faq?`<section class="questions"><h2>${sectionTitle(s,'faq','Частые <em>вопросы</em>')}</h2>${faq(s)}</section>`:''
 }
 const mobileCover=s.mobileCover || s.cover || '/img/interior-tall.webp'
 return `<section class="hero${s.cover?' custom-hero':''}" aria-label="Мебель для дома">
  <picture class="room-view"><source media="(max-width: 700px)" srcset="${e(mobileCover)}"><img src="${e(s.cover||'/img/interior.webp')}" fetchpriority="high" alt="Интерьер гостиной · визуализация" draggable="false"></picture>
  <span class="hero-light" aria-hidden="true"></span>
  <div class="front-copy"><h1>${headline}</h1><p>${e(s.subtitle)}</p>
    <div class="front-cta"><a href="/catalog" class="browse">${action(s,'browse','Смотреть каталог')}</a><a href="/custom" class="estimate"><span>${icon('rule',20)}</span>${action(s,'estimate','Рассчитать стоимость')}</a></div>
  </div>${shortcuts}
 </section><div class="wrap home">${sectionOrder.filter(k=>!(s.sectionHidden||[]).includes(k)).map(k=>sections[k]||'').join('')}</div>`
}

const miniIcons = {
 home:'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z',
 catalog:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
}
const miniIcon = name=>miniIcons[name] ? `<svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${miniIcons[name]}"/></svg>` : icon(name,22)
export function mobileNav(pathname,s){
 const entries=[['/','Главная','home'],['/catalog','Каталог','catalog'],['/favorites','Избранное','heart'],['/cart','Корзина','cart']]
 return `<noscript><style>.mobile-bottom.home-bottom{visibility:visible!important;transform:none!important}</style></noscript><nav class="mobile-bottom${pathname==='/'?' home-bottom':''}" aria-label="Мобильная навигация">${map(entries,([url,label,k])=>{
  const active=url==='/'?pathname==='/':pathname===url || pathname.startsWith(url+'/')
  const count=['heart','cart'].includes(k)?`<b data-count="${k}"></b>`:''
  return `<a href="${url}" ${active?'aria-current="page"':''}><span>${miniIcon(k)}${count}</span>${label}</a>`
 })}<button type="button" data-menu="site"><span>${miniIcon('menu')}</span>Меню</button></nav>`
}
