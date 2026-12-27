import { picture } from './assets.js'
import { products, groups, rooms } from './data.js'
import { dimensions, findProducts, offers } from './search.js'
import { card, icon, esc, showPanel, closePanel, productUrl } from './ui.js'

const labels = { room: 'Помещение', color: 'Цвет', material: 'Материал', style: 'Стиль', ...dimensions }
const sortNames = {
  '': 'По умолчанию',
  name: 'По названию',
  narrow: 'Сначала узкие',
  wide: 'Сначала широкие',
}
const available = new Set(products.flatMap((p) => p.paths))
const categories = groups.filter((g) => g.subs.some((_, i) => available.has(g.id + ':' + i)))
const subcategories = (g) =>
  g?.subs.map((name, i) => [String(i), name]).filter(([i]) => available.has(g.id + ':' + i)) || []
const configurations = products.flatMap(offers)
const choices = (field) => [...new Set(configurations.map((o) => o[field]).filter(Boolean))].sort()
const sections = categories.flatMap((g) => [
  { name: g.name, path: { group: g.id } },
  ...subcategories(g).map(([sub, name]) => ({ name, path: { group: g.id, sub } })),
])
const lookup = (params) => findProducts(products, groups, params)
const current = () => new URLSearchParams(location.hash.split('?')[1])

function url(params, overrides = {}) {
  const values = new URLSearchParams(params)
  for (const [key, value] of Object.entries(overrides)) {
    if (value === '' || value == null) values.delete(key)
    else values.set(key, value)
  }
  return '#catalog' + (values.size ? '?' + values : '')
}

function navigate(hash) {
  closePanel()
  if (location.hash !== hash) location.hash = hash
}

function countLabel(n) {
  if (n % 100 >= 11 && n % 100 <= 14) return n + ' моделей'
  return n + (n % 10 === 1 ? ' модель' : [2, 3, 4].includes(n % 10) ? ' модели' : ' моделей')
}

function options(items, selected) {
  return items
    .map(
      ([value, name]) =>
        `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(name)}</option>`,
    )
    .join('')
}

function categoryNav(params, group) {
  const links = group
    ? [
        ['Все модели', { sub: '' }, !params.get('sub')],
        ...subcategories(group).map(([id, name]) => [name, { sub: id }, params.get('sub') === id]),
      ]
    : categories.slice(0, 6).map((g) => [g.name, { group: g.id, sub: '' }])
  return `<nav class="cat-nav" aria-label="Разделы каталога">
    <button id="cat-menu" aria-haspopup="dialog">Все категории ${icon('chevron-down', 16)}</button>
    <div>${links
      .map(
        ([name, path, active]) =>
          `<a href="${esc(url(params, path))}"${active ? ' aria-current="page"' : ''}>${esc(name)}</a>`,
      )
      .join('')}</div>
  </nav>`
}

function activeFilters(params, keys) {
  const query = params.get('q')
  if (!keys.length && !query) return ''
  return `<div class="cat-tags">
    ${(query ? ['q', ...keys] : keys)
      .map((k) => {
        const value = params.get(k)
        const title = Object.hasOwn(dimensions, k)
          ? `${dimensions[k]} до ${value} см`
          : k === 'q'
            ? `«${value}»`
            : value
        return `<a href="${esc(url(params, { [k]: '' }))}" aria-label="Убрать ${esc(title)}"><span>${esc(title)}</span>${icon('x', 15)}</a>`
      })
      .join('')}
    <a class="cat-clear" href="${esc(url({}, { group: params.get('group'), sub: params.get('sub') }))}">Сбросить всё</a>
  </div>`
}

export function catalog(params) {
  const { results, corrected } = lookup(params)
  const group = categories.find((g) => g.id === params.get('group'))
  const active = Object.keys(labels).filter((k) => params.get(k))
  return `<section class="page wrap catalogue">
    <nav class="crumbs" aria-label="Навигация"><a href="#home">Главная</a>${
      group ? `<a href="#catalog">Каталог</a><span>${esc(group.name)}</span>` : '<span>Каталог</span>'
    }</nav>
    <div class="cat-title"><h1>${esc(group?.name || 'Каталог мебели')}</h1><span class="muted">${countLabel(results.length)}</span></div>
    ${categoryNav(params, group)}
    <div class="cat-controls">
      <button id="cat-filters" aria-haspopup="dialog">${icon('sliders-horizontal', 18)}Фильтры${active.length ? ' · ' + active.length : ''}</button>
      <button id="cat-search" aria-haspopup="dialog" aria-label="Поиск по каталогу">${icon('search', 18)}<span>Поиск по каталогу</span></button>
      <label class="cat-sort">${icon('arrow-up-down', 17)}
        <select id="cat-sort" aria-label="Сортировка">${options(Object.entries(sortNames), params.get('sort'))}</select>
        ${icon('chevron-down', 15)}
      </label>
    </div>
    ${activeFilters(params, active)}
    ${corrected ? `<p class="muted cat-correction">Показаны результаты по запросу «${esc(corrected)}»</p>` : ''}
    ${
      results.length
        ? `<div class="grid-products">${results.map(({ product, offer }) => card(product, offer.variantId)).join('')}</div>`
        : `<div class="cat-empty"><h2>Подходящих моделей нет</h2>
      <p class="muted">Попробуйте изменить запрос или сбросить фильтры.</p>
      <a class="btn outline" href="#catalog">Показать весь каталог ${icon('arrow-right', 19)}</a></div>`
    }
  </section>`
}

function openCategories(params) {
  const links = [{ id: '', name: 'Все модели' }, ...categories]
  showPanel(
    'Категории',
    `<nav class="cat-sections">${links
      .map(
        (g) =>
          `<a href="${esc(url(params, { group: g.id, sub: '' }))}" ${(params.get('group') || '') === g.id ? 'aria-current="page"' : ''}>
      ${g.id ? `<img src="${picture(g.pic)}" alt="">` : ''}${esc(g.name)}${icon('arrow-right', 18)}
    </a>`,
      )
      .join('')}</nav>`,
  )
}

function filterField(key, items, selected, title, placeholder = 'Любой') {
  return `<label class="cat-field">${esc(title)}
    <span><select name="${key}">${options([['', placeholder], ...items], selected)}</select>${icon('chevron-down', 18)}</span>
  </label>`
}

function openFilters(params) {
  const group = categories.find((g) => g.id === params.get('group'))
  const sub = (g, selected) =>
    g ? filterField('sub', subcategories(g), selected, 'Подкатегория', 'Все') : ''
  const panel = showPanel(
    'Фильтры',
    `
    <form class="cat-form">
      ${filterField(
        'group',
        categories.map((g) => [g.id, g.name]),
        group?.id,
        'Категория',
        'Все',
      )}
      <div id="cat-sub">${sub(group, params.get('sub'))}</div>
      ${filterField(
        'room',
        rooms.map((name) => [name, name]),
        params.get('room'),
        'Помещение',
        'Любое',
      )}
      <fieldset><legend>Максимальные размеры, см</legend>
        <div>${Object.entries(dimensions)
          .map(
            ([key, title]) =>
              `<label>${title}<input type="number" step="any" min="0.1" max="10000" inputmode="decimal" name="${key}" placeholder="до" value="${esc(params.get(key) || '')}"></label>`,
          )
          .join('')}</div>
      </fieldset>
      ${['material', 'color', 'style']
        .map((k) =>
          filterField(
            k,
            choices(k).map((name) => [name, name]),
            params.get(k),
            labels[k],
          ),
        )
        .join('')}
      <div class="cat-apply"><button class="btn" type="submit" aria-live="polite"></button><button type="button" class="cat-clear">Сбросить фильтры</button></div>
    </form>`,
  )
  const form = panel.querySelector('form')
  const values = () => {
    const next = new URLSearchParams(new FormData(form))
    for (const key of [...next.keys()]) if (!next.get(key)) next.delete(key)
    for (const key of ['q', 'sort']) if (params.get(key)) next.set(key, params.get(key))
    return next
  }
  const update = () => {
    const count = lookup(values()).results.length
    const apply = form.querySelector('[type=submit]')
    apply.textContent = count ? 'Показать ' + countLabel(count) : 'Нет подходящих моделей'
    apply.disabled = count === 0
  }
  form.addEventListener('input', (event) => {
    if (event.target.name === 'group') {
      form.querySelector('#cat-sub').innerHTML = sub(categories.find((g) => g.id === event.target.value))
    }
    update()
  })
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    navigate(url(values()))
  })
  form.querySelector('.cat-clear').onclick = () => {
    for (const field of form.querySelectorAll('input,select')) field.value = ''
    form.querySelector('#cat-sub').replaceChildren()
    update()
  }
  update()
}

export function initCatalog() {
  const params = current()
  document.getElementById('cat-menu').onclick = () => openCategories(params)
  document.getElementById('cat-filters').onclick = () => openFilters(params)
  document.getElementById('cat-sort').onchange = (e) => navigate(url(params, { sort: e.target.value }))
  document.getElementById('cat-search').onclick = openSearch
  const rail = document.querySelector('.cat-nav > div')
  const active = rail.querySelector('[aria-current]')
  if (active) rail.scrollLeft = active.offsetLeft - 16
}

export function openSearch() {
  const initial = location.hash.startsWith('#catalog?') ? current().get('q') || '' : ''
  const panel = showPanel(
    'Поиск',
    `
    <form class="cat-lookup" role="search">
      <div class="cat-query">
        ${icon('search', 21)}
        <input aria-label="Поиск по каталогу" type="search" autocomplete="off" placeholder="Название, цвет или артикул" maxlength="100" value="${esc(initial)}">
        <button class="icon-btn" type="submit" aria-label="Найти">${icon('arrow-right', 20)}</button>
      </div>
      <div id="cat-matches" aria-live="polite"></div>
    </form>`,
  )
  const form = panel.querySelector('.cat-lookup')
  const input = form.querySelector('input')
  const matches = form.querySelector('#cat-matches')
  function suggest() {
    const q = input.value.trim()
    if (!q) {
      matches.innerHTML = `<p class="muted">Попробуйте найти</p>
        <div class="cat-examples">${[
          'Шкаф-купе',
          'Стол в гостиную',
          'Графитовый шкаф',
          'Комод шириной до 140 см',
        ]
          .map((text) => `<a href="${url({ q: text })}">${text}${icon('arrow-right', 18)}</a>`)
          .join('')}</div>`
      return
    }
    const { results, corrected } = lookup(new URLSearchParams({ q }))
    const term = (corrected || q).toLowerCase()
    const related =
      term.length >= 2 ? sections.filter((s) => s.name.toLowerCase().startsWith(term)).slice(0, 2) : []
    matches.innerHTML = `
      ${corrected ? `<p class="muted">Возможно, вы искали «${esc(corrected)}»</p>` : ''}
      ${
        related.length
          ? `<nav class="cat-related" aria-label="Разделы каталога">${related
              .map((s) => `<a href="${esc(url(s.path))}">${esc(s.name)} ${icon('arrow-right', 15)}</a>`)
              .join('')}</nav>`
          : ''
      }
      ${
        results.length
          ? `
        <nav class="cat-sections">${results
          .slice(0, 5)
          .map(
            ({ offer }) =>
              `<a href="${esc(productUrl(offer))}">
            <img src="${esc(offer.image || offer.images[0])}" alt="">
            <span>${esc(offer.name)}<small class="muted">${esc(offer.color)} · ${esc(offer.size)} см</small></span>${icon('arrow-right', 17)}
          </a>`,
          )
          .join('')}</nav>
        <button type="submit" class="btn">Показать ${countLabel(results.length)}</button>`
          : '<p>Совпадений нет</p><p class="muted">Уточните название или попробуйте другой размер.</p><a class="btn outline" href="#catalog">Весь каталог</a>'
      }`
  }
  input.addEventListener('input', suggest)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    navigate(url({}, { q: input.value.trim() }))
  })
  form.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
    const targets = [input, ...matches.querySelectorAll('a,button')]
    const step = event.key === 'ArrowDown' ? 1 : -1
    event.preventDefault()
    targets[(targets.indexOf(document.activeElement) + step + targets.length) % targets.length].focus()
  })
  input.focus()
  input.select()
  suggest()
}
