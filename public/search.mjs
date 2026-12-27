import { e, map, picture } from './ui.mjs'

const ru = 'йцукенгшщзхъфывапролджэячсмитьбюё'
const en = 'qwertyuiop[]asdfghjkl;\'zxcvbnm,.\x60'
export const normalizeSearch = (s) => String(s ?? '').toLowerCase().replaceAll('ё', 'е')
const words = (s) => normalizeSearch(s).match(/[а-яa-z0-9]+/g) || []
const switchLayout = (s) => [...s].map((c) => en.includes(c) ? ru[en.indexOf(c)] : c).join('')
const stem = (s) => s.length > 4 && /[а-я]/.test(s)
  ? s.replace(/(?:иями|ями|ами|ого|ему|ому|ыми|ими|ая|яя|ые|ие|ий|ый|ой|ую|юю|ом|ем|ой|ов|ев|ам|ям|ах|ях|а|я|ы|и|у|ю|е|о|ь)$/, '')
  : s
const catalogNouns = [['shkafy','шкаф'],['kuhni','кухня'],['garderobnye','гардеробная'],['prihozhie','прихожая'],['krovati','кровать'],['komody','комод'],['komody','тумба'],['stellazhi','стеллаж'],['stoly','стол']]
const stop = new Set(['в', 'во', 'для', 'под', 'на', 'с', 'со', 'и', 'из', 'или', 'мне', 'нужен', 'нужна', 'нужно', 'ищу', 'хочу', 'найти', 'купить', 'покажи'])
const aliases = new Map([
  ['телек', 'телевизор'], ['телевизора', 'телевизор'], ['телевизору', 'телевизор'],
  ['tv', 'телевизор'], ['тв', 'телевизор'], ['телевизионная', 'телевизор'], ['телевизионный', 'телевизор'],
  ['гардероб', 'гардеробный'], ['компьютерный', 'компьютерный'],
])
const canonical = (w) => stem(aliases.get(w) || w)

// Restricted edit distance: only words of four or more letters get typo tolerance.
// A single transposition is accepted, but numeric/article tokens are exact.
function nearly(a, b) {
  if (a === b) return true
  if (Math.min(a.length, b.length) < 4 || !/^[а-яa-z]+$/.test(a + b) || Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (a[i] === b[i] && i < a.length) i++
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1)
      || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  }
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i)
  return b.slice(i + 1) === a.slice(i)
}
function wordMatches(w, inventory) {
  const kw = canonical(w)
  return inventory.some((value) => {
    const kv = canonical(value)
    return kw === kv || (kw.length >= 4 && kv.startsWith(kw) && kv.length - kw.length <= 4) || nearly(kw, kv)
  })
}
export function matchesText(text, query) {
  const tokens = words(query).filter((w) => !stop.has(w))
  return tokens.every((w) => wordMatches(w, words(text)))
}

export const dimensions = ['width', 'height', 'depth']
export const dimensionLabels = { width: 'Ширина', height: 'Высота', depth: 'Глубина' }
const dimPattern = '(шир(?:ина|иной|ине|ину|ины)|высот(?:а|ой|е|у|ы)|глубин(?:а|ой|е|у|ы))'
const numberPattern = '(\\d{1,6}(?:[.,]\\d{1,3})?)'
const unitPattern = '(мм|см|м)?(?![а-я])'
const modePattern = '(не более|не меньше|не менее|максимум|минимум|меньше|больше|до|от)?'
const dimKey = (label) => label.startsWith('шир') ? 'width' : label.startsWith('выс') ? 'height' : 'depth'
const toCm = (n, unit) => Number(n.replace(',', '.')) * (unit === 'мм' ? 0.1 : unit === 'м' ? 100 : 1)
const relation = (mode) => /^(до|не более|максимум)$/.test(mode) ? 'max'
  : /^(от|не менее|не меньше|минимум)$/.test(mode) ? 'min'
    : mode === 'меньше' ? 'lt' : mode === 'больше' ? 'gt' : 'exact'
const roomPatterns = [
  ['Спальня', 'спальн[а-я]*'], ['Гостиная', 'гостин[а-я]*'], ['Кухня', 'кухн[а-я]*'],
  ['Прихожая', 'прихож[а-я]*'], ['Детская', 'детск[а-я]*'], ['Ванная', 'ванн[а-я]*'],
  ['Рабочий кабинет', '(?:рабоч[а-я]*\\s+)?кабинет[а-я]*'], ['Гардеробная', 'гардеробн[а-я]*'],
  ['Балкон', '(?:балкон|лоджи)[а-я]*'],
]
const tonal = {
  light: /(?:светл|бел(?:ый|ая|ое|ые)?|молоч|слонов|крем|беж|песоч|кашемир)/,
  dark: /(?:темн|черн|графит|антрацит|уголь)/,
}
export function parseQuery(raw) {
  let text = normalizeSearch(raw).slice(0, 100)
  const constraints = [], recognized = [], result = { raw, constraints, recognized, room: '', tone: '', tokens: [] }
  // 180×220×60, optionally preceded by «до» and followed by a common unit.
  text = text.replace(new RegExp('(?:^|(?<=\\s))' + modePattern + '\\s*' + numberPattern + '\\s*[xх×]\\s*' + numberPattern + '\\s*[xх×]\\s*' + numberPattern + '\\s*' + unitPattern, 'g'), (_all, mode, a, b, c, unit) => {
    const op = relation(mode)
    for (const [i,n] of [a,b,c].entries()) constraints.push({ key: dimensions[i], op, value: toCm(n,unit) })
    recognized.push('Габариты: ' + [a,b,c].map(n=>toCm(n,unit)).join(' × ') + ' см')
    return ' '
  })
  // An explicit dimension label makes its meaning unambiguous. Avoid guessing
  // width merely because a customer entered a bare measurement.
  text = text.replace(new RegExp(dimPattern + '\\s*[:=]?\\s*' + modePattern + '\\s*' + numberPattern + '\\s*' + unitPattern, 'g'), (_all, label, mode, n, unit) => {
    const key = dimKey(label), value = toCm(n,unit), op = relation(mode)
    constraints.push({key, value, op})
    recognized.push(dimensionLabels[key] + ' ' + (mode || '') + ' ' + value + ' см')
    return ' '
  })
  // Price constraints with an explicit currency; never infer a price from a size.
  text = text.replace(new RegExp('(?:цена\\s*)?' + modePattern + '\\s*' + '(\\d{1,3}(?:[\\s\\u00a0]\\d{3})+|\\d{1,9})\\s*(?:₽|руб(?:лей|ля|\\.)?)(?![а-я])', 'g'), (_all, mode, n) => {
    const value = Number(n.replace(/\s/g,'')), op=relation(mode)
    constraints.push({ key:'price', value, op })
    recognized.push('Стоимость ' + (mode || '') + ' ' + value.toLocaleString('ru-RU') + ' ₽')
    return ' '
  })
  for (const [room, pattern] of roomPatterns) {
    const re = new RegExp('(?:^|\\s)(?:в|для|на)\\s+' + pattern + '(?=\\s|$|[,.;])', 'g')
    if (!re.test(text)) continue
    text = text.replace(re, ' ')
    result.room = room
    recognized.push('Помещение: ' + room)
  }
  const toneRe = /(?:^|\s)(светл(?:ый|ая|ое|ые|ую|ого)|темн(?:ый|ая|ое|ые|ую|ого))(?=\s|$|[,.;])/g
  text = text.replace(toneRe, (all, word) => {
    result.tone = word.startsWith('светл') ? 'light' : 'dark'
    recognized.push(result.tone === 'light' ? 'Оттенок: светлый' : 'Оттенок: тёмный')
    return ' '
  })
  result.tokens = words(text).filter(w => !stop.has(w))
  const noun = result.tokens.find(w=>catalogNouns.some(([,n])=>canonical(w)===canonical(n)))
  if(noun) result.category=catalogNouns.find(([,n])=>canonical(noun)===canonical(n))[0]
  return result
}
function parseSize(size) {
  return String(size || '').split(/\s*[×хx]\s*/).map(Number)
}
const own = (o,k) => Object.hasOwn(o,k)
const validMeasure = n => Number.isFinite(n) && n > 0
const canonicalSku = value=>normalizeSearch(value).replace(/[^а-яa-z0-9]/g,'')
const measure = (c, key) => key === 'price' ? Number(c.price) : parseSize(c.size)[dimensions.indexOf(key)]
const applies = (c, {key, value, op}) => {
  const n = measure(c,key)
  if (!validMeasure(n) || !validMeasure(value)) return false
  return ({max: n <= value, min: n >= value, exact: n === value, lt: n < value, gt:n > value})[op] || false
}
const base = p => ({...p, selectedVariantId: ''})
export function candidates(p) {
  // A published base model is an actual offer. Each variant overrides only its
  // confirmed fields; do not combine color of one variant and size of another.
  return [base(p), ...(Array.isArray(p.variants) ? p.variants : []).filter(v => v?.id).map(v => {
    const c = base(p)
    for (const k of ['color','size','material']) if (own(v,k) && v[k] !== '' && v[k] != null) c[k] = v[k]
    c.price = v.price || null
    return {...c, variant:v, selectedVariantId:v.id, attributes:{...p.attributes,...(v.attributes||{}),...(v.mirror ? {mirror:v.mirror}:{}),...(v.filling ? {filling:v.filling}:{})}}
  })]
}
const groupInfo = (p, groups) => (p.paths || []).flatMap(k => {
  const [id, j] = k.split(':')
  const g = groups.find(x => x.id === id)
  return g ? [g.name,g.subs[j] || ''] : []
})
function matchesParsed(c, parsed, groups) {
  if (c.sku && canonicalSku(parsed.raw) && canonicalSku(c.sku)===canonicalSku(parsed.raw)) return true
  if (parsed.category && groups.some(g=>g.id===parsed.category) && !(c.paths||[]).some(k=>k.startsWith(parsed.category+':'))) return false
  if (parsed.room && !(c.rooms || []).includes(parsed.room)) return false
  if (parsed.tone && !tonal[parsed.tone].test(normalizeSearch([c.color,c.variant?.body,c.variant?.facade].filter(Boolean).join(' ')))) return false
  if (!parsed.constraints.every(k => applies(c,k))) return false
  const pool = words([c.name,c.sku,c.color,c.description,c.material,c.style,c.features,c.collection,
    c.variant?.label,c.variant?.body,c.variant?.facade,c.variant?.handles,c.variant?.configuration,
    ...Object.values(c.attributes || {}), ...(c.rooms||[]), ...groupInfo(c,groups)].join(' '))
  return parsed.tokens.every(w => wordMatches(w, pool))
}
export const facetDefinitions = {
  shkafy: [['doors','Количество дверей'],['opening','Тип открывания'],['mirror','Зеркало'],['construction','Конструкция'],['filling','Наполнение']],
  kuhni: [['kitchenShape','Форма кухни'],['kitchenLength','Длина кухни, см'],['facadeMaterial','Материал фасадов'],['surface','Поверхность'],['island','Кухонный остров']],
  krovati: [['bedSize','Спальное место'],['lift','Подъёмный механизм'],['drawers','Ящики'],['headboard','Тип изголовья']],
}
const facetKeys = new Set(Object.values(facetDefinitions).flat().map(x => x[0]))
const plainKeys = ['style','material','color','collection']
const get = (q,k) => String(q.get(k) || '').trim()
export function filterCatalog(ps, groups, q, g, sub = 0, sets = []) {
  const all = ps.filter(p => !g || (p.paths || []).some(k => sub ? k === g.id + ':' + (sub - 1) : k.startsWith(g.id + ':')))
  const query = get(q,'q')
  const direct = parseQuery(query)
  const layout = /^[a-z\s[\];',.\x60]+$/i.test(query) ? parseQuery(switchLayout(normalizeSearch(query))) : null
  const allowedFacets = g ? (facetDefinitions[g.id] || (g.id === 'spalni' ? facetDefinitions.krovati : [])) : []
  const activeFacetKeys = allowedFacets.map(x=>x[0])
  const constraints = dimensions.concat('price').filter(k=>get(q,k)).map(key=>({key,op:'max',value:Number(get(q,key).replace(',','.'))}))
  const incompleteFit = get(q,'fit') === '1' && dimensions.some(k=>!validMeasure(Number(get(q,k).replace(',','.'))))
  const candidateFilter = c => !incompleteFit &&
    (!get(q,'room') || (c.rooms||[]).includes(get(q,'room'))) &&
    (!get(q,'set') || (c.sets||[]).includes(sets[Number(get(q,'set'))])) &&
    plainKeys.every(k=>!get(q,k) || c[k] === get(q,k)) &&
    activeFacetKeys.every(k=>!get(q,k) || String(c.attributes?.[k] ?? '') === get(q,k)) &&
    constraints.every(k=>applies(c,k))
  const run = parsed => {
    const sku = canonicalSku(parsed.raw)
    const exact = sku ? all.filter(p=>p.sku && canonicalSku(p.sku)===sku) : []
    return (exact.length?exact:all).flatMap(p => {
    const c = candidates(p).find(c=>candidateFilter(c) && matchesParsed(c,parsed,groups))
    return c ? [{...p,selectedVariantId:c.selectedVariantId, variantId:c.selectedVariantId, matchedPrice:c.price ?? null, matchedSize:c.size || '', matchedColor:c.color || '', matchedVariant:c.variant || null}] : []
    })
  }
  let results=run(direct), parsed=direct, corrected=''
  if (query && !results.length && layout && layout.tokens.length) {
    const other=run(layout)
    if (other.length) { results=other; parsed=layout; corrected=layout.raw }
  }
  const sort=get(q,'sort')
  if(sort) results.sort((a,b)=>sort==='По названию' ? a.name.localeCompare(b.name,'ru') : (
    !a.matchedPrice || !b.matchedPrice ? Number(Boolean(b.matchedPrice))-Number(Boolean(a.matchedPrice)) :
      (a.matchedPrice-b.matchedPrice)*(sort==='Сначала дешевле'?1:-1)
  ))
  return {all,results,parsed,corrected,incompleteFit,allowedFacets,activeFacetKeys,facetKeys}
}

function categoryMatches(group, query) {
  if (matchesText(group.name,query)) return true
  return /^[a-z\s]+$/i.test(query) && matchesText(group.name,switchLayout(normalizeSearch(query)))
}
const historyKey='mf:search-history'
function searchHistory() {
  try {
    const entries=JSON.parse(localStorage.getItem(historyKey) || '[]')
    return Array.isArray(entries) ? entries.filter(x=>typeof x==='string').slice(0,6) : []
  } catch { return [] }
}
function remember(q) {
  q=String(q||'').trim().slice(0,100)
  if(!q) return
  try { localStorage.setItem(historyKey,JSON.stringify([q,...searchHistory().filter(x=>x!==q)].slice(0,6))) } catch {}
}
export function initSearch({state}) {
  const {ps,groups}=state
  const searchForms=[...document.querySelectorAll('.search')]
  const query = new URLSearchParams(location.search).get('q') || ''
  if(location.pathname.startsWith('/catalog') && query) remember(query)
  const lookup = (s) => filterCatalog(ps,groups,new URLSearchParams({q:s})).results
  for (const [i,form] of searchForms.entries()) {
    const input=form.querySelector('input[name=q]'), panel=form.querySelector('.suggest')
    if (!input || !panel) continue
    if (query) input.value=query
    panel.id='search-suggest-'+i
    input.setAttribute('aria-controls',panel.id)
    input.setAttribute('aria-expanded','false')
    input.setAttribute('aria-autocomplete','list')
    const hide=()=>{panel.hidden=true;input.setAttribute('aria-expanded','false')}
    const show=()=>{
      const q=input.value.trim()
      if (!q) {
        const h=searchHistory()
        panel.innerHTML=h.length ? '<div class="suggest-section"><strong>Недавние запросы</strong><button type="button" class="history-clear">Очистить</button></div>'+
          map(h,x=>'<a class="suggest-item" href="/catalog?q='+encodeURIComponent(x)+'">'+e(x)+'</a>'):''
      } else {
        const cats=groups.flatMap(g=>[{name:g.name,path:g.id},...g.subs.map((name,i)=>({name,path:g.id+'/'+(i+1)}))]).filter(a=>categoryMatches(a,q))
        const results=lookup(q)
        panel.innerHTML=(cats.length ? '<div class="suggest-section">Категории</div>'+map(cats.slice(0,4),g=>'<a class="suggest-item" href="/catalog/'+e(g.path)+'">'+e(g.name)+'</a>') : '')+
          (results.length ? '<div class="suggest-section">Модели</div>'+map(results.slice(0,5),p=>{
            const variant=p.matchedVariant
            return '<a class="suggest-item" href="/product/'+encodeURIComponent(p.id)+(variant?'?variant='+encodeURIComponent(variant.id):'')+'">'+
              (variant?.image || p.images?.[0] ? picture(variant?.image || p.images[0],''):'')+'<span><b>'+e(p.name)+'</b><small>'+e([p.matchedSize && p.matchedSize+' см',p.matchedColor].filter(Boolean).join(' · '))+'</small></span></a>'
          }) : '')+
          (!cats.length && !results.length ? '<p class="suggest-empty">Совпадений нет. Попробуйте другое название или размер.</p>':'')+
          '<button class="suggest-all" type="submit">Все результаты</button>'
      }
      panel.hidden=!panel.innerHTML
      input.setAttribute('aria-expanded',String(!panel.hidden))
    }
    input.addEventListener('input',show)
    input.addEventListener('focus',show)
    form.addEventListener('submit',()=>remember(input.value))
    panel.addEventListener('click',ev=>{
      if(ev.target.closest('.history-clear')) {
        try{localStorage.removeItem(historyKey)}catch{}
        show();input.focus()
      }else if(ev.target.closest('a')) remember(input.value)
    })
    form.addEventListener('keydown',ev=>{
      if(ev.key==='Escape' && !panel.hidden) {
        ev.preventDefault();ev.stopPropagation();hide();input.focus();return
      }
      if(panel.hidden || !['ArrowDown','ArrowUp'].includes(ev.key)) return
      const targets=[...panel.querySelectorAll('a,button')];if(!targets.length)return
      ev.preventDefault()
      const current=targets.indexOf(document.activeElement)
      targets[(current+(ev.key==='ArrowDown'?1:-1)+targets.length)%targets.length].focus()
    })
    form.addEventListener('focusout',ev=>{if(!form.contains(ev.relatedTarget))hide()})
    document.addEventListener('pointerdown',ev=>{if(!form.contains(ev.target))hide()})
  }
  const sort=document.querySelector('#catalog-sort')
  if(sort) {
    sort.querySelector('select').addEventListener('change',()=>sort.submit())
    sort.classList.add('sort-live')
  }
  const fit=document.querySelector('#filters [name=fit]')
  if(fit) {
    const sync=()=>{
      for(const k of dimensions) fit.form.elements[k].required=fit.checked
      const hint=document.querySelector('#fit-hint')
      if(hint) hint.hidden=!fit.checked
    }
    fit.addEventListener('change',sync);sync()
  }
}
