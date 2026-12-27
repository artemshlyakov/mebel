import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderCustom, renderInteriors, renderDesigners } from './studio-pages.mjs'
import { defaults, demo } from './data.mjs'

const custom=renderCustom(defaults,demo,new URLSearchParams('product=demo-4'))
assert.equal([...custom.matchAll(/data-step="\d+"/g)].length,6)
assert.match(custom,/data-model="demo-4"/)
assert.match(custom,/id="studio-project-form" method="post" action="\/api\/lead"/)
assert.match(custom,/type="submit" disabled hidden/)
const shown=renderInteriors(defaults,demo,[],true)
assert.equal([...shown.matchAll(/class="studio-hotspot"/g)].length,6)
assert.equal([...shown.matchAll(/href="\/product\/demo-\d+"/g)].length,6)
const absent=renderInteriors(defaults,[],[],false)
assert.match(absent,/Демонстрационная визуализация/)
assert.doesNotMatch(absent,/data-hotspot|data-save-scene|href="\/product\//)
const product={...demo[0],id:'verified',demo:false}
const scene=renderInteriors({...defaults,interiorScenes:[{title:'Проверенный интерьер',image:'/img/0.webp',hotspots:[{id:'verified',x:10,y:15},{id:'missing',x:40,y:40},{id:'verified',x:101,y:2}]}]},[product],[],false)
assert.equal([...scene.matchAll(/class="studio-hotspot"/g)].length,1)
assert.match(scene,/href="\/product\/verified"/)
assert.doesNotMatch(scene,/href="\/product\/missing"|Демонстрационная визуализация/)
const designer=renderDesigners(defaults,[],[])
assert.doesNotMatch(designer,/Библиотека файлов/)
assert.match(designer,/id="studio-designer-form" method="post" action="\/api\/lead"/)
assert.match(renderDesigners({...defaults,designerResources:[{title:'Тестовый ресурс',url:'https://example.invalid/test.pdf'}]},[],[]),/Библиотека файлов/)
assert.doesNotMatch(renderDesigners({...defaults,designerResources:[{title:'Неподтверждённая ссылка',url:'javascript:alert(1)'}]},[],[]),/Неподтверждённая ссылка/)
console.log('OK: 6-stage SSR, preserved product, demo vs real scenes, honest resource links, safe form method')

const data=mkdtempSync(join(tmpdir(),'studio-test-')), port=String(12000+Math.floor(Math.random()*20000)),pw=randomBytes(20).toString('hex'),host='http://127.0.0.1:'+port
const child=spawn(process.execPath,[fileURLToPath(new URL('server.mjs',import.meta.url))],{env:{...process.env,PORT:port,HOST:'127.0.0.1',NODE_ENV:'development',ADMIN_PASSWORD:pw,DATA_DIR:data},stdio:['ignore','pipe','inherit'],windowsHide:true})
try {
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Studio server failed')})])
 let cookie=''
 async function get(path,status=200){const res=await fetch(host+path,{headers:{cookie}});assert.equal(res.status,status,path);return res}
 async function post(name,x,status=200){const res=await fetch(host+'/api/'+name,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(x)});const result=await res.json();assert.equal(res.status,status,name+' '+JSON.stringify(result));if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];return result}
 for(const route of ['/custom','/interiors','/designers','/img/studio.css','/img/studio.mjs'])await get(route)
 assert.match(await (await get('/custom?product=demo-4')).text(),/data-model="demo-4"/)
 const common={name:'QA TEST',contact:'qa@example.invalid',contactMethod:'Электронная почта',region:'Владимир',consent:'on',items:[],comment:'Тестовая заявка'}
 const lead={...common,kind:'Расчёт',type:'Шкаф',size:'180 × 250 × 55',style:'Минимализм',materials:'МДФ',colors:'Дуб',items:[{id:'demo-0',count:1}],requestId:randomUUID()}
 await post('lead',{...lead,consent:''},400)
 const a=await post('lead',lead);assert.equal((await post('lead',lead)).id,a.id)
 await post('lead',{...lead,comment:'изменено'},409)
 const pdf=Buffer.from('%PDF-1.0\n% TEST\n%%EOF')
 const b=await post('lead',{...common,kind:'Дизайнерам',projectType:'Жилой интерьер',file:'data:application/pdf;base64,'+pdf.toString('base64'),requestId:randomUUID()})
 await get('/api/file/'+b.id,401);await post('login',{password:pw})
 const manage=await (await get('/api/manage')).json();assert.equal(manage.leads.length,2)
 const first=manage.leads.find(x=>x.id===a.id).doc,second=manage.leads.find(x=>x.id===b.id).doc
 assert.equal(first.size,'180 × 250 × 55');assert.equal(first.contactMethod,'Электронная почта');assert.equal(first.items[0].id,'demo-0');assert.equal(first.colors,'Дуб');assert.equal(second.kind,'Дизайнерам');assert.equal(second.projectType,'Жилой интерьер')
 const file=await get('/api/file/'+b.id);assert.equal(file.headers.get('Content-Type'),'application/pdf');assert.deepEqual(Buffer.from(await file.arrayBuffer()),pdf)
 console.log('OK: actual HTTP routes, consent required, request retry idempotency, exact lead fields, authenticated-only PDF attachment')
} finally { const done=once(child,'exit');child.kill();await done;rmSync(data,{recursive:true,force:true}) }
