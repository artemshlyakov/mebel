import assert from 'node:assert/strict'
import {defaults,groups,rooms,sets,demo} from './data.mjs'
import {home,drawer,footer,mobileNav} from './shell.mjs'
const s = {
  ...defaults,
  cover:'/media/desktop.webp',
  mobileCover:'/media/mobile.webp',
  sectionOrder:['faq','rooms','catalog','sets','projects'],
  sectionHidden:['projects'],
  categoryImages:{[groups[0].id]:'/media/category.webp'},
  roomImages:{[rooms[0]]:'/media/room.webp'},
  sectionTitles:{rooms:'Свои комнаты'},
  actionsText:{browse:'Выбрать мебель',estimate:'Начать расчёт'}
}
const emptyHome = home(s,[],[])
assert.match(emptyHome,/srcset="\/media\/mobile.webp"/)
assert.match(emptyHome,/src="\/media\/desktop.webp"/)
assert.match(emptyHome,/Выбрать мебель/)
assert.match(emptyHome,/Начать расчёт/)
assert.match(emptyHome,/Свои комнаты/)
assert.match(emptyHome,/src="\/media\/category.webp"/)
assert.match(emptyHome,/src="\/media\/room.webp"/)
assert(emptyHome.indexOf('class="questions"')<emptyHome.indexOf('id="rooms"'))
assert(emptyHome.indexOf('id="rooms"')<emptyHome.indexOf('id="catalog"'))
assert(!emptyHome.includes('id="projects"'))
for (const set of sets) assert(!emptyHome.includes(set))
const menu=drawer(s)
for (const g of groups) {
  assert(menu.includes('aria-controls="mega-'+g.id+'"'))
  assert(menu.includes('id="mega-'+g.id+'"'))
  for (let i=0;i<g.subs.length;i++) assert(menu.includes('/catalog/'+g.id+'/'+(i+1)))
}
assert.equal((menu.match(/data-catalog-category=/g)||[]).length,groups.length)
assert.equal((menu.match(/aria-current="true"/g)||[]).length,1)
assert(!menu.includes('data-contact'))
assert(!menu.includes('/custom" class="more"'))
const mark=footer({...defaults,phone:'',email:'',social:'',legal:''},[],[])
assert(!mark.includes('tel:')&&!mark.includes('mailto:')&&!mark.includes('/delivery')&&!mark.includes('/payment'))
assert(mark.includes('/interiors')&&mark.includes('/designers'))
const mark2=footer({...defaults,delivery:'Утверждено',phone:'+7 000 000 00 00'},demo,[])
assert(mark2.includes('/delivery')&&mark2.includes('tel:+70000000000'))
const mobile=mobileNav('/catalog/kuhni',s)
assert.equal((mobile.match(/aria-current="page"/g)||[]).length,1)
assert.match(mobile,/href="\/catalog" aria-current="page"/)
assert.match(mobile,/data-menu="site"/)
assert.match(mobileNav('/',s),/home-bottom/)
console.log('SSR shell checks passed: settings, visibility, section order, catalog links and mobile navigation')
