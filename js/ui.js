import { paths } from './icons.js'
import { resolve } from './data.js'
import { has } from './shopping.js'

export const icon = (name, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`
export const esc = (text) =>
  String(text ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

let timer
export function toast(text) {
  const box = document.getElementById('toast')
  box.textContent = text
  box.classList.add('visible')
  clearTimeout(timer)
  timer = setTimeout(() => box.classList.remove('visible'), 2600)
}

export function showPanel(title, html) {
  const panel = document.getElementById('panel')
  const body = document.getElementById('panel-body')
  panel.querySelector('#panel-title').textContent = title
  panel.querySelector('[data-close]').innerHTML = icon('x')
  body.innerHTML = html
  panel.showModal()
  panel.scrollTop = 0
  panel.querySelector('[data-close]').focus({ preventScroll: true })
  panel.append(document.getElementById('toast'))
  return body
}

export function closePanel() {
  document.getElementById('panel').close()
}

const actions = {
  favorites: ['heart', 'В избранное'],
  compare: ['chart-no-axes-column', 'К сравнению'],
  cart: ['shopping-bag', 'В корзину'],
}
export const productUrl = (p) =>
  '#product?id=' +
  encodeURIComponent(p.id) +
  (p.variantId ? '&variant=' + encodeURIComponent(p.variantId) : '')
export function action(p, type, full = false) {
  const [glyph, label] = actions[type]
  const active = has(type, p.id, p.variantId)
  return `<button class="${full ? 'btn' : 'icon-btn'}" data-shop="${type}" data-id="${p.id}" data-variant="${p.variantId}" aria-label="${label}" title="${label}" ${type === 'cart' ? '' : 'aria-pressed="' + active + '"'}>${icon(glyph, 20)}${full ? label : ''}</button>`
}
export const price = (p) => (p.price ? p.price.toLocaleString('ru-RU') + ' ₽' : 'Цена по запросу')

export function card(product, variantId = product.variantId || '') {
  const p = resolve(product.id, variantId)
  const link = productUrl(p)
  return `<article class="model">
    <div class="model-cover">
      <a href="${link}" aria-label="${esc(p.name)}"><img loading="lazy" src="${p.images[0]}" alt="${esc(p.name)}">${p.images[1] ? `<img loading="lazy" src="${p.images[1]}" alt="">` : ''}</a>
      <div class="model-actions">${action(p, 'favorites')}${action(p, 'compare')}</div>
      <button class="model-view" data-quick="${p.id}" data-variant="${variantId}" aria-label="Быстрый просмотр">${icon('eye', 18)}<span>Быстрый просмотр</span></button>
    </div>
    <a class="model-title" href="${link}">${esc(p.name)}</a>
    <div class="model-spec">${p.size.replaceAll('×', ' × ')} см · ${esc(p.color)}</div>
    <div class="model-row">${price(p)} ${action(p, 'cart')}</div>
  </article>`
}
