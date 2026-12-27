import { api, state } from './common.mjs'
import { e } from './ui.mjs'
const draftKey = 'mf:studio-draft-v1'
const sources = ['utm_source','utm_campaign','utm_medium','utm_content','utm_term','yclid']
const stages = 6
// Keep the idempotency key and payload signature in memory only.
function requestToken() { let signature,token; return x=>{const next=JSON.stringify(x);if(token===undefined||next!==signature){token=crypto.randomUUID();signature=next}return token} }
function sourceData() {
  try { const s=JSON.parse(localStorage.getItem('mf:source') || '{}'); return Object.fromEntries(sources.filter(k=>typeof s[k]==='string').map(k=>[k,s[k].slice(0,200)])) }
  catch { return {} }
}
function prefRegion(city) {
  try { const v=JSON.parse(localStorage.getItem('mf:city')||'null'); return typeof v==='string' && v.trim()?v.slice(0,100):city }
  catch { return city }
}
function safeAttachment(file) {
  if (!file?.size) return Promise.resolve('')
  if (file.size>5242880 || !['image/png','image/jpeg','image/webp','application/pdf'].includes(file.type)) return Promise.reject(Error('Выберите JPG, PNG, WebP или PDF объёмом до 5 МБ'))
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onerror=()=>reject(Error('Не удалось прочитать файл'))
    reader.onload=()=>resolve(reader.result)
    reader.readAsDataURL(file)
  })
}
function selected(f,k) {return f.elements.namedItem(k)?.value || ''}
function presentNotice(form) {
  const notice=form.querySelector('[data-lead-notice]')
  if (!notice) return
  notice.hidden=state.enabled&&!state.dev
  notice.textContent=state.enabled?'Тестовый режим. Используйте только тестовые контакты и файлы.':'Приём заявок пока закрыт. Можно просмотреть форму и сохранить параметры на этом устройстве.'
  form.querySelector('button[type=submit]').disabled=!state.enabled
}
function contactMode(form) {
  const method=form.elements.contactMethod, contact=form.elements.contact, region=form.elements.region
  if(!method||!contact)return
  if(region) region.value=prefRegion(region.value)
  const update=()=>{
    const email=method.value==='Электронная почта'
    contact.type=email?'email':'tel';contact.autocomplete=email?'email':'tel';contact.placeholder=email?'name@example.ru':'+7 (___) ___-__-__';contact.setCustomValidity('')
  }
  method.addEventListener('change',update);contact.addEventListener('input',()=>contact.setCustomValidity(''));update();return update
}
function checkContact(form) {
  const field=form.elements.contact, method=selected(form,'contactMethod'),val=field.value.trim(),email=method==='Электронная почта';
  const ok=email?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val):/^[\d+() -]+$/.test(val)&&/^\d{7,15}$/.test(val.replace(/\D/g,''))
  field.setCustomValidity(ok?'':email?'Укажите действующий адрес электронной почты':'Укажите телефон с 7–15 цифрами')
  return field.reportValidity()
}
function attachmentsLabel(form) {
  form.elements.sketch?.addEventListener('change',()=>{
    const f=form.elements.sketch.files[0]
    const ok=!f || (!f.size || f.size<=5242880)&&['image/png','image/jpeg','image/webp','application/pdf'].includes(f.type)
    form.elements.sketch.setCustomValidity(ok?'':'Допустимы только JPG, PNG, WebP или PDF до 5 МБ')
    if(!ok)form.elements.sketch.reportValidity()
  })
}
function showSuccess(form,id) {
  // Server confirmation is required; no optimistic receipt.
  const box=document.createElement('section')
  box.className='studio-success';box.tabIndex=-1;box.setAttribute('role','status')
  box.innerHTML=`<span class="studio-kicker">Ваш запрос сохранён</span><h2>Заявка №${e(id)}</h2><p>${state.dev?'Заявка сохранена локально. Откройте раздел «Заявки» в панели управления.':'Спасибо! Ваш запрос сохранён для обсуждения.'}</p><a class="studio-button" href="${location.pathname}">Создать ещё один запрос</a>`
  form.replaceWith(box);box.focus({preventScroll:true});box.scrollIntoView({block:'center',behavior:'instant'})
}
function formPayload(form,kind) {
  return {
    kind,name:selected(form,'name').trim(),contact:selected(form,'contact').trim(),region:selected(form,'region').trim(),
    contactMethod:selected(form,'contactMethod'),consent:form.elements.consent.checked?'on':'',
    projectType:selected(form,'projectType'),...sourceData(),
  }
}
function setupCustom(root) {
  const form=root.querySelector('#studio-project-form');if(!form)return
  const all=[...form.querySelectorAll('[data-step]')], nav=[...root.querySelectorAll('[data-stage]')]
  const count=form.querySelector('[data-studio-current]'), progress=form.querySelector('progress'),
    back=form.querySelector('[data-back]'),next=form.querySelector('[data-next]'),submit=form.querySelector('button[type=submit]'),err=form.querySelector('[role=alert]')
  const unknown=form.elements.unknown, dims=[0,1,2].map(i=>form.elements['d'+i])
  let current=0,farthest=0,busy=false,complete=false
  const getRequestId=requestToken()
  const scope=root.dataset.model+':'+root.dataset.variant
  const dimensionLabels=['Ширина','Высота','Глубина']
  const keepModel=()=>!!root.dataset.model && selected(form,'type')===root.dataset.baseType
  function updateModel(){const el=root.querySelector('[data-studio-model]'),notice=root.querySelector('[data-studio-model-change]');if(el)el.hidden=!keepModel();if(notice)notice.hidden=keepModel()}
  const readDraft=()=>{try{const d=JSON.parse(localStorage.getItem(draftKey)||'null');return d && d.scope===scope?d:null}catch{return null}}
  const setDraft=(step)=>{try {
    // Only allowlisted enumerations, integer dimensions, and stage. Never write arbitrary text, files or contact data.
    const choices=['type','style','materials','colors'],safe={scope,step:Math.min(5,Math.max(0,step)),farthest,unknown:!!unknown.checked}
    for(const k of choices) {const x=selected(form,k); if([...form.querySelectorAll(`[name="${k}"] option, input[name="${k}"]`)].some(a=>a.value===x))safe[k]=x}
    safe.dims=dims.map(x=>/^\d{1,4}$/.test(x.value)&&+x.value>0?+x.value:null)
    localStorage.setItem(draftKey,JSON.stringify(safe))
  }catch{}}
  const removeDraft=()=>{try{localStorage.removeItem(draftKey)}catch{}}
  function restore(d) {
    if(!d)return
    for(const k of ['type','style'])for(const x of form.querySelectorAll(`input[name="${k}"]`))x.checked=d[k]===x.value
    for(const k of ['materials','colors']){const el=form.elements.namedItem(k);if(el && [...el.options].some(o=>o.value===d[k]))el.value=d[k]}
    dims.forEach((x,i)=>{const v=d.dims?.[i];x.value=Number.isInteger(v)&&v>0&&v<=9999?String(v):''})
    unknown.checked=d.unknown===true
    farthest=Number.isInteger(d.farthest)?Math.min(5,Math.max(0,d.farthest)):0
    current=Number.isInteger(d.step)?Math.min(farthest,Math.max(0,d.step)):0
    // If old options are removed, resume from their first required stage rather than silently submit.
    if(!selected(form,'type'))current=farthest=0
    else if(current>2&&!selected(form,'style'))current=farthest=2
  }
  function measurements() {
    const type=selected(form,'type')||'Шкаф'
    const low=['Кухня','Тумба'].includes(type)
    for(const x of form.querySelectorAll('[data-measure-shape]'))x.toggleAttribute('hidden',x.dataset.measureShape!==type)
    const h=form.querySelector('[data-dim-label="1"]'),d=form.querySelector('[data-dim-label="2"]')
    h.setAttribute('y',low?'161':'127');h.setAttribute('transform',`rotate(-90 49 ${low?'161':'127'})`);d.setAttribute('y',low?'89':'12')
    dims.forEach((x,i)=>{
      x.disabled=unknown.checked
      const label=form.querySelector(`[data-dim-label="${i}"]`)
      label.textContent=unknown.checked||!x.value?dimensionLabels[i]:x.value+' см'
      x.setCustomValidity('')
    })
  }
  function size() {return unknown.checked?'Не знаю размеры':dims.map(x=>x.value||'—').join(' × ')}
  function summary() {
    const list=[['Мебель',selected(form,'type')],['Ш × В × Г, см',size()],['Стиль',selected(form,'style')],['Материал',selected(form,'materials')],['Цвет',selected(form,'colors')]]
    form.querySelector('[data-studio-summary]').innerHTML=`<dl class="studio-summary">${list.filter(x=>x[1]).map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`
  }
  function go(i,{focus=true}={}) {
    current=Math.min(stages-1,Math.max(0,i));farthest=Math.max(farthest,current);err.textContent='';updateModel()
    all.forEach((el,j)=>{el.hidden=j!==current;for(const x of el.querySelectorAll('input,select,textarea'))x.disabled=j!==current})
    if(current===1)measurements();if(current===5)summary()
    count.textContent=current+1;progress.value=current+1
    nav.forEach((b,j)=>{b.disabled=j>farthest;b.toggleAttribute('data-done',j<current);if(j===current)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})
    back.hidden=current===0;next.hidden=current===5;submit.hidden=current!==5;submit.disabled=!state.enabled||busy
    setDraft(current)
    if(focus){all[current].querySelector('h2').focus({preventScroll:true});if(matchMedia('(max-width:760px)').matches)form.scrollIntoView({block:'start',behavior:'instant'})}
  }
  function validate(i) {
    if(i===1&&!unknown.checked) {
      const any=dims.some(x=>x.value.trim()!=='')
      if(!any)dims[0].setCustomValidity('Укажите хотя бы один размер или выберите «Пока не знаю размеры»')
    }
    for(const x of all[i].querySelectorAll('input,select,textarea'))if(!x.disabled&&!x.reportValidity())return false
    if(i===5&&!checkContact(form))return false
    return true
  }
  function validateAll() {
    const hasType=!!selected(form,'type'), validDims=unknown.checked||dims.some(x=>x.value)&&dims.every(x=>!x.value||/^\d{1,4}$/.test(x.value)&&Number(x.value)>=1&&Number(x.value)<=9999)
    if(!hasType){go(0);validate(0);return false}
    if(!validDims){go(1);validate(1);return false}
    if(!selected(form,'style')){go(2);validate(2);return false}
    const file=form.elements.sketch.files[0]
    if(file&&(!['image/png','image/jpeg','image/webp','application/pdf'].includes(file.type)||file.size>5242880)){go(4);validate(4);return false}
    return validate(5)
  }
  restore(readDraft());const updateContact=contactMode(form);attachmentsLabel(form);presentNotice(form);go(current,{focus:false})
  next.addEventListener('click',()=>{if(validate(current))go(current+1)})
  back.addEventListener('click',()=>go(current-1))
  for(const b of nav)b.addEventListener('click',()=>{const dest=+b.dataset.stage;if(dest<=current||validate(current))go(dest)})
  root.querySelector('[data-reset-draft]').addEventListener('click',()=>{if(busy||complete)return;removeDraft();form.reset();for(const n of form.querySelectorAll('input,select,textarea'))n.setCustomValidity('');updateContact?.();farthest=0;go(0)})
  form.addEventListener('change',()=>{if(current===1)measurements();if(current===0)updateModel();setDraft(current)})
  form.addEventListener('input',()=>{if(current===1)measurements();setDraft(current)})
  form.addEventListener('submit',async ev=>{
    ev.preventDefault();if(busy||complete)return
    if(current<5){if(validate(current))go(current+1);return}
    if(!state.enabled||!validateAll())return
    busy=true;submit.disabled=true;submit.textContent='Отправляем…';err.textContent=''
    try {
      const comment=[selected(form,'finishNotes')&&'Материалы и цвета: '+selected(form,'finishNotes'),selected(form,'comment')].filter(Boolean).join('\n\n')
      const x={...formPayload(form,'Расчёт'),type:selected(form,'type'),size:size(),style:selected(form,'style'),materials:selected(form,'materials'),colors:selected(form,'colors'),comment,
      file:await safeAttachment(form.elements.sketch.files[0]),items:keepModel()?[{id:root.dataset.model,count:1,...(root.dataset.variant?{variantId:root.dataset.variant}:{})}]:[]}
      const result=await api('lead',{...x,requestId:getRequestId(x)})
      if(!result.id)throw Error('Сервер не подтвердил сохранение заявки')
      complete=true;removeDraft();showSuccess(form,result.id)
    } catch (error) {err.textContent=error.message||'Не удалось отправить. Попробуйте ещё раз.'}
    finally {busy=false;if(!complete){submit.disabled=!state.enabled;submit.textContent='Запросить стоимость'}}
  })
}
function setupDesigners(root) {
  const form=root.querySelector('form');if(!form)return
  const submit=form.querySelector('button[type=submit]'),err=form.querySelector('[role=alert]');let busy=false
  const getRequestId=requestToken()
  contactMode(form);attachmentsLabel(form);presentNotice(form)
  form.addEventListener('submit',async ev=>{
    ev.preventDefault();if(busy||!state.enabled||!checkContact(form)||!form.reportValidity())return
    busy=true;submit.disabled=true;submit.textContent='Отправляем…';err.textContent=''
    try {
      const x={...formPayload(form,'Дизайнерам'),comment:selected(form,'comment'),file:await safeAttachment(form.elements.sketch.files[0]),items:[]}
      const result=await api('lead',{...x,requestId:getRequestId(x)})
      if(!result.id)throw Error('Сервер не подтвердил сохранение заявки');showSuccess(form,result.id)
    }catch(error){err.textContent=error.message||'Не удалось отправить. Попробуйте ещё раз.'}
    finally{busy=false;submit.disabled=!state.enabled;submit.textContent='Отправить проект'}
  })
}
function setupInteriors(root) {
  root.addEventListener('click',ev=>{
    const b=ev.target.closest('button');if(!b)return
    const scene=b.closest('[data-scene]');if(!scene)return
    if('hotspot' in b.dataset) {
      const next=b.getAttribute('aria-expanded')!=='true'
      for(const x of scene.querySelectorAll('[data-hotspot]')){
        const visible=x===b&&next;x.setAttribute('aria-expanded',String(visible));document.getElementById(x.getAttribute('aria-controls')).hidden=!visible
      }
    }
    if('saveScene' in b.dataset) {
      try {const items=JSON.parse(b.dataset.items);document.dispatchEvent(new CustomEvent('furniture:save-interior',{detail:{title:scene.dataset.sceneTitle,items},bubbles:true}))}catch{}
    }
  })
}
export function initStudio() {
  const custom=document.getElementById('studio-custom'),interiors=document.getElementById('studio-interiors'),designers=document.getElementById('studio-designers')
  if(custom)setupCustom(custom)
  if(interiors)setupInteriors(interiors)
  if(designers)setupDesigners(designers)
}
