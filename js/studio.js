import { picture } from './assets.js'
import { brand, groups, products, resolve } from './data.js'
import { dimensions, findProducts, offers } from './search.js'
import { icon, esc, toast, showPanel, closePanel, productUrl } from './ui.js'

const stages = ['Мебель', 'Размеры', 'Отделка', 'Итог']
const axes = Object.keys(dimensions)
const finishes = { material: 'Материал', color: 'Цвет' }
const tones = {
  Песочный: '#c6af8e',
  Графит: '#535355',
  Дуб: '#b38b62',
  'Светлый дуб': '#d7bb8e',
  Орех: '#855639',
  Молочный: '#f1e8d7',
  Шалфей: '#8c9882',
}
const variants = products.flatMap(offers)
const options = (field) => [...new Set(variants.map((p) => p[field]).filter(Boolean))]
const crumbs = (title) =>
  `<nav class="crumbs" aria-label="Навигация"><a href="#home">Главная</a><span>${title}</span></nav>`
const link = (url, label) => `<a class="more" href="${esc(url)}">${label}${icon('arrow-right', 19)}</a>`
const category = (id) => groups.find((g) => g.id === id)
const validMeasure = (n) => Number.isFinite(n) && n >= 1 && n <= 9999 && Number.isInteger(n * 10)

function start(model) {
  const size = model?.size.split('×').map(Number) || []
  return {
    step: model ? 1 : 0,
    group: model?.paths[0].split(':')[0] || groups[0].id,
    width: size[0],
    height: size[1],
    depth: size[2],
    material: model?.material || '',
    color: model?.color || '',
  }
}

// Keep independent drafts for each starting model and finish.
function restore(key, model) {
  const project = start(model)
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (!category(saved?.group) || !stages[saved.step] || !Number.isInteger(saved.step)) return project
    project.step = saved.step
    project.group = saved.group
    for (const axis of axes) project[axis] = validMeasure(saved[axis]) ? saved[axis] : undefined
    for (const field of Object.keys(finishes))
      project[field] = options(field).includes(saved[field]) ? saved[field] : ''
  } catch {
    /* Storage can be disabled. */
  }
  return project
}

function blueprint(model) {
  return `<figure class="brief-plan">
    <svg viewBox="0 0 405 300" role="img" aria-label="Схема замера свободного места">
      <g fill="none" stroke="currentColor">
        <path opacity=".45" stroke-dasharray="4 4" d="M92 235l68-40V45m0 150h164"/>
        <path opacity=".09" fill="currentColor" d="M92 85l68-40h164l-68 40zM256 85l68-40v150l-68 40z"/>
        <path d="M92 235V85l68-40h164v150l-68 40ZM92 85h164l68-40M256 85v150"/>
        <path opacity=".6" d="M92 244v40M256 244v40M83 85H45M83 235H45M318 38l-14-23M251 78l-14-23"/>
        <path d="M92 276h164m-168 4 8-8m156 8 8-8M53 85v150M49 89l8-8m-8 158 8-8M240 60l68-40m-73 39 10 2m58-42 10 2"/>
      </g>
      <g fill="currentColor" text-anchor="middle" font-size="15">
        <text x="174" y="266" data-axis="width"></text>
        <text transform="translate(42 160) rotate(-90)" data-axis="height"></text>
        <text transform="translate(270 33) rotate(-30)" data-axis="depth"></text>
      </g>
    </svg>
    <figcaption>${model ? esc(model.name + ' · ' + model.color) : 'Схема замера · см'}</figcaption>
  </figure>`
}

function illustration(project, model) {
  const group = category(project.group)
  const base = model && start(model).group === group.id ? model : null
  if (project.step === 1) return blueprint(base)
  return `<figure class="brief-visual">
    <img alt="" src="${base?.images[0] || picture(group.pic)}">
    <figcaption>${base ? link(productUrl(base), esc(base.name)) : esc(group.name)}
    <small>${base ? 'Исходная модель' : 'Пример интерьера'}</small></figcaption>
  </figure>`
}

function choice(field, value, label, active) {
  const swatch = field === 'color' && tones[value]
  return `<label class="brief-choice">
    <input type="radio" name="${field}" value="${esc(value)}" ${value === active ? 'checked' : ''}>
    <span>${swatch ? `<i style="background:${tones[value]}"></i>` : ''}${esc(label)}</span>
  </label>`
}

function measure(project) {
  return `<h2>Сколько места для мебели?</h2>
    <p>Укажите максимальные размеры в сантиметрах. Если замеров пока нет, оставьте поля пустыми.</p>
    <div class="brief-dims">${axes
      .map(
        (axis) => `
      <label>${dimensions[axis]}<span>
        <input type="number" inputmode="decimal" min="1" max="9999" step="0.1" name="${axis}" value="${project[axis] ?? ''}" placeholder="—" aria-label="${dimensions[axis]}, см">см
      </span></label>`,
      )
      .join('')}
    </div>
    <p class="brief-tip">${icon('ruler', 21)}<span>Измерьте нишу в нескольких местах и запишите наименьшие значения. Монтажные зазоры нужно проверить отдельно.</span></p>`
}

function finish(project) {
  return `<h2>Отделка</h2><p>Выберите предпочтения для проекта. Оттенки на экране приблизительные.</p>
    ${Object.entries(finishes)
      .map(
        ([field, label]) => `<fieldset><legend>${label}</legend>
      ${['', ...options(field)].map((value) => choice(field, value, value || 'Любой', project[field])).join('')}
    </fieldset>`,
      )
      .join('')}`
}

function rows(project, model) {
  return [
    ['Раздел', category(project.group).name],
    ...(model && project.group === start(model).group
      ? [['За основу', [model.name, model.label, model.sku].filter(Boolean).join(' · ')]]
      : []),
    ...axes.map((k) => [
      dimensions[k],
      project[k] ? 'до ' + project[k].toLocaleString('ru-RU') + ' см' : 'Без ограничения',
    ]),
    ...Object.entries(finishes).map(([k, label]) => [label, project[k] || 'Любой']),
  ]
}

function summary(project, model) {
  const params = new URLSearchParams({ group: project.group })
  for (const k of [...axes, ...Object.keys(finishes)]) if (project[k]) params.set(k, project[k])
  const matches = findProducts(products, groups, params).results.length
  return `<h2>Параметры проекта</h2>
    <dl>${rows(project, model)
      .map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`)
      .join('')}</dl>
    <div class="brief-export">
      <button class="btn" data-project="copy">${icon('copy', 18)}Скопировать</button>
      <button class="btn outline" data-project="download">${icon('download', 18)}Скачать .txt</button>
    </div>
    ${
      matches
        ? link('#catalog?' + params, 'Подходящие модели · ' + matches)
        : `<p>В каталоге пока нет точного совпадения.</p>${link('#catalog?group=' + project.group, 'Все модели раздела')}`
    }`
}

function stage(project, model) {
  if (project.step === 1) return measure(project)
  if (project.step === 2) return finish(project)
  if (project.step === 3) return summary(project, model)
  const compact = groups.length > 8 && groups.slice(0, 8).includes(category(project.group))
  return `<h2>Какую мебель подбираем?</h2>
    <p>Соберите проект и найдите модели по своим размерам.</p>
    <div class="brief-categories${compact ? ' compact-list' : ''}" role="radiogroup" aria-label="Вид мебели">
      ${groups.map((g) => choice('group', g.id, g.name, project.group)).join('')}
    </div>
    ${compact ? `<button class="brief-expand" data-project="expand">Все разделы · ${groups.length}${icon('chevron-down', 16)}</button>` : ''}`
}

function render(project, model) {
  return `<div class="brief-preview">${illustration(project, model)}</div>
    <section class="brief-editor">
      <ol>${stages
        .map(
          (s, i) => `<li ${project.step === i ? 'aria-current="step"' : ''}>
        <button data-step="${i}" ${i >= project.step ? 'disabled' : ''}>${s}</button></li>`,
        )
        .join('')}</ol>
      <div class="brief-fields">${stage(project, model)}</div>
      <div class="brief-next">
        <button data-project="reset">${icon('rotate-ccw', 16)}Сбросить</button>
        ${project.step ? '<button data-project="back">Назад</button>' : ''}
        ${project.step < 3 ? `<button data-project="next" class="btn">${project.step === 2 ? 'К итогу' : 'Далее'}${icon('arrow-right', 18)}</button>` : ''}
      </div>
    </section>`
}

export function custom(params) {
  const model = resolve(params.get('id'), params.get('variant') || '')
  return `<div class="wrap page brief">
    ${crumbs('Мебель на заказ')}
    <h1>Мебель на заказ</h1>
    <div id="brief" data-id="${esc(model?.id)}" data-variant="${esc(model?.variantId)}"></div>
    <p class="brief-storage muted" role="status">Черновик хранится только в этом браузере. Проект не отправляется на фабрику.</p>
  </div>`
}

function download(text) {
  const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'Проект мебели.txt'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Параметры скопированы')
  } catch {
    const panel = showPanel('Скопируйте параметры', `<p class="brief-text">${esc(text)}</p>`)
    window.getSelection()?.selectAllChildren(panel.querySelector('.brief-text'))
  }
}

export function initCustom() {
  const root = document.querySelector('#brief')
  const model = resolve(root.dataset.id, root.dataset.variant)
  const key = 'mebel:brief:v1:' + root.dataset.id + ':' + root.dataset.variant
  let project = restore(key, model)
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(project))
    } catch {
      root.nextElementSibling.textContent =
        'Хранение в браузере недоступно. Скачайте проект на последнем шаге.'
    }
  }
  function labels() {
    root.querySelectorAll('[data-axis]').forEach((node) => {
      const field = node.dataset.axis
      node.textContent = project[field] ? project[field].toLocaleString('ru-RU') : dimensions[field]
    })
  }
  function draw(focus = true) {
    root.innerHTML = render(project, model)
    labels()
    if (focus) {
      const title = root.querySelector('h2')
      title.tabIndex = -1
      title.focus({ preventScroll: true })
      root.scrollIntoView({ block: 'start' })
    }
  }
  draw(false)
  root.oninput = ({ target }) => {
    const { name, value } = target
    if (axes.includes(name)) {
      if (!target.validity.valid) return
      project[name] = value ? target.valueAsNumber : undefined
      labels()
    } else {
      project[name] = value
      if (name === 'group') root.querySelector('.brief-preview').innerHTML = illustration(project, model)
    }
    save()
  }
  root.onclick = (event) => {
    const button = event.target.closest('button')
    if (!button) return
    const action = button.dataset.project
    if (action === 'expand') {
      const list = root.querySelector('.brief-categories')
      list.classList.remove('compact-list')
      list.querySelector('.brief-choice:nth-child(9) input').focus()
      button.remove()
      return
    }
    if (action === 'reset') {
      const panel = showPanel(
        'Сбросить проект?',
        `<div class="brief-confirm">
        <p>Выбранные параметры заменятся начальными значениями.</p>
        <button class="btn" data-reset-brief>Сбросить</button><button data-close>Отмена</button></div>`,
      )
      panel.querySelector('[data-reset-brief]').onclick = () => {
        project = start(model)
        closePanel()
        save()
        draw()
      }
      return
    }
    if (action === 'copy' || action === 'download') {
      const text = [brand + ' · Проект мебели', ...rows(project, model).map((row) => row.join(' — '))].join(
        '\n',
      )
      return action === 'copy' ? copy(text) : download(text)
    }
    if (action === 'next' && ![...root.querySelectorAll('input')].every((el) => el.reportValidity())) return
    project.step =
      button.dataset.step !== undefined
        ? Number(button.dataset.step)
        : project.step + (action === 'next' ? 1 : -1)
    save()
    draw()
  }
}

const questions = [
  [
    'Можно ли заказать мебель на сайте?',
    'Сейчас витрина работает в демонстрационном режиме. В корзине можно собрать список моделей и указать количество. Заказы и оплата пока недоступны.',
  ],
  [
    'Как подобрать мебель для ниши?',
    'Замерьте ширину, высоту и глубину в нескольких точках. Введите минимальные значения в фильтре каталога. Для установки нужно дополнительно учесть зазоры, плинтус и место для открывания дверей.',
  ],
  [
    'Почему у модели нет цены?',
    'В каталоге пока показаны примеры. Для расчёта стоимости нужны согласованные размеры, материалы, наполнение и фурнитура.',
  ],
  [
    'Где сохраняется мой выбор?',
    'Избранное, корзина и параметры проекта остаются в текущем браузере. При очистке данных сайта они исчезнут. Сохраните параметры проекта в текстовый файл или поделитесь ссылкой на подборку.',
  ],
  [
    'Что увидит получатель подборки?',
    'По ссылке откроются выбранные модели и варианты отделки. Корзина и черновики проектов останутся на вашем устройстве.',
  ],
]
function faq(help) {
  return `<section class="factory-faq">${help ? '<h1>Вопросы и ответы</h1>' : '<h2>Вопросы и ответы</h2>'}
    <div>${questions
      .map(
        ([question, answer], i) => `<details ${help && !i ? 'open' : ''}>
      <summary>${question}${icon('plus', 21)}</summary><p>${answer}</p>
    </details>`,
      )
      .join('')}</div>
  </section>`
}

export function about(params) {
  const help = params.get('section') === 'help'
  return `<div class="wrap page factory">
    ${crumbs(help ? 'Вопросы и ответы' : 'О фабрике')}
    ${
      help
        ? faq(true)
        : `<section class="factory-intro">
      <div>
        <span class="eyebrow">${brand} · Владимир</span>
        <h1>О фабрике</h1>
        <p>На витрине мебельной фабрики во Владимире собраны идеи для дома. Здесь можно рассмотреть кухню с островом, подобрать шкаф для узкой ниши или спланировать открытую гардеробную.</p>
        <p>Сейчас в каталоге демонстрационные модели. Визуализации помогут выбрать стиль и отделку для своего проекта.</p>
        ${link('#interiors', 'Смотреть интерьеры')}
      </div>
      <img src="${picture(7)}" alt="Чертежи мебели и образцы дерева на рабочем столе">
    </section>`
    }
    <div class="factory-guides">
      <section>
        <h2>С чего начать</h2>
        <p>Выберите помещение в каталоге, задайте размеры и добавьте несколько вариантов в сравнение. Для мебели по своим размерам можно составить отдельный проект и скачать его параметры.</p>
        ${link('#custom', 'Собрать проект')}
      </section>
      <section>
        <h2>Дизайнерам</h2>
        <p>Отметьте модели сердцем и создайте в избранном подборку для каждой комнаты. Поделитесь ссылкой с заказчиком, чтобы вместе обсудить цвета и габариты.</p>
        ${link('#favorites', 'Открыть избранное')}
      </section>
    </div>
    ${help ? '' : faq(false)}
  </div>`
}
