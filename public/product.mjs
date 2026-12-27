import { e, icon, map, variantFor, productCardContent, productViewContent, productPhotos, matchConfig } from './ui.mjs'

const findWithin = (root, attr, value) => [...root.querySelectorAll('['+attr+']')].find(x=>x.getAttribute(attr)===value)
export function initProducts({state,refresh=()=>{},toast=()=>{}}) {
  const product = (id) => state.ps.find(p=>p.id===id)
  const quick=document.createElement('dialog')
  quick.id='quick-product'
  quick.setAttribute('aria-label','Быстрый просмотр товара')
  quick.className='product-drawer'
  const lightbox=document.createElement('dialog')
  lightbox.id='product-lightbox'
  lightbox.setAttribute('aria-label','Просмотр фотографий')
  document.body.append(quick,lightbox)
  let quickTrigger,lightTrigger,lightPhotos=[],lightIndex=0,lightName=''
  const returnFocus=(el,selector)=> {
    if(el?.isConnected)el.focus({preventScroll:true})
    else if(selector)document.querySelector(selector)?.focus({preventScroll:true})
  }
  quick.addEventListener('close',()=>returnFocus(quickTrigger,'.product-card [data-quick-view],h1'))
  lightbox.addEventListener('close',()=>returnFocus(lightTrigger,'[data-product-zoom]'))
  const quickCloseMarkup = `<div class="drawer-header"><span>Быстрый просмотр</span><button type="button" class="drawer-close" data-close aria-label="Закрыть">${icon('close')}</button></div>`
  function openQuick(p,id,trigger) {
    quickTrigger=trigger
    const selected=variantFor(p,id)?.id || ''
    quick.innerHTML=quickCloseMarkup+`<div data-product-panel="${e(p.id)}" data-selected-variant="${e(selected)}" data-quick="true">${productViewContent(p,selected,'',true)}</div>`
    quick.showModal()
    quick.scrollTop=0
    quick.querySelector('.drawer-close').focus({preventScroll:true})
    refresh()
  }
  function changeVariant(root,p,id,focusTarget) {
    if(id && !variantFor(p,id))return
    const prev=root.dataset.selectedVariant || ''
    if(prev===id)return
    root.dataset.selectedVariant=id
    if(root.hasAttribute('data-product-card')) {
      root.innerHTML=productCardContent(p,id)
    } else {
      const isQuick=root.hasAttribute('data-quick')
      root.innerHTML=productViewContent(p,id,root.dataset.delivery||'',isQuick)
      if(!isQuick && location.pathname.startsWith('/product/')) {
        const url=new URL(location.href)
        id ? url.searchParams.set('variant',id) : url.searchParams.delete('variant')
        history.replaceState(history.state,'',url)
      }
    }
    refresh()
    // Focus follows the control that was used; no jump to the beginning of the panel.
    if(focusTarget) {
      const [attr,val]=focusTarget
      findWithin(root,attr,val)?.focus({preventScroll:true})
    }
  }
  function galleryPhoto(root,p,index) {
    const photos=productPhotos(p,root.dataset.selectedVariant),item=photos[index]
    const gallery=root.querySelector('[data-product-gallery]')
    if(!item||!gallery)return
    gallery.dataset.photoIndex=String(index)
    const image=gallery.querySelector('.product-main-photo')
    if(image) {
      image.src=item.src
      image.alt=p.name+' · '+item.label
    }
    gallery.querySelector('[data-photo-caption]').textContent=item.label
    for(const b of gallery.querySelectorAll('[data-product-photo]')) b.setAttribute('aria-pressed',String(+b.dataset.productPhoto===index))
  }
  function renderLightbox() {
    const item=lightPhotos[lightIndex]
    lightbox.innerHTML=`<div class="lightbox-header"><div><strong>${e(lightName)}</strong><small>${lightIndex+1} из ${lightPhotos.length}</small></div><button type="button" data-close aria-label="Закрыть галерею">${icon('close')}</button></div>
    <div class="lightbox-photo"><img src="${e(item.src)}" alt="${e(lightName+' · '+item.label)}"></div>
    <p class="lightbox-caption">${e(item.label)}</p>
    ${lightPhotos.length>1?`<div class="lightbox-controls"><button type="button" data-lightbox-step="-1" ${lightIndex===0?'disabled':''}>Предыдущее фото</button><button type="button" data-lightbox-step="1" ${lightIndex===lightPhotos.length-1?'disabled':''}>Следующее фото</button></div><div class="thumbs">${map(lightPhotos,(a,i)=>`<button type="button" data-lightbox-photo="${i}" aria-label="${e(a.label)}" aria-pressed="${i===lightIndex}"><img src="${e(a.src)}" alt=""></button>`)}</div>`:''}`
  }
  function openLightbox(root,p,trigger) {
    lightPhotos=productPhotos(p,root.dataset.selectedVariant)
    if(!lightPhotos.length)return
    lightTrigger=trigger
    lightIndex=Number(root.querySelector('[data-product-gallery]')?.dataset.photoIndex)||0
    lightName=p.name
    renderLightbox()
    lightbox.showModal()
    lightbox.querySelector('[data-close]').focus({preventScroll:true})
  }
  function lightStep(index) {
    if(index<0||index>=lightPhotos.length||index===lightIndex)return
    lightIndex=index
    renderLightbox()
    findWithin(lightbox,'data-lightbox-photo',String(index))?.focus({preventScroll:true})
  }
  function showTab(tab) {
    const section=tab.closest('.product-tables')
    if(!section)return
    for(const button of section.querySelectorAll('[role=tab]')) {
      const on=button===tab
      button.setAttribute('aria-selected',String(on))
      button.tabIndex=on?0:-1
      const panel=document.getElementById(button.getAttribute('aria-controls'))
      if(panel)panel.hidden=!on
    }
  }
  document.addEventListener('click',ev=>{
    const button=ev.target.closest('button')
    if(!button)return
    const d=button.dataset
    if('quickView' in d) {
      const p=product(d.quickView)
      if(p)openQuick(p,d.variant||'',button)
      return
    }
    if('lightboxStep' in d){lightStep(lightIndex+Number(d.lightboxStep));return}
    if('lightboxPhoto' in d){lightStep(Number(d.lightboxPhoto));return}
    if('productTab' in d){showTab(button);return}
    const root=button.closest('[data-product-panel],[data-product-card]')
    if(!root)return
    const p=product(root.dataset.productPanel || root.dataset.productCard)
    if(!p)return
    if('productVariant' in d)changeVariant(root,p,d.productVariant,['data-product-variant',d.productVariant])
    if('productPhoto' in d)galleryPhoto(root,p,Number(d.productPhoto))
    if('productZoom' in d)openLightbox(root,p,button)
  })
  document.addEventListener('change',ev=>{
    const select=ev.target.closest('select[data-product-config],select[data-product-field]')
    const root=select?.closest('[data-product-panel]')
    if(!root)return
    const p=product(root.dataset.productPanel)
    if(!p)return
    const key=select.dataset.productField
    if(key)changeVariant(root,p,matchConfig(p,root.dataset.selectedVariant||'',key,select.value),['data-product-field',key])
    else changeVariant(root,p,select.value,['data-product-config',''])
  })
  document.addEventListener('keydown',ev=>{
    if(lightbox.open&&['ArrowLeft','ArrowRight','Home','End'].includes(ev.key)) {
      ev.preventDefault()
      lightStep(ev.key==='Home'?0:ev.key==='End'?lightPhotos.length-1:lightIndex+(ev.key==='ArrowRight'?1:-1))
      return
    }
    const tab=ev.target.closest('[data-product-tab]')
    if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key))return
    ev.preventDefault()
    const tabs=[...tab.closest('[role=tablist]').querySelectorAll('[role=tab]')]
    const i=tabs.indexOf(tab)
    const next=tabs[ev.key==='Home'?0:ev.key==='End'?tabs.length-1:(i+(ev.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length]
    showTab(next);next.focus()
  })
}
