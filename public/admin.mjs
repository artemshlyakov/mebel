import { e, map, field, button, options, picture, money, lines, icon } from './ui.mjs'
import { $, $$, state, api, read, toast } from './common.mjs'
const sheet = document.createElement('link')
sheet.rel='stylesheet';sheet.href='/img/admin-style.css';document.head.append(sheet)
const root = $('#admin'),
  { rooms, groups, sets, dev } = state
const tabs = {
  dashboard:'Обзор',
  leads: 'Заявки',
  product: 'Товары',
  project: 'Портфолио',
  factory: 'О фабрике',
  settings: 'Настройки',
  stats: 'Аналитика',
}
const stats = {
  catalog: 'Открытия каталога',
  search: 'Поиск',
  product: 'Просмотры товаров',
  heart: 'Добавления в избранное',
  compare: 'Сравнения',
  cart: 'Добавления в корзину',
  checkout: 'Корзина с товарами',
  custom: 'Форма расчёта',
  lead: 'Заявки',
}
const fields = {
  'Фирменный стиль': {
    brand: 'Название',
    city: 'Город',
    regions: 'Регионы по одному на строке',
    slogan: 'Заголовок',
    subtitle: 'Подзаголовок',
    logo: 'Логотип',
    favicon: 'Значок сайта',
    cover: 'Обложка главной страницы',
    mobileCover: 'Мобильная обложка',
    primary: 'Основной цвет',
    paper: 'Фон',
    accent: 'Акцент',
  },
  'Контакты и реквизиты': {
    phone: 'Телефон',
    email: 'Электронная почта',
    address: 'Адрес',
    social: 'Соцсети, по одной ссылке https на строке',
    legal: 'Юридические данные',
  },
  'Тексты и разделы': {
    about: 'О фабрике',
    delivery: 'Доставка и сборка',
    payment: 'Оплата',
    contacts: 'Контакты',
    help: 'Покупателям',
    designers: 'Дизайнерам',
    materials: 'Материалы по одному на строке',
    faq: 'Вопросы и ответы, по одной паре на строке через |',
  },
  'Публикация и аналитика': {
    privacy: 'Текст об обработке данных',
    acceptLeads: 'Принимать заявки в публичном режиме',
    verification: 'Код подтверждения Яндекс Вебмастера',
    metrika: 'Номер счётчика Яндекс Метрики',
  },
}
let data,
  tab = 'dashboard'
const text = (k, l, v = '', r = 4) =>
  `<label>${l}<textarea name="${k}" rows="${r}">${e(v)}</textarea></label>`
const check = (k, l, on, v = 'on') =>
  `<label class="inline"><input name="${k}" value="${e(v)}" type="checkbox" ${on ? 'checked' : ''}>${e(l)}</label>`
const value = (k, l, x, type = 'text', more = '') => field(k, l, type, `value="${e(x[k])}" ${more}`)
const save = '<div role="alert"></div>' + button('Сохранить', '', 'check')
const upload = (k, l, multiple = false) =>
  field(k, l, 'file', 'accept="image/jpeg,image/png,image/webp" ' + (multiple ? 'multiple' : ''))
const checks = (p, k, a) => `<div class="checks">${map(a, (v) => check(k, v, p[k]?.includes(v), v))}</div>`
const preview = (src, k, label='') =>
  `<div class="preview" draggable="${k==='images'}" ${k==='images'?'data-photo-row':''}>${picture(src)}<input type="hidden" name="${k}" value="${e(src)}">${k==='images'?`<label>Вид фото<input name="imageLabel" value="${e(label)}" maxlength="100" placeholder="Например, внутри"></label><button type="button" data-move="up">Раньше</button><button type="button" data-move="down">Позже</button>`:''}<button type="button" data-clear>Убрать</button></div>`
const sectionLabels={catalog:'Каталог',rooms:'Помещения',sets:'Подборки',projects:'Проекты',faq:'Частые вопросы'}
const actionLabels={browse:'Каталог',estimate:'Индивидуальный расчёт',contact:'Контакты',cart:'Корзина',request:'Запрос цены'}
const attrLabels={doors:'Количество дверей',opening:'Тип открывания',mirror:'Зеркало',construction:'Тип конструкции',filling:'Наполнение',kitchenShape:'Форма кухни',kitchenLength:'Длина кухни, см',facadeMaterial:'Материал фасадов',surface:'Поверхность',island:'Остров',bedSize:'Спальное место',lift:'Подъёмный механизм',drawers:'Ящики',headboard:'Тип изголовья'}
const variantLabels={label:'Название варианта',color:'Цвет',body:'Цвет корпуса',facade:'Цвет фасадов',handles:'Цвет или вид ручек',mirror:'Зеркало',filling:'Наполнение',size:'Размер Ш×В×Г, см',material:'Материал',configuration:'Комплектация',price:'Цена, ₽ (или пусто)'}
const variantRow=(v={})=>`<details class="variant-editor" data-variant open><summary>${e(v.label||'Новый вариант')}</summary><div class="form"><input type="hidden" data-key="id" value="${e(v.id)}">${map(Object.entries(variantLabels),([k,label])=>`<label>${label}<input data-key="${k}" value="${e(v[k])}" ${k==='label'?'required':''} ${k==='price'?'type="number" min="1"':''}></label>`)}
${v.image?preview(v.image,'variantImage'):''}${upload('variantFile','Фото этого варианта (если есть)')}<button type="button" data-remove-variant>Удалить вариант</button></div></details>`
const dashboard=()=>{
 const products=data.items.filter(x=>x.kind==='product'), leads=data.leads
 const counters=[['Новые заявки',leads.filter(x=>x.status==='Новая').length],['Необработанные обращения',leads.filter(x=>['Новая','В обработке','В работе'].includes(x.status)).length],['Товары',products.length],['Без фотографий',products.filter(x=>!x.images?.length).length],['Без описаний',products.filter(x=>!x.description?.trim()).length],['Черновики',products.filter(x=>!x.live).length]]
 const recent=[...products].sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||'')).slice(0,8)
 return `<h3>Состояние магазина</h3><div class="admin-counts">${map(counters,([name,n])=>`<div class="panel"><small>${e(name)}</small><h2>${n}</h2></div>`)}</div><h3>Недавно изменённые модели</h3>${recent.length?map(recent,p=>`<div class="entry row"><span>${e(p.name)}</span><button data-edit-product="${e(p.id)}">Изменить</button></div>`):'<p>Пока нет сохранённых моделей.</p>'}`
}
const imageInput=(kind,k,name,src)=>`<div class="form"><strong>${e(name)}</strong>${src?preview(src,kind+'_'+k):''}${upload('file'+kind+'_'+k,'Заменить изображение')}</div>`
function layoutSettings(s){
 const order=s.sectionOrder||Object.keys(sectionLabels)
 return `<details><summary>Главная страница: блоки и названия${icon('plus')}</summary><div class="form" id="section-order">${map(order,k=>`<div class="section-editor" data-section="${k}"><strong>${e(sectionLabels[k]||k)}</strong>${check('show_'+k,'Показывать раздел',!(s.sectionHidden||[]).includes(k))}${value('title_'+k,'Название раздела',{['title_'+k]:s.sectionTitles?.[k]||''})}<button type="button" data-section-move="up">Выше</button> <button type="button" data-section-move="down">Ниже</button></div>`)}</div></details>
 <details><summary>Подписи кнопок${icon('plus')}</summary><div class="form">${map(Object.entries(actionLabels),([k,l])=>value('action_'+k,l,{['action_'+k]:s.actionsText?.[k]||''}))}</div></details>
 <details><summary>Изображения категорий и комнат${icon('plus')}</summary><div class="admin-image-settings">${map(groups,g=>imageInput('category',g.id,g.name,s.categoryImages?.[g.id]))}${map(rooms,r=>imageInput('room',r,r,s.roomImages?.[r]))}</div></details>
 <details><summary>Интерьеры и материалы дизайнерам${icon('plus')}</summary><div class="form"><small>Подтверждённые изображения и материалы. Интерьеры: title, image, description, hotspots (id,x,y в процентах). Материалы: title, url, description.</small>${text('interiorScenes','Сцены интерьеров (JSON)',JSON.stringify(s.interiorScenes||[],null,2),8)}${text('designerResources','Материалы дизайнерам (JSON)',JSON.stringify(s.designerResources||[],null,2),8)}</div></details>`
}
function settings() {
  const s = data.settings
  return `<form class="form panel" id="settings">${map(
    Object.entries(fields),
    ([label, items], i) =>
      `<details ${i ? '' : 'open'}><summary>${label}${icon('plus')}</summary><div class="form">${map(
        Object.entries(items),
        ([k, l]) => {
          if (typeof s[k] === 'boolean') return check(k, l, s[k])
          if (['logo', 'favicon', 'cover','mobileCover'].includes(k))
            return (s[k] ? preview(s[k], k) : '') + upload('file' + k, l)
          if (['primary', 'paper', 'accent'].includes(k)) return value(k, l, s, 'color')
          if (i === 2 || ['legal', 'social', 'regions', 'privacy'].includes(k))
            return text(k, l, s[k], ['privacy', 'faq'].includes(k) ? 9 : 4)
          return value(k, l, s)
        },
      )}</div></details>`,
  )}${layoutSettings(s)}${save}</form>`
}
function edit(p = {}) {
  const product = tab === 'product'
  $('#content').innerHTML = `<form class="form panel" id="item">
 <div class="row"><h3>${p.id ? 'Редактирование' : 'Новая запись'}</h3><button data-tab="${tab}" type="button">Отмена</button></div>
 <input type="hidden" name="recordId" value="${p.id || ''}">
 ${value('name', 'Название *', p, 'text', 'required maxlength="160"')}
 ${text('description', 'Описание', p.description)}
 <div class="previews">${map(p.images || [], (x) => preview(x, 'images', p.imageLabels?.[x]))}</div>
 ${upload('photos', 'Фотографии · до 12 файлов JPG, PNG или WebP до 5 МБ каждый', true)}
 ${
   product
     ? `${value('sku','Артикул',p)}<small>Оставьте поле цены пустым, чтобы показывать «По запросу».</small>${value('price', 'Цена в рублях', p, 'number', 'min="1"')}
 <div class="dims">${map(['Ширина', 'Высота', 'Глубина'], (l, i) => field('d' + i, l + ', см', 'number', `min="1" max="9999" value="${e(p.size?.split('×')[i])}"`))}</div>
 ${value('style', 'Стиль', p)}${value('color', 'Цвет', p)}${value('collection', 'Коллекция', p)}`
     : ''
 }
 ${value('material', 'Материал', p, 'text', 'list="materials"')}<datalist id="materials">${options(lines(data.settings.materials))}</datalist>
 ${text('features', 'Особенности конструкции', p.features, 2)}
 ${
   product
     ? `<h3>Категории *</h3><div>${map(groups, (g) => `<details ${p.paths?.some((x) => x.startsWith(g.id + ':')) ? 'open' : ''}><summary>${g.name}${icon('plus', 18)}</summary><div class="checks">${map(g.subs, (n, i) => check('paths', n, p.paths?.includes(g.id + ':' + i), g.id + ':' + i))}</div></details>`)}</div>
 <h3>Помещения</h3>${checks(p, 'rooms', rooms)}
 <h3>Подборки</h3>${checks(p, 'sets', sets)}`
     : ''
 }
 ${product?`<details><summary>Характеристики для фильтров${icon('plus')}</summary><div class="form">${map(Object.entries(attrLabels),([k,label])=>value('attr_'+k,label,{['attr_'+k]:p.attributes?.[k]||''}))}</div></details><div class="row heading"><h3>Варианты цветов и комплектаций</h3><button type="button" data-add-variant>Добавить вариант</button></div><div id="variants">${map(p.variants||[],variantRow)}</div>`:''}
 ${check('live', 'Опубликовать на сайте', p.live)}${save}
 ${p.id && product ? `<a class="more" target="_blank" rel="noopener" href="/api/preview/${e(p.id)}">Предпросмотр сохранённой версии</a>` : ''}
 ${p.id ? `<button data-remove="${p.id}" type="button">Удалить запись</button>` : ''}</form>`
}
function list() {
  const items = data.items.filter((x) => x.kind === tab)
  return `<div class="row heading"><h3>${tabs[tab]} · ${items.length}</h3>${button('Добавить', 'data-edit=""', 'plus')}</div>
 ${dev && tab === 'product' ? '<p>Демонстрационные модели видны только на локальной витрине. Здесь хранятся ваши товары.</p>' : ''}
 ${tab === 'factory' ? '<p>Загрузите снимки производства, оборудования, сотрудников, материалов, контроля качества или готовых работ.</p>' : ''}
 ${tab==='product'?`<details><summary>Массовое редактирование и Excel</summary><div class="form panel"><label>Цена выбранных товаров (рубли)<input id="bulk-price" type="number" min="1" placeholder="Пусто — по запросу"></label><button data-bulk>Применить к отмеченным</button><a class="more" href="/api/export">Скачать каталог Excel (.xlsx)</a><label>Импорт .xlsx · заголовки как в экспорте<input id="import-file" type="file" accept=".xlsx"></label><small>Проверка покажет ошибки. Импорт создаёт или обновляет черновики по id/артикулу; повторная публикация только вручную. Для новой модели укажите уникальный sku; имеющийся id или артикул обновляет черновик. Поля paths, rooms, sets, images и variants формата JSON.</small><button data-import-preview>Проверить файл</button><div id="import-result" role="status"></div><button data-import-commit hidden>Импортировать проверенные записи</button></div></details>`:''}
 ${map(items, (x) => `<div class="row entry">${tab==='product'?`<label class="inline"><input type="checkbox" data-bulk-item value="${e(x.id)}" aria-label="Выбрать ${e(x.name)}"></label>`:''}${x.images[0] ? picture(x.images[0]) : ''}<strong>${e(x.name)}</strong><small>${x.live ? 'Опубликовано' : 'Черновик'}</small>${tab==='product'?`<a href="/api/preview/${e(x.id)}" target="_blank" rel="noopener">Предпросмотр</a><button data-duplicate="${e(x.id)}">Дублировать</button>`:''}<button data-edit="${x.id}">Изменить</button></div>`)}`
}
function leads() {
  return `<div class="row heading"><h3>Заявки · ${data.leads.length}</h3><button data-tab="leads">Обновить</button></div>${!data.leads.length ? '<p>Новые обращения появятся здесь.</p>' : ''}${map(
    data.leads,
    ({
      id,
      status,
      created,
      doc: x,
      mime,
    }) => `<details><summary><strong>№ ${id} · ${e(x.kind)} · ${e(x.name)}</strong>${e(status)} ${icon('plus')}</summary>
 <div class="form panel"><small>${new Date(created.replace(' ', 'T') + 'Z').toLocaleString('ru-RU')} · Согласие получено</small>
 <strong>${e(x.contact)} · ${e(x.region)}</strong>
 <p>${e([x.type, x.style, x.size,x.contactMethod,x.materials,x.colors,x.projectType].filter(Boolean).join(' · '))}</p><p>${e(x.comment)}</p>
 ${map(x.items, (p) => `<div>${e(p.name)} × ${p.count} · ${money(p.price)}<br>${e([p.size, p.color, p.material,p.variant?.label,p.variant?.body,p.variant?.facade,p.variant?.configuration].filter(Boolean).join(' · '))}</div>`)}
 ${mime ? `<a class="more" href="/api/file/${id}">Скачать эскиз</a>` : ''}
 <small>${e([x.utm_source, x.utm_campaign, x.utm_medium, x.utm_term, x.utm_content, x.yclid].filter(Boolean).join(' · '))}</small>
 <label>Статус<select data-status="${id}">${options([...new Set(['Новая','В обработке','Ожидается информация','Расчёт подготовлен','Согласование','Завершена','Отменена',status])], status)}</select></label>
 <button data-erase="${id}">Удалить заявку</button></div></details>`,
  )}`
}
function render() {
  root.innerHTML = `<div class="row heading"><h2>Управление магазином</h2><a href="/">На сайт</a><button data-out>Выйти</button></div>
 <small>${dev ? 'Локальный режим · Используйте тестовые контакты' : 'Публичный режим'}</small>
 <div class="tabs">${map(Object.entries(tabs), ([k, l]) => `<button class="${k === tab ? 'active' : ''}" data-tab="${k}">${l}</button>`)}</div>
 <div id="content">${tab === 'dashboard' ? dashboard() : tab === 'leads' ? leads() : tab === 'settings' ? settings() : tab === 'stats' ? '<h3>События за 30 дней</h3>' + map(Object.entries(stats), ([k, l]) => `<div class="row spec">${l}<strong>${data.stats.find((x) => x.name === k)?.n || 0}</strong></div>`) : list()}</div>`
}
async function load() {
  try {
    data = await api('manage')
    render()
  } catch {
    root.innerHTML = `<form id="login" class="form panel"><a href="/">На сайт</a><h2>Вход в управление</h2>${field('password', 'Пароль', 'password', 'required autocomplete="current-password"')}${dev ? '<small>Пароль для локального входа находится в storage/local-password.txt</small>' : ''}<div role="alert"></div>${button('Войти')}</form>`
  }
}
const encodeFile=async file=>{
 if(!file?.size||file.size>5242880||!file.name.toLowerCase().endsWith('.xlsx'))throw Error('Выберите XLSX до 5 МБ')
 const bytes=new Uint8Array(await file.arrayBuffer());let binary=''
 for(let i=0;i<bytes.length;i+=16000)binary+=String.fromCharCode(...bytes.subarray(i,i+16000))
 return btoa(binary)
}
let importContent=''
const sendPhoto = async (file) => (await api('upload', { file: await read(file) })).src
root.onsubmit = async (ev) => {
  ev.preventDefault()
  const f = ev.target,
    fd = new FormData(f),
    x = Object.fromEntries(fd),
    btn = f.querySelector('.btn')
  btn.disabled = true
  try {
    if (f.id === 'settings') {
      for (const k of Object.keys(data.settings)) {
        if (typeof data.settings[k] === 'boolean') x[k] = fd.has(k)
        if (['cover', 'logo', 'favicon','mobileCover'].includes(k)) {
          const file = fd.get('file' + k)
          x[k] = file?.size ? await sendPhoto(file) : x[k] || ''
        }
      }
      x.sectionOrder=[...f.querySelectorAll('[data-section]')].map(el=>el.dataset.section)
      x.sectionHidden=x.sectionOrder.filter(k=>!fd.has('show_'+k))
      x.sectionTitles=Object.fromEntries(x.sectionOrder.map(k=>[k,x['title_'+k]||'']))
      x.actionsText=Object.fromEntries(Object.keys(actionLabels).map(k=>[k,x['action_'+k]||'']))
      for(const [kind,keys,output] of [['category',groups.map(g=>g.id),'categoryImages'],['room',rooms,'roomImages']]){
        x[output]={}
        for(const k of keys){const file=fd.get('file'+kind+'_'+k);x[output][k]=file?.size?await sendPhoto(file):x[kind+'_'+k]||''}
      }
      for(const k of ['interiorScenes','designerResources']) try {x[k]=JSON.parse(x[k]||'[]')}catch{throw Error('Проверьте JSON в настройках интерьеров и материалов')}
    } else if (f.id === 'item') {
      x.id = x.recordId
      x.kind = tab
      x.live = fd.has('live')
      const dims = [x.d0, x.d1, x.d2]
      if (dims.some(Boolean) && !dims.every(Boolean))
        throw Error('Заполните все три размера или оставьте их пустыми')
      x.size = dims.every(Boolean) ? dims.join('×') : ''
      for (const k of ['paths', 'rooms', 'sets', 'images']) x[k] = fd.getAll(k)
      if (tab === 'product' && !x.paths.length) throw Error('Отметьте хотя бы одну подкатегорию')
      if (x.collection && !x.sets.includes('Коллекции')) x.sets.push('Коллекции')
      if(x.images.length+fd.getAll('photos').filter(f=>f.size).length>12) throw Error('Не более 12 фотографий')
      x.imageLabels=Object.fromEntries([...f.querySelectorAll('[data-photo-row]')].map(el=>[el.querySelector('[name=images]').value,el.querySelector('[name=imageLabel]').value]))
      for (const file of fd.getAll('photos')) if (file.size) x.images.push(await sendPhoto(file))
      x.attributes=Object.fromEntries(Object.keys(attrLabels).map(k=>[k,x['attr_'+k]||'']))
      x.variants=[]
      for(const el of f.querySelectorAll('[data-variant]')){
        const v=Object.fromEntries([...el.querySelectorAll('[data-key]')].map(inp=>[inp.dataset.key,inp.value]))
        const local=el.querySelector('[name=variantFile]')?.files?.[0]
        v.image=local?await sendPhoto(local):el.querySelector('[name=variantImage]')?.value||''
        x.variants.push(v)
      }
    }
    await api(f.id, x)
    await load()
    window.scrollTo(0, 0)
    if (f.id !== 'login') toast('Сохранено')
  } catch (error) {
    f.querySelector('[role=alert]').textContent = error.message
  } finally {
    btn.disabled = false
  }
}
root.onclick = async (ev) => {
  const b = ev.target.closest('button')
  if (!b) return
  const d = b.dataset
  try {
    if ('out' in d) {
      await api('logout', {})
      location.reload()
    }
    if ('clear' in d) b.closest('.preview').remove()
    if(d.move||d.sectionMove){const el=b.closest(d.move?'[data-photo-row]':'[data-section]'),up=(d.move||d.sectionMove)==='up';if(up&&el.previousElementSibling)el.parentNode.insertBefore(el,el.previousElementSibling);if(!up&&el.nextElementSibling)el.parentNode.insertBefore(el.nextElementSibling,el)}
    if('addVariant' in d) $('#variants').insertAdjacentHTML('beforeend',variantRow())
    if('removeVariant' in d)b.closest('[data-variant]').remove()
    if(d.editProduct){tab='product';render();edit(data.items.find(x=>x.id===d.editProduct))}
    if(d.duplicate){const {id}=await api('duplicate',{id:d.duplicate});await load();edit(data.items.find(x=>x.id===id));toast('Создан черновик')}
    if('bulk' in d){
      const ids=$$('[data-bulk-item]:checked').map(x=>x.value)
      if(!ids.length)throw Error('Отметьте товары в списке')
      const price=$('#bulk-price').value
      if(confirm('Изменить цену у '+ids.length+' товаров?')){await api('bulk-price',{ids,price});await load();toast('Цены обновлены')}
    }
    if('importPreview' in d){
      importContent=await encodeFile($('#import-file').files?.[0])
      const r=await api('import',{file:importContent})
      $('#import-result').textContent=r.errors.length?r.errors.map(x=>'Строка '+x.row+': '+x.message).join('\n'):'Готово к импорту: '+r.count
      $('[data-import-commit]').hidden=!!r.errors.length||!r.count
    }
    if('importCommit' in d&&confirm('Импортировать проверенные товары как черновики?')){
      const r=await api('import',{file:importContent,commit:true})
      if(!r.committed)throw Error('Импорт не выполнен. Проверьте файл заново.')
      importContent='';await load();toast('Импортировано '+r.count)
    }
    if (d.tab) {
      tab = d.tab
      await load()
    }
    if ('edit' in d) edit(data.items.find((x) => x.id === d.edit))
    if ((d.remove || d.erase) && confirm('Удалить запись без возможности восстановления?')) {
      await api(d.remove ? 'remove' : 'erase', { id: d.remove || d.erase })
      await load()
    }
  } catch (error) {
    toast(error.message)
  }
}
root.onchange = async (ev) => {
  if(ev.target.id==='import-file'){
    importContent='';$('[data-import-commit]').hidden=true;$('#import-result').textContent=''
  }
  const id = ev.target.dataset.status
  if (id)
    try {
      await api('status', { id, status: ev.target.value })
      await load()
      toast('Статус изменён')
    } catch (error) {
      toast(error.message)
    }
}
let dragging=null
root.addEventListener('dragstart',ev=>{dragging=ev.target.closest('[data-photo-row]');if(dragging){ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain','photo')}})
root.addEventListener('dragover',ev=>{const target=ev.target.closest('[data-photo-row]');if(dragging&&target&&target!==dragging){ev.preventDefault();ev.dataTransfer.dropEffect='move'}})
root.addEventListener('drop',ev=>{const target=ev.target.closest('[data-photo-row]');if(!dragging||!target||target===dragging)return;ev.preventDefault();const below=ev.clientY>target.getBoundingClientRect().top+target.offsetHeight/2;target.parentNode.insertBefore(dragging,below?target.nextSibling:target);dragging=null})
root.addEventListener('dragend',()=>{dragging=null})
load()
