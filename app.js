import {BRAND,groups,categoryMap,groupById,childrenOf,ancestors,colors,products,heroSlides,stories,pages,customTypes} from './data.js';

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const escapeHTML=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
const slug=(s)=>encodeURIComponent(s);
const image=(f)=>'./assets/'+escapeHTML(f);
const photo=(n)=>image(String(n)+'.webp');
const fmt=(n)=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(n);
const byId=id=>products.find(p=>p.id===id);
const getStore=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('fab-v3-'+key))??fallback}catch{return fallback}};
const saveStore=(key,data)=>{try{localStorage.setItem('fab-v3-'+key,JSON.stringify(data))}catch{}};
let favorites=getStore('favorites',[]).filter(id=>byId(id));
let cart=getStore('cart',[]).filter(i=>byId(i.id)&&Number.isFinite(i.qty)&&i.qty>0);
let recent=getStore('recent',[]).filter(id=>byId(id));
let city=getStore('city',BRAND.city);
let project=getStore('project',null);
let menuOpen=false, menuId='custom', menuMobileSelected=false, navState={}, heroIndex=0, heroTimer, toastTimer;
let filterState, currentRoute, detailState=null, galleryIndex=0, selectedTab='description', searchIndex=-1;
const ICONS={
 menu:'<path d="M3 5.5h18M3 12h14M3 18.5h10"/>', close:'<path d="m5 5 14 14M19 5 5 19"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 heart:'<path d="M12 21S2 14.3 2 7.7a5.2 5.2 0 0 1 10-1.6A5.2 5.2 0 0 1 22 7.7C22 14.3 12 21 12 21Z"/>',
 bag:'<path d="M5 8h14l2 13H3L5 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>',
 person:'<circle cx="12" cy="7" r="4"/><path d="M3 21v-2a9 9 0 0 1 18 0v2Z"/>',
 plane:'<path d="m2 10 20-7-5 18-6-5-4 3-1-6-4-3Z"/><path d="m6 13 12-7-7 10"/>',
 down:'<path d="m6 9 6 6 6-6"/>', right:'<path d="m9 5 7 7-7 7"/>', left:'<path d="m15 5-7 7 7 7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', check:'<path d="m4 12 5 5L20 6"/>',
 pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
 share:'<circle cx="5" cy="12" r="3"/><circle cx="19" cy="4.5" r="3"/><circle cx="19" cy="19.5" r="3"/><path d="m8 10.5 8-4M8 13.5l8 4"/>',
 sliders:'<path d="M4 5h16M4 12h16M4 19h16"/><circle cx="9" cy="5" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/><circle cx="8" cy="19" r="2" fill="white"/>',
 wardrobe:'<rect x="3.5" y="2.5" width="17" height="19" rx="1.5"/><path d="M12 2.5v19M9.5 10v4m5-4v4"/>',
 display:'<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M4 13h16M12 2v11M4 17h16m-10-2h4M7 5l3 3m4-3 3 3"/>',
 corner:'<path d="m3 7 9-4 9 4v13l-9 2-9-2zM12 3v19M3 7l9 4 9-4M7 10v8m10-8v8"/>',
 buffet:'<rect x="3" y="2" width="18" height="19" rx="1"/><path d="M3 10h18M12 2v8M3 15h18M12 15v6M7 5l3 3m4-3 3 3M10 12.5h4"/>',
 hinged:'<rect x="3" y="2.5" width="18" height="18" rx="1"/><path d="M12 2.5v18M9.5 10v3m5-3v3M5 20.5V23m14-2.5V23"/>',
 kitchen:'<rect x="2.5" y="3" width="8" height="6" rx=".7"/><rect x="13.5" y="3" width="8" height="6" rx=".7"/><path d="M2.5 13h19v8H2.5zM10 13v8m5-8v8M2.5 11h19M6 5.7h2M16 5.7h2m-13 9.5h2.5m5 0h2.5m3 0H19"/>',
 table:'<path d="M2 5h20v3H2zM5 8l-1 14m15-14 1 14M5 12h14"/>',
 bed:'<path d="M2.5 20V8h19v12M2.5 16h19M5 8V4h14v4M5 11h5v4H5zm9 0h5v4h-5zM2.5 20v2m19-2v2"/>',
 dresser:'<rect x="3" y="3" width="18" height="17" rx="2"/><path d="M3 8.7h18M3 14.4h18M10 6h4m-4 5.7h4m-4 5.7h4M5 20v2m14-2v2"/>',
 bath:'<rect x="3" y="13" width="18" height="8" rx="1"/><path d="M3 17h18M9 15h6m-6 4h6M5 9c0-4 3-7 7-7s7 3 7 7H5Z"/>',
 entry:'<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 10h18M12 3v7M8 10v11m8-11v11M3 17h18M6 13v2m6-2v2m6-2v2"/>',
 wall:'<rect x="2" y="3" width="20" height="18" rx="1"/><path d="M8 3v18m8-18v18M2 10h6m8 0h6M8 16h8M2 17h6m8 0h6"/>',
 closet:'<rect x="2" y="3" width="20" height="18" rx=".6"/><path d="M9 3v18m7-18v18M2 8h7m-7 5h7m7-4h6m-6 6h6M10 7h5m-4 1 2 1 2-1"/>',
 shelf:'<rect x="3" y="2.5" width="18" height="19" rx="1"/><path d="M3 8.5h18M3 14.5h18M12 2.5v19M6 5v3m8 3v3m3 3v4"/>',
 kids:'<path d="M3 19V9l9-6 9 6v10H3zM6 19v-5h5v5m4-8h3v3h-3zM12 3v-1"/>',
 tag:'<path d="M2 3h8l12 12-7 7L3 10z"/><circle cx="7" cy="7" r="1.2"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 truck:'<path d="M2 6h12v11H2zM14 9h4l4 4v4h-8"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
 ruler:'<path d="M2.5 16.5 16.5 2.5l5 5-14 14-5-5zM5 14l3 3m0-6 2 2m1-5 3 3m0-6 2 2"/>',
 shield:'<path d="M12 2 3 5v6c0 5.5 3.5 9 9 11 5.5-2 9-5.5 9-11V5z"/><path d="m8 12 3 3 5-6"/>',
 trash:'<path d="M4 6h16M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
 home:'<path d="m2 10 10-8 10 8v11h-7v-8H9v8H2Z"/>',
 star:'<path d="m12 2.5 3 6 6.5 1-4.8 4.7 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.8-4.7 6.5-1z"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-9v.15"/>',
 document:'<path d="M5 2h10l4 4v16H5zM14 2v5h5M8 11h8m-8 4h8m-8 4h6"/>',
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 external:'<path d="M13 3h8v8m0-8L11 13"/><path d="M17 13v8H3V7h8"/>'
};
function icon(key,extra=''){return '<svg '+extra+' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[key]||ICONS.wardrobe)+'</svg>'}
const categoryHref=id=>'?category='+slug(id);
const productHref=id=>'?product='+slug(id);
const pageHref=id=>'?page='+slug(id);
const customHref=id=>'?custom='+slug(id||'custom');
const routeLink=(href,content,cl='',attrs='')=>'<a href="'+escapeHTML(href)+'" data-route class="'+cl+'" '+attrs+'>'+content+'</a>';
const catLink=(id,content,cl='',attrs='')=>routeLink(categoryHref(id),content,cl,attrs);
const productLink=(id,content,cl='',attrs='')=>routeLink(productHref(id),content,cl,attrs);
const pageLink=(id,content,cl='',attrs='')=>routeLink(pageHref(id),content,cl,attrs);
const customLink=(id,content,cl='',attrs='')=>routeLink(customHref(id),content,cl,attrs);
const categoryLink=(id,content,cl='',attrs='')=>id.startsWith('custom')?customLink(id,content,cl,attrs):catLink(id,content,cl,attrs);
const action=(name,label,content,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-action="'+name+'" aria-label="'+escapeHTML(label)+'" '+attrs+'>'+content+'</button>';
const idAttr=(v)=>'data-id="'+escapeHTML(v)+'"';
const catalogTitle=id=>id==='all'?'Каталог мебели':id==='hit'?'Хиты продаж':id==='new'?'Новинки':categoryMap.get(id)?.title||categoryMap.get(id)?.name||'Каталог мебели';
const cartCount=()=>cart.reduce((n,x)=>n+x.qty,0);
function header(){
 const quick=[['sliding','Шкафы-купе'],['hinged','Распашные шкафы'],['closets','Гардеробные'],['kitchens','Для кухни'],['kids','Для детской'],['bath','Для ванной'],['entry','Для прихожей']];
 const info=[['about','О фабрике'],['delivery','Доставка'],['showroom','Шоурумы'],['blog','Блог'],['contacts','Контакты'],['design','Дизайнерам']];
 $('#site-header').innerHTML='<div class="topbar"><div class="wrap top-inner">'+action('city','Выбрать город','<span>'+escapeHTML(city)+'</span>'+icon('down'),'city')+customLink('custom','Мебель на заказ. Создайте свой интерьер '+icon('right'),'top-promo')+'<nav aria-label="Информация">'+info.map(([id,n])=>pageLink(id,n)).join('')+catLink('sale','Акции %')+'</nav></div></div>'+
 '<div class="header-main"><div class="wrap head-inner"><button type="button" class="icon-btn mobile-menu" data-action="menu" aria-label="Каталог мебели">'+icon('menu')+'</button>'+
 routeLink('./','<span class="brand-word">'+BRAND.name+'</span><span class="brand-sub"><i></i>'+BRAND.subtitle+'</span>','brand','aria-label="На главную"')+
 '<form class="search-form" role="search" id="search-form"><label class="sr-only" for="search">Поиск товаров</label><input id="search" type="search" autocomplete="off" placeholder="Поиск товаров" aria-controls="suggestions" aria-expanded="false"><button aria-label="Найти" class="search-submit">'+icon('search')+'</button><div class="suggestions" id="suggestions" hidden></div></form>'+
 action('contact','Обсудить проект','Обсудить проект','primary pill head-contact')+
 '<div class="head-icons">'+action('contact','Связаться с фабрикой',icon('plane'),'icon-btn desktop-contact')+
 pageLink('account',icon('person'),'icon-btn','aria-label="Мои подборки" title="Мои подборки"')+
 pageLink('favorites',icon('heart')+'<span class="counter" id="fav-count" '+(favorites.length?'':'hidden')+'>'+favorites.length+'</span>','icon-btn','aria-label="Избранное" title="Избранное"')+
 pageLink('cart',icon('bag')+'<span class="counter" id="cart-count" '+(cartCount()?'':'hidden')+'>'+cartCount()+'</span>','icon-btn','aria-label="Корзина" title="Корзина"')+
 '</div></div></div>'+
 '<div class="nav-bar"><div class="wrap nav-inner">'+action('menu','Открыть каталог',icon('menu')+'<span>Каталог мебели</span>','catalog-toggle','aria-expanded="false" aria-controls="mega"')+
 '<nav aria-label="Категории" class="quick-nav">'+quick.map(([id,n])=>catLink(id,n)).join('')+'</nav>'+
 customLink('custom','Мебель на заказ','outline radius-sm custom-head')+'</div></div><div id="mega" class="mega" hidden></div>';
 $('#mobile-bottom').innerHTML=routeLink('./',icon('home')+'<span>Главная</span>')+action('menu','Каталог',icon('grid')+'<span>Каталог</span>')+action('search','Поиск',icon('search')+'<span>Поиск</span>')+pageLink('favorites',icon('heart')+'<span>Избранное</span>')+pageLink('cart',icon('bag')+'<span>Корзина</span>');
}
function footer(){
 const col=(title,a)=>'<div><h3>'+title+'</h3>'+a.map(([id,n])=>id.startsWith('p:')?pageLink(id.slice(2),n):id.startsWith('c:')?customLink(id.slice(2),n):catLink(id,n)).join('')+'</div>';
 $('#footer').innerHTML='<div class="wrap foot-grid">'+
 col('Каталог',[['all','Весь каталог'],['sale','Акции'],['hit','Хиты продаж'],['new','Новинки'],['collections','Коллекции'],['sliding','Шкафы-купе'],['hinged','Распашные шкафы'],['closets','Гардеробные'],['kitchens','Кухни'],['kids','Детская мебель']])+
 col('Мебель на заказ',[['c:custom','Мебель на заказ'],['c:custom-wardrobes','Шкафы на заказ'],['c:custom-kitchens','Кухни на заказ'],['c:custom-entry','Прихожие на заказ'],['c:custom-bedroom','Спальни'],['c:custom-living','Гостиные'],['c:custom-kids','Детская мебель'],['c:custom-tables','Столы на заказ']])+
 col('О нас',[['p:about','О фабрике'],['p:delivery','Доставка и сборка'],['p:showroom','Шоурумы'],['p:payment','Оплата'],['p:warranty','Гарантии'],['p:reviews','Отзывы'],['p:design','Дизайнерам'],['p:privacy','Конфиденциальность']])+
 '<div><h3>Наши контакты</h3><div class="foot-brand">'+BRAND.name+'</div><p>г. Владимир</p><p>Контактные данные будут добавлены после согласования.</p>'+pageLink('contacts','Контакты', 'foot-contact')+'</div></div>'+
 '<div class="wrap foot-bottom"><span>© Мебельная фабрика · Владимир, 2026</span><span>Демонстрационная витрина. Изображения и цены — примеры. Не является публичной офертой.</span></div>';
}
function menu() {
 const g=groupById(menuId)||groups[0];
 $('#mega').innerHTML='<div class="mega-layout '+(menuMobileSelected?'mobile-selected':'')+'"><div class="mega-left">'+groups.map(group=>
 '<div class="mega-row '+(group.id===g.id?'active':'')+'" data-menu-group="'+group.id+'">'+action('menu-group',group.name,icon(group.icon)+'<span>'+escapeHTML(group.name)+'</span>'+icon('right'),'mega-group',idAttr(group.id))+'</div>').join('')+
 catLink('all',icon('grid')+'<span>Весь каталог</span>','mega-group all-link')+'</div><div class="mega-right">'+
 action('menu-back','Назад к категориям',icon('left')+'Все категории','mobile-back')+
 '<div class="mega-title"><h2>'+escapeHTML(g.name)+'</h2>'+categoryLink(g.id,'Смотреть все '+icon('right'),'mega-see-all')+'</div>'+
 (g.columns.length?'<div class="mega-columns">'+g.columns.map(col=>'<div class="mega-column">'+col.map(([name,id,...subs])=>'<div class="mega-block">'+categoryLink(id,escapeHTML(name)+icon('right'),'mega-heading')+subs.map((n,i)=>categoryLink(id+'-'+(i+1),escapeHTML(n),'mega-child')).join('')+'</div>').join('')+'</div>').join('')+'</div>':'<div class="mega-empty"><p>Перейдите в раздел, чтобы посмотреть доступные модели.</p>'+categoryLink(g.id,'Смотреть мебель','primary')+'</div>')+
 '</div></div>';
}
function setMenu(open){menuOpen=open;menuMobileSelected=false;let mega=$('#mega'); mega.hidden=!open;$('#overlay').hidden=!open;document.body.classList.toggle('menu-open',open); let t=$('.catalog-toggle');t?.setAttribute('aria-expanded',String(open));if(t)t.innerHTML=icon(open?'close':'menu')+'<span>Каталог мебели</span>';if(open){closeSuggestions();menu();}}
function selectMenu(id,mobile=false){if(menuId===id&&!mobile)return;menuId=id;menuMobileSelected=mobile||menuMobileSelected;menu();}
function updateBadges(){for (const [id,n] of [['fav-count',favorites.length],['cart-count',cartCount()]]){const e=$('#'+id);if(e){e.hidden=!n;e.textContent=n}}}
function toggleFavorite(id) {
 if(!byId(id))return;
 const prev=favorites.includes(id);
 favorites=prev?favorites.filter(x=>x!==id):[...favorites,id];saveStore('favorites',favorites);updateBadges();
 $$('[data-action="favorite"][data-id="'+CSS.escape(id)+'"]').forEach(b=>{b.classList.toggle('selected',!prev);b.setAttribute('aria-pressed',String(!prev));b.title=prev?'В избранное':'Удалить из избранного';b.setAttribute('aria-label',b.title)});
 toast(prev?'Удалено из избранного':'Добавлено в избранное');
 if(currentRoute.kind==='page'&&currentRoute.id==='favorites')render();
}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800)}
function getRoute(){const u=new URL(location.href), q=u.searchParams;if(q.has('product'))return {kind:'product',id:q.get('product')};if(q.has('category'))return {kind:'category',id:q.get('category')};if(q.has('custom'))return {kind:'custom',id:q.get('custom')};if(q.has('search'))return {kind:'search',id:q.get('search')};if(q.has('page'))return {kind:'page',id:q.get('page')};return {kind:'home',id:'home'}}
function go(href){const url=new URL(href,location.href);if(url.origin!==location.origin)return;history.pushState({},'',url.pathname+url.search);navigate(true)}
function navigate(scroll){const before=currentRoute;currentRoute=getRoute();filterState=defaultFilters();detailState=null;galleryIndex=0;selectedTab='description';setMenu(false);closeSuggestions();document.body.classList.remove('filters-open');if(scroll)window.scrollTo({top:0,behavior:'instant'});render();if(before&&before.kind!==currentRoute.kind)$('#main').focus({preventScroll:true});}
function crumbs(items=[]){return '<nav class="crumbs" aria-label="Хлебные крошки">'+routeLink('./','Интернет-магазин мебели')+items.map(([href,t])=>'<span aria-hidden="true">/</span>'+(href?routeLink(href,escapeHTML(t)):'<span aria-current="page">'+escapeHTML(t)+'</span>')).join('')+'</nav>'}
function titleSection(title,more){return '<div class="section-title"><h2>'+escapeHTML(title)+'</h2>'+(more?catLink(more,'Смотреть все '+icon('right'),'see-all'):'')+'</div>'}
function favButton(p){return action('favorite',favorites.includes(p.id)?'Удалить из избранного':'В избранное',icon('heart'),'fav-btn '+(favorites.includes(p.id)?'selected':''),idAttr(p.id)+' aria-pressed="'+favorites.includes(p.id)+'" title="В избранное"')}
function productCard(p){const gal=p.gallery?.length?p.gallery:[p.pic];const discount=p.old>p.price?Math.round((1-p.price/p.old)*100):0;
 return '<article class="product-card" data-card="'+p.id+'"><div class="product-photo">'+productLink(p.id,'<img width="760" height="504" src="'+image(gal[0])+'" alt="'+escapeHTML(p.type+' '+p.name)+'" loading="lazy">','product-image')+favButton(p)+
 '<div class="badges">'+(discount?'<span class="badge discount">−'+discount+'%</span>':'')+(p.flags.includes('new')?'<span class="badge new">НОВИНКА</span>':'')+(p.flags.includes('hit')?'<span class="badge hit">ХИТ</span>':'')+(p.configurable?'<span class="badge custom-badge">По размерам</span>':'')+'</div></div>'+
 '<div class="card-dots" aria-label="Фото товара">'+gal.map((f,i)=>action('card-photo','Фото '+(i+1),'','dot '+(i===0?'active':''),'data-index="'+i+'" '+idAttr(p.id)+' aria-pressed="'+(i===0)+'"')).join('')+'</div>'+
 productLink(p.id,escapeHTML(p.type+' '+p.name),'product-name')+
 '<div class="card-price"><b>'+money(p.price)+'</b>'+(p.old>p.price?'<s>'+money(p.old)+'</s>':'')+'</div>'+
 '<div class="card-meta"><span>'+p.w+' × '+p.h+' × '+p.d+' см</span><span>'+escapeHTML(p.material)+'</span></div>'+
 '<div class="card-actions">'+productLink(p.id,'Подробнее','outline card-more')+action('quick-add','Добавить '+p.name+' в корзину',icon('bag')+'<span>В подборку</span>','mini-buy',idAttr(p.id))+'</div></article>'}
function row(title,items,more,klass='product-row'){if(!items.length)return '';return '<section class="section wrap">'+titleSection(title,more)+'<div class="carousel-wrap"><div class="carousel '+klass+'">'+items.map(productCard).join('')+'</div>'+action('scroll-prev','Предыдущие товары',icon('left'),'round prev')+action('scroll-next','Следующие товары',icon('right'),'round next')+'</div></section>'}
function home(){
 document.title='Фабрика — интернет-магазин мебели';
 $('#main').innerHTML='<section class="hero" aria-roledescription="карусель" aria-label="Предложения"><div class="hero-slide" id="hero-slide"></div>'+action('hero-prev','Предыдущий баннер',icon('left'),'round hero-prev')+action('hero-next','Следующий баннер',icon('right'),'round hero-next')+'</section><div id="hero-dots" class="hero-dots"></div>'+
 '<section class="wrap stories-section" aria-label="Идеи для дома"><div class="carousel-wrap"><div class="carousel stories">'+stories.map(st=>catLink(st.category,'<img src="'+photo(st.pic)+'" alt="" loading="lazy"><div><strong>'+escapeHTML(st.title)+'</strong><span>'+escapeHTML(st.sub)+'</span></div>','story')).join('')+'</div>'+action('scroll-prev','Предыдущие подборки',icon('left'),'round prev')+action('scroll-next','Ещё подборки',icon('right'),'round next')+'</div></section>'+
 row('Хиты интернет-продаж',products.filter(p=>p.flags.includes('hit')),'hit')+
 row('Новинки',products.filter(p=>p.flags.includes('new')),'new')+
 '<section class="wrap section">'+titleSection('Мебель на заказ. Решения для любого интерьера','')+'<div class="custom-grid">'+customTypes.map(c=>customLink(c.category,'<img src="'+photo(c.img)+'" alt="'+escapeHTML(c.name)+'" loading="lazy"><span>'+escapeHTML(c.name)+'<small>На заказ '+icon('right')+'</small></span>','custom-tile')).join('')+'</div></section>'+
 '<section class="wrap section">'+titleSection('Каталог мебели','all')+'<div class="category-grid">'+groups.filter(g=>!['custom','sale','clearance','collections'].includes(g.id)).map(g=>catLink(g.id,icon(g.icon)+'<span>'+escapeHTML(g.title||g.name)+'</span>','category-tile')).join('')+'</div></section>'+
 '<section class="wrap section project-feature">'+titleSection('Примеры интерьерных решений','')+'<div class="project-grid"><div class="project-image"><img src="'+image('interior.webp')+'" alt="Пример оформления гостиной" loading="lazy"></div><div class="project-copy"><h3>Мебель для вашей жизни</h3><p>Выберите готовую модель из каталога или создайте индивидуальную комплектацию: размеры, цвет, материалы и наполнение.</p>'+customLink('custom','Подобрать проект','primary')+'</div></div></section>'+
 '<section class="wrap section"><h2>Подход к выбору мебели</h2><div class="benefits">'+[['ruler','По вашим размерам','Подбирайте ширину, высоту и глубину.'],['cube','Материалы и цвета','Сравнивайте варианты корпуса и фасада.'],['grid','Мебель для каждой комнаты','Шкафы, кухни, гардеробные и многое другое.'],['bag','Удобная подборка','Сохраняйте понравившиеся модели.'],['truck','Доставка и сборка','Условия уточняются у продавца.'],['shield','Покупка на площадке','Сайт не принимает оплату.']].map(([i,t,desc])=>'<div>'+icon(i)+'<h3>'+t+'</h3><p>'+desc+'</p></div>').join('')+'</div></section>'+
 '<section class="wrap section editorial">'+titleSection('Полезно знать','')+'<p>С помощью фильтров можно подобрать мебель по габаритам, материалам и цене. Сохраните понравившиеся варианты в избранном или соберите свою комплектацию в подборке. После подключения торговых площадок можно будет перейти к покупке выбранной модели.</p>'+pageLink('blog','Читать блог','outline')+'</section>';
 paintHero();startHero();
}
function paintHero(){const el=$('#hero-slide');if(!el)return;const h=heroSlides[heroIndex];el.style.backgroundColor=h.tone;el.innerHTML='<img class="hero-photo" src="'+image(h.pic)+'" alt="" fetchpriority="high"><div class="hero-shade"></div><div class="wrap hero-copy"><div class="hero-eyebrow">'+escapeHTML(h.eyebrow)+'</div><h1>'+escapeHTML(h.title).replace(/\n/g,'<br>')+'</h1><p>'+escapeHTML(h.subtitle)+'</p>'+catLink(h.category,escapeHTML(h.cta),'hero-cta')+'</div>';$('#hero-dots').innerHTML=heroSlides.map((_,i)=>action('hero-dot','Баннер '+(i+1),'','dot '+(i===heroIndex?'active':''),'data-index="'+i+'" aria-pressed="'+(i===heroIndex)+'"')).join('')}
function startHero(){clearInterval(heroTimer);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)heroTimer=setInterval(()=>{if(!document.hidden&&!menuOpen&&!$('#dialog').open&&!$('.hero:hover')){heroIndex=(heroIndex+1)%heroSlides.length;paintHero()}},7000)}
function setHero(i){heroIndex=(i+heroSlides.length)%heroSlides.length;paintHero();startHero()}
function defaultFilters(){return {types:new Set(),materials:new Set(),colors:new Set(),doors:new Set(),priceFrom:'',priceTo:'',wFrom:'',wTo:'',hFrom:'',hTo:'',dFrom:'',dTo:'',onlySale:false,sort:'popular',limit:12,expanded:new Set(),mobileOpen:false}}
function baseProducts(r){
 if(r.kind==='search'){const term=r.id.trim().toLowerCase().replace(/ё/g,'е');return products.filter(p=>[p.name,p.type,p.material,p.group,...p.categories.map(c=>catalogTitle(c))].join(' ').toLowerCase().replace(/ё/g,'е').includes(term))}
 const id=r.id;if(id==='all')return products;if(id==='hit')return products.filter(p=>p.flags.includes('hit'));if(id==='new')return products.filter(p=>p.flags.includes('new'));if(id==='sale'||id==='clearance')return products.filter(p=>p.flags.includes('sale'));
 if(id==='collections'||id.endsWith('-collection'))return products.filter(p=>id==='collections'||p.collection===id||(id==='storage-collection'&&p.categories.includes('storage-collection'))||(id==='modern-collection'&&p.material==='МДФ')||(id==='enamel-collection'&&p.material==='МДФ'));
 return products.filter(p=>p.categories.includes(id)||p.categories.some(c=>ancestors(c).some(a=>a.id===id)));
}
function filtered(items){
 const f=filterState;
 let arr=items.filter(p=>(!f.types.size||f.types.has(p.type))&&(!f.materials.size||f.materials.has(p.material))&&(!f.colors.size||f.colors.has(p.color))&&(!f.doors.size||f.doors.has(String(p.doors)))&&(!f.onlySale||p.old>p.price)&&[['price',p.price],['w',p.w],['h',p.h],['d',p.d]].every(([key,v])=>(f[key+'From']===''||v>=Number(f[key+'From']))&&(f[key+'To']===''||v<=Number(f[key+'To']))));
 if(f.sort==='price-asc')arr.sort((a,b)=>a.price-b.price);if(f.sort==='price-desc')arr.sort((a,b)=>b.price-a.price);if(f.sort==='new')arr.sort((a,b)=>Number(b.flags.includes('new'))-Number(a.flags.includes('new')));if(f.sort==='name')arr.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
 return arr;
}
const countFor=(id)=>baseProducts({kind:'category',id}).length;
function categoryTiles(r){if(r.kind==='search')return '';
 let sub=r.id==='all'?groups.filter(g=>!['custom','sale','clearance','collections'].includes(g.id)):childrenOf(r.id);
 if(!sub.length&&r.id==='wardrobes')sub=['sliding','hinged','display','corner','entry-wardrobes','buffets'].map(id=>categoryMap.get(id));
 if(r.id==='wardrobes')sub=['sliding','hinged','display','corner','entry-wardrobes','buffets'].map(id=>categoryMap.get(id));
 if(!sub.length)return '';
 return '<div class="subcat-strip">'+sub.map(c=>categoryLink(c.id,icon(({hinged:'hinged',sliding:'wardrobe',display:'display',corner:'corner','entry-wardrobes':'entry',buffets:'buffet'}[c.id]||c.icon||'wardrobe'))+'<span>'+escapeHTML(c.title||c.name)+' <small>('+countFor(c.id)+')</small></span>','subcat')).join('')+'</div>'
}
function rangeGroup(key,label,arr){let values=arr.map(p=>key==='price'?p.price:p[key]);const min=values.length?Math.min(...values):0,max=values.length?Math.max(...values):0;let a=filterState[key+'From'],b=filterState[key+'To'];return '<details class="filter-group" open><summary>'+label+icon('down')+'</summary><div class="range-values"><label>от <input type="number" min="0" inputmode="numeric" name="'+key+'From" placeholder="'+min+'" value="'+escapeHTML(a)+'"></label><label>до <input type="number" min="0" inputmode="numeric" name="'+key+'To" placeholder="'+max+'" value="'+escapeHTML(b)+'"></label></div>'+(max>min?'<div class="range-track"><input aria-label="'+label+', минимум" type="range" min="'+min+'" max="'+max+'" value="'+(a===''?min:a)+'" data-range="'+key+'From"><input aria-label="'+label+', максимум" type="range" min="'+min+'" max="'+max+'" value="'+(b===''?max:b)+'" data-range="'+key+'To"></div>':'')+'</details>'}
function checkGroup(key,title,values,format=v=>escapeHTML(v)){if(!values.length)return '';let isExpanded=filterState.expanded.has(key);const shown=isExpanded?values:values.slice(0,4);return '<details class="filter-group" open><summary>'+title+icon('down')+'</summary><div class="check-list">'+shown.map(v=>'<label class="check"><input type="checkbox" name="'+key+'" value="'+escapeHTML(v)+'" '+(filterState[key].has(v)?'checked':'')+'><span>'+format(v)+'</span></label>').join('')+'</div>'+(values.length>4?action('expand-filter',isExpanded?'Свернуть':'Показать еще',isExpanded?'Свернуть':'Показать еще','filter-more','data-key="'+key+'"'):'')+'</details>'}
function filterContent(arr){let uniq=k=>[...new Set(arr.map(p=>String(p[k])))].filter(Boolean);let col=uniq('color');return '<form id="filters" class="filters"><div class="filter-mobile-title"><h3>Фильтры</h3>'+action('close-filters','Закрыть фильтры',icon('close'),'icon-btn')+'</div>'+checkGroup('types','Тип товара',uniq('type'))+rangeGroup('price','Цена, ₽',arr)+rangeGroup('w','Ширина, см',arr)+rangeGroup('h','Высота, см',arr)+rangeGroup('d','Глубина, см',arr)+checkGroup('materials','Материал фасада',uniq('material'))+checkGroup('doors','Количество дверей',uniq('doors').filter(x=>x!=='0'))+checkGroup('colors','Цвет',col,v=>{let c=colors.find(x=>x.id===v);return '<i class="swatch" style="--swatch:'+c.hex+'"></i>'+escapeHTML(c.label)})+'<label class="check sale-check"><input type="checkbox" name="onlySale" '+(filterState.onlySale?'checked':'')+'> Только со скидкой</label>'+action('reset-filters','Сбросить все','Сбросить все','reset-filters')+action('close-filters','Показать товары','Показать товары','primary mobile-apply')+'</form><div class="filter-banner"><img src="'+photo(7)+'" alt="" loading="lazy"><div><h3>Сделаем по вашим размерам</h3><p>Размеры, наполнение, цвета, идеи.</p>'+customLink('custom','Подобрать проект','outline')+'</div></div>'}
function catalog(){
 const r=currentRoute,base=baseProducts(r),title=r.kind==='search'?'Результаты поиска: «'+r.id+'»':catalogTitle(r.id);
 const path=r.kind==='search'?[]:ancestors(r.id);
 const bread=crumbs([[categoryHref('all'),'Каталог мебели'],...path.filter(c=>c.id!==r.id).map(c=>[categoryHref(c.id),c.title||c.name]),[null,title]]);
 document.title=title+' — Фабрика';
 $('#main').innerHTML='<div class="wrap section-catalog">'+bread+'<div class="catalog-heading"><div><h1>'+escapeHTML(title)+'</h1><span id="product-count">'+base.length+' '+declension(base.length)+'</span></div><div class="catalog-controls">'+action('open-filters','Фильтры',icon('sliders')+'Фильтры','mobile-filter primary')+'<label class="sort-label"><span class="sr-only">Сортировка</span><select id="sort"><option value="popular">По популярности</option><option value="price-asc">Сначала дешевле</option><option value="price-desc">Сначала дороже</option><option value="new">Сначала новинки</option><option value="name">По названию</option></select>'+icon('down')+'</label></div></div>'+categoryTiles(r)+
 '<div class="catalog-layout"><aside class="filter-sidebar" id="filter-sidebar">'+filterContent(base)+'</aside><section class="catalog-content"><div id="active-filters"></div><div id="catalog-results"></div></section></div></div>'+
 row('Популярные модели',products.filter(p=>p.flags.includes('hit')),'hit');
 $('#sort').value=filterState.sort;refreshResults();
}
function declension(n){const k=n%100;return k>=11&&k<=14?'товаров':n%10===1?'товар':n%10>=2&&n%10<=4?'товара':'товаров'}
function filterChips(){const f=filterState, out=[];for(const key of ['types','materials','colors','doors'])for(const val of f[key])out.push(action('remove-filter','Удалить фильтр',escapeHTML(key==='colors'?colors.find(c=>c.id===val)?.label||val:val)+' '+icon('close'),'filter-chip','data-key="'+key+'" data-value="'+escapeHTML(val)+'"'));for(const [k,l] of [['price','Цена'],['w','Ширина'],['h','Высота'],['d','Глубина']])if(f[k+'From']!==''||f[k+'To']!=='')out.push(action('remove-filter','Удалить фильтр',l+': '+escapeHTML(f[k+'From']||'0')+' — '+escapeHTML(f[k+'To']||'∞')+' '+icon('close'),'filter-chip','data-key="'+k+'"'));if(f.onlySale)out.push(action('remove-filter','Удалить фильтр','Со скидкой '+icon('close'),'filter-chip','data-key="onlySale"'));return out.join('')}
function refreshResults(){const items=filtered(baseProducts(currentRoute));const count=$('#product-count');if(count)count.textContent=items.length+' '+declension(items.length);const el=$('#catalog-results');if(!el)return;$('#active-filters').innerHTML=filterChips();
 el.innerHTML=items.length?'<div class="product-grid">'+items.slice(0,filterState.limit).map(productCard).join('')+'</div>'+(items.length>filterState.limit?'<div class="more-wrap">'+action('more','Показать ещё товары','Показать ещё','outline pill')+'</div>':''):'<div class="empty-state">'+icon('search')+'<h2>Пока нет подходящих моделей</h2><p>Попробуйте изменить фильтры или посмотреть соседние категории. Реальный ассортимент будет добавлен фабрикой.</p>'+action('reset-filters','Сбросить фильтры','Сбросить фильтры','outline')+' '+catLink('all','Весь каталог','primary')+'</div>';
}
function rebuildFilters(){const side=$('#filter-sidebar');if(side){side.innerHTML=filterContent(baseProducts(currentRoute));side.classList.toggle('mobile-open',filterState.mobileOpen)}}
function changeFilter(e){let t=e.target;if(!filterState||!t.name)return;if(t.type==='checkbox'){if(t.name==='onlySale')filterState.onlySale=t.checked;else if(filterState[t.name] instanceof Set){t.checked?filterState[t.name].add(t.value):filterState[t.name].delete(t.value)}}else if(Object.hasOwn(filterState,t.name))filterState[t.name]=t.value;filterState.limit=12;refreshResults()}
function searchSuggest(){let input=$('#search'),el=$('#suggestions');if(!input||!el)return;let q=input.value.trim().toLowerCase().replace(/ё/g,'е');searchIndex=-1;if(!q){closeSuggestions();return}let hits=baseProducts({kind:'search',id:q}).slice(0,5),cats=[...categoryMap.values()].filter(c=>c.name.toLowerCase().replace(/ё/g,'е').includes(q)).slice(0,5);
 el.innerHTML=(cats.length?'<div class="suggest-heading">Категории</div>'+cats.map(c=>categoryLink(c.id,icon(c.icon)+'<span>'+escapeHTML(c.name)+'</span>'+icon('right'),'suggest-link')).join(''):'')+(hits.length?'<div class="suggest-heading">Товары</div>'+hits.map(p=>productLink(p.id,'<img src="'+image(p.pic)+'" alt=""><span>'+escapeHTML(p.type+' '+p.name)+'</span><b>'+money(p.price)+'</b>','suggest-link')).join(''):'')+routeLink('?search='+slug(input.value.trim()),'Показать все результаты '+icon('arrow'),'suggest-all');el.hidden=false;input.setAttribute('aria-expanded','true')}
function closeSuggestions(){const el=$('#suggestions');if(el)el.hidden=true;$('#search')?.setAttribute('aria-expanded','false');searchIndex=-1}
function addCart(id,config=null){let p=byId(id);if(!p)return;let settings=config||{w:p.w,h:p.h,d:p.d,body:p.color,facade:p.color,layout:'Стандартное',extras:[],handle:'Стандартные'};let key=JSON.stringify([id,settings]);let item=cart.find(x=>x.key===key);if(item)item.qty+=1;else cart.push({id,key,config:settings,qty:1,price:configPrice(p,settings)});saveStore('cart',cart);updateBadges();toast('Модель добавлена в корзину');}
const extras=[{id:'drawers',name:'Дополнительные ящики',price:3400},{id:'shelf',name:'Дополнительная полка',price:900},{id:'light',name:'Подсветка',price:1800},{id:'mirror',name:'Внутреннее зеркало',price:2600},{id:'softclose',name:'Фурнитура с доводчиком',price:2500}];
const layouts=['Стандартное','Полки + штанга','Больше полок','С выдвижными ящиками'];
function configPrice(p,s){return Math.round((p.price+Math.max(0,s.w-p.w)*110+Math.max(0,s.h-p.h)*65+Math.max(0,s.d-p.d)*120+extras.filter(e=>s.extras?.includes(e.id)).reduce((n,e)=>n+e.price,0)+(s.handle==='Металлические'?700:0))/10)*10}
const colorLabel=id=>colors.find(c=>c.id===id)?.label||'Стандартный';
function dimensionsFor(p,key){let cur=p[key];if(!p.configurable)return [cur];if(key==='w')return [...new Set([Math.max(30,cur-20),cur,cur+10,cur+20,cur+40,cur+60])].sort((a,b)=>a-b);if(key==='h')return [...new Set([Math.max(30,cur-10),cur,cur+10,cur+20,cur+30,cur+40])].sort((a,b)=>a-b);return [...new Set([Math.max(20,cur-5),cur,cur+5,cur+10,cur+15])].sort((a,b)=>a-b)}
function detailConfig(p){detailState ||= {w:p.w,h:p.h,d:p.d,body:p.color,facade:p.color,layout:'Стандартное',extras:[],handle:'Стандартные'};return detailState}
function currentPrice(p){return configPrice(p,detailConfig(p))}
function galleryMarkup(p){let gal=p.gallery;return '<div class="gallery-main"><img id="detail-image" src="'+image(gal[galleryIndex]||p.pic)+'" alt="'+escapeHTML(p.type+' '+p.name)+' — фото '+(galleryIndex+1)+'">'+action('zoom','Увеличить фото',icon('search'),'zoom-btn')+(gal.length>1?action('gallery-prev','Предыдущее фото',icon('left'),'gallery-arrow prev')+action('gallery-next','Следующее фото',icon('right'),'gallery-arrow next'):'')+'<div class="detail-badges">'+(p.flags.includes('new')?'<span>НОВИНКА</span>':'')+(p.flags.includes('hit')?'<span>ХИТ</span>':'')+(p.old>p.price?'<span>−'+Math.round((1-p.price/p.old)*100)+'%</span>':'')+'</div></div><div class="thumbs">'+gal.map((f,i)=>action('gallery-index','Фото '+(i+1),'<img src="'+image(f)+'" alt="">','thumb '+(i===galleryIndex?'active':''),'data-index="'+i+'" aria-pressed="'+(i===galleryIndex)+'"')).join('')+'</div>'}
function configMarkup(p){let s=detailConfig(p);return '<div class="detail-title"><div><span class="product-type">'+escapeHTML(p.type)+'</span><h1>'+escapeHTML(p.name)+'</h1></div><div class="detail-icons">'+action('share','Поделиться моделью',icon('share'),'icon-btn')+favButton(p)+'</div></div><div class="review-line"><span class="stars">☆☆☆☆☆</span>'+action('detail-tab','Отзывы','Отзывы 0','text-btn','data-tab="reviews"')+'</div>'+
 '<div class="detail-price"><b id="detail-price">'+money(currentPrice(p))+'</b>'+(p.old>p.price?'<s>'+money(p.old)+'</s>':'')+'<small>ориентировочная цена</small></div>'+
 '<h3>Выбрать размер и цвет</h3><div class="dimensions">'+[['w','Ширина'],['h','Высота'],['d','Глубина']].map(([k,t])=>'<label>'+t+'<select data-config="'+k+'">'+dimensionsFor(p,k).map(v=>'<option value="'+v+'" '+(v===s[k]?'selected':'')+'>'+v+' см</option>').join('')+'</select></label>').join('')+'</div>'+
 '<div class="config-grid"><div><span>Схемы наполнения <small>'+escapeHTML(s.layout)+'</small></span>'+action('layout','Выбрать схему','Выбрать','outline pill')+'</div><div><span>Доп. комплектация <small>'+s.extras.length+' '+(s.extras.length===1?'опция':s.extras.length>=2&&s.extras.length<=4?'опции':'опций')+'</small></span>'+action('extras','Дополнительная комплектация','Выбрать','outline pill')+'</div><div><span>Цвет корпуса <small><i class="swatch" style="--swatch:'+colors.find(c=>c.id===s.body)?.hex+'"></i> '+escapeHTML(colorLabel(s.body))+'</small></span>'+action('color','Выбрать цвет корпуса','Выбрать','outline pill','data-part="body"')+'</div><div><span>Цвет фасада <small><i class="swatch" style="--swatch:'+colors.find(c=>c.id===s.facade)?.hex+'"></i> '+escapeHTML(colorLabel(s.facade))+'</small></span>'+action('color','Выбрать цвет фасада','Выбрать','outline pill','data-part="facade"')+'</div></div>'+
 action('options','Выбрать опции',icon('sliders')+'Выбрать опции','outline wide')+
 '<div class="detail-cta">'+action('add-detail','В корзину','В корзину','primary pill')+action('buy','Перейти к покупке','Где купить','outline pill')+'</div><div class="delivery-line">'+icon('truck')+'<div>Доставка по городу: '+escapeHTML(city)+'<small>'+pageLink('delivery','Уточнить условия доставки и сборки')+'</small></div></div><div class="demo-info">'+icon('info')+'<span>Демонстрационная модель, цена и размеры приведены для примера.</span></div>'}
function product(){
 const p=byId(currentRoute.id);if(!p){notFound();return}let s=detailConfig(p);recent=[p.id,...recent.filter(id=>id!==p.id)].slice(0,12);saveStore('recent',recent);
 document.title=p.type+' '+p.name+' — Фабрика';
 const cat=p.categories[1]||p.group;
 $('#main').innerHTML='<div class="wrap detail-page">'+crumbs([[categoryHref('all'),'Каталог мебели'],[categoryHref(cat),catalogTitle(cat)],[null,p.name]])+'<div class="product-detail"><section id="gallery" class="gallery">'+galleryMarkup(p)+'</section><section id="config" class="detail-config">'+configMarkup(p)+'</section></div>'+
 '<section class="detail-overview"><div><h2>О модели</h2><h3>Базовые характеристики</h3><dl class="spec-list">'+[['Ширина',s.w+' см'],['Высота',s.h+' см'],['Глубина',s.d+' см'],['Материал корпуса',p.material],['Материал фасада',p.material],['Цвет корпуса',colorLabel(s.body)],['Цвет фасада',colorLabel(s.facade)],['Схема наполнения',s.layout],['Количество дверей',p.doors||'—'],['Артикул','DEMO-'+p.id.toUpperCase()]].map(([k,v])=>'<div><dt>'+escapeHTML(k)+'</dt><dd data-spec="'+escapeHTML(k)+'">'+escapeHTML(v)+'</dd></div>').join('')+'</dl></div><div class="overview-side"><h3>Не нашли нужный размер или цвет?</h3><p>Подберите индивидуальную комплектацию, сохраните варианты и обсудите свой проект с фабрикой после добавления контактов.</p>'+customLink('custom','Подобрать проект','primary pill')+'<img src="'+photo(7)+'" alt="Проектирование мебели"></div></section>'+
 '<section class="detail-tabs"><div role="tablist" class="tab-list">'+[['description','Описание'],['related','Товары в комплект'],['delivery','Доставка и сборка'],['payment','Оплата'],['warranty','Гарантии'],['reviews','Отзывы и вопросы']].map(([id,t])=>action('detail-tab',t,t,'tab '+(id===selectedTab?'active':''),'data-tab="'+id+'" role="tab" aria-selected="'+(id===selectedTab)+'"')).join('')+'</div><div id="tab-panel" role="tabpanel"></div></section></div>'+
 row('Мебель из этой категории',products.filter(x=>x.group===p.group&&x.id!==p.id),'')+
 row('Похожие товары',products.filter(x=>x.id!==p.id).slice(0,8),'')+
 row('Вы ранее смотрели',recent.filter(id=>id!==p.id).map(byId).filter(Boolean),'');
 paintTab(p);
}
function paintConfig(){const p=byId(currentRoute.id);if(!p)return;$('#config').innerHTML=configMarkup(p);const s=detailConfig(p);for(const [key,val] of [['Ширина',s.w+' см'],['Высота',s.h+' см'],['Глубина',s.d+' см'],['Цвет корпуса',colorLabel(s.body)],['Цвет фасада',colorLabel(s.facade)],['Схема наполнения',s.layout]]){let e=$('[data-spec="'+key+'"]');if(e)e.textContent=val}}
function setGallery(i){const p=byId(currentRoute.id);if(!p)return;galleryIndex=(i+p.gallery.length)%p.gallery.length;$('#gallery').innerHTML=galleryMarkup(p)}
function paintTab(p){const el=$('#tab-panel');if(!el)return;const content={description:'<h3>'+escapeHTML(p.type+' '+p.name)+'</h3><p>Демонстрационная модель представляет лаконичный подход к интерьеру: сочетание функциональности, спокойных форм и разных вариантов отделки. Используйте конфигуратор, чтобы оценить пример изменений размеров, цвета и наполнения.</p><h4>Варианты изготовления</h4><ul><li>Индивидуальные размеры (для настраиваемых моделей)</li><li>Выбор оттенка фасада и корпуса</li><li>Варианты комплектации</li></ul>',related:'<div class="product-grid related-grid">'+products.filter(x=>x.id!==p.id).slice(0,3).map(productCard).join('')+'</div>',delivery:'<h3>Доставка и сборка</h3><p>'+escapeHTML(pages.delivery.body)+'</p>'+pageLink('delivery','Подробнее','outline'),payment:'<h3>Оплата</h3><p>'+escapeHTML(pages.payment.body)+'</p>',warranty:'<h3>Гарантии</h3><p>'+escapeHTML(pages.warranty.body)+'</p>',reviews:'<h3>Отзывы (0) и вопросы (0)</h3><p>Подтверждённых отзывов пока нет. Раздел будет заполнен после запуска продаж.</p>'};el.innerHTML=content[selectedTab]||content.description;$$('.tab').forEach(t=>{const sel=t.dataset.tab===selectedTab;t.classList.toggle('active',sel);t.setAttribute('aria-selected',sel)})}
function openDialog(title,body,cls=''){let d=$('#dialog');d.className=cls;d.innerHTML='<div class="dialog-header"><h2 id="dialog-title">'+escapeHTML(title)+'</h2>'+action('close-dialog','Закрыть',icon('close'),'icon-btn')+'</div><div class="dialog-body">'+body+'</div>';if(!d.open)d.showModal();document.body.classList.add('dialog-open')}
function closeDialog(){const d=$('#dialog');if(d.open)d.close();document.body.classList.remove('dialog-open')}
function colorDialog(part){const p=byId(currentRoute.id);if(!p)return;const s=detailConfig(p);openDialog(part==='body'?'Цвет корпуса':'Цвет фасада','<p>Выберите оттенок. Представленные цвета — демонстрационные образцы.</p><div class="color-grid">'+colors.map(c=>action('choose-color',c.label,'<span class="color-sample" style="--sample:'+c.hex+'"></span><span>'+escapeHTML(c.label)+'</span>'+(s[part]===c.id?icon('check'):'') ,'color-choice '+(s[part]===c.id?'active':''),'data-part="'+part+'" data-value="'+c.id+'"')).join('')+'</div>')}
function layoutDialog(){let p=byId(currentRoute.id),s=detailConfig(p);openDialog('Схемы наполнения','<div class="layout-options">'+layouts.map((l,i)=>action('choose-layout',l,'<div class="layout-sketch layout-'+i+'">'+icon('closet')+'<i></i><i></i></div><span>'+escapeHTML(l)+'</span>','layout-choice '+(s.layout===l?'active':''),'data-value="'+escapeHTML(l)+'"')).join('')+'</div>')}
function extrasDialog(){let p=byId(currentRoute.id),s=detailConfig(p);openDialog('Дополнительная комплектация','<form id="extras-form">'+extras.map(e=>'<label class="option-row"><input type="checkbox" value="'+e.id+'" '+(s.extras.includes(e.id)?'checked':'')+'><span>'+e.name+'</span><b>+'+money(e.price)+'</b></label>').join('')+action('save-extras','Применить комплектацию','Применить','primary wide')+'</form>')}
function optionsDialog(){let p=byId(currentRoute.id),s=detailConfig(p);openDialog('Выбрать опции','<p>Ручки</p><div class="option-list">'+['Стандартные','Металлические','Без ручек'].map(h=>action('choose-handle',h,escapeHTML(h),'option-choice '+(s.handle===h?'active':''),'data-value="'+escapeHTML(h)+'"')).join('')+'</div>')}
function marketplace(p){let a=p?.marketplaces||{};let links=[['Avito',a.avito],['Ozon',a.ozon],['Яндекс Маркет',a.market]].filter(([,url])=>url&&/^https:\/\//.test(url));openDialog('Где купить',links.length?links.map(([name,url])=>'<a class="market-link" href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">'+name+icon('external')+'</a>').join(''):'<p>Карточки продавца на торговых площадках ещё не подключены. Здесь будут прямые ссылки на конкретный товар.</p><p>Вы можете добавить модель в подборку и сохранить параметры на своём устройстве.</p>'+(p?action('add-detail-close','В корзину','В корзину','primary wide'):pageLink('cart','Открыть подборку','primary')))}
function page(){
 let id=currentRoute.id;if(id==='favorites'){document.title='Избранное — Фабрика';$('#main').innerHTML='<section class="wrap simple-page">'+crumbs([[null,'Избранное']])+'<div class="catalog-heading"><h1>Избранное</h1><span>'+favorites.length+' '+declension(favorites.length)+'</span></div>'+(favorites.length?'<div class="product-grid full-grid">'+favorites.map(byId).filter(Boolean).map(productCard).join('')+'</div>':'<div class="empty-state">'+icon('heart')+'<h2>Ваше избранное пока пусто</h2><p>Нажмите на сердечко у понравившейся модели, чтобы вернуться к ней позже.</p>'+catLink('all','Перейти в каталог','primary')+'</div>')+'</section>';return}
 if(id==='cart'){renderCart();return}
 if(id==='account'){document.title='Мои подборки — Фабрика';$('#main').innerHTML='<section class="wrap simple-page">'+crumbs([[null,'Мои подборки']])+'<h1>Мои подборки</h1><p class="lead">Ваше избранное и корзина сохраняются в этом браузере. Регистрация не требуется.</p><div class="account-grid">'+pageLink('favorites',icon('heart')+'<h3>Избранное</h3><p>'+favorites.length+' сохранённых моделей</p>','account-card')+pageLink('cart',icon('bag')+'<h3>Корзина</h3><p>'+cartCount()+' товаров в подборке</p>','account-card')+customLink('custom',icon('ruler')+'<h3>Проект на заказ</h3><p>Подбор размера и отделки</p>','account-card')+'</div></section>';return}
 if(!pages[id]){notFound();return}
 const p=pages[id];document.title=p.title+' — Фабрика';$('#main').innerHTML='<section class="wrap simple-page">'+crumbs([[null,p.title]])+'<h1>'+escapeHTML(p.title)+'</h1><div class="info-layout"><div><h2>'+escapeHTML(p.intro)+'</h2><p>'+escapeHTML(p.body)+'</p>'+(id==='contacts'?'<div class="notice">'+icon('pin')+'г. Владимир</div>':id==='blog'?'<div class="blog-list">'+[['Как выбрать шкаф','wardrobes'],['Как организовать гардеробную','closets'],['Мебель для небольших помещений','entry']].map(([t,c])=>catLink(c,escapeHTML(t)+icon('arrow'),'blog-item')).join('')+'</div>':'')+(id==='design'?customLink('custom','Подобрать проект','primary'):catLink('all','Перейти в каталог','primary'))+'</div><img src="'+photo(p.pic)+'" alt="" loading="lazy"></div></section>'
}
function renderCart(){document.title='Корзина — Фабрика';let sum=cart.reduce((n,x)=>n+x.price*x.qty,0);$('#main').innerHTML='<section class="wrap simple-page">'+crumbs([[null,'Корзина']])+'<div class="catalog-heading"><h1>Корзина</h1><span>'+cartCount()+' '+declension(cartCount())+'</span></div>'+(cart.length?'<div class="cart-layout"><div class="cart-items">'+cart.map((x,i)=>{const p=byId(x.id),s=x.config;return '<article class="cart-row">'+productLink(p.id,'<img src="'+image(p.pic)+'" alt="'+escapeHTML(p.name)+'">','cart-photo')+'<div class="cart-info">'+productLink(p.id,escapeHTML(p.type+' '+p.name),'cart-name')+'<span>'+s.w+' × '+s.h+' × '+s.d+' см</span><span>Корпус: '+escapeHTML(colorLabel(s.body))+' · Фасад: '+escapeHTML(colorLabel(s.facade))+'</span><small>'+escapeHTML(s.layout)+'</small><div class="quantity">'+action('quantity','Уменьшить количество',icon('minus'),'','data-index="'+i+'" data-delta="-1"')+'<output>'+x.qty+'</output>'+action('quantity','Увеличить количество',icon('plus'),'','data-index="'+i+'" data-delta="1"')+'</div></div><div class="cart-cost"><b>'+money(x.price*x.qty)+'</b>'+action('remove-cart','Удалить товар',icon('trash'),'icon-btn','data-index="'+i+'"')+'</div></article>'}).join('')+'</div><aside class="cart-summary"><h2>Ваша подборка</h2><div>Товаров <span>'+cartCount()+'</span></div><div>Ориентировочная сумма <strong>'+money(sum)+'</strong></div><p>Оплата и оформление заказов не доступны. Сохраните комплектацию, чтобы позже уточнить стоимость у продавца.</p>'+action('export-cart','Скачать подборку','Скачать подборку','primary wide')+action('buy-all','Где купить','Где купить','outline wide')+'</aside></div>':'<div class="empty-state">'+icon('bag')+'<h2>Корзина пока пустая</h2><p>Добавьте понравившиеся модели и их конфигурации в подборку.</p>'+catLink('all','В каталог','primary')+'</div>')+'</section>'}
function custom(){let id=currentRoute.id;let c=categoryMap.get(id),title=id==='custom'?'Мебель на заказ':c?.name||'Мебель на заказ';document.title=title+' — Фабрика';$('#main').innerHTML='<section class="wrap custom-page">'+crumbs([[customHref('custom'),'Мебель на заказ'],...(id==='custom'?[]:[[null,title]])])+'<div class="custom-hero"><img src="'+photo(c?.pic??7)+'" alt=""><div><span>ИНДИВИДУАЛЬНЫЕ РЕШЕНИЯ</span><h1>'+escapeHTML(title)+'</h1><p>Выберите тип мебели, размеры и понравившиеся материалы. Сохраните проект и используйте его при обсуждении заказа.</p>'+action('project-start','Подобрать проект','Подобрать проект','primary pill')+'</div></div><section class="section">'+titleSection('Выберите направление','')+'<div class="custom-grid">'+customTypes.map(x=>customLink(x.category,'<img src="'+photo(x.img)+'" alt=""><span>'+escapeHTML(x.name)+'<small>На заказ '+icon('right')+'</small></span>','custom-tile')).join('')+'</div></section><section class="project-form-box" id="project-form-box"><div><h2>Ваш будущий проект</h2><p>Сохранение параметров без отправки каких-либо персональных данных.</p><form id="project-form"><label>Тип мебели<select name="type">'+['Шкаф','Кухня','Гардеробная','Прихожая','Спальня','Гостиная','Детская','Другое'].map(n=>'<option '+(project?.type===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><div class="dimensions">'+[['w','Ширина'],['h','Высота'],['d','Глубина']].map(([k,t])=>'<label>'+t+', см<input type="number" min="1" max="2000" name="'+k+'" value="'+escapeHTML(project?.[k]||'')+'" placeholder="Необязательно"></label>').join('')+'</div><label>Материал<select name="material">'+['Не определён','ЛДСП','МДФ','Шпон'].map(n=>'<option '+(project?.material===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Комментарий к проекту<textarea name="comment" maxlength="700" placeholder="Например, нужны полки и выдвижные ящики. Не указывайте персональные данные.">'+escapeHTML(project?.comment||'')+'</textarea></label><button class="primary" type="submit">Сохранить параметры</button>'+action('export-project','Скачать проект','Скачать проект','outline')+'</form></div><img src="'+photo(7)+'" alt="Эскиз и материалы"></section></section>'}
function notFound(){document.title='Страница не найдена — Фабрика';$('#main').innerHTML='<section class="wrap simple-page"><div class="empty-state"><h1>Страница не найдена</h1><p>Возможно, раздел еще не доступен.</p>'+catLink('all','Вернуться в каталог','primary')+'</div></section>'}
function render(){clearInterval(heroTimer);switch(currentRoute.kind){case 'home':home();break;case 'category':case 'search':catalog();break;case 'product':product();break;case 'custom':custom();break;case 'page':page();break}}
function saveText(filename,t){let b=new Blob([t],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function exportCart(){if(!cart.length)return;saveText('podbor-mebeli.txt','Мебельная фабрика · Владимир\nПодборка (демонстрация)\n\n'+cart.map(x=>{let p=byId(x.id),s=x.config;return [p.type+' '+p.name,'Размеры: '+s.w+' × '+s.h+' × '+s.d+' см','Корпус: '+colorLabel(s.body)+'; фасад: '+colorLabel(s.facade),'Наполнение: '+s.layout,'Опции: '+(extras.filter(e=>s.extras.includes(e.id)).map(e=>e.name).join(', ')||'нет'),'Количество: '+x.qty+' · '+money(x.price*x.qty)].join('\n')}).join('\n\n')+'\n\nСумма: '+money(cart.reduce((n,x)=>n+x.price*x.qty,0))+'\nСтоимость предварительная. Покупка не оформлена.');toast('Подборка сохранена')}
function saveProject(form){const fd=new FormData(form);project=Object.fromEntries(fd.entries());saveStore('project',project);toast('Проект сохранён в этом браузере');return project}
function exportProject(){let f=$('#project-form');if(!f||!f.reportValidity())return;let p=saveProject(f);saveText('proekt-mebeli.txt',['Мебельная фабрика · Владимир','Предварительный проект','Тип: '+p.type,'Размеры: '+(p.w||'—')+' × '+(p.h||'—')+' × '+(p.d||'—')+' см','Материал: '+p.material,'Комментарий: '+p.comment].join('\n'))}
function contactDialog(){openDialog('Обсудить проект','<p>Подготовьте параметры мебели и сохраните подборку. Телефон и официальные каналы связи фабрики будут добавлены после согласования.</p>'+customLink('custom','Подобрать проект','primary wide')+pageLink('contacts','Контакты','outline wide'))}
function cityDialog(){openDialog('Ваш город','<p>Выбор города влияет только на отображение витрины. Условия доставки подтвердит продавец.</p><div class="city-list">'+['Владимир','Москва','Санкт-Петербург','Другой город'].map(n=>action('choose-city',n,icon('pin')+'<span>'+n+'</span>'+(city===n?icon('check'):''),'city-choice','data-value="'+n+'"')).join('')+'</div>')}
function showFilters(open){if(!filterState)return;filterState.mobileOpen=open;$('#filter-sidebar')?.classList.toggle('mobile-open',open);document.body.classList.toggle('filters-open',open)}
function dispatch(b){
 const a=b.dataset.action,id=b.dataset.id,p=byId(currentRoute.id),i=Number(b.dataset.index);
 switch(a){
 case 'menu':setMenu(!menuOpen);break;
 case 'menu-group':if(matchMedia('(max-width: 760px)').matches)selectMenu(id,true);else go(id.startsWith('custom')?customHref(id):categoryHref(id));break;
 case 'menu-back':menuMobileSelected=false;menu();break;
 case 'city':cityDialog();break;
 case 'choose-city':city=b.dataset.value;saveStore('city',city);closeDialog();header();updateBadges();if(currentRoute.kind==='product')paintConfig();break;
 case 'contact':contactDialog();break;
 case 'close-dialog':closeDialog();break;
 case 'search':$('#search')?.focus();window.scrollTo({top:0,behavior:'smooth'});break;
 case 'favorite':toggleFavorite(id);break;
 case 'hero-prev':setHero(heroIndex-1);break;
 case 'hero-next':setHero(heroIndex+1);break;
 case 'hero-dot':setHero(i);break;
 case 'scroll-prev':case 'scroll-next':{let sc=b.closest('.carousel-wrap')?.querySelector('.carousel');if(sc)sc.scrollBy({left:(a==='scroll-next'?1:-1)*sc.clientWidth*.85,behavior:'smooth'});break}
 case 'card-photo':{let card=b.closest('.product-card'),item=byId(id);if(item&&card){card.querySelector('.product-image img').src=image(item.gallery[i]);$$('.dot',card).forEach((el,k)=>{el.classList.toggle('active',k===i);el.setAttribute('aria-pressed',String(k===i))})}break}
 case 'quick-add':addCart(id);break;
 case 'open-filters':showFilters(true);break;
 case 'close-filters':showFilters(false);break;
 case 'expand-filter':{let k=b.dataset.key;filterState.expanded.has(k)?filterState.expanded.delete(k):filterState.expanded.add(k);rebuildFilters();break}
 case 'reset-filters':{let mobile=filterState.mobileOpen;filterState=defaultFilters();filterState.mobileOpen=mobile;$('#sort').value=filterState.sort;rebuildFilters();refreshResults();break}
 case 'remove-filter':{let k=b.dataset.key,v=b.dataset.value;if(filterState[k] instanceof Set)filterState[k].delete(v);else if(k==='onlySale')filterState.onlySale=false;else{filterState[k+'From']='';filterState[k+'To']=''}rebuildFilters();refreshResults();break}
 case 'more':filterState.limit+=12;refreshResults();break;
 case 'gallery-prev':setGallery(galleryIndex-1);break;
 case 'gallery-next':setGallery(galleryIndex+1);break;
 case 'gallery-index':setGallery(i);break;
 case 'zoom':if(p)openDialog(p.name,'<div class="zoom-image"><img src="'+image(p.gallery[galleryIndex])+'" alt="'+escapeHTML(p.name)+'"></div><div class="zoom-thumbs">'+p.gallery.map((f,j)=>action('zoom-index','Фото '+(j+1),'<img src="'+image(f)+'" alt="">','thumb', 'data-index="'+j+'"')).join('')+'</div>','image-dialog');break;
 case 'zoom-index':if(p){setGallery(i);$('.zoom-image img').src=image(p.gallery[i])}break;
 case 'share':if(navigator.clipboard?.writeText)navigator.clipboard.writeText(location.href).then(()=>toast('Ссылка скопирована')).catch(()=>openDialog('Ссылка на модель','<input readonly value="'+escapeHTML(location.href)+'">'));else openDialog('Ссылка на модель','<input readonly value="'+escapeHTML(location.href)+'">');break;
 case 'layout':if(p)layoutDialog();break;
 case 'choose-layout':if(p){detailState.layout=b.dataset.value;closeDialog();paintConfig()}break;
 case 'color':if(p)colorDialog(b.dataset.part);break;
 case 'choose-color':if(p){detailState[b.dataset.part]=b.dataset.value;if(p.gallery.includes('demo-graphite.webp')&&b.dataset.part==='facade'){setGallery(b.dataset.value==='graphite'?p.gallery.indexOf('demo-graphite.webp'):0)}closeDialog();paintConfig()}break;
 case 'extras':if(p)extrasDialog();break;
 case 'save-extras':if(p){detailState.extras=$$('#extras-form input:checked').map(el=>el.value);closeDialog();paintConfig()}break;
 case 'options':if(p)optionsDialog();break;
 case 'choose-handle':if(p){detailState.handle=b.dataset.value;closeDialog();paintConfig()}break;
 case 'add-detail':if(p)addCart(p.id,structuredClone(detailState));break;
 case 'add-detail-close':if(p){addCart(p.id,structuredClone(detailState));closeDialog()}break;
 case 'buy':if(p)marketplace(p);break;
 case 'buy-all':marketplace();break;
 case 'detail-tab':if(p){selectedTab=b.dataset.tab;paintTab(p);if(!b.classList.contains('tab'))$('.detail-tabs')?.scrollIntoView({behavior:'smooth'})}break;
 case 'quantity':if(cart[i]){cart[i].qty+=Number(b.dataset.delta);if(cart[i].qty<1)cart.splice(i,1);saveStore('cart',cart);updateBadges();renderCart()}break;
 case 'remove-cart':if(cart[i]){cart.splice(i,1);saveStore('cart',cart);updateBadges();renderCart();toast('Модель удалена')}break;
 case 'export-cart':exportCart();break;
 case 'project-start':$('#project-form-box')?.scrollIntoView({behavior:'smooth'});break;
 case 'export-project':exportProject();break;
 }
}

document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-route]');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0){e.preventDefault();closeDialog();showFilters(false);go(a.getAttribute('href'));return}
 const b=e.target.closest('[data-action]');if(b){e.preventDefault();dispatch(b);return}if(e.target.id==='overlay'){setMenu(false);showFilters(false)}if(!e.target.closest('.search-form'))closeSuggestions();if(e.target.id==='dialog')closeDialog()
});
document.addEventListener('pointerover',e=>{const g=e.target.closest('[data-menu-group]');if(g&&menuOpen&&matchMedia('(min-width:761px)').matches&&menuId!==g.dataset.menuGroup)selectMenu(g.dataset.menuGroup)});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='search')searchSuggest();if(t.matches('#filters input[type="number"]'))changeFilter(e);if(t.dataset.range){let key=t.dataset.range;filterState[key]=t.value;let field=$('#filters [name="'+key+'"]');if(field)field.value=t.value;refreshResults()}});
document.addEventListener('change',e=>{const t=e.target;if(t.matches('#filters input[type="checkbox"]'))changeFilter(e);if(t.id==='sort'){filterState.sort=t.value;refreshResults()}if(t.dataset.config&&detailState){let key=t.dataset.config;detailState[key]=Number(t.value);paintConfig()}});
document.addEventListener('submit',e=>{if(e.target.id==='search-form'){e.preventDefault();const q=$('#search').value.trim();if(q)go('?search='+slug(q));else go(categoryHref('all'))}if(e.target.id==='project-form'){e.preventDefault();saveProject(e.target)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(menuOpen)setMenu(false);closeSuggestions();showFilters(false)}if(e.target.id==='search'){const list=$$('.suggest-link, .suggest-all',$('#suggestions'));if(!list.length||$('#suggestions').hidden)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();searchIndex=(searchIndex+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;list.forEach((a,i)=>a.classList.toggle('keyboard-active',i===searchIndex))}if(e.key==='Enter'&&searchIndex>=0){e.preventDefault();go(list[searchIndex].getAttribute('href'))}}});
$('#dialog').addEventListener('close',()=>document.body.classList.remove('dialog-open'));
window.addEventListener('popstate',()=>navigate(true));
header();footer();navigate(false);
