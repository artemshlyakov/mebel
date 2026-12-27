import { picture } from './assets.js'
import { groups, rooms, resolve } from './data.js'
import { card, icon, esc } from './ui.js'
import { saveSelection } from './shopping.js'

const scenes = [
  {
    name: 'Гостиная',
    image: 'hero',
    alt: 'Светлая гостиная с библиотекой из ореха',
    pins: [
      [10, 62, 32],
      [13, 66, 84],
    ],
  },
  {
    name: 'Зона отдыха',
    image: 'interior',
    alt: 'Гостиная с подсвеченным панно и круглым столиком',
    pins: [[13, 60, 82]],
  },
  { name: 'Кухня', image: '1', alt: 'Кухня с деревянным островом', pins: [[1, 67, 61]] },
  {
    name: 'Спальня',
    image: '4',
    alt: 'Спальня с мягким изголовьем',
    pins: [
      [4, 60, 67],
      [11, 22, 65],
    ],
  },
  { name: 'Гардеробная', image: '2', alt: 'Открытая система хранения с подсветкой', pins: [[2, 64, 42]] },
  {
    name: 'Детская',
    image: '6',
    alt: 'Встроенное рабочее место в детской',
    pins: [
      [6, 63, 38],
      [8, 23, 75],
    ],
  },
]
const shot = (name, alt) => `<img src="${picture(name)}" loading="lazy" alt="${esc(alt)}">`
const pinMarkup = (scene) =>
  scene.pins
    .map(([pic, x, y]) => {
      const p = resolve('demo-' + pic)
      return `<button data-quick="${p.id}" style="--x:${x}%;--y:${y}%" class="pin" aria-label="Похожая модель — ${p.name}">${icon('plus', 18)}<span>${p.name}</span></button>`
    })
    .join('')
const slideCount = 3
function hero() {
  return `<section class="hero" aria-roledescription="Карусель" aria-label="Интерьеры">
    ${scenes
      .slice(0, slideCount)
      .map(
        ({ image, alt }, i) => `<picture class="panorama ${i === 0 ? 'active' : ''}" aria-hidden="${i !== 0}">
      ${i === 1 ? '<source srcset="' + picture('interior-tall') + '" media="(max-width:640px)">' : ''}
      <img src="${picture(image)}" fetchpriority="${i === 0 ? 'high' : 'low'}" alt="${alt}">
    </picture>`,
      )
      .join('')}
    <div class="wrap hero-frame">
      <div class="hero-copy">
        <p class="eyebrow">Мебельная фабрика</p>
        <h1>Мебель по<br>вашим меркам</h1>
        <a class="btn" href="#catalog">Смотреть каталог ${icon('arrow-right', 23)}</a>
      </div>
      <div class="hero-controls">
        <div class="hero-index"><b>01</b><div class="track"></div>0${slideCount}</div>
        <div class="switcher">
          <a class="scene-name" href="#interiors" aria-live="polite">${scenes[0].name} ${icon('arrow-up-right', 17)}</a>
          <button class="icon-btn" data-shift="-1" aria-label="Предыдущий интерьер">${icon('arrow-left')}</button>
          <button class="icon-btn" data-shift="1" aria-label="Следующий интерьер">${icon('arrow-right')}</button>
        </div>
      </div>
    </div>
    <div class="hotspots">${pinMarkup(scenes[0])}</div>
  </section>`
}
const roomImages = ['bedroom', 'living', 'kitchen', 'entry', 'kids', 'bath', 'office', 'closet', 'balcony']
function heading(title, more = '', href = '#catalog') {
  return `<div class="section-title"><h2>${title}</h2>${more ? `<a href="${href}" class="more">${more} ${icon('arrow-up-right', 20)}</a>` : ''}</div>`
}
function categories(list) {
  return list
    .map(
      ({ id, name, pic }) =>
        `<a class="category" href="#catalog?group=${id}">${shot(pic, '')}<span>${name}${icon('arrow-up-right', 22)}</span></a>`,
    )
    .join('')
}
export function home() {
  const order = [0, 1, 2, 4].map((i) => groups[i])
  return (
    hero() +
    `<div class="wrap home-body">
  <section>${heading('Каталог мебели', 'Весь каталог')}
    <div class="category-grid">${categories(order)}</div>
    <button class="expand-categories" aria-expanded="false">Все категории ${icon('plus', 18)}</button>
  </section>
  <section>${heading('По помещениям')}
    <div class="room-list">${rooms.map((room, i) => `<a href="#catalog?room=${encodeURIComponent(room)}">${shot('room-' + roomImages[i], '')}<span>${room}</span></a>`).join('')}</div>
  </section>
  <section>${heading('Выбор фабрики', 'Все модели')}
    <div class="grid-products">${[0, 11, 14, 5].map((i) => card(resolve('demo-' + i))).join('')}</div>
  </section>
  <section class="custom-banner">
    ${shot(7, 'Образцы дерева и план помещения')}
    <div><p class="eyebrow">Индивидуальный проект</p><h2>Мебель на заказ</h2><p>Укажите размеры и выберите отделку. Сохраните параметры проекта для встречи с дизайнером.</p><a class="more" href="#custom">Создать проект ${icon('arrow-right')}</a></div>
  </section>
  </div>`
  )
}

export function initHome() {
  const el = document.querySelector('.hero')
  let index = 0
  function move(delta) {
    index = (index + delta + slideCount) % slideCount
    const scene = scenes[index]
    el.querySelectorAll('.panorama').forEach((photo, i) => {
      photo.classList.toggle('active', i === index)
      photo.setAttribute('aria-hidden', i !== index)
    })
    el.querySelector('.hero-index b').textContent = '0' + (index + 1)
    el.querySelector('.track').style.setProperty('--pos', index)
    const caption = el.querySelector('.scene-name')
    caption.innerHTML = scene.name + ' ' + icon('arrow-up-right', 17)
    caption.href = '#interiors?scene=' + scene.image
    el.querySelector('.hotspots').innerHTML = pinMarkup(scene)
  }
  el.querySelectorAll('[data-shift]').forEach(
    (button) => (button.onclick = () => move(Number(button.dataset.shift))),
  )
  let start
  el.ontouchstart = (e) => {
    start = e.touches[0]
  }
  el.ontouchend = (e) => {
    if (!start) return
    const dx = e.changedTouches[0].clientX - start.clientX
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - start.clientY) * 2)
      move(dx < 0 ? 1 : -1)
  }
  if (matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches) {
    el.onpointermove = (e) => el.style.setProperty('--pan', (e.clientX / innerWidth - 0.5) * -10 + 'px')
    el.onpointerleave = () => el.style.removeProperty('--pan')
  }
  const expand = document.querySelector('.expand-categories')
  const grid = expand.previousElementSibling
  expand.onclick = () => {
    const opened = expand.getAttribute('aria-expanded') === 'true'
    if (opened) {
      Array.from(grid.children)
        .slice(4)
        .forEach((a) => a.remove())
      grid.scrollIntoView({ block: 'start' })
    } else {
      grid.insertAdjacentHTML('beforeend', categories(groups.filter((_, i) => ![0, 1, 2, 4].includes(i))))
    }
    expand.setAttribute('aria-expanded', !opened)
    expand.innerHTML = opened ? 'Все категории ' + icon('plus', 18) : 'Свернуть ' + icon('minus', 18)
  }
}

export function interiors(params) {
  const first = scenes.find((s) => s.image === params.get('scene')) || scenes[0]
  return `<section class="wrap page">
    <nav class="crumbs"><a href="#home">Главная</a><span>Интерьеры</span></nav>
    <h1>Интерьеры</h1><p class="scene-info muted">Нажмите на точку, чтобы посмотреть похожую модель из каталога. На визуализациях показаны примеры обстановки.</p>
    <div class="scene-grid">${[first, ...scenes.filter((s) => s !== first)]
      .map(
        (s) => `<article>
      <div class="scene">${shot(s.image, s.alt)}${pinMarkup(s)}</div>
      <div class="scene-foot"><h3>${s.name}</h3>
      <button class="more" data-scene="${s.image}">${icon('bookmark', 18)}Сохранить подборку</button></div>
    </article>`,
      )
      .join('')}</div>
  </section>`
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-scene]')
  if (!button) return
  const scene = scenes.find((s) => s.image === button.dataset.scene)
  const link = saveSelection(
    scene.name,
    scene.pins.map(([pic]) => ({ id: 'demo-' + pic })),
  )
  if (link) location.hash = link
})
