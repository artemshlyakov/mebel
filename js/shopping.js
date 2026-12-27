import { resolve } from './data.js'
import { card, icon, esc, productUrl, showPanel, closePanel, toast } from './ui.js'

const storageKey = 'mebel:shopping:v1'
const titles = { favorites: 'Избранное', compare: 'Сравнение', cart: 'Корзина' }
const keyOf = (id, variantId = '') => (variantId ? id + ':' + variantId : id)
const product = (key) =>
  typeof key === 'string' && key.length <= 160 && key.split(':').length <= 2
    ? resolve(...key.split(':'))
    : undefined

// Only known model/finish combinations can enter the store, including via shared links.
function choices(list) {
  if (!Array.isArray(list)) return []
  return [...new Set(list.filter((k) => product(k) && !k.endsWith(':')))]
}

export function parseStore(raw) {
  const boards = []
  if (Array.isArray(raw?.boards)) {
    for (const board of raw.boards) {
      if (!Number.isSafeInteger(board?.id) || board.id <= 0 || boards.some((b) => b.id === board.id)) continue
      if (typeof board.title !== 'string' || !board.title.trim()) continue
      boards.push({ id: board.id, title: board.title.trim().slice(0, 60), items: choices(board.items) })
    }
  }
  const cart = Object.create(null)
  for (const [k, n] of Object.entries(raw?.cart || {})) {
    if (product(k) && !k.endsWith(':') && Number.isInteger(n) && n > 0) cart[k] = Math.min(99, n)
  }
  return {
    cart,
    boards,
    favorites: choices(raw?.favorites),
    compare: choices(raw?.compare),
    history: choices(raw?.history).slice(0, 8),
  }
}

function read() {
  try {
    return parseStore(JSON.parse(localStorage.getItem(storageKey)))
  } catch {
    return parseStore()
  }
}

let cache
const store = () => (cache ??= read())

function notify() {
  if (typeof document !== 'undefined') document.dispatchEvent(new Event('shopchange'))
}

function commit(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(store()))
  } catch {
    if (message) message += '. Сохранено только до перезагрузки'
  }
  notify()
  if (message && typeof document !== 'undefined') toast(message)
}

export function has(type, id, variantId = '') {
  const key = keyOf(id, variantId)
  return type === 'cart' ? !!store().cart[key] : store()[type].includes(key)
}

export function count(type) {
  return type === 'cart'
    ? Object.values(store().cart).reduce((total, n) => total + n, 0)
    : store()[type].length
}

export function viewed(id, variantId = '') {
  const state = store()
  state.history = choices([keyOf(id, variantId), ...state.history]).slice(0, 8)
  commit()
}

export function toggle(type, id, variantId = '') {
  const state = store()
  const key = keyOf(id, variantId)
  if (!Object.hasOwn(titles, type) || !product(key)) return
  if (type === 'cart') {
    const n = state.cart[key] || 0
    if (n < 99) state.cart[key] = n + 1
    commit(n >= 99 ? 'Максимум 99 штук' : n ? 'В корзине уже ' + (n + 1) + ' шт.' : 'Добавлено в корзину')
    return
  }
  const adding = !state[type].includes(key)
  state[type] = adding ? [key, ...state[type]] : state[type].filter((k) => k !== key)
  if (type === 'favorites') commit(adding ? 'Добавлено в избранное' : 'Убрано из избранного')
  else commit(adding ? 'Добавлено к сравнению' : 'Убрано из сравнения')
}

export function saveSelection(title, items) {
  const state = store()
  const name = title.trim().slice(0, 60)
  if (!name) return ''
  const id = Math.max(Date.now(), ...state.boards.map((b) => b.id + 1))
  const keys = choices(items.map((p) => keyOf(p.id, p.variantId)))
  state.boards.push({ id, title: name, items: keys })
  state.favorites = choices([...keys, ...state.favorites])
  commit('Подборка сохранена')
  return '#favorites?board=' + id
}

export function shareLink(base, keys) {
  const url = new URL(base)
  url.search = ''
  url.hash = 'favorites?' + new URLSearchParams({ items: choices(keys).join(',') })
  return url.href
}

const gridItem = (p) => card(p, p.variantId)
const dimensions = (p) => (p.size ? p.size.replaceAll('×', ' × ') + ' см' : 'Индивидуально')
const price = (n) => (Number.isFinite(n) ? n.toLocaleString('ru-RU') + ' ₽' : 'По запросу')

function empty(symbol, title, text) {
  return `<div class="shop-empty">${icon(symbol, 38)}<h2>${title}</h2><p class="muted">${text}</p>
    <a class="btn" href="#catalog">Смотреть каталог ${icon('arrow-up-right', 18)}</a></div>`
}

function selection(params) {
  if (params.has('items')) {
    return { shared: true, items: choices(params.get('items').split(',')) }
  }
  const board = store().boards.find((b) => b.id === Number(params.get('board')))
  return { board, items: board?.items || store().favorites }
}

function favorites(params) {
  const state = store()
  const { board, items, shared } = selection(params)
  const tab = (url, name, size, selected) => `<a href="${url}" ${selected ? 'aria-current="page"' : ''}>
    ${esc(name)} <span>${size}</span></a>`
  return `<div class="shop-top">
      <nav class="shop-tabs" aria-label="Подборки">
        ${tab('#favorites', 'Отмеченные', state.favorites.length, !shared && !board)}
        ${state.boards.map((b) => tab('#favorites?board=' + b.id, b.title, b.items.length, board === b)).join('')}
        ${shared ? tab('#favorites?' + esc(params.toString()), 'По ссылке', items.length, true) : ''}
      </nav>
      <button class="shop-link" data-basket="create">${icon('plus', 17)} Новая подборка</button>
    </div>
    ${
      items.length || board
        ? `<div class="shop-tools">
      ${
        items.length
          ? `
        <button class="shop-link" data-basket="share">${icon('share-2', 17)} Поделиться</button>
        ${items.length > 1 ? `<button class="shop-link" data-basket="compare">${icon('chart-no-axes-column', 17)} К сравнению</button>` : ''}
        ${shared ? '<button class="shop-link" data-basket="save">Сохранить у себя</button>' : ''}`
          : ''
      }
      ${board ? '<button class="shop-link" data-basket="edit">Изменить подборку</button>' : ''}
    </div>`
        : ''
    }
    ${
      items.length
        ? `<div class="grid-products">${items
            .map(
              (key) => `<div class="shop-item">
      ${gridItem(product(key))}
      ${
        !shared
          ? `<button class="shop-link" data-basket="${board ? 'drop' : 'add'}" data-key="${esc(key)}">
        ${icon(board ? 'minus' : 'plus', 16)} ${board ? 'Из подборки' : 'В подборку'}</button>`
          : ''
      }
    </div>`,
            )
            .join('')}</div>`
        : shared
          ? empty('heart', 'Нет доступных моделей', 'Возможно, товары из этой подборки сняли с производства.')
          : board
            ? empty(
                'heart',
                'Подборка пока пуста',
                'Выберите «Изменить подборку», чтобы добавить модели из избранного.',
              )
            : empty(
                'heart',
                'Что вам понравилось?',
                'Нажмите на сердце рядом с моделью. Здесь сохранится и выбранный вариант отделки.',
              )
    }
    ${
      !shared && state.history.length
        ? `<section class="shop-recent">
      <div class="shop-top"><h2>Недавно смотрели</h2><button class="shop-link" data-basket="forget">Очистить историю</button></div>
      <div class="grid-products">${state.history.map((k) => gridItem(product(k))).join('')}</div>
    </section>`
        : ''
    }`
}

function editBoard(board, keys) {
  const state = store()
  const options = choices([...keys, ...state.favorites])
  const panel = showPanel(
    board ? 'Изменить подборку' : 'Новая подборка',
    `
    <form class="shop-form">
      <label>Название<input name="title" maxlength="60" required pattern=".*\\S.*"
        value="${esc(board?.title || '')}" placeholder="Например, Гостиная"></label>
      ${
        options.length
          ? `<fieldset><legend>Модели в подборке</legend>${options
              .map((key) => {
                const p = product(key)
                return `<label class="shop-check"><input type="checkbox" name="item" value="${esc(key)}" ${keys.includes(key) ? 'checked' : ''}>
          <img alt="" src="${esc(p.images[0])}"><span>${esc(p.name)}<small>${esc(p.color)}</small></span></label>`
              })
              .join('')}</fieldset>`
          : ''
      }
      <button class="btn">Сохранить</button>
      ${board ? '<button type="button" class="shop-link" data-delete>Удалить подборку</button>' : ''}
    </form>`,
  )
  panel.querySelector('input').focus()
  panel.querySelector('form').onsubmit = (event) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const title = fields.get('title').trim()
    const items = choices(fields.getAll('item'))
    closePanel()
    if (board) {
      board.title = title
      board.items = items
      commit('Подборка обновлена')
    } else {
      location.hash = saveSelection(title, items.map(product))
    }
  }
  if (board)
    panel.querySelector('[data-delete]').onclick = () => {
      const confirm = showPanel(
        'Удалить подборку?',
        `<div class="shop-form">
      <p>Подборка «${esc(board.title)}» исчезнет. Отмеченные сердцем модели останутся в избранном.</p>
      <button class="btn">Удалить</button><button class="shop-link">Отмена</button></div>`,
      )
      confirm.querySelector('.shop-link').onclick = () => closePanel()
      confirm.querySelector('.btn').onclick = () => {
        state.boards = state.boards.filter((b) => b !== board)
        closePanel()
        commit('Подборка удалена')
        location.hash = '#favorites'
      }
    }
}

function addItem(key) {
  const boards = store().boards
  if (!boards.length) return editBoard(null, [key])
  const panel = showPanel(
    'Добавить в подборку',
    `<div class="shop-form">
    ${boards
      .map(
        (b) => `<button class="btn outline" data-board="${b.id}" ${b.items.includes(key) ? 'disabled' : ''}>
      ${esc(b.title)}${b.items.includes(key) ? ' · добавлено' : ''}</button>`,
      )
      .join('')}
    <button class="shop-link">${icon('plus', 18)} Новая подборка</button></div>`,
  )
  panel.querySelector('.shop-link').onclick = () => editBoard(null, [key])
  for (const el of panel.querySelectorAll('[data-board]'))
    el.onclick = () => {
      const board = boards.find((b) => b.id === Number(el.dataset.board))
      board.items = choices([...board.items, key])
      closePanel()
      commit('Модель добавлена в подборку')
    }
}

async function copy(text, label) {
  try {
    await navigator.clipboard.writeText(text)
    toast(label)
  } catch {
    const panel = showPanel(
      'Скопируйте текст',
      `<div class="shop-form">
      <textarea rows="7" readonly aria-label="Текст для копирования">${esc(text)}</textarea>
      <p class="muted">Используйте команду «Копировать» на устройстве.</p></div>`,
    )
    const content = panel.querySelector('textarea')
    content.focus()
    content.select()
  }
}

function share(keys) {
  if (location.protocol === 'file:') {
    const list = keys.map((k) => product(k)).map((p) => p.name + ' · ' + p.color + ' · ' + dimensions(p))
    return copy(list.join('\n'), 'Состав подборки скопирован')
  }
  const url = shareLink(location.href, keys)
  const panel = showPanel(
    'Поделиться подборкой',
    `<div class="shop-form">
    <p>В ссылке только модели и варианты отделки. Название подборки видно лишь вам.</p>
    <input readonly value="${esc(url)}" aria-label="Ссылка на подборку">
    <button class="btn">${icon('copy', 18)} Скопировать ссылку</button></div>`,
  )
  panel.querySelector('button').onclick = () => copy(url, 'Ссылка скопирована')
}

function compare() {
  const keys = store().compare
  if (!keys.length)
    return empty(
      'chart-no-axes-column',
      'Что сравнить?',
      'Выберите модели в каталоге, чтобы сопоставить габариты, материалы и отделку.',
    )
  const models = keys.map(product)
  const specs = [
    ['Ширина', (p) => p.size?.split('×')[0], ' см'],
    ['Высота', (p) => p.size?.split('×')[1], ' см'],
    ['Глубина', (p) => p.size?.split('×')[2], ' см'],
    ['Материал', (p) => p.material],
    ['Цвет', (p) => p.color],
    ['Стиль', (p) => p.style],
    ['Стоимость', (p) => price(p.price)],
  ]
  return `<div class="shop-top shop-compare">
      ${
        keys.length > 1
          ? '<label class="shop-check"><input type="checkbox" name="differences">Только отличия</label>'
          : '<p class="muted">Добавьте ещё одну модель из каталога</p>'
      }
      <a class="shop-link" href="#catalog">${icon('plus', 18)} Добавить модель</a>
    </div>
    <div class="shop-paging" hidden>
      <button class="icon-btn" data-basket="prev" aria-label="Предыдущая модель">${icon('arrow-left', 18)}</button>
      <button class="icon-btn" data-basket="next" aria-label="Следующая модель">${icon('arrow-right', 18)}</button>
    </div>
    <div class="shop-scroll" tabindex="0" role="region" aria-label="Сравнение моделей">
      <table class="shop-table">
        <thead><tr><th scope="col">Модель</th>
          ${models
            .map(
              (p, i) => `<th scope="col">
            <a href="${esc(productUrl(p))}"><img src="${esc(p.images[0])}" alt="">${esc(p.name)}</a>
            <button class="icon-btn" data-basket="removeCompare" data-key="${esc(keys[i])}"
              aria-label="Убрать из сравнения — ${esc(p.name)}">${icon('x', 18)}</button>
          </th>`,
            )
            .join('')}
        </tr></thead>
        <tbody>
          ${specs
            .map(([name, value, units = '']) => {
              const values = models.map((p) => (value(p) ? value(p) + units : '—'))
              return `<tr class="${new Set(values).size === 1 ? 'shop-same' : ''}"><th scope="row">${name}</th>
              ${values.map((v) => `<td><small>${name}</small>${esc(v)}</td>`).join('')}</tr>`
            })
            .join('')}
          <tr><th scope="row"></th>${models
            .map(
              (p, i) => `<td>
            ${
              store().cart[keys[i]]
                ? '<a href="#cart" class="btn outline">В корзине</a>'
                : `<button class="btn" data-basket="buy" data-key="${esc(keys[i])}">В корзину</button>`
            }
          </td>`,
            )
            .join('')}</tr>
        </tbody>
      </table>
    </div>`
}

export function avitoLink(url) {
  try {
    const link = new URL(url)
    return link.protocol === 'https:' &&
      ['avito.ru', 'www.avito.ru', 'm.avito.ru'].includes(link.hostname) &&
      !link.username &&
      !link.password &&
      link.pathname !== '/'
      ? link.href
      : ''
  } catch {
    return ''
  }
}

export function orderText(cart) {
  return Object.entries(cart)
    .map(([key, n], i) => {
      const p = product(key)
      return `${i + 1}. ${p.name} (${p.sku}), ${p.color}, ${p.material}, ${dimensions(p)} — ${n} шт.`
    })
    .join('\n')
}

function cart() {
  const entries = Object.entries(store().cart)
  if (!entries.length)
    return empty(
      'shopping-bag',
      'Корзина пока пуста',
      'Выберите мебель и отделку в каталоге, чтобы собрать список для заказа.',
    )
  const total = entries.reduce((sum, [key, n]) => {
    const value = product(key).price
    return Number.isFinite(value) ? sum + n * value : NaN
  }, 0)
  return `<div class="shop-cart">
    <div>${entries
      .map(([key, n]) => {
        const p = product(key)
        const link = esc(productUrl(p))
        const avito = avitoLink(p.avito)
        const control = (action, symbol, label, disabled = false) => `<button class="icon-btn"
        data-basket="${action}" data-key="${esc(key)}" aria-label="${label} — ${esc(p.name)}"
        ${disabled ? 'disabled' : ''}>${icon(symbol, 17)}</button>`
        return `<article class="shop-line">
        <a class="shop-photo" tabindex="-1" aria-hidden="true" href="${link}"><img src="${esc(p.images[0])}" alt=""></a>
        <div class="shop-description">
          <h2><a href="${link}">${esc(p.name)}</a></h2>
          <p>${esc(p.color)} · ${esc(p.material)}</p>
          <p>${esc(dimensions(p))}</p>
          ${
            avito
              ? `<a class="shop-link" target="_blank" rel="noopener noreferrer" href="${esc(avito)}">
            Заказать на Авито ${icon('arrow-up-right', 16)}</a>`
              : ''
          }
        </div>
        <div class="shop-quantity">
          ${control('less', 'minus', 'Уменьшить количество', n === 1)}
          <span>${n}</span>
          ${control('more', 'plus', 'Увеличить количество', n === 99)}
        </div>
        <div class="shop-cost">${price(Number.isFinite(p.price) ? p.price * n : null)}</div>
        ${control('remove', 'x', 'Удалить')}
      </article>`
      })
      .join('')}
      <a href="#catalog" class="shop-link">${icon('plus', 18)} Продолжить выбор</a>
    </div>
    <aside class="shop-summary">
      <h2>Ваш заказ</h2>
      <div>Количество <span>${count('cart')} шт.</span></div>
      <div>Стоимость <span>${price(total)}</span></div>
      <button class="btn" data-basket="copy">${icon('copy', 18)} Скопировать список</button>
      <p class="muted">Список хранится в этом браузере. Скопируйте его, чтобы обсудить заказ с фабрикой. Сайт не отправляет заявки.</p>
    </aside>
  </div>`
}

function body(route, params) {
  if (route === 'favorites') return favorites(params)
  return route === 'compare' ? compare() : cart()
}

export function shopping(route, params = new URLSearchParams()) {
  return `<section class="page wrap" data-shopping="${route}" data-query="${esc(params.toString())}">
    <nav class="crumbs"><a href="#home">Главная</a><span>${titles[route]}</span></nav>
    <h1>${titles[route]}</h1>
    <div class="shop-body">${body(route, params)}</div>
  </section>`
}

function refresh() {
  const page = document.querySelector('[data-shopping]')
  if (!page) return
  const root = page.querySelector('.shop-body')
  const active = document.activeElement?.dataset
  const scroll = root.querySelector('.shop-scroll')?.scrollLeft || 0
  const diff = root.querySelector('[name=differences]')?.checked
  root.innerHTML = body(page.dataset.shopping, new URLSearchParams(page.dataset.query))
  const scroller = root.querySelector('.shop-scroll')
  if (scroller) {
    scroller.scrollTo({ left: scroll, behavior: 'instant' })
    initCompare(page)
  }
  if (diff && root.querySelector('[name=differences]'))
    root.querySelector('[name=differences]').checked = true
  if (active?.basket) {
    const button = [...root.querySelectorAll('[data-basket]')].find(
      (el) => el.dataset.basket === active.basket && el.dataset.key === active.key,
    )
    button?.focus({ preventScroll: true })
  }
}

function handle(event) {
  const button = event.target.closest('[data-basket]')
  if (!button) return
  const { basket, key } = button.dataset
  const state = store()
  const { board, items } = selection(new URLSearchParams(event.currentTarget.dataset.query))
  switch (basket) {
    case 'prev':
    case 'next': {
      const area = event.currentTarget.querySelector('.shop-scroll')
      const width = area.querySelector('td').getBoundingClientRect().width
      area.scrollBy({ left: basket === 'prev' ? -width : width })
      return
    }
    case 'create':
      return editBoard(null, [])
    case 'edit':
      return editBoard(board, items)
    case 'save':
      return editBoard(null, items)
    case 'add':
      return addItem(key)
    case 'share':
      return share(items)
    case 'compare':
      state.compare = choices([...items, ...state.compare])
      commit()
      location.hash = '#compare'
      return
    case 'forget':
      state.history = []
      break
    case 'drop':
      board.items = items.filter((k) => k !== key)
      break
    case 'buy':
      return toggle('cart', ...key.split(':'))
    case 'removeCompare':
      return toggle('compare', ...key.split(':'))
    case 'copy':
      return copy(orderText(state.cart), 'Список скопирован')
    case 'remove':
      delete state.cart[key]
      break
    case 'less':
      state.cart[key] = Math.max(1, state.cart[key] - 1)
      break
    case 'more':
      state.cart[key] = Math.min(99, state.cart[key] + 1)
      break
    default:
      return
  }
  commit()
}

function sync(event) {
  if (event.key !== storageKey && event.key !== null) return
  cache = read()
  notify()
}

function syncPaging() {
  const area = document.querySelector('.shop-scroll')
  if (!area) return
  const paging = document.querySelector('.shop-paging')
  const limit = area.scrollWidth - area.clientWidth
  paging.hidden = limit < 2
  paging.firstElementChild.disabled = area.scrollLeft < 1
  paging.lastElementChild.disabled = area.scrollLeft >= limit - 1
}

function initCompare(page) {
  page.querySelector('.shop-scroll').addEventListener('scroll', syncPaging, { passive: true })
  syncPaging()
}

export function initShopping() {
  const page = document.querySelector('[data-shopping]')
  page?.addEventListener('click', handle)
  if (page?.querySelector('.shop-scroll')) initCompare(page)
  window.addEventListener('resize', syncPaging)
  document.addEventListener('shopchange', refresh)
  window.addEventListener('storage', sync)
}
