import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { once } from 'node:events'
const pwd=randomBytes(24).toString('hex'), data=mkdtempSync(join(tmpdir(),'furniture-product-test-')), port=String(21000+Math.floor(Math.random()*20000))
const host='http://127.0.0.1:'+port, child=spawn(process.execPath,['server.mjs'],{cwd:new URL('.',import.meta.url),env:{...process.env,PORT:port,HOST:'127.0.0.1',NODE_ENV:'development',ADMIN_PASSWORD:pwd,DATA_DIR:data},stdio:['ignore','pipe','inherit']})
let cookie=''
async function get(path,status=200) {
 const r=await fetch(host+path,{headers:{cookie}}); assert.equal(r.status,status,path);return r.text()
}
async function post(path,payload,status=200) {
 const r=await fetch(host+'/api/'+path,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(payload)})
 const json=await r.json();assert.equal(r.status,status,path+': '+(json.error||''));if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return json
}
try {
 for(let i=0;i<80;i++) {
   if(child.exitCode!==null)throw Error('Не удалось запустить сервер')
   try { const r=await fetch(host);if(r.ok)break }catch{}
   if(i===79)throw Error('Сервер не отвечает')
   await delay(80)
 }
 await post('login',{password:pwd})
 const imgs=await Promise.all(['0','12','1'].map(async filename=>(await post('upload',{file:'data:image/webp;base64,'+readFileSync(new URL('public/'+filename+'.webp',import.meta.url)).toString('base64')})).src))
 const model={kind:'product',live:true,name:'Тестовый шкаф',sku:'qa-product-check',size:'180×240×60',color:'Светлый дуб',material:'МДФ',price:12000,description:'Только тестовая запись',images:imgs.slice(0,2),imageLabels:{[imgs[1]]:'Открытые дверцы'},paths:['shkafy:1'],rooms:['Спальня'],sets:[],attributes:{doors:'2'},
 variants:[{id:'dark',label:'Графит',color:'Графит',body:'Графит',facade:'Графит',size:'180×240×60',image:imgs[2],price:14000},{id:'oak',label:'Дуб',color:'Светлый дуб',size:'181×240×60',price:null}]}
 const {id}=await post('item',model)
 const path='/product/'+id
 const next=await get(path+'?variant=dark')
 assert.match(next,/data-selected-variant="dark"/)
 assert.ok(next.includes(imgs[2]))
 assert.match(next,/14.?000 ₽/)
 assert.match(next,/data-cart="[^"]+" data-variant="dark"/)
 assert.match(next,/Открытые дверцы/)
 assert.match(next,/Артикул qa-product-check/)
 assert.match(next,/Количество дверей/)
 const fallback=await get(path+'?variant=oak')
 assert.match(fallback,/Фото выбранного варианта пока не добавлено/)
 assert.match(fallback,/По запросу/)
 assert.match(fallback,/181 × 240 × 60 см/)
 const base=await get(path+'?variant=unknown')
 assert.match(base,/data-selected-variant=""/)
 assert.match(base,/12.?000 ₽/)
 const catalog=await get('/catalog?q=qa-product-check')
 assert.ok(catalog.includes(id))
 assert.match(catalog,/data-quick-view=/)
 await get('/img/product.mjs')
 await get('/img/product.css')
 const lead={name:'QA тест',contact:'qa@example.invalid',kind:'Корзина',consent:'on',items:[{id,count:1,variantId:'dark'},{id,count:2,variantId:'oak'}]}
 const created=await post('lead',lead)
 const manage=JSON.parse(await get('/api/manage'))
 const record=manage.leads.find(v=>v.id===created.id)
 const doc=typeof record.doc==='string'?JSON.parse(record.doc):record.doc||record
 assert.deepEqual(doc.items.map(x=>[x.variantId,x.price,x.count]),[['dark',14000,1],['oak',null,2]])
 await post('lead',{...lead,items:[{id,count:1,variantId:'missing'}]},400)
 await post('item',{...model,id,live:false})
 await get(path,404)
 console.log('OK: HTTP страницы, вариант и фото, цена по запросу, точные позиции заявки, отказ для несуществующего варианта и скрытого товара')
} finally {
 child.kill();if(child.exitCode===null)await once(child,'exit')
 rmSync(data,{recursive:true,force:true})
}
