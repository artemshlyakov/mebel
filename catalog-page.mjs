import { groups, rooms, sets } from './data.mjs'
import { e, map, icon, field, select, button, options } from './public/ui.mjs'
import { link, path, crumbs, heading, grid, roomImage } from './shell.mjs'
import { filterCatalog, candidates, dimensions, dimensionLabels } from './public/search.mjs'

const sortChoices = ['По названию','Сначала дешевле','Сначала дороже']
const labels = {
  width: 'Ширина до ', height: 'Высота до ', depth: 'Глубина до ', price: 'Цена до ',
  q:'Поиск: ', room:'', style:'', material:'', color:'', collection:'Коллекция: ',
  sort:'', fit:'Подбор по габаритам', set:'Подборка: ',
}

export function listing(ps, g, sub, q, title, s) {
  const v = k => q.get(k) || ''
  const {all,results,parsed,corrected,incompleteFit,allowedFacets,activeFacetKeys,facetKeys} = filterCatalog(ps,groups,q,g,sub,sets)
  const url = g ? path(g)+(sub?'/'+sub:'') : '/catalog'
  const allCandidates = all.flatMap(candidates)
  const distinct = k => [...new Set(allCandidates.map(p=>p[k]).filter(Boolean))]
  const facetValues = k => [...new Set(allCandidates.map(p=>String(p.attributes?.[k]??'')).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true}))
  const applied = Object.keys(labels).concat(activeFacetKeys).filter(k=>v(k))
  const clearOne = k => {
    const next = new URLSearchParams(q); next.delete(k); next.delete('page')
    if(dimensions.includes(k)) next.delete('fit')
    const unit = dimensions.includes(k)?' см':k==='price'?' ₽':''
    const title = k==='fit'?labels.fit:k==='set'?(labels.set+(sets[Number(v(k))] || '')):(labels[k]??((allowedFacets.find(x=>x[0]===k)?.[1]||'')+': '))+v(k)+unit
    return link(url+(next.size?'?'+next:''),title,'','close')
  }
  const cleanQ = new URLSearchParams(q)
  cleanQ.delete('page')
  for(const k of facetKeys) if(!activeFacetKeys.includes(k)) cleanQ.delete(k)
  // Sorting preserves all filters, including the three explicit dimensions.
  const hidden = [...cleanQ].filter(([k])=>k!=='sort').map(([k,val])=>'<input type="hidden" name="'+e(k)+'" value="'+e(val)+'">').join('')
  const per = 24, page=Math.max(1,Math.min(Math.ceil(results.length/per),parseInt(v('page'))||1))
  const activeRoom=rooms.indexOf(v('room'))
  const titleBlock=activeRoom>=0 && title===rooms[activeRoom]
    ? '<div class="room-title">'+roomImage(activeRoom,s)+'<h1>'+e(title)+'</h1></div>'
    : '<h1>'+e(title)+'</h1>'
  const labelsDetected = parsed.recognized.slice()
  const category=groups.find(g=>g.id===parsed.category)
  if(category)labelsDetected.unshift('Категория: '+category.name)
  const categories='<div class="chips">'+(g ? link('/catalog','Все категории')+link(path(g),g.name,!sub?'selected':'')+map(g.subs,(x,j)=>link(path(g)+'/'+(j+1),x,sub===j+1?'selected':'')) : map(groups,a=>link(path(a),a.name)))+'</div>'
  return crumbs(title,g?link('/catalog','Каталог')+' / '+(sub?link(path(g),g.name)+' / ':''):'')+titleBlock+categories+
    (v('q')&& (labelsDetected.length||corrected) ? '<section class="search-recognition" aria-label="Интерпретация запроса">'+
      (corrected?'<p>Поиск с исправленной раскладкой: <strong>'+e(corrected)+'</strong></p>':'')+
      (labelsDetected.length?'<p>Учитываем в поиске</p><div>'+map(labelsDetected,label=>'<span>'+e(label)+'</span>')+'</div>':'')+'</section>':'')+
    '<div class="row bar catalog-bar"><button class="btn" data-filters>'+icon('filter',18)+'Фильтры'+
      (applied.filter(k=>k!=='sort').length?' <b class="filter-count">'+applied.filter(k=>k!=='sort').length+'</b>':'')+
      '</button><span>Найдено моделей — '+results.length+'</span><form id="catalog-sort" action="'+e(url)+'">'+hidden+
      '<label>Сортировка<select name="sort"><option value="">По умолчанию</option>'+options(sortChoices,v('sort'))+'</select></label>'+button('Применить','type="submit"')+'</form>'+
    (applied.length?link(url,'Сбросить','more'):'')+'</div>'+
    (applied.length?'<div class="chips applied">'+map(applied,clearOne)+'</div>':'')+
    '<dialog id="filters" aria-labelledby="filters-title"><div class="row"><h3 id="filters-title">Фильтры</h3><button data-close aria-label="Закрыть">'+icon('close')+'</button></div><form class="form" action="'+e(url)+'">'+
      field('q','Поиск','search','maxlength="100" value="'+e(v('q'))+'" placeholder="Светлый шкаф для спальни"')+
      (v('set')?'<input type="hidden" name="set" value="'+e(v('set'))+'">':'')+
      select('room','Помещение',rooms,v('room'))+
      map(['material','color','style','collection'],(k,i)=>{
        const options=distinct(k)
        if(v(k)&&!options.includes(v(k)))options.push(v(k))
        return options.length?select(k,['Материал','Цвет','Стиль','Коллекция'][i],options,v(k)):''
      })+
      '<fieldset class="size-filters"><legend>Габариты</legend><label class="inline fit-toggle"><input type="checkbox" name="fit" value="1" '+(v('fit')==='1'?'checked':'')+'><span>Подобрать мебель под мои размеры</span></label>'+
      '<p id="fit-hint" class="filter-hint" '+(v('fit')==='1'?'':'hidden')+'>Введите ширину, высоту и глубину свободного места. Монтажные зазоры пока не учитываются.</p>'+
      '<div class="dims">'+map(dimensions,k=>field(k,dimensionLabels[k]+', до см','number','min="1" max="9999" step="any" inputmode="decimal" value="'+e(v(k))+'"'))+'</div>'+
      '</fieldset>'+
      (distinct('price').length||v('price')?field('price','Стоимость до, ₽','number','min="1" step="1" value="'+e(v('price'))+'"'):'')+
      (allowedFacets.length?'<fieldset class="category-filters"><legend>Характеристики категории</legend>'+
        (allowedFacets.some(([k])=>facetValues(k).length||v(k))?map(allowedFacets,([k,label])=>{
          const options=facetValues(k)
          if(v(k)&&!options.includes(v(k)))options.push(v(k))
          return options.length?select(k,label,options,v(k)):''
        }):'<p class="filter-hint">Дополнительные фильтры появятся после заполнения характеристик моделей.</p>')+
      '</fieldset>':'')+
      select('sort','Сортировка',sortChoices,v('sort'))+button('Показать модели','type="submit"')+link(url,'Сбросить всё')+'</form></dialog>'+
      (results.length?grid(results.slice((page-1)*per,page*per)):
        '<div class="empty"><h3>'+(incompleteFit?'Укажите три размера свободного места':all.length?'Совпадений нет':'В этом разделе пока нет моделей')+'</h3>'+
          (all.length?'<p>Попробуйте скорректировать запрос или фильтры. Показываем только модели с подтверждёнными параметрами.</p>'+link(url,'Сбросить фильтры','more'):g?link('/catalog','Весь каталог','more'):'')+'</div>')+
      (results.length>per?'<div class="chips">'+map(Array.from({length:Math.ceil(results.length/per)}),(_,j)=>{
        const u=new URLSearchParams(cleanQ);u.set('page',j+1);return link('?'+u,j+1,j+1===page?'selected':'')
      })+'</div>':'')+
      (!g&&!q.size?'<section>'+heading('Разделы каталога')+'<div class="directory">'+map(groups,a=>'<div>'+link(path(a),a.name)+map(a.subs,(n,i)=>link(path(a)+'/'+(i+1),n))+'</div>')+'</div></section>':'')
}
