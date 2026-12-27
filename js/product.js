import { resolve, products, groups } from './data.js'
import { action, esc, card, icon, productUrl, price, showPanel } from './ui.js'
import { viewed, avitoLink, has } from './shopping.js'

function details(p, compact) {
  const base = resolve(p.id)
  const heading = compact ? 'h2' : 'h1'
  const specs = [
    ['Размеры (Ш × В × Г)', p.size.replaceAll('×', ' × ') + ' см'],
    ['Материал', p.material],
    ['Цвет', p.color],
    ['Стиль', p.style],
  ]
  const finishes = base.variants ? [base, ...base.variants.map((v) => resolve(p.id, v.id))] : []
  const avito = avitoLink(p.avito)
  return `<div class="detail" data-model="${p.id}" data-finish="${p.variantId}">
    <div class="gallery">
      <button class="gallery-open" aria-label="Увеличить фото"><img src="${p.images[0]}" alt="${esc(p.name)} · ${esc(p.color)}"><span>${icon('maximize-2', 20)}</span></button>
      ${p.images.length > 1 ? `<div class="thumbnails">${p.images.map((image, i) => `<button data-thumb="${i}" aria-label="Фото ${i + 1}" aria-pressed="${!i}"><img src="${image}" alt=""></button>`).join('')}</div>` : ''}
    </div>
    <div class="detail-info">
      <p class="eyebrow">Арт. ${esc(p.sku)}</p>
      <${heading}>${esc(p.name)}</${heading}>
      <p class="muted">${esc(p.description)}</p>
      ${finishes.length ? `<div class="finishes" role="group" aria-label="Отделка">${finishes.map((v) => `<button data-color="${v.variantId}" aria-pressed="${v.variantId === p.variantId}"><span style="background-image:url(${v.images[0]})"></span>${esc(v.color)}</button>`).join('')}</div>` : ''}
      <dl>${specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <div class="purchase">
        <h3>${price(p)}</h3>
        <div class="purchase-buttons">${action(p, 'cart', true)}${action(p, 'favorites')}${action(p, 'compare')}</div>
        <a class="more in-basket" href="#cart" ${has('cart', p.id, p.variantId) ? '' : 'hidden'}>Перейти в корзину ${icon('arrow-right', 18)}</a>
      </div>
      ${avito ? `<a class="btn outline" href="${esc(avito)}" rel="noopener noreferrer" target="_blank">Заказать на Авито ${icon('arrow-up-right', 19)}</a>` : ''}
      ${
        compact
          ? `<a class="more" href="${productUrl(p)}">Подробнее о модели ${icon('arrow-right', 18)}</a>`
          : `<a class="more" href="${productUrl(p).replace('#product', '#custom')}">${icon('ruler', 20)} Подобрать свои размеры</a>
        <p class="demo-hint">Демонстрационная модель. Характеристики и визуализации приведены для примера.</p>`
      }
    </div>
  </div>`
}

function suggested(p) {
  const relevant = products
    .filter((other) => other.id !== p.id && other.rooms.some((room) => p.rooms.includes(room)))
    .slice(0, 4)
  if (!relevant.length) return ''
  return `<section class="pairings"><h2>В том же помещении</h2><div class="grid-products">${relevant.map((other) => card(other)).join('')}</div></section>`
}

export function product(params) {
  const p = resolve(params.get('id'), params.get('variant') || '')
  if (!p)
    return '<section class="wrap page missing"><h1>Модель не найдена</h1><a class="btn outline" href="#catalog">Перейти в каталог</a></section>'
  const group = groups.find((g) => g.id === p.paths[0].split(':')[0])
  return `<section class="wrap page">
    <nav class="crumbs"><a href="#home">Главная</a><a href="#catalog">Каталог</a><a href="#catalog?group=${group.id}">${group.name}</a><span>${esc(p.name)}</span></nav>
    <div id="product">${details(p, false)}</div>
    ${suggested(p)}
  </section>`
}

function zoom(p, start) {
  const box = document.querySelector('#lightbox')
  let index = start
  box.innerHTML = `<button class="icon-btn zoom-close" aria-label="Закрыть">${icon('x')}</button>
    <button class="zoom-photo" aria-label="Приблизить"><img alt="${esc(p.name)}"></button>
    ${p.images.length > 1 ? `<button class="icon-btn" data-next="-1" aria-label="Предыдущее фото">${icon('arrow-left')}</button><button class="icon-btn" data-next="1" aria-label="Следующее фото">${icon('arrow-right')}</button>` : ''}
    <p aria-live="polite"></p>`
  const view = box.querySelector('.zoom-photo')
  function change(delta) {
    index = (index + delta + p.images.length) % p.images.length
    view.querySelector('img').src = p.images[index]
    view.classList.remove('enlarged')
    view.setAttribute('aria-label', 'Приблизить')
    box.querySelector('p').textContent = `${index + 1} / ${p.images.length}`
  }
  view.onclick = (e) => {
    const expanded = view.classList.toggle('enlarged')
    view.setAttribute('aria-label', expanded ? 'Отдалить' : 'Приблизить')
    if (expanded) {
      view.scrollTo((view.scrollWidth - view.clientWidth) / 2, (view.scrollHeight - view.clientHeight) / 2)
    }
  }
  box.querySelector('.zoom-close').onclick = () => box.close()
  box.querySelectorAll('[data-next]').forEach((b) => (b.onclick = () => change(Number(b.dataset.next))))
  box.onkeydown = (e) => {
    if (e.key === 'ArrowLeft') change(-1)
    if (e.key === 'ArrowRight') change(1)
  }
  change(0)
  box.showModal()
}

function activate(root, compact) {
  const { model, finish } = root.querySelector('.detail').dataset
  const p = resolve(model, finish)
  viewed(model, finish)
  let current = 0
  root.querySelector('.gallery-open').onclick = () => zoom(p, current)
  root.querySelectorAll('[data-thumb]').forEach(
    (btn) =>
      (btn.onclick = () => {
        current = Number(btn.dataset.thumb)
        root.querySelector('.gallery-open img').src = p.images[current]
        root
          .querySelectorAll('[data-thumb]')
          .forEach((node) => node.setAttribute('aria-pressed', node === btn))
      }),
  )
  root.querySelectorAll('[data-color]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const choice = resolve(p.id, btn.dataset.color)
        if (!compact) history.replaceState(history.state, '', productUrl(choice))
        root.innerHTML = details(choice, compact)
        activate(root, compact)
        root.querySelector('[data-color][aria-pressed=true]').focus({ preventScroll: true })
      }),
  )
}

export function quick(id, variantId = '', similar = false) {
  const p = resolve(id, variantId)
  const root = showPanel(similar ? 'Похожая модель' : 'Быстрый просмотр', details(p, true))
  activate(root, true)
}

export function initProduct() {
  const root = document.getElementById('product')
  if (root) activate(root, false)
}

document.addEventListener('shopchange', () => {
  document.querySelectorAll('.detail').forEach((detail) => {
    const { model, finish } = detail.dataset
    detail.querySelector('.in-basket').hidden = !has('cart', model, finish)
  })
})
