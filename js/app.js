import { picture, mark } from './assets.js'
import { brand, contacts, groups, products } from './data.js'
import { icon, closePanel, showPanel, esc } from './ui.js'
import { catalog, initCatalog, openSearch } from './catalog.js'
import { shopping, initShopping, toggle, has, count } from './shopping.js'
import { home, initHome, interiors } from './home.js'
import { product, quick, initProduct } from './product.js'
import { custom, initCustom, about } from './studio.js'

const main = document.querySelector('main')
const logo = `<a class="brand" href="#home" aria-label="${brand} — Главная"><img src="${mark}" alt="">${brand}</a>`
const pages = {
  catalog: 'Каталог',
  custom: 'Мебель на заказ',
  interiors: 'Интерьеры',
  about: 'О фабрике',
  favorites: 'Избранное',
  compare: 'Сравнение',
  cart: 'Корзина',
}
const nav = ['custom', 'interiors', 'about'].map((key) => `<a href="#${key}">${pages[key]}</a>`).join('')
const shortcuts = { favorites: 'heart', compare: 'chart-no-axes-column', cart: 'shopping-bag' }
const panel = document.querySelector('#panel')

document.querySelector('#header').innerHTML = `<div class="wrap header-inner">${logo}
  <nav class="main-nav" aria-label="Основное меню">
    <button data-menu="catalog" aria-haspopup="dialog">${icon('layout-grid', 18)}Каталог</button>
    ${nav}
  </nav>
  <div class="tools">
    <button class="icon-btn" data-search title="Поиск" aria-label="Поиск">${icon('search', 23)}</button>
    ${Object.entries(shortcuts)
      .map(
        ([key, glyph]) =>
          `<a class="icon-btn" href="#${key}" aria-label="${pages[key]}" title="${pages[key]}">${icon(glyph, 23)}<span data-count="${key}"></span></a>`,
      )
      .join('')}
    <button class="icon-btn burger" data-menu="all" aria-label="Меню">${icon('menu', 24)}</button>
  </div></div>`

document.querySelector('footer').innerHTML = `<div class="wrap">
<div class="foot-top"><div>${logo}Мебельная фабрика · Владимир</div>
<div><strong>Каталог</strong>${groups
  .slice(0, 3)
  .map((g) => `<a href="#catalog?group=${g.id}">${g.name}</a>`)
  .join('')}<a href="#catalog">Все модели</a></div>
<div><strong>Фабрика</strong>${nav}<a href="#about?section=help">Вопросы и ответы</a></div>
<div><strong>Покупателям</strong><a href="#favorites">Избранное</a><a href="#compare">Сравнение</a><a href="#cart">Корзина</a>
${contacts.map((c) => `<a href="${esc(c.url)}" rel="noopener noreferrer">${esc(c.label)}</a>`).join('')}</div></div>
<div class="foot-bottom"><span>© ${brand}</span><span>Демонстрационная витрина. Модели и размеры приведены для примера. Заказы и оплата отключены.</span></div></div>`

const availablePaths = new Set(products.flatMap((p) => p.paths))
function menu(kind) {
  const item = (url, text) => `<a class="menu-item" href="#${url}">${text}${icon('arrow-up-right', 19)}</a>`
  const all = kind === 'all'
  const root = showPanel(
    all ? 'Меню' : 'Каталог',
    `
    ${
      all
        ? Object.keys(pages)
            .map((k) => item(k, pages[k]))
            .join('')
        : item('catalog', 'Весь каталог')
    }
    <div class="menu-group">
      ${groups
        .map(
          (g) => `<div class="menu-category">
        <a href="#catalog?group=${g.id}"><img src="${picture(g.pic)}" alt="">${esc(g.name)}</a>
        <button class="icon-btn" data-branch="${g.id}" aria-expanded="false" aria-label="Подкатегории · ${esc(g.name)}">${icon('chevron-down', 18)}</button>
        <div class="branches" hidden>
          ${g.subs.map((sub, i) => (availablePaths.has(g.id + ':' + i) ? `<a href="#catalog?group=${g.id}&sub=${i}">${esc(sub)}</a>` : '')).join('')}
        </div>
      </div>`,
        )
        .join('')}
    </div>
    ${all ? '' : item('custom', 'Мебель на заказ')}`,
  )
  root.querySelectorAll('[data-branch]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const list = btn.nextElementSibling
        btn.setAttribute('aria-expanded', list.hidden)
        list.hidden = !list.hidden
      }),
  )
}

function updateShop() {
  document.querySelectorAll('[data-count]').forEach((el) => (el.textContent = count(el.dataset.count) || ''))
  document.querySelectorAll('[data-shop][aria-pressed]').forEach((el) => {
    const { shop, id, variant } = el.dataset
    el.setAttribute('aria-pressed', has(shop, id, variant))
  })
}
document.addEventListener('shopchange', updateShop)
panel.addEventListener('close', () => {
  if (!panel.open) {
    document.body.append(document.querySelector('#toast'))
    panel.querySelector('#panel-body').replaceChildren()
  }
})
panel.addEventListener('click', (e) => {
  if (e.target === panel && e.clientX < panel.getBoundingClientRect().left) closePanel()
})
document.addEventListener('click', (event) => {
  const target = event.target.closest('button,a')
  if (!target) return
  const d = target.dataset
  if (target.matches('a[href^="#"]') && !event.ctrlKey && !event.metaKey) {
    closePanel()
    if (target.hash === location.hash) {
      event.preventDefault()
      window.scrollTo(0, 0)
    }
  }
  if (target.matches('.skip')) {
    event.preventDefault()
    main.focus()
  }
  if (d.close !== undefined) closePanel()
  if (d.menu) menu(d.menu)
  if (d.search !== undefined) openSearch()
  if (d.shop) toggle(d.shop, d.id, d.variant)
  if (d.quick) quick(d.quick, d.variant, target.matches('.pin'))
})

history.scrollRestoration = 'manual'
let pageKey
const scrolls = new Map()
function render() {
  const [route, query] = location.hash.slice(1).split('?')
  const params = new URLSearchParams(query)
  closePanel()
  document.querySelector('#lightbox').close()
  document.querySelectorAll('#header [aria-current]').forEach((a) => a.removeAttribute('aria-current'))
  for (const a of document.querySelectorAll('#header a, #header button[data-menu]')) {
    if (a.hash === '#' + route || a.dataset.menu === route) a.setAttribute('aria-current', 'page')
  }
  const shopRoute = Object.hasOwn(shortcuts, route)
  const views = { catalog, product, home, interiors, custom, about }
  const view = Object.hasOwn(views, route) ? views[route] : home
  main.innerHTML = shopRoute ? shopping(route, params) : view(params)
  if (route === 'catalog') initCatalog()
  if (route === 'product') initProduct()
  if (route === 'custom') initCustom()
  if (main.querySelector('.hero')) initHome()
  initShopping()
  updateShop()
  document.title =
    (main.querySelector('h1')?.innerText.replace(/\s+/g, ' ') || 'Мебельная фабрика') + ' — ' + brand
  if (pageKey) main.focus({ preventScroll: true })
  const restore = history.state?.scrollKey
  pageKey = restore || String(performance.now())
  history.replaceState({ scrollKey: pageKey }, '')
  window.scrollTo(0, scrolls.get(restore) || 0)
}
window.addEventListener('scroll', () => scrolls.set(pageKey, scrollY), { passive: true })
window.addEventListener('hashchange', render)
render()
