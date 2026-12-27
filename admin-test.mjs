import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync,readFileSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes,randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { exportSheet,importSheet } from './admin-sheet.mjs'
const data=mkdtempSync(join(tmpdir(),'furniture-admin-')), port=String(21000+Math.floor(Math.random()*8000))
const host='http://127.0.0.1:'+port, password=randomBytes(24).toString('hex')
const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('.',import.meta.url),env:{...process.env,PORT:port,DATA_DIR:data,NODE_ENV:'development',ADMIN_PASSWORD:password},stdio:['ignore','pipe','inherit']})
let cookie=''
async function req(path,body,status=200){
 const r=await fetch(host+path,{headers:{cookie,...(body===undefined?{}:{'content-type':'application/json'})},...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)})})
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 assert.equal(r.status,status,path+' '+(r.status!==status?await r.clone().text():''))
 return r
}
const json=async(path,body,status)=> (await req('/api/'+path,body,status)).json()
try{
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('server failed')})])
 await req('/api/export',undefined,401)
 await json('manage',undefined,401)
 await json('login',{password})
 const file='data:image/webp;base64,'+readFileSync(new URL('./public/0.webp',import.meta.url)).toString('base64')
 const {src}=await json('upload',{file}), {src:second}=await json('upload',{file})
 const item={kind:'product',live:false,images:[src,second],imageLabels:{[src]:'Внутреннее наполнение'},sku:'TEST-101',name:'Тестовый шкаф',size:'180×210×60',paths:['shkafy:0'],rooms:['Спальня'],sets:[],price:1234,attributes:{doors:'2',opening:'Раздвижной'},variants:[{id:'oak',label:'Дуб',color:'Дуб',size:'180×210×60',image:second,price:null},{id:'dark',label:'Графит',color:'Графит',price:1700}]}
 const {id}=await json('item',item)
 await req('/product/'+id,undefined,404)
 const preview=await req('/api/preview/'+id);assert.equal(preview.headers.get('x-robots-tag'),'noindex, nofollow')
 assert.match(await preview.text(),/Тестовый шкаф/)
 await json('item',{...item,id,images:[second,src],live:true})
 const {id:copy}=await json('duplicate',{id});assert.notEqual(id,copy)
 let manage=await json('manage')
 assert.equal(manage.items.find(p=>p.id===copy).live,false)
 assert.deepEqual(manage.items.find(p=>p.id===id).images,[second,src])
 await json('bulk-price',{ids:[id,copy],price:1777})
 manage=await json('manage');assert.equal(manage.items.find(p=>p.id===id).price,1777)
 const xlsx=Buffer.from(await (await req('/api/export')).arrayBuffer())
 assert.deepEqual(importSheet(xlsx).map(p=>p.id).sort(),[id,copy].sort())
 const importContent=exportSheet([{...item,id,name:'Импортировано',price:2000}]).toString('base64')
 assert.deepEqual(await json('import',{file:importContent}),{count:1,errors:[],committed:false})
 assert.match((await req('/product/'+id)).headers.get('content-type'),/text\/html/)
 assert.equal((await json('import',{file:importContent,commit:true})).committed,true)
 await req('/product/'+id,undefined,404)
 assert.equal((await json('import',{file:importContent,commit:true})).count,1)
 assert.equal((await json('manage')).items.length,2)
 const bad=exportSheet([{...item,id,price:-2}]).toString('base64')
 assert.equal((await json('import',{file:bad,commit:true})).errors[0].row,2)
 assert.equal((await json('manage')).items.find(p=>p.id===id).price,2000)
 await json('item',{...item,id,live:true})
 const pdf='data:application/pdf;base64,'+Buffer.from('%PDF-1.4\n% test fixture\n%%EOF').toString('base64')
 const request={requestId:randomUUID(),name:'QA',contact:'qa@example.invalid',kind:'Дизайнерам',consent:'on',contactMethod:'Email',materials:'Дерево',colors:'Дуб',projectType:'Квартира',items:[{id,count:1,variantId:'oak'},{id,count:2,variantId:'dark'}],file:pdf}
 const {id:lead}=await json('lead',request)
 assert.equal((await json('lead',request)).id,lead)
 await json('lead',{...request,comment:'изменение'},409)
 assert.equal((await json('manage')).leads.length,1)
 await json('status',{id:lead,status:'Расчёт подготовлен'})
 assert.equal((await req('/api/file/'+lead)).headers.get('content-type'),'application/pdf')
 const saved=(await json('manage')).leads.find(l=>l.id===lead)
 assert.equal(saved.status,'Расчёт подготовлен')
 assert.deepEqual(saved.doc.items.map(p=>[p.variantId,p.price]),[['oak',null],['dark',1700]])
 await json('settings',{mobileCover:src,sectionOrder:['rooms','catalog'],sectionHidden:['faq'],sectionTitles:{catalog:'Модели'},actionsText:{browse:'Посмотреть'},categoryImages:{shkafy:src},roomImages:{Спальня:second},interiorScenes:[{title:'Пример',image:src,hotspots:[{id,x:20,y:90}]}],designerResources:[{title:'Материал',url:'https://example.invalid/test.pdf'}]})
 const settings=(await json('manage')).settings
 assert.equal(settings.sectionOrder[0],'rooms');assert.equal(settings.mobileCover,src);assert.equal(settings.interiorScenes[0].hotspots[0].id,id)
 await json('logout',{})
 await req('/api/preview/'+copy,undefined,401);await req('/api/file/'+lead,undefined,401)
 console.log('OK: admin, draft preview auth, duplicate, bulk, Excel roundtrip + error validation, image order, variant lead prices, lead status, settings')
}finally{
 child.kill()
 if(child.exitCode===null&&child.signalCode===null)await once(child,'exit')
 rmSync(data,{recursive:true,force:true})
}
