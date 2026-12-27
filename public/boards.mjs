import { e, map, card, button } from './ui.mjs'
import {normalizeBoards, readShared, shareFragment, keyFor} from './selections.mjs'
export function createBoards({get,put,pick,saved,popup,modal,toast,refresh,quote,route}) {
  let boards=normalizeBoards(get('boards',[]),pick)
  let shared=route==='favorites'?readShared(location.hash,pick):null
  let chosen=shared!==null?'@shared':(get('activeBoard','')||'')
  const sync=()=>put('boards',boards)
  const current=()=>boards.find(b=>b.id===chosen)
  const list=()=>chosen==='@shared'&&shared!==null?shared:(current()?.items||saved.heart)
  const uuid=()=>globalThis.crypto?.randomUUID?.()||('b-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8))
  const create=(title,rows=[])=>{
    if(boards.length>=40) {toast('Можно хранить до 40 подборок на устройстве');return null}
    const b={id:uuid(),title:title.trim().slice(0,70),items:[...new Set(rows)].slice(0,100),notes:{}}
    if(!b.title)return null
    boards.push(b);sync();return b
  }
  function change(id){chosen=id;put('activeBoard',id==='@shared'?'':id);render();refresh()}
  const buttons=(rows,isShared,board)=>`<div class="board-actions">
    ${rows.length?`<button data-board-act="compare">Добавить к сравнению</button><button data-board-act="quote">Запросить расчёт</button>${!isShared?'<button data-board-act="share">Поделиться моделями</button>':''}`:''}
    ${isShared?'<button data-board-act="copy">Сохранить у себя</button>':''}
    ${board?'<button data-board-act="rename">Переименовать</button><button data-board-act="remove">Удалить подборку</button>':''}</div>`
  function render(){
    const box=document.querySelector('#saved')
    if(route!=='favorites'||!box)return
    if(chosen!=='@shared'&&!current()) chosen=''
    const isShared=chosen==='@shared'&&shared!==null, board=current(), rows=list()
    box.innerHTML=`<section class="boards" aria-label="Подборки мебели">
    <div class="board-top"><div><p class="board-kicker">Личная библиотека</p><h2>Мои подборки</h2></div><button data-board-act="new">Новая подборка</button></div>
    <p class="muted">Сохраняйте варианты мебели по комнатам и оставляйте заметки для себя.</p>
    <nav class="boards-nav" aria-label="Выбрать подборку"><button data-board-id="" ${!chosen?'aria-current="true"':''}>Всё избранное · ${saved.heart.length}</button>
    ${map(boards,b=>`<button data-board-id="${e(b.id)}" ${chosen===b.id?'aria-current="true"':''}>${e(b.title)} · ${b.items.length}</button>`)}
    ${shared!==null?`<button data-board-id="@shared" ${isShared?'aria-current="true"':''}>По ссылке · ${shared.length}</button>`:''}</nav>
    <div class="board-head"><h3>${e(isShared?'Модели по ссылке':board?.title||'Все сохранённые модели')}</h3>${buttons(rows,isShared,board)}</div>
    ${rows.length?`<div class="grid board-grid">${map(rows,key=>{
      const r=pick(key);if(!r)return ''
      return `<div class="board-entry">${card(r.p,r.variantId)}<div class="entry-actions"><button data-board-act="add" data-key="${e(key)}">В подборку</button>${board?`<button data-board-act="drop" data-key="${e(key)}">Убрать из этой подборки</button>`:''}</div>${board?`<label class="entry-note">Личная заметка<textarea maxlength="500" rows="2" data-note="${e(key)}" placeholder="Например, проверить размеры ниши">${e(board.notes[key]||'')}</textarea></label>`:''}</div>`
    })}</div>`:`<div class="empty"><h3>${isShared?'Нет доступных моделей':board?'В этой подборке пока нет моделей':'Здесь появится мебель, которую вы сохранили'}</h3><p>${isShared?'Возможно, товары сняли с публикации.':board?'Откройте «Всё избранное» и нажмите «В подборку» у нужной модели.':'Нажмите на сердце в карточке. Выбранный вариант сохранится вместе с моделью.'}</p><a class="btn" href="/catalog">Смотреть каталог</a></div>`}
    </section>`
  }
  function nameDialog(action,title,value=''){
    popup(title,`<form class="form" data-board-form="${action}"><label>Название<input name="title" maxlength="70" required autofocus value="${e(value)}" placeholder="Например, Моя квартира"></label>${button('Сохранить')}</form>`)
  }
  document.addEventListener('click',async ev=>{
    const b=ev.target.closest('button');if(!b)return
    if(b.hasAttribute('data-board-id')) {change(b.dataset.boardId);return}
    const a=b.dataset.boardAct;if(!a)return
    const board=current(),rows=list(),key=b.dataset.key
    if(a==='new')nameDialog('new','Новая подборка')
    if(a==='rename'&&board)nameDialog('rename','Переименовать подборку',board.title)
    if(a==='copy')nameDialog('copy','Сохранить подборку','Моя подборка')
    if(a==='add'&&pick(key)){
      popup('Добавить в подборку',`<form class="form" data-board-form="add" data-key="${e(key)}">${boards.length?`<label>Подборка<select name="existing"><option value="">Создать новую</option>${map(boards,b=>`<option value="${e(b.id)}">${e(b.title)}</option>`)}</select></label>`:''}<label>Название новой подборки<input name="title" maxlength="70" placeholder="Например, Спальня" required></label>${button('Добавить')}</form>`)
    }
    if(a==='drop'&&board){board.items=board.items.filter(x=>x!==key);delete board.notes[key];sync();render();refresh()}
    if(a==='remove'&&board)popup('Удалить подборку?',`<p>«${e(board.title)}» и её личные заметки будут удалены с этого устройства. Модели останутся в общем избранном.</p><div class="form"><button class="btn" data-board-act="delete">Удалить подборку</button><button data-close>Отмена</button></div>`)
    if(a==='delete'&&board){boards=boards.filter(b=>b!==board);sync();modal.close();change('');toast('Подборка удалена')}
    if(a==='compare'&&rows.length){saved.compare=[...new Set([...saved.compare,...rows])].slice(0,100);refresh();location.assign('/compare')}
    if(a==='quote'&&rows.length)quote(rows)
    if(a==='share'&&rows.length){
      const u=new URL('/favorites',location.origin);u.hash=shareFragment(rows,pick)
      const local=['localhost','127.0.0.1','[::1]'].includes(u.hostname)
      popup('Поделиться моделями',`<p>В ссылке только выбранные модели и варианты. Личные заметки и название подборки не передаются.</p>${local?'<p class="muted">Это локальный просмотр. Такая ссылка откроется на другом устройстве после публикации магазина на общем домене.</p>':''}<label class="form">Ссылка<input data-share-url readonly value="${e(u.href)}"></label><button class="btn" data-board-act="clipboard">Скопировать ссылку</button>`)
    }
    if(a==='clipboard'){const input=modal.querySelector('[data-share-url]');if(!input)return;try{await navigator.clipboard.writeText(input.value);toast('Ссылка скопирована')}catch{input.focus();input.select();toast('Выделенная ссылка готова к копированию')}}
  })
  document.addEventListener('change',ev=>{
    const el=ev.target
    if(el.matches('[data-board-form="add"] [name="existing"]')) {const i=el.form.elements.title;i.required=!el.value;i.closest('label').hidden=!!el.value}
  })
  document.addEventListener('input',ev=>{const el=ev.target;const b=current();if(el.matches('[data-note]')&&b&&b.items.includes(el.dataset.note)){b.notes[el.dataset.note]=el.value.slice(0,500);sync()}})
  document.addEventListener('submit',ev=>{
    const f=ev.target;if(!f.matches('[data-board-form]'))return;ev.preventDefault()
    const d=new FormData(f), a=f.dataset.boardForm, title=String(d.get('title')||'').trim(), board=current();let next
    if(a==='new'||a==='copy') next=create(title,a==='copy'?list():[])
    if(a==='rename'&&board&&title){board.title=title.slice(0,70);next=board}
    if(a==='add'&&pick(f.dataset.key)){
      next=boards.find(b=>b.id===d.get('existing'))||create(title)
      if(next&&!next.items.includes(f.dataset.key)) {
        if(next.items.length>=100){toast('В подборке уже 100 вариантов');return}
        next.items.push(f.dataset.key)
      }
    }
    if(!next)return
    saved.heart=[...new Set([...saved.heart,...next.items])].slice(0,100)
    sync();modal.close();change(next.id);toast('Подборка сохранена')
  })
  window.addEventListener('hashchange',()=>{if(route==='favorites'){shared=readShared(location.hash,pick);change(shared===null?'':'@shared')}})
  document.addEventListener('furniture:save-interior',ev=>{
    const {title,items}=ev.detail||{};if(!Array.isArray(items)||!title)return
    const rows=[...new Set(items.map(x=>typeof x?.id==='string'?keyFor(x.id,x.variantId):'').filter(pick))]
    if(!rows.length)return
    const b=create(String(title),rows);if(!b)return
    saved.heart=[...new Set([...saved.heart,...rows])].slice(0,100);sync();put('activeBoard',b.id);refresh();toast('Интерьер сохранён в подборках')
  })
  return {render,reload:()=>{boards=normalizeBoards(get('boards',[]),pick)},list}
}

