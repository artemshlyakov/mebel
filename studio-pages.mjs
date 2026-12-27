import { e, map, money, lines } from './public/ui.mjs'

export const studioTypes = [
  ['Шкаф', 'shkafy', 0], ['Кухня', 'kuhni', 1], ['Гардеробная', 'garderobnye', 2],
  ['Прихожая', 'prihozhie', 3], ['Стеллаж', 'stellazhi', 10], ['Тумба', 'komody', 11], ['Другая мебель', '', 7],
]
export const studioStyles = [
  ['Современный', 5], ['Минимализм', 0], ['Неоклассика', 3],
  ['Скандинавский', 4], ['Лофт', 10], ['Другой вариант', null],
]
const stages = ['Мебель', 'Размеры', 'Стиль', 'Материалы', 'Пожелания', 'Контакты']
const img = (src, alt = '') => `<img src="${e(src)}" alt="${e(alt)}" loading="lazy">`
const safeImg = (src) => typeof src === 'string' && /^\/(?:img|media)\/[a-z\d_.-]+\.(?:png|webp|jpe?g)$/i.test(src)
const btn = (label, more = '') => `<button class="studio-button" type="button" ${more}>${e(label)}</button>`
const textInput = (name, label, attrs = '') => `<label class="studio-field">${e(label)}<input name="${e(name)}" ${attrs}></label>`
const optional = (label, name, entries) => entries.length ? `<label class="studio-field">${e(label)}<select name="${name}"><option value="">Не определился</option>${map(entries, (v) => `<option>${e(v)}</option>`)}</select></label>` : ''
const checkbox = `<label class="studio-check"><input name="consent" type="checkbox" required><span>Соглашаюсь на <a href="/privacy" target="_blank" rel="noopener">обработку персональных данных</a></span></label>`
const entry = (p) => (/^demo-/.test(p.id || '') ? 'Демонстрационная модель' : 'Выбранная модель')
const hero = (label, title, copy, src, alt, control, extra = '') => `<section class="studio-hero ${extra}"><div class="studio-hero-copy"><span class="studio-kicker">${e(label)}</span><h1>${title}</h1><p>${e(copy)}</p>${control || ''}</div><div class="studio-hero-visual"><img src="${e(src)}" alt="${e(alt)}" fetchpriority="high"></div></section>`
const contactFields = (city) => `<div class="studio-fields">${textInput('name', 'Имя *', 'autocomplete="name" required maxlength="100"')}<label class="studio-field">Предпочтительный способ связи *<select name="contactMethod" required><option value="Телефон">Телефон</option><option value="Электронная почта">Электронная почта</option><option value="Мессенджер">Мессенджер (по номеру телефона)</option></select></label>${textInput('contact','Телефон или электронная почта *','required maxlength="150" autocomplete="tel" type="tel"')}${textInput('region','Город',`maxlength="100" value="${e(city || '')}" autocomplete="address-level2"`)}</div>`
const step = (i, title, content, desc = '') => `<section class="studio-step" data-step="${i}" ${i ? 'hidden' : ''}><h2 tabindex="-1">${e(title)}</h2>${desc ? `<p class="studio-desc">${e(desc)}</p>` : ''}${content}</section>`
const tiles = (arr, name, selected) => `<div class="studio-choice-grid">${map(arr, ([label, file]) => `<label class="studio-choice ${file == null ? 'studio-choice-text' : ''}"><input type="radio" name="${name}" value="${e(label)}" ${selected === label ? 'checked' : ''} required>${file == null ? `<span class="studio-textswatch" aria-hidden="true"></span>` : img(`/img/${file}.webp`)}<span>${e(label)}</span></label>`)}</div>`
const shapes = [
 ['Шкаф','M95 44H244V210H95Z M244 44L278 27V191L244 210M95 44L129 27H278M170 44V210M160 112V132M180 112V132',false],
 ['Кухня','M95 120H250V202H95Z M250 120L277 103V185L250 202M95 120L122 103H277M147 120V202M198 120V202M95 151H250',true],
 ['Гардеробная','M95 44H244V210H95Z M244 44L278 27V191L244 210M95 44L129 27H278M170 44V210M95 80H244M175 114H239M175 145H239M175 176H239M110 101H159M134 101V118L118 132H150L134 118',false],
 ['Прихожая','M95 44H244V210H95Z M244 44L278 27V191L244 210M95 44L129 27H278M162 44V210M95 145H162M95 176H162M180 57H225V125H180ZM162 167H244',false],
 ['Стеллаж','M95 44H244V210H95Z M244 44L278 27V191L244 210M95 44L129 27H278M170 44V210M95 86H244M95 127H244M95 168H244',false],
 ['Тумба','M95 120H250V202H95Z M250 120L277 103V185L250 202M95 120L122 103H277M95 147H250M95 175H250M160 132H185M160 161H185M160 189H185',true],
 ['Другая мебель','M95 44H244V210H95Z M244 44L278 27V191L244 210M95 44L129 27H278',false],
]
const diagram = `<div class="studio-measure"><svg role="img" aria-label="Принцип измерения ширины, высоты и глубины" viewBox="0 0 360 250"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${map(shapes,([type,path,low],i)=>`<g data-measure-shape="${e(type)}" data-low="${low?'yes':'no'}" ${i?'hidden':''}><path d="${path}"/><path class="studio-dimline" d="${low?'M95 217v10m155-10v10M95 222H250M78 120H67m11 82H67M73 120V202M255 112L278 99m-25 9 5 8m16-21 6 8':'M95 222v10m149-10v10M95 227H244M78 44H67m11 166H67M73 44V210M253 36L276 24m-26 8 6 8m16-20 6 8'}"/></g>`)}</g><g fill="currentColor" font-family="Manrope, sans-serif" font-size="12" text-anchor="middle"><text x="169" y="245" data-dim-label="0">Ширина</text><text x="49" y="127" transform="rotate(-90 49 127)" data-dim-label="1">Высота</text><text x="268" y="12" data-dim-label="2">Глубина</text></g></svg><small>Схема условная, не технический чертёж</small></div>`

export function renderCustom(s, ps, q) {
  const p = ps.find(x => x.id === q.get('product'))
  const category = p?.paths?.[0]?.split(':')[0] || q.get('type') || ''
  const chosen = studioTypes.find(x => x[1] && x[1] === category)?.[0] || (p ? 'Другая мебель' : '')
  const activeVariant = p?.variants?.find(v => v.id === q.get('variant'))
  const materials = s.publishMaterials ? lines(s.materials) : []
  const colors = [...new Set(ps.filter(x => !x.demo).flatMap(x => [x.color, ...(x.variants || []).map(v => v.color)]).filter(Boolean))].sort((a,b) => a.localeCompare(b,'ru'))
  return `<div class="studio studio-custom-page" id="studio-custom" data-model="${e(p?.id || '')}" data-base-type="${e(chosen)}" data-variant="${e(activeVariant?.id || '')}">
  ${hero('Индивидуальный проект','Ваше пространство.<br>Ваши размеры.<br><em>Ваша мебель.</em>','Опишите задачу в шести простых шагах. Можно начать с идеи, даже если точных замеров ещё нет.','/img/hero.webp','Интерьер гостиной · визуализация','<a class="studio-button" href="#studio-calculator">Начать расчёт</a>')}
  <div class="studio-intro"><span class="studio-kicker">Проектирование мебели</span><p>Соберите исходные данные для обсуждения. Стоимость и условия изготовления определяются после согласования проекта, а не по произвольной формуле.</p></div>
  <section class="studio-calculator" id="studio-calculator" aria-label="Индивидуальный расчёт">
   <aside class="studio-progress"><div class="studio-kicker">Ваш проект</div>${p ? `<div class="studio-model" data-studio-model>${p.images?.[0] ? img(p.images[0], p.name) : ''}<small>${entry(p)}</small><a href="/product/${e(p.id)}${activeVariant ? '?variant='+encodeURIComponent(activeVariant.id) : ''}">${e(p.name)}${activeVariant?.label ? ' · '+e(activeVariant.label) : ''}</a></div><p data-studio-model-change hidden aria-live="polite">Выбран другой тип мебели. Исходная модель не будет добавлена в заявку.</p>` : ''}<ol>${map(stages, (label,i) => `<li><button type="button" data-stage="${i}" ${i ? 'disabled' : 'aria-current="step"'}><span>${String(i+1).padStart(2,'0')}</span>${e(label)}</button></li>`)}</ol><p>Черновик без контактов можно продолжить на этом устройстве.</p><button class="studio-plain" type="button" data-reset-draft>Начать заново</button></aside>
   <form class="studio-form" id="studio-project-form" method="post" action="/api/lead">
    <div class="studio-progress-caption" aria-live="polite">Шаг <span data-studio-current>1</span> из 6</div><progress max="6" value="1" aria-label="Готовность расчёта"></progress>
    ${step(0,'Что хотите изготовить?',tiles(studioTypes.map(([name,,file])=>[name,file]),'type',chosen),'Выберите направление. Остальные детали уточним после.')}
    ${step(1,'Размеры пространства',`${diagram}<div class="studio-fields studio-size-fields">${map(['Ширина','Высота','Глубина'], (n,i)=>textInput('d'+i,n+', см','type="number" min="1" max="9999" step="1" inputmode="numeric"'))}</div><label class="studio-check"><input type="checkbox" name="unknown"><span>Пока не знаю размеры</span></label>`,'Укажите известные габариты в сантиметрах. Можно продолжить без замеров.')}
    ${step(2,'Какой стиль вам близок?',tiles(studioStyles,'style',''),'Изображения — визуальные ориентиры, не примеры готовых заказов.')}
    ${step(3,'Материалы и цвета',`<div class="studio-fields">${optional('Материал','materials',materials)}${optional('Цвет','colors',colors)}</div><label class="studio-field">Ваши пожелания по материалам и цветам<textarea name="finishNotes" rows="4" maxlength="700" placeholder="Например: тёплый дуб, матовые фасады, лёгкая фактура"></textarea></label><p class="studio-note">${materials.length || colors.length ? 'Список формируется из подтверждённых данных каталога.' : 'Утверждённый ассортимент пока не внесён. Укажите любые пожелания, обсудим доступность при согласовании.'}</p>`)}
    ${step(4,'Фотографии и пожелания',`<label class="studio-field">Что важно учесть?<textarea name="comment" rows="6" maxlength="2100" placeholder="Назначение мебели, пожелания по наполнению, ограничения помещения"></textarea></label><label class="studio-upload"><span>Приложить фото, планировку или эскиз</span><input type="file" name="sketch" accept="image/jpeg,image/png,image/webp,application/pdf"><small>JPG, PNG, WebP или PDF · до 5 МБ · один файл</small></label><p class="studio-note">Фото и свободный текст не сохраняются в черновике устройства.</p>`)}
    ${step(5,'Как с вами связаться?',`<div data-studio-summary></div>${contactFields(s.city)}${checkbox}`,'Проверьте выбранные параметры и оставьте предпочтительный способ связи.')}
    <div class="studio-status" role="alert"></div><p class="studio-local-notice" data-lead-notice hidden></p>
    <div class="studio-form-actions"><button class="studio-plain" type="button" data-back hidden>Назад</button>${btn('Продолжить','data-next')}<button class="studio-button" type="submit" disabled hidden>Запросить стоимость</button></div>
   </form>
   <noscript><p>Для многошаговой формы требуется JavaScript. Можно использовать раздел «Контакты».</p></noscript>
  </section></div>`
}

const demos = [
 ['Спальня в тёплых оттенках',4,'Мягкое изголовье и насыщенная древесная фактура.','demo-4',68,58],
 ['Современная гостиная',5,'Подвесная ТВ-зона и открытое хранение.','demo-5',60,68],
 ['Минималистичная кухня',1,'Спокойный ритм фасадов и остров.','demo-1',56,72],
 ['Гардеробная в оттенке ореха',2,'Открытые секции хранения и тёплое освещение.','demo-2',75,42],
 ['Компактная прихожая',3,'Сиденье, зеркало и лаконичная консоль.','demo-3',68,63],
 ['Домашний кабинет',8,'Рабочее место в естественном свете.','demo-8',56,65],
]
const cleanHotspots = (spots, ps) => Array.isArray(spots) ? spots.slice(0,12).flatMap(h=> {
  const p=ps.find(x=>x.id===h?.id)
  const x = h?.x, y = h?.y
  if (!p || typeof x!=='number' || typeof y!=='number' || !Number.isFinite(x) || !Number.isFinite(y) || x<0 || x>100 || y<0 || y>100) return []
  return [{p,x:Math.min(96,Math.max(4,x)),y:Math.min(94,Math.max(6,y))}]
}) : []
export function renderInteriors(s, ps, features, dev) {
  const configured = Array.isArray(s.interiorScenes) ? s.interiorScenes.slice(0,24).filter(x=>x && typeof x.title==='string' && x.title.trim() && safeImg(x.image)).map(x=>({...x,hotspots:cleanHotspots(x.hotspots,ps.filter(p=>!p.demo)),label:'Интерьерная композиция'})) : []
  const scenes = configured.length ? configured : demos.map(([title,file,description,id,x,y])=>({title,image:`/img/${file}.webp`,description,hotspots:dev?cleanHotspots([{id,x,y}],ps):[],label:'Демонстрационная визуализация'}))
  return `<div class="studio studio-interiors" id="studio-interiors"><div class="studio-editorial-head"><span class="studio-kicker">Идеи для вашего пространства</span><h1>Интерьеры.<br><em>Вдохновение.</em></h1><p>Изучайте сочетания форм, материалов и цветов. Интерактивные точки открывают модели, если они представлены в каталоге.</p></div><div class="studio-scenes">${map(scenes,(scene,i)=>`<article class="studio-scene" data-scene="${i}" data-scene-title="${e(scene.title)}"><div class="studio-scene-photo">${img(scene.image,scene.title)}${map(scene.hotspots,({p,x,y},j)=>`<button class="studio-hotspot" type="button" style="--sx:${x}%;--sy:${y}%" data-hotspot="${j}" aria-label="Открыть ${e(p.name)}" aria-expanded="false" aria-controls="studio-detail-${i}-${j}">${j+1}</button>`)}</div><div class="studio-scene-caption"><div><small>${e(scene.label)}</small><h2>${e(scene.title)}</h2><p>${e(scene.description||'')}</p></div>${scene.hotspots.length ? `<button type="button" class="studio-plain studio-save-scene" data-save-scene data-items="${e(JSON.stringify([...new Set(scene.hotspots.map(({p})=>p.id))].map(id=>({id}))))}">Сохранить интерьер</button>`:'<a class="studio-plain" href="/custom">Обсудить похожее решение</a>'}</div><div class="studio-detail-list" aria-live="polite">${map(scene.hotspots,({p},j)=>`<div id="studio-detail-${i}-${j}" class="studio-hotspot-detail" hidden>${p.images?.[0] ? img(p.images[0],p.name):''}<div><small>${p.demo?'Демонстрационная модель':'Предмет интерьера'}</small><h3>${e(p.name)}</h3><span>${e([p.size && p.size+' см',p.material].filter(Boolean).join(' · '))}</span><p>${money(p.price)}</p><a class="studio-button" href="/product/${e(p.id)}">Посмотреть модель</a></div></div>`)}</div></article>`)}</div><div class="studio-editorial-end"><h2>Есть собственная <em>идея?</em></h2><p>Сохраните понравившиеся решения и расскажите о вашем пространстве.</p><a class="studio-button" href="/custom">Начать расчёт</a></div></div>`
}

export function renderDesigners(s, ps, features) {
  const materials = s.publishMaterials ? lines(s.materials) : []
  const resources = Array.isArray(s.designerResources) ? s.designerResources.slice(0,40).filter(x=>x && typeof x.title==='string'&& x.title.trim() && typeof x.url==='string' && (/^\/media\/[\w.-]+$/.test(x.url) || /^https:\/\/[^\s]+$/i.test(x.url))) : []
  return `<div class="studio studio-designer-page" id="studio-designers">${hero('Архитекторам и дизайнерам','Точность деталей.<br><em>Свобода идеи.</em>',s.designers||'Расскажите о вашем интерьере. Приложите эскиз с размерами или визуализацию проекта.','/img/7.webp','Материалы и архитектурный эскиз','<a class="studio-button" href="#designer-contact">Обсудить проект</a>','studio-hero-designers')}
    <div class="studio-designer-grid"><section><span class="studio-kicker">01 / Проект</span><h2>Подготовьте задачу</h2><p>Опишите назначение помещения, примерные размеры, желаемые материалы и особенности конструкции.</p></section><section><span class="studio-kicker">02 / Согласование</span><h2>Уточнение деталей</h2><p>Условия совместной работы и технические решения обсуждаются индивидуально. Утверждённые условия пока не опубликованы.</p></section></div>
    ${materials.length ? `<section class="studio-resources"><h2>Материалы</h2><ul>${map(materials,v=>`<li>${e(v)}</li>`)}</ul></section>` : ''}
    ${resources.length ? `<section class="studio-resources"><h2>Библиотека файлов</h2><ul>${map(resources,r=>`<li><div><h3>${e(r.title)}</h3><p>${e(r.description||'')}</p></div><a class="studio-plain" href="${e(r.url)}" ${r.url.startsWith('/media/')?'download':'target="_blank" rel="noopener noreferrer"'}>${r.url.startsWith('/media/')?'Скачать':'Открыть файл'}</a></li>`)}</ul></section>` : ''}
    <section class="studio-designer-form-area" id="designer-contact"><div><span class="studio-kicker">Связь по проекту</span><h2>Расскажите о проекте</h2><p>Отправьте исходные данные для обсуждения с представителем фабрики.</p></div><form class="studio-form" id="studio-designer-form" method="post" action="/api/lead"><label class="studio-field">Тип проекта<select name="projectType"><option>Жилой интерьер</option><option>Коммерческое пространство</option><option>Другое</option></select></label>${contactFields(s.city)}<label class="studio-field">Описание проекта<textarea name="comment" rows="5" maxlength="3000" placeholder="Размеры, задачи, материалы и пожелания"></textarea></label><label class="studio-upload"><span>Приложить визуализацию или эскиз</span><input name="sketch" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"><small>JPG, PNG, WebP или PDF · до 5 МБ · один файл</small></label>${checkbox}<div class="studio-status" role="alert"></div><p data-lead-notice class="studio-local-notice" hidden></p><button class="studio-button" type="submit" disabled>Отправить проект</button></form></section>
  </div>`
}
