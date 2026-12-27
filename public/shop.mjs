import { e, map, icon, picture, card, field, options, button, money, selectedProduct, variantHref, variantLabel, dimensions } from './ui.mjs'
import { $, $$, api, state, popup, modal, toast } from './common.mjs'
import { initProducts } from './product.mjs'
import { initSearch } from './search.mjs'
import { initShell } from './shell.mjs'
import { createBoards } from './boards.mjs'
import { catalogChoices, normalizeChoices, normalizeCart, keyFor } from './selections.mjs'
const { dev, enabled, ps, groups, regions, city, metrika } = state
const query = new URLSearchParams(location.search),
  route = location.pathname.split('/')[1],
  find = (id) => ps.find((p) => p.id === id)
const get = (k, f) => {
  try {
    return JSON.parse(localStorage.getItem('mf:' + k)) ?? f
  } catch {
    return f
  }
}
const put = (k, x) => {
  try {
    const raw=JSON.stringify(x)
    if(localStorage.getItem('mf:'+k)!==raw)localStorage.setItem('mf:' + k, raw)
  } catch {}
}
let region = get('city', city)
// Reveal only when the gallery first enters the viewport. Links stay usable without JS.
if (!route && 'IntersectionObserver' in window) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const reveal = new IntersectionObserver(
    (entries) => {
      let order = 0
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        reveal.unobserve(target)
        if (reduce.matches || !target.animate || target.matches(':focus-within')) continue
        target.animate(
          [
            { opacity: 0.45, transform: 'translateY(17px)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 620,
            delay: Math.min(order++, 4) * 65,
            easing: 'cubic-bezier(.2,.8,.25,1)',
            fill: 'backwards',
          },
        )
      }
    },
    { threshold: 0.04 },
  )
  for (const item of $$('.home .tile, .room-gallery .room')) reveal.observe(item)
}
// Keep browsing history on this device. Skip unpublished models.
const historyItems = get('recent', [])
const recent = (Array.isArray(historyItems) ? historyItems : []).filter(find)
if (route === 'product') {
  const id = location.pathname.split('/')[2]
  if (find(id)) put('recent', [id, ...recent.filter((x) => x !== id)].slice(0, 8))
}
function recentSection() {
  const destination = route==='product' ? $('#recent-products') : route==='favorites' ? $('#saved') : null
  if (!destination) return
  const items = recent
    .filter((id) => route==='product' ? id!==location.pathname.split('/')[2] : !saved.heart.includes(id))
    .slice(0, 4)
    .map(find)
  if (items.length)
    destination.insertAdjacentHTML(
      'beforeend',
      '<section><div class="row heading"><h2>Вы недавно смотрели</h2></div><div class="grid">' +
        map(items, card) +
        '</div></section>',
    )
}
const attribution = ['utm_source', 'utm_campaign', 'utm_medium', 'utm_content', 'utm_term', 'yclid']
if (attribution.some((k) => query.has(k)))
  put('source', Object.fromEntries(attribution.map((k) => [k, (query.get(k) || '').slice(0, 200)])))
function event(name) {
  api('event', { name }).catch(() => {})
  if (window.ym) window.ym(+metrika, 'reachGoal', name)
}
function analytics() {
  window.ym = function () {
    ;(window.ym.a = window.ym.a || []).push(arguments)
  }
  window.ym.l = Date.now()
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://mc.yandex.ru/metrika/tag.js'
  document.head.append(script)
  window.ym(+metrika, 'init', { clickmap: false, trackLinks: true, webvisor: false })
}
if (metrika && get('metrics', null) === true) analytics()
if (metrika && get('metrics', null) === null)
  document.body.insertAdjacentHTML(
    'beforeend',
    '<div class="consent">Разрешить аналитику Яндекс Метрики? <a href="/privacy">Подробнее</a><button data-allow="yes">Да</button><button data-allow="no">Нет</button></div>',
  )
if (['catalog', 'product', 'custom'].includes(route)) event(query.get('q') ? 'search' : route)
const pick = catalogChoices(ps)
const fetchSaved = () => ({
  heart: normalizeChoices(get('heart', []),pick),
  compare: normalizeChoices(get('compare', []),pick),
  cart: normalizeCart(get('cart', {}),pick)
})
const saved=fetchSaved()
const pendingRequests=new WeakMap()
const boards=createBoards({get,put,pick,saved,popup,modal,toast,refresh,route,quote: rows=>{
  popup('Расчёт подборки', '<p>Выбрано вариантов: '+rows.length+'</p>'+form('Расчёт подборки'))
  const f=modal.querySelector('.lead')
  if(f)f.dataset.pickKeys=JSON.stringify(rows)
}})
function refresh() {
  $$('[data-region]').forEach((x) => (x.textContent = region))
  for (const [k, v] of Object.entries(saved)) {
    put(k, v)
    const count = k === 'cart' ? Object.values(v).reduce((a, b) => a + b, 0) : v.length
    $$('[data-count="' + k + '"]').forEach((x) => (x.textContent = count || ''))
    $$('[data-' + k + ']').forEach((x) => {
      const id = keyFor(x.dataset[k],x.dataset.variant||''),
        on = k === 'cart' ? !!v[id] : v.includes(id)
      x.setAttribute('aria-pressed', String(on))
      if (k === 'cart' && x.classList.contains('btn'))
        x.innerHTML = e(on ? 'В корзине' : (state.actionsText.cart||'В корзину')) + icon(on ? 'check' : 'cart', 20)
    })
  }
}
function form(kind, p) {
  if (!enabled) return '<p>Приём заявок пока закрыт. Сохраните понравившиеся модели в избранное.</p>'
  return `<form class="form lead" data-kind="${kind}" data-model="${p?.id || ''}">
 ${dev ? '<small>Локальный режим · Используйте тестовые данные</small>' : ''}
 ${p ? `<strong>${e(p.name)}</strong>` : ''}
 ${field('name', 'Ваше имя *', 'text', 'required maxlength="100" autocomplete="name"')}
 ${field('contact', 'Телефон или электронная почта *', 'text', 'required maxlength="150" placeholder="+7 или email"')}
 ${field('region', 'Город', 'text', `value="${e(region)}" maxlength="100"`)}
 <label>Комментарий<textarea maxlength="3000" name="comment" rows="3" placeholder="Что важно учесть?"></textarea></label>
 <label class="inline"><input name="consent" type="checkbox" required><span>Соглашаюсь на <a href="/privacy" target="_blank">обработку персональных данных</a></span></label>
 <div role="alert"></div>${button(kind==='Расчёт подборки' ? 'Запросить расчёт' : 'Отправить заявку')}</form>`
}
function renderSaved() {
  const box = $('#saved')
  if (!box) return
  const cart = route === 'cart',
    fav = route === 'favorites'
  if(fav){boards.render();recentSection();return}
  const a=(cart ? Object.keys(saved.cart) : saved.compare).map(pick).filter(Boolean).map(row=>{
    const item=selectedProduct(row.p,row.variantId)
    return {...item, _key:row.key, _base:row.p, _variant:row.variantId}
  })
  if (!a.length) {
    box.innerHTML = `<div class="empty"><h3>${cart ? 'Корзина пуста' : fav ? 'Здесь будут избранные модели' : 'Выберите модели для сравнения'}</h3><p>${cart ? 'Добавьте мебель из каталога, чтобы отправить общую заявку.' : fav ? 'Нажмите на сердце в карточке товара.' : 'Нажмите на значок с полосками в карточке товара.'}</p><a class="btn" href="/catalog">Смотреть каталог</a></div>`
    recentSection()
    return
  }
  if (cart) {
    const total = a.every((p) => p.price) ? a.reduce((t, p) => t + p.price * saved.cart[p._key], 0) : 0
    box.innerHTML = `<div class="basket"><div>${map(
      a,
      (
        p,
      ) => `<article class="line"><a href="${variantHref(p._base,p._variant)}">${picture(p.selectedVariant?.image||p.images[0], p.name)}</a><div><h3>${e(p.name)}</h3><p>${e([p.selectedVariant && variantLabel(p.selectedVariant), dimensions(p.size), p.color, p.material].filter(Boolean).join(' · '))}</p>
 <div class="counter"><button data-change="${e(p._key)}" data-by="-1" aria-label="Уменьшить" ${saved.cart[p._key] === 1 ? 'disabled' : ''}>−</button>${saved.cart[p._key]}<button data-change="${e(p._key)}" data-by="1" aria-label="Увеличить">+</button></div></div>
 <div><button data-change="${e(p._key)}" aria-label="Удалить">${icon('close', 18)}</button>${money(p.price * saved.cart[p._key])}</div></article>`,
    )}
 <div class="row heading"><h3>Итого</h3><h3>${money(total)}</h3></div></div>
 <div class="checkout"><h3>Оформление заявки</h3>${form('Корзина')}</div></div>`
  } else {
    box.innerHTML = `<div class="comparison">${map(a, (p) => `<div>${card(p._base,p._variant)}${map(['size', 'material', 'color', 'style', 'collection', 'features'], (k, i) => `<div class="attribute"><small>${['Размеры, см', 'Материал', 'Цвет', 'Стиль', 'Коллекция', 'Особенности'][i]}</small>${e(p[k] || '—')}</div>`)}</div>`)}</div>`
  }
}
renderSaved()
if(route==='product')recentSection()
refresh()
if (route === 'cart' && Object.keys(saved.cart).length) event('checkout')
initSearch({state})
initProducts({state,refresh,toast,popup,modal})
if(['custom','interiors','designers'].includes(route)) import('./studio.mjs').then(({initStudio})=>initStudio()).catch(()=>toast('Раздел не загрузился. Обновите страницу.'))
const menuTabs = $$('#menu [role="tab"]')
function switchMenuTab(tab) {
  for (const item of menuTabs) {
    const active = item === tab
    item.setAttribute('aria-selected', String(active))
    item.tabIndex = active ? 0 : -1
    document.getElementById(item.getAttribute('aria-controls')).hidden = !active
  }
  $('#menu').scrollTop = 0
}
for (const tab of menuTabs) {
  tab.addEventListener('click', () => switchMenuTab(tab))
  tab.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const next =
      event.key === 'Home'
        ? menuTabs[0]
        : event.key === 'End'
          ? menuTabs.at(-1)
          : menuTabs.find((item) => item !== tab)
    switchMenuTab(next)
    next.focus()
  })
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button')
  if (!ev.target.closest('.search')) $$('.suggest').forEach((x) => (x.hidden = true))
  if (!b) return
  const d = b.dataset
  if ('allow' in d) {
    put('metrics', d.allow === 'yes')
    $('.consent').remove()
    if (d.allow === 'yes') analytics()
  }
  if ('menu' in d || 'search' in d) {
    switchMenuTab(menuTabs[d.menu==='site'?1:0])
    $('#menu').showModal()
    $('#menu').scrollTop = 0
    if ('search' in d) $('#menu input').focus()
  }
  if ('filters' in d) $('#filters').showModal()
  if ('contact' in d) {
    $('#menu').close()
    popup('Связаться с нами', form('Обращение'))
  }
  if ('city' in d)
    popup(
      'Ваш город',
      `<form class="form" id="city">${field('city', 'Город или регион', 'text', `list="cities" maxlength="100" value="${e(region)}" required`)}<datalist id="cities">${options(regions)}</datalist><small>Условия доставки уточняются для каждого проекта.</small>${button('Сохранить')}</form>`,
    )
  for (const k of ['heart', 'compare'])
    if (d[k]) {
      const key=keyFor(d[k],d.variant||'');if(!pick(key))return
      const a = saved[k], i=a.indexOf(key)
      if (i < 0) {
        if(a.length>=100){toast('Можно сохранить до 100 вариантов');return}
        a.push(key)
        event(k)
        toast(k === 'heart' ? 'Добавлено в избранное' : 'Добавлено к сравнению')
      } else {
        a.splice(i, 1)
        toast(k === 'heart' ? 'Удалено из избранного' : 'Удалено из сравнения')
      }
      if (['favorites', 'compare'].includes(route)) renderSaved()
      refresh()
    }
  if (d.cart) {
    const key=keyFor(d.cart,d.variant||'');if(!pick(key))return
    if (saved.cart[key]) {
      location.href = '/cart'
      return
    }
    if(Object.keys(saved.cart).length>=100){toast('В корзине уже 100 вариантов');return}
    saved.cart[key] = 1
    refresh()
    event('cart')
    popup(
      'Добавлено в корзину',
      `<p>${e(find(d.cart).name)}</p><div class="form"><a class="btn" href="/cart">Перейти в корзину</a><button data-close>Продолжить выбор</button></div>`,
    )
  }
  if (d.change) {
    const old = $('.lead')
    if (d.by) saved.cart[d.change] = Math.max(1, Math.min(99, saved.cart[d.change] + Number(d.by)))
    else delete saved.cart[d.change]
    renderSaved()
    if (old && $('.lead')) $('.lead').replaceWith(old)
    refresh()
  }
})
document.addEventListener('submit', async (ev) => {
  const f = ev.target
  if (f.matches('#filters form')) {
    ev.preventDefault()
    const values = new URLSearchParams([...new FormData(f)].filter(([, v]) => v.trim()))
    location.assign(f.action + (values.size ? '?' + values : ''))
    return
  }
  if (f.id === 'city') {
    ev.preventDefault()
    region = f.elements.city.value.trim() || city
    put('city', region)
    refresh()
    $$('[name=region]').forEach((x) => (x.value = region))
    modal.close()
    return
  }
  if (!f.matches('.lead')) return
  ev.preventDefault()
  const data = new FormData(f),
    btn = f.querySelector('button'),
    err = f.querySelector('[role=alert]')
  err.textContent = ''
  if (f.dataset.sending === 'yes') return
  f.dataset.sending='yes';btn.disabled = true
  try {
    const x = Object.fromEntries(data),
      kind = f.dataset.kind
    x.kind = kind==='Расчёт подборки'?'Расчёт':kind
    const keys=kind === 'Корзина' ? Object.keys(saved.cart) : (f.dataset.pickKeys?JSON.parse(f.dataset.pickKeys):[])
    x.items = keys.map(pick).filter(Boolean).map(({id,variantId,key})=>({id,variantId,count:kind==='Корзина'?saved.cart[key]:1}))
    Object.assign(x, get('source', {}))
    // Keep idempotency only in memory. An unchanged retry can recover a lost success response.
    const signature=JSON.stringify(x), previous=pendingRequests.get(f)
    const requestId=previous?.signature===signature ? previous.id : globalThis.crypto?.randomUUID?.()
    if(requestId){pendingRequests.set(f,{signature,id:requestId});x.requestId=requestId}
    const { id } = await api('lead', x)
    pendingRequests.delete(f)
    if (window.ym) window.ym(+metrika, 'reachGoal', 'lead')
    if (kind === 'Корзина') {
      saved.cart = {}
      refresh()
      renderSaved()
    }
    f.reset()
    popup(
      'Заявка №' + id + ' принята',
      `<p>${dev ? 'Заявка сохранена локально. Откройте раздел «Заявки» в панели управления.' : 'Спасибо! Ваш запрос сохранён.'}</p><button class="btn" data-close>Готово</button>`,
    )
  } catch (error) {
    err.textContent = error.message
  } finally {
    delete f.dataset.sending;btn.disabled = false
  }
})
window.addEventListener('storage', ev=>{
  if(['mf:heart','mf:compare','mf:cart','mf:boards'].includes(ev.key)){
    Object.assign(saved,fetchSaved());boards.reload();renderSaved();refresh()
  }
})
window.addEventListener('pageshow', (ev) => {
  if(ev.persisted){Object.assign(saved,fetchSaved());boards.reload();renderSaved();refresh()}
})
const sticky = $('header')
function compact() {
  sticky.classList.toggle('compact', scrollY > 120)
}
addEventListener('scroll', compact, { passive: true })
compact()

initShell()
