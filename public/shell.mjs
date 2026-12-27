const $ = (selector,root=document)=>root.querySelector(selector)
const $$ = (selector,root=document)=>[...root.querySelectorAll(selector)]
const load = (key,fallback)=>{try{return JSON.parse(sessionStorage.getItem('mf:shell:'+key))??fallback}catch{return fallback}}
const save = (key,value)=>{try{sessionStorage.setItem('mf:shell:'+key,JSON.stringify(value))}catch{}}
export function initShell(){
  const drawer=$('#menu.catalog-drawer')
  if(drawer){
    const categories=$('.catalog-categories',drawer), entries=$$('[data-catalog-category]',drawer)
    const pane=$('.catalog-content',drawer)
    const mobile=matchMedia('(max-width:760px)')
    const key='category', scrollKey='category-scroll'
    let active=entries.find(x=>x.dataset.catalogCategory===load(key,''))||entries[0]
    let categoryScroll=load(scrollKey,0)
    const select=(a)=>{
      if(!a)return
      active=a
      entries.forEach(x=>{
        if(x===a)x.setAttribute('aria-current','true')
        else x.removeAttribute('aria-current')
        const section=$('#mega-'+x.dataset.catalogCategory,pane)
        if(section)section.hidden=x!==a
      })
      save(key,a.dataset.catalogCategory)
    }
    const remember=()=>{categoryScroll=mobile.matches?drawer.scrollTop:categories.scrollTop;save(scrollKey,categoryScroll)}
    const enter=(a)=>{
      select(a)
      if(!mobile.matches)return
      remember()
      drawer.classList.add('catalog-level-2')
      drawer.scrollTop=0
      $('.catalog-back',drawer)?.focus({preventScroll:true})
    }
    const back=()=>{
      drawer.classList.remove('catalog-level-2')
      requestAnimationFrame(()=>{
        drawer.scrollTop=categoryScroll
        active?.focus({preventScroll:true})
      })
    }
    entries.forEach(a=>{
      a.addEventListener('pointerenter',()=>{
        if(!mobile.matches&&matchMedia('(hover:hover)').matches)select(a)
      })
      a.addEventListener('focus',()=>{if(!mobile.matches)select(a)})
      a.addEventListener('click',ev=>{
        ev.preventDefault()
        enter(a)
      })
    })
    $('.catalog-back',drawer)?.addEventListener('click',back)
    categories.addEventListener('scroll',()=>{if(!mobile.matches)remember()},{passive:true})
    drawer.addEventListener('scroll',()=>{if(mobile.matches&&!drawer.classList.contains('catalog-level-2')&&!$('#catalog-panel',drawer).hidden)remember()},{passive:true})
    $$('.catalog-subcategories a',drawer).forEach(a=>a.addEventListener('click',()=>{
      save('return',{pathname:location.pathname,search:location.search,category:active?.dataset.catalogCategory,level2:mobile.matches})
    }))
    drawer.addEventListener('close',()=>drawer.classList.remove('catalog-level-2'))
    drawer.addEventListener('click',ev=>{
      if(ev.target.closest('#catalog-tab,#site-tab'))drawer.classList.remove('catalog-level-2')
    })
    mobile.addEventListener?.('change',()=>drawer.classList.remove('catalog-level-2'))
    select(active)
    const opened=new MutationObserver(()=>{
      if(!drawer.open)return
      requestAnimationFrame(()=>{
        if(!drawer.open || $('#catalog-panel',drawer).hidden)return
        if(mobile.matches&&!drawer.classList.contains('catalog-level-2'))drawer.scrollTop=categoryScroll
        if(!mobile.matches)categories.scrollTop=categoryScroll
      })
    })
    opened.observe(drawer,{attributes:true,attributeFilter:['open']})
    // Reopen only when returning with browser Back, not when entering a new page.
    const returning=load('return',null)
    if(returning && returning.pathname===location.pathname && returning.search===location.search &&
       performance.getEntriesByType('navigation')[0]?.type==='back_forward'){
      save('return',null)
      const trigger=$('[data-menu]:not([data-menu="site"])')||$('[data-search]')
      if(trigger){
        trigger.click()
        const previous=entries.find(x=>x.dataset.catalogCategory===returning.category)
        if(previous){select(previous);if(mobile.matches&&returning.level2){drawer.classList.add('catalog-level-2');drawer.scrollTop=0}}
      }
    }
  }

  const hero=$('.hero'), bar=$('.mobile-bottom.home-bottom')
  const motion=matchMedia('(prefers-reduced-motion:no-preference) and (hover:hover) and (pointer:fine) and (min-width:701px)')
  let x=0,y=0,frame=0
  function redraw(){
    frame=0
    bar?.classList.toggle('visible',window.scrollY>64)
    if(!hero)return
    if(!motion.matches){
      hero.style.removeProperty('--hero-x');hero.style.removeProperty('--hero-y')
      hero.style.removeProperty('--hero-scale');hero.style.removeProperty('--hero-light')
      return
    }
    const travel=Math.max(0,Math.min(1,window.scrollY/Math.max(1,hero.offsetHeight)))
    hero.style.setProperty('--hero-x',x.toFixed(2)+'px')
    hero.style.setProperty('--hero-y',y.toFixed(2)+'px')
    hero.style.setProperty('--hero-scale',(1.025-.009*travel).toFixed(4))
    hero.style.setProperty('--hero-light',(0.29+Math.min(1,Math.abs(x)/5)*.09).toFixed(3))
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(redraw)}
  if(hero){
    hero.addEventListener('pointermove',ev=>{
      if(!motion.matches||ev.pointerType==='touch')return
      const r=hero.getBoundingClientRect()
      x=Math.max(-5,Math.min(5,(ev.clientX-r.left-r.width/2)/r.width*10))
      y=Math.max(-4,Math.min(4,(ev.clientY-r.top-r.height/2)/r.height*8))
      schedule()
    },{passive:true})
    hero.addEventListener('pointerleave',()=>{x=0;y=0;schedule()},{passive:true})
    motion.addEventListener?.('change',()=>{x=0;y=0;schedule()})
  }
  if(hero||bar){addEventListener('scroll',schedule,{passive:true});schedule()}
}
