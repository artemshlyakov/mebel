import assert from 'node:assert/strict'
import { groups, rooms, sets, demo } from './data.mjs'
import { listing } from './catalog-page.mjs'
import { defaults } from './data.mjs'
import { parseQuery, filterCatalog, candidates } from './public/search.mjs'

const p = (id, patch={}) => ({
  id, name:'Шкаф '+id, paths:['shkafy:0'], rooms:['Спальня'], sets:['Новинки'], color:'Светлый дуб',
  size:'180×220×60', price:12000, attributes:{doors:'2',opening:'Раздвижное'}, images:['/img/0.webp'],
  ...patch,
})
const fixtures = [
  p('below',{size:'179×220×60',sku:'QA-179',price:10000}),
  p('border',{size:'180×220×60'}),
  p('above',{size:'181×220×60'}),
  p('deep',{size:'179×220×61'}),
  p('dark',{color:'Графит'}),
  p('unknownSize',{size:''}),
  p('unknownPrice',{price:null}),
  p('kitchen',{name:'Кухонный гарнитур',paths:['kuhni:0'],rooms:['Кухня'],attributes:{opening:'Распашное',kitchenShape:'Прямая'}}),
  p('mixed',{color:'Графит',size:'220×220×60',variants:[
    {id:'light-large',color:'Светлый дуб',size:'220×220×60'},
    {id:'dark-small',color:'Графит',size:'175×220×60'},
  ]}),
  p('validVariant',{color:'Графит',size:'220×220×60',variants:[
    {id:'light-small',color:'Светлый дуб',size:'180×220×60',price:11000},
  ]}),
]
const group=id=>groups.find(g=>g.id===id)
const query=x=>new URLSearchParams(x)
const run=(q,g,ps=fixtures)=>filterCatalog(ps,groups,query(q),g,0,sets)
const ids=r=>r.results.map(x=>x.id)
const has=(r,id)=>assert.ok(ids(r).includes(id),id+' should be present')
const lacks=(r,id)=>assert.ok(!ids(r).includes(id),id+' should be absent')

{
  const result=run({q:'Светлый шкаф в спальню шириной до 180 см'})
  for(const id of ['below','border','deep','unknownPrice','validVariant']) has(result,id)
  for(const id of ['above','dark','unknownSize','kitchen','mixed']) lacks(result,id)
  assert.equal(result.results.find(x=>x.id==='validVariant').selectedVariantId,'light-small')
  assert.equal(result.results.find(x=>x.id==='validVariant').matchedPrice,11000)
  assert.equal(result.parsed.category,'shkafy')
  assert.equal(result.parsed.room,'Спальня')
  assert.equal(result.parsed.tone,'light')
}
assert.equal(parseQuery('ширина до 1,8 м').constraints[0].value,180)
assert.equal(parseQuery('высота до 2500 мм').constraints[0].value,250)
assert.deepEqual(parseQuery('до 180×220×60 см').constraints.map(x=>[x.key,x.op,x.value]),[['width','max',180],['height','max',220],['depth','max',60]])
assert.equal(parseQuery('цена до 30 000 руб.').constraints[0].value,30000)
assert.equal(parseQuery('ширина от 180 см').constraints[0].op,'min')
assert.equal(parseQuery('шириной 180 см').constraints[0].op,'exact')
assert.equal(parseQuery('ширина меньше 180 см').constraints[0].op,'lt')
assert.deepEqual(ids(run({q:'QA-179'})),['below'])
assert.match(run({q:'irfa'}).corrected,/шкаф/)
has(run({q:'шкап'}),'below')
assert.ok(run({q:'тумба под телевизор'},undefined,demo).results.some(x=>x.name==='Модульная ТВ-зона'))
assert.equal(run({q:'безнадёжныйбессмысленныйзапрос'}).results.length,0)
{
  const result=run({fit:'1',width:'180',height:'220',depth:'60',color:'Светлый дуб'},group('shkafy'))
  for(const id of ['below','border','validVariant','unknownPrice'])has(result,id)
  for(const id of ['above','deep','dark','unknownSize','mixed'])lacks(result,id)
}
assert.equal(run({fit:'1',width:'180'}).incompleteFit,true)
assert.equal(run({fit:'1',width:'180'}).results.length,0)
{
  const result=run({color:'Светлый дуб',width:'180',price:'11000',doors:'2'},group('shkafy'))
  assert.deepEqual(ids(result),['below','validVariant'])
}
assert.deepEqual(ids(run({doors:'3'},group('shkafy'))),[])
assert.deepEqual(ids(run({doors:'3',kitchenShape:'Прямая'},group('kuhni'))),['kitchen'])
assert.deepEqual(ids(run({set:'1'})),fixtures.map(x=>x.id))
assert.equal(run({set:'0'}).results.length,0)
{
  const r=run({sort:'Сначала дешевле'})
  assert.equal(r.results.at(-1).id,'unknownPrice')
  assert.equal(r.results[0].id,'below')
}
assert.equal(candidates(p('explicitNull',{variants:[{id:'quote',price:null}]}))[1].price,null)
assert.equal(candidates(p('unknownVariantPrice',{variants:[{id:'quote'}]}))[1].price,null)
assert.equal(run({q:'шкаф-купе'},undefined,demo).results[0].name,'Шкаф-купе с зеркалом')
assert.equal(run({width:'120'},undefined,demo).results.length,3)
console.log('OK: natural-language search, Russian inflection, values/units, exact SKU, layout/typos/TV synonym, variant isolation, price, category facets, dimensional fit and legacy URLs')

const render = (q,g,ps=demo) => listing(ps,g,0,new URLSearchParams(q),g?.name||'Каталог мебели',defaults)
const recognized=render({q:'Светлый шкаф в спальню шириной до 180 см'})
assert.match(recognized,/Найдено моделей — 0/)
assert.match(recognized,/Ширина до 180 см/)
assert.match(recognized,/Сбросить фильтры/)
assert.match(recognized,/Категория: Шкафы/)
const sample=render({width:'120'},groups.find(g=>g.id==='shkafy'))
assert.match(sample,/Найдено моделей — 1/)
assert.match(sample,/name="fit"/)
assert.match(sample,/id="catalog-sort"/)
assert.match(sample,/name="width" value="120"/)
assert.match(sample,/Дополнительные фильтры появятся/)
const product={...demo[0],attributes:{doors:'2',opening:'Распашное'},variants:[{id:'sample1',color:'Графит',size:'180×240×60',price:12000}]}
const selected=render({width:'180',color:'Графит',doors:'2'},groups[0],[product])
assert.match(selected,/Найдено моделей — 1/)
assert.match(selected,/variant=sample1/)
assert.match(selected,/name="doors"/)
assert.match(selected,/12.000 ₽/u)
assert.doesNotMatch(render({q:'<script>alert(1)</script>'}),/<script>alert\(1\)/)
console.log('OK: SSR catalogue, interpreted filters, category options, preserved sort query, selected variant card and escaping')

// Exercise the integrated route against a disposable SQLite directory and
// actual product creation API. No real contacts, data, or network endpoints.
const {spawn}=await import('node:child_process')
const {once}=await import('node:events')
const {mkdtempSync,rmSync,readFileSync}=await import('node:fs')
const {tmpdir}=await import('node:os')
const {join}=await import('node:path')
const {randomBytes}=await import('node:crypto')
const {fileURLToPath}=await import('node:url')
const dest=mkdtempSync(join(tmpdir(),'furniture-search-qa-'))
const port=String(22000+Math.floor(Math.random()*2000))
const origin='http://127.0.0.1:'+port
const password=randomBytes(24).toString('hex')
const child=spawn(process.execPath,[fileURLToPath(new URL('server.mjs',import.meta.url))],{
  env:{...process.env,NODE_ENV:'development',PORT:port,DATA_DIR:dest,HOST:'127.0.0.1',ADMIN_PASSWORD:password},
  stdio:['ignore','pipe','inherit'],windowsHide:true,
})
try{
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Сервер не запустился')})])
  const get=async path=>{const r=await fetch(origin+path);assert.equal(r.status,200,path);return r.text()}
  const path='/catalog?q='+encodeURIComponent('Светлый шкаф в спальню шириной до 180 см')
  const baseline=await get(path)
  assert.match(baseline,/Найдено моделей — 0/)
  assert.match(baseline,/Ширина до 180 см/)
  const login=await fetch(origin+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})})
  assert.equal(login.status,200)
  const cookie=login.headers.get('set-cookie').split(';')[0]
  const post=async(path,body)=>{
    const r=await fetch(origin+'/api/'+path,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
    const out=await r.json();assert.equal(r.status,200,JSON.stringify(out));return out
  }
  const {src}=await post('upload',{file:'data:image/webp;base64,'+readFileSync(new URL('./public/0.webp',import.meta.url)).toString('base64')})
  for(const [name,w,color] of [['QA slim',179,'Светлый дуб'],['QA border',180,'Светлый дуб'],['QA wide',181,'Светлый дуб'],['QA dark',180,'Графит']])
    await post('item',{name:'Шкаф '+name,kind:'product',live:true,images:[src],paths:['shkafy:0'],rooms:['Спальня'],sets:[],size:w+'×220×60',color,sku:name,attributes:{doors:'2',opening:'Распашное'}})
  const hit=await get(path)
  assert.match(hit,/Найдено моделей — 2/)
  assert.match(hit,/Шкаф QA slim/)
  assert.match(hit,/Шкаф QA border/)
  const body=hit.split('<script type="application/json" id="state">')[0]
  assert.doesNotMatch(body,/Шкаф QA wide|Шкаф QA dark/)
  const fitted=await get('/catalog/shkafy?fit=1&width=180&height=220&depth=60&doors=2&color='+encodeURIComponent('Светлый дуб'))
  assert.match(fitted,/Найдено моделей — 2/)
  assert.match(await get('/catalog/shkafy'),/Найдено моделей — 8/)
  assert.match(await get('/img/search.mjs'),/export function initSearch/)
  console.log('OK: real HTTP pages + API fixture insertion + natural search + fit + category facets + reset + JS module.')
}finally{
  child.kill()
  if(child.exitCode===null && child.signalCode===null)await once(child,'exit')
  rmSync(dest,{recursive:true,force:true})
}
