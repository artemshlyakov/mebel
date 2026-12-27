const paths = {
  heart:
    'M20.7 5.8a5.6 5.6 0 0 0-8 .1L12 6.7l-.8-.8a5.6 5.6 0 0 0-8 .1C-.4 10.1 3.8 15 12 21c8.3-6.1 12.5-11.2 8.7-15.2Z',
  cart: 'M4.6 7h14.8L21 21H3L4.6 7ZM8.5 9V6a3.5 3.5 0 0 1 7 0v3',
  compare: 'M4 20V10m5 10V4m6 16V8m5 12V13',
  menu: 'M2 5h20M2 12h20M2 19h14',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm7 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z',
  expand: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2.2 5.3L22 22',
  pin: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0Zm-4.5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  close: 'm5 5 14 14M5 19 19 5',
  plus: 'M4 12h16M12 4v16',
  check: 'm4 12 5 5L20 6',
  phone:
    'M5 3h4l1.5 5L8 10.5a15 15 0 0 0 5.5 5.5l2.5-2.5 5 1.5v4a2 2 0 0 1-2 2C11 21 3 13 3 5a2 2 0 0 1 2-2Z',
  rule: 'M2 16 16 2l6 6L8 22Zm3-3 3 3m0-6 2 2m1-5 3 3m0-6 2 2',
  filter:
    'M2 7h5m5 0h10M2 17h10m5 0h5M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
}
export const icon = (name, size = 22) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
export const e = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const lines = (x) =>
  x
    ?.split('\n')
    .map((s) => s.trim())
    .filter(Boolean) || []
export const map = (a, f) => a.map(f).join('')
export const money = (x) => (x ? Number(x).toLocaleString('ru-RU') + ' ₽' : 'По запросу')
export const picture = (src, alt = '', cls = '') =>
  `<img class="${cls}" src="${e(src)}" alt="${e(alt)}" loading="lazy">`
// A variant is an explicit, purchasable configuration, not a generated combination.
export const variants = (p) => Array.isArray(p?.variants) ? p.variants.filter((v) => v && typeof v.id === 'string') : []
export const variantFor = (p, id) => variants(p).find((v) => v.id === id)
export const variantLabel = (v) => [v?.label, v?.color, v?.body, v?.facade, v?.size, v?.configuration].filter(Boolean).join(' · ') || 'Основная модель'
export const variantHref = (p, id = '') => '/product/' + encodeURIComponent(p.id) + (variantFor(p,id) ? '?variant=' + encodeURIComponent(id) : '')
export const customHref = (p, id = '') => '/custom?product=' + encodeURIComponent(p.id) + (variantFor(p,id) ? '&variant=' + encodeURIComponent(id) : '')
export const dimensions = (size) => size ? String(size).split(/\s*[xх×]\s*/i).join(' × ') + (String(size).includes('см') ? '' : ' см') : ''
export const selectedProduct = (p, variantId = '') => {
  const v = variantFor(p,variantId)
  const value = (k) => v && Object.hasOwn(v,k) && v[k] !== '' && v[k] != null ? v[k] : p[k]
  return {...p, ...Object.fromEntries(['size','material','color','body','facade','handles','mirror','filling','configuration'].map((k)=>[k,value(k)])),
    variantId: v?.id || '', price: v ? (v.price || null) : p.price, selectedVariant: v}
}
const variantAttr = (id) => `data-variant="${e(id || '')}"`
export const toggle = (type, p, id = p.variantId || '') =>
  `<button type="button" class="toggle" data-${type}="${e(p.id)}" ${variantAttr(id)} aria-label="${type === 'heart' ? 'В избранное' : 'Сравнить'}" title="${type === 'heart' ? 'Избранное' : 'Сравнение'}" aria-pressed="false">${icon(type,21)}</button>`
const photo = (src, alt, cls = '') => src ? (cls==='product-main-photo' ? `<img class="${cls}" src="${e(src)}" alt="${e(alt)}" fetchpriority="high">` : picture(src, alt, cls)) : `<div class="photo-placeholder" role="img" aria-label="Фото не добавлено">Фото не добавлено</div>`
export function productPhotos(p, variantId = '') {
  const v = variantFor(p, variantId)
  const imgs = (Array.isArray(p.images) ? p.images : []).filter(Boolean)
  const lab = (src, i) => p.imageLabels?.[src] || (Array.isArray(p.imageLabels) && p.imageLabels[i]) || `Фото ${i+1}`
  const current = v?.image
  return [...(current ? [{src:current,label:'Выбранный вариант',base:false}] : []),
    ...imgs.filter((src)=>src!==current).map((src,i)=>({src,label:(v ? 'Основная модель · ' : '') + lab(src,imgs.indexOf(src)),base:!!v}))]
}
const tint = (name) => {
  // Decorative color cues only. Exact finishes are represented by their supplied photographs.
  const key = String(name||'').toLowerCase().replaceAll('ё','е')
  if (/светл.*дуб|светл.*дерев/.test(key)) return '#d9c3a0'
  if (/дуб/.test(key)) return '#b8946b'
  if (/орех/.test(key)) return '#775641'
  if (/кашм|кашемир|песоч|беж/.test(key)) return '#bfb0a0'
  if (/графит|антрацит/.test(key)) return '#4c4a49'
  if (/черн/.test(key)) return '#282725'
  if (/бел|молоч/.test(key)) return '#f2eee5'
  if (/сер/.test(key)) return '#99938b'
  return ''
}
export const swatch = (v,id = '',label) => {
  const text = label || v?.color || v?.facade || v?.label || variantLabel(v)
  const sw = tint(v?.color || v?.facade)
  return `<button type="button" class="finish-chip${sw ? ' sample' : ''}" ${sw ? `style="--finish:${sw}"` : ''} data-product-variant="${e(v?.id || '')}" title="${e(text)}${sw?' · условный оттенок':''}" aria-label="${e(text)}" aria-pressed="${(v?.id || '')===id}">${sw ? '<span aria-hidden="true"></span>' : '<span>'+e(text)+'</span>'}</button>`
}
export const productCardContent = (p,id='') => {
  const x = selectedProduct(p,id), v=x.selectedVariant, photos=productPhotos(p,x.variantId), choices=variants(p)
  const primary=photos[0], secondary=v ? null : photos.slice(1).find(a=>/открыт|внутрен/i.test(a.label)) || photos[1]
  return `<a class="card-image-link" data-product-link href="${e(variantHref(p,x.variantId))}">
  <div class="visual">${photo(primary?.src,p.name,'card-primary')}${secondary ? photo(secondary.src,p.name,'card-secondary') : ''}
  ${p.demo ? '<small>Демо</small>' : ''}</div></a>
  <div class="tools">${toggle('heart',p,x.variantId)}<button type="button" class="toggle quick-view" data-quick-view="${e(p.id)}" ${variantAttr(x.variantId)} aria-label="Быстрый просмотр" title="Быстрый просмотр">${icon('eye',21)}</button>${toggle('compare',p,x.variantId)}</div>
  <div class="card-description"><a class="card-title" data-product-link href="${e(variantHref(p,x.variantId))}"><h3>${e(p.name)}</h3></a>
  <span class="muted">${e(dimensions(x.size))}</span>
  ${choices.length ? `<div class="card-finishes" aria-label="Варианты оформления">${[swatch({color:p.color},x.variantId,'Основная модель'),...choices.slice(0,4).map((a)=>swatch(a,x.variantId))].join('')}${choices.length>4?`<button type="button" class="finish-extra" data-quick-view="${e(p.id)}" ${variantAttr(x.variantId)} aria-label="Все варианты оформления">+${choices.length-4}</button>`:''}</div>` : x.color ? `<span class="card-color">${tint(x.color)?`<i style="--finish:${tint(x.color)}" aria-hidden="true"></i>`:''}${e(x.color)}</span>` : ''}
  ${v ? `<span class="card-variant-note" aria-live="polite">${e(v.color || v.facade || v.label || variantLabel(v))}${v.image ? '' : ' · фото варианта нет'}</span>` : ''}</div>
  <div class="row card-price"><strong>${money(x.price)}</strong><button type="button" class="mini" data-cart="${e(p.id)}" ${variantAttr(x.variantId)} aria-label="В корзину">${icon('cart',19)}</button></div>`
}
export const card = (p, id = '') => {
  const current=variantFor(p, typeof id === 'string' ? id : '')?.id || (typeof p.variantId === 'string' ? p.variantId : '')
  return `<article class="card product-card" data-product-card="${e(p.id)}" data-selected-variant="${e(current)}">${productCardContent(p,current)}</article>`
}
export const field = (k, label, type = 'text', more = '') =>
  `<label>${label}<input type="${type}" name="${k}" ${more}></label>`
export const options = (items, selected) =>
  map(items, (x) => `<option ${x === selected ? 'selected' : ''}>${e(x)}</option>`)
export const select = (k, label, items, sel) =>
  `<label>${label}<select name="${k}"><option value="">Не выбрано</option>${options(items, sel)}</select></label>`
export const button = (label, more = '', symbol = '') =>
  `<button class="btn" ${more}>${label}${symbol ? icon(symbol, 20) : ''}</button>`
export const normalize = (s) =>
  s
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^а-яa-z0-9]+/g, ' ')
    .trim()
export const matches = (text, q) =>
  normalize(q)
    .split(' ')
    .every((w) => normalize(text).includes(w.replace(/(ые|ая|ой|ий|ы|и|а|у|я)$/, '')))
const configFields = {
  color:'Цвет', size:'Размеры (Ш × В × Г), см', material:'Материал',
  body:'Цвет корпуса',facade:'Цвет фасадов',handles:'Фурнитура',
  mirror:'Зеркало',filling:'Внутреннее наполнение',configuration:'Комплектация',
}
const textValue = (x) => typeof x === 'boolean' ? (x?'Да':'Нет') : String(x ?? '').trim()
export const candidateValue = (p,id,key) => textValue(selectedProduct(p,id)[key])
export const configCandidates = (p) => ['',...variants(p).map(v=>v.id)]
// A request for one facet resolves to a real variant while preserving other attributes when possible.
export function matchConfig(p, current, key, value) {
  const available=configCandidates(p).filter(id=>candidateValue(p,id,key)===value)
  const score=id=>Object.keys(configFields).filter(k=>k!==key && candidateValue(p,id,k)===candidateValue(p,current,k)).length
  return available.sort((a,b)=>score(b)-score(a))[0] ?? current
}
export function productOptions(p,id='') {
  const choices=variants(p), x=selectedProduct(p,id)
  if(!choices.length) return ''
  return `<fieldset class="product-options"><legend>Варианты оформления</legend>
  <div class="full-finishes" aria-label="Готовые варианты">${swatch({color:p.color},x.variantId,'Основная модель')}${map(choices,v=>swatch(v,x.variantId))}</div>
  <label class="config-choice">Готовый вариант<select data-product-config><option value="" ${!x.variantId?'selected':''}>Основная модель</option>${map(choices,v=>`<option value="${e(v.id)}" ${v.id===x.variantId?'selected':''}>${e(variantLabel(v))}</option>`)}</select></label>
  <div class="configuration-grid">${map(Object.entries(configFields),([key,label])=>{
    const vals=[...new Set(configCandidates(p).map(a=>candidateValue(p,a,key)).filter(Boolean))]
    if(vals.length<2 && !vals.some(a=>a!==candidateValue(p,x.variantId,key))) return ''
    const selected=candidateValue(p,x.variantId,key)
    return `<label class="config-choice">${label}<select data-product-field="${key}">${!selected?'<option value="" disabled selected>Не указано</option>':''}${map(vals,val=>`<option value="${e(val)}"${val===selected?' selected':''}>${e(val)}</option>`)}</select></label>`
  })}</div>
  <small>Показываются только зарегистрированные варианты. Оттенки образцов условны.</small>
  </fieldset>`
}
export const productGallery = (p,id='') => {
  const photos=productPhotos(p,id), v=variantFor(p,id), primary=photos[0]
  return `<div class="product-gallery" data-product-gallery data-photo-index="0">
  ${primary ? `<button type="button" class="zoom" data-product-zoom aria-label="Увеличить фото">${photo(primary.src,p.name,'product-main-photo')}${icon('expand',22)}</button>` : photo('',p.name)}
  ${primary ? `<p class="photo-caption" data-photo-caption aria-live="polite">${e(v&&!v.image ? 'Фото выбранного варианта пока не добавлено; показана основная модель' : primary.label)}</p>` : ''}
  ${photos.length>1 ? `<div class="thumbs" aria-label="Фотографии мебели">${map(photos,(a,i)=>`<button type="button" data-product-photo="${i}" aria-label="${e(a.label)}" aria-pressed="${i===0}">${photo(a.src,a.label)}</button>`)}</div>` : ''}
  </div>`
}
const specRows = (a) => map(a.filter(([,v])=>v!==undefined && v!==null && v!==''),([k,v])=>`<div class="row spec"><span>${e(k)}</span><strong>${e(textValue(v))}</strong></div>`)
const attributeNames={doors:'Количество дверей',opening:'Тип открывания',mirror:'Зеркало',construction:'Конструкция',filling:'Наполнение',kitchenShape:'Форма кухни',kitchenLength:'Длина кухни, см',facadeMaterial:'Материал фасадов',surface:'Поверхность',island:'Кухонный остров',bedSize:'Спальное место',lift:'Подъёмный механизм',drawers:'Ящики',headboard:'Тип изголовья'}
const attrRows = (attrs) => Object.entries(attrs||{}).map(([k,v])=>[attributeNames[k]||k,Array.isArray(v)?v.join(', '):v])
export function productSpecTabs(p,id='',delivery='') {
  const x=selectedProduct(p,id), tabs=[
    ['description','Описание',p.description?`<p>${e(p.description)}</p>`:''],
    ['specs','Характеристики',specRows([['Артикул',p.sku],['Стиль',p.style],['Коллекция',p.collection],['Особенности',p.features],...attrRows(p.attributes)])],
    ['size','Размеры',specRows([['Ширина × высота × глубина',dimensions(x.size)]])],
    ['material','Материалы',specRows([['Материал',x.material],['Цвет',x.color],['Цвет корпуса',x.body],['Цвет фасадов',x.facade],['Фурнитура',x.handles]])],
    ['configuration','Комплектация',specRows([['Комплектация',x.configuration],['Зеркало',x.mirror],['Внутреннее наполнение',x.filling]])],
    ['delivery','Доставка и сборка',delivery?`<p>${e(delivery)}</p>`:''],
  ].filter((a)=>a[2])
  if(!tabs.length)return ''
  return `<section class="product-tables" aria-label="Подробная информация">
   <div class="detail-tabs" role="tablist" aria-label="Информация о модели">${map(tabs,([key,label],i)=>`<button type="button" role="tab" id="detail-tab-${key}" aria-controls="detail-pane-${key}" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-product-tab="${key}">${label}</button>`)}</div>
   ${map(tabs,([key,label,html],i)=>`<div class="detail-pane" role="tabpanel" tabindex="0" aria-labelledby="detail-tab-${key}" id="detail-pane-${key}"${i===0?'':' hidden'}>${html}</div>`)}
  </section>`
}
export function productBuy(p,id='',quick=false) {
  return `<div class="buy"><button type="button" class="btn" data-cart="${e(p.id)}" ${variantAttr(id)}>В корзину${icon('cart',20)}</button>${toggle('heart',p,id)}${toggle('compare',p,id)}</div>
  <a class="product-custom-link more" href="${e(customHref(p,id))}">Рассчитать по своим размерам</a>
  ${quick ? `<a class="product-details-link" href="${e(variantHref(p,id))}">Полная информация</a>` : `<div class="mobile-product-cta"><strong>${money(selectedProduct(p,id).price)}</strong>${selectedProduct(p,id).price?`<button type="button" class="btn" data-cart="${e(p.id)}" ${variantAttr(id)}>В корзину${icon('cart',18)}</button>`:`<a class="btn" href="${e(customHref(p,id))}">Запросить стоимость</a>`}</div>`}`
}
export function productViewContent(p,id='',delivery='',quick=false) {
  const x=selectedProduct(p,id)
  const titleTag=quick?'h2':'h1'
  return `<div class="product product-view">
  ${productGallery(p,x.variantId)}
  <div class="product-information">
  ${p.demo?'<span class="product-demo">Демонстрационная модель</span>':''}
  <${titleTag}>${e(p.name)}</${titleTag}>
  ${p.sku?`<div class="product-sku">Артикул ${e(p.sku)}</div>`:''}
  <p class="product-price">${money(x.price)}</p>
  ${p.description?`<p class="product-description">${e(p.description)}</p>`:''}
  ${specRows([['Габариты, Ш × В × Г',dimensions(x.size)],['Материал',x.material],['Цвет',x.color]])}
  ${productOptions(p,x.variantId)}
  ${productBuy(p,x.variantId,quick)}
  </div></div>
  ${quick?'':productSpecTabs(p,x.variantId,delivery)}`
}
