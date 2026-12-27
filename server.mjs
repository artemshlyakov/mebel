import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, extname, resolve } from 'node:path'
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { render } from './pages.mjs'
import { exportSheet, importSheet } from './admin-sheet.mjs'
import { defaults, groups, rooms, sets, demo, pages } from './data.mjs'
const env = process.env,
  dev = env.NODE_ENV !== 'production'
const root = fileURLToPath(new URL('.', import.meta.url)),
  data = resolve(env.DATA_DIR || join(root, dev ? 'storage' : 'production-data'))
const port = Number(env.PORT || 3210),
  origin = dev ? 'http://127.0.0.1:' + port : env.SITE_URL
if (!dev && (!/^https:\/\/[^/]+$/.test(origin) || (env.ADMIN_PASSWORD || '').length < 16))
  throw Error('Нужны SITE_URL (https, без / в конце) и ADMIN_PASSWORD от 16 символов')
const random = () => randomBytes(24).toString('hex')
const hash = (x) => createHash('sha256').update(x).digest()
mkdirSync(join(data, 'media'), { recursive: true })
const pw = join(data, 'local-password.txt')
if (dev && !env.ADMIN_PASSWORD && !existsSync(pw)) writeFileSync(pw, random().slice(0, 24), { mode: 0o600 })
const secret = hash(env.ADMIN_PASSWORD || readFileSync(pw, 'utf8').trim())
if (!dev && existsSync(pw))
  throw Error('Для публикации укажите отдельный DATA_DIR без локального пароля и тестовых заявок')
const db = new DatabaseSync(join(data, 'store.sqlite'))
db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS items(id TEXT PRIMARY KEY,doc TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY,doc TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY AUTOINCREMENT,created TEXT DEFAULT CURRENT_TIMESTAMP,status TEXT DEFAULT 'Новая',doc TEXT NOT NULL,file BLOB,mime TEXT);
 CREATE TABLE IF NOT EXISTS lead_requests(token TEXT PRIMARY KEY,payload TEXT NOT NULL,lead_id INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS events(day TEXT,name TEXT,n INTEGER DEFAULT 1,PRIMARY KEY(day,name));`)
const sql = (x) => db.prepare(x)
const layoutDefaults = {
  mobileCover:'', sectionOrder:['catalog','rooms','sets','projects','faq'], sectionHidden:[],
  sectionTitles:{}, actionsText:{}, roomImages:{}, categoryImages:{}, interiorScenes:[], designerResources:[],
}
const settings = () => ({
  ...defaults, ...layoutDefaults,
  ...JSON.parse(sql('SELECT doc FROM settings WHERE id=1').get()?.doc || '{}'),
})
const items = () =>
  sql('SELECT doc FROM items ORDER BY rowid DESC')
    .all()
    .map((row) => JSON.parse(row.doc))
const products = () =>
  items()
    .filter((x) => x.kind === 'product' && x.live)
    .concat(dev ? demo : [])
const enabled = (s) => dev || (s.acceptLeads && s.legal && s.privacy && s.privacy !== defaults.privacy)
const sessions = new Map(),
  rates = new Map()
function demand(ok, message = 'Проверьте заполнение полей', code = 400) {
  if (!ok) throw Object.assign(Error(message), { codeHTTP: code })
}
function limit(key, n) {
  const a = rates.get(key) || { until: Date.now() + 600000, count: 0 }
  if (a.until < Date.now()) {
    a.until = Date.now() + 600000
    a.count = 0
  }
  rates.set(key, a)
  demand(++a.count <= n, 'Слишком много попыток. Попробуйте позже.', 429)
}
setInterval(() => {
  for (let [k, v] of rates) if (v.until < Date.now()) rates.delete(k)
  for (let [k, v] of sessions) if (v < Date.now()) sessions.delete(k)
}, 60000).unref()
function clean(x, max = 200) {
  demand(typeof (x ?? '') === 'string' && (x || '').length <= max)
  return (x || '').trim()
}
const imgType = (b) =>
  b?.length > 20 &&
  (b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
    ? 'png'
    : b.subarray(0, 3).toString('hex') === 'ffd8ff'
      ? 'jpg'
      : b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP'
        ? 'webp'
        : '')
const mime = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
}
function fileData(x, attachment=false) {
  const b = Buffer.from(clean(x, 7500000).split(',')[1] || '', 'base64'),
    ext = imgType(b)|| (attachment && b.subarray(0,5).toString('ascii')==='%PDF-'?'pdf':'')
  demand(ext && b.length <= 5242880, attachment?'Прикрепите JPEG, PNG, WebP или PDF до 5 МБ':'Прикрепите JPEG, PNG или WebP до 5 МБ')
  return { b, ext }
}
function validMedia(x) {
  return /^\/media\/[a-f0-9]{48}\.(jpg|webp|png)$/.test(x) && existsSync(join(data, x))
}
const mapFields = (x, allowed, transform) => {
  demand(x && typeof x === 'object' && !Array.isArray(x))
  const out = {}
  for(const [k,v] of Object.entries(x)) {
    demand(allowed.includes(k))
    const value=transform(v)
    if(value !== '') out[k]=value
  }
  return out
}
function saveSettings(raw) {
  raw={...settings(), ...raw}
  const s = {}
  for (const [k, v] of Object.entries(defaults))
    s[k] = typeof v === 'boolean' ? raw[k] === true : clean(raw[k] ?? v, 12000)
  s.mobileCover=clean(raw.mobileCover)
  demand(!s.mobileCover || validMedia(s.mobileCover))
  for (const k of ['sectionOrder','sectionHidden']) {
    demand(Array.isArray(raw[k]) && raw[k].every(v=>layoutDefaults.sectionOrder.includes(v)))
    s[k]=[...new Set(raw[k])]
  }
  s.sectionOrder.push(...layoutDefaults.sectionOrder.filter(k=>!s.sectionOrder.includes(k)))
  for(const [k,allowed] of Object.entries({sectionTitles:layoutDefaults.sectionOrder,actionsText:['browse','estimate','contact','cart','request']}))
    s[k]=mapFields(raw[k],allowed,v=>clean(v,100))
  for(const [k,allowed] of Object.entries({roomImages:rooms,categoryImages:groups.map(g=>g.id)}))
    s[k]=mapFields(raw[k],allowed,v=>{demand(!v || validMedia(v));return clean(v)})
  demand(Array.isArray(raw.interiorScenes)&&raw.interiorScenes.length<=40&&Array.isArray(raw.designerResources)&&raw.designerResources.length<=50)
  s.interiorScenes=raw.interiorScenes.map(x=>{
    const title=clean(x.title,140),image=clean(x.image,200)
    demand(title && (validMedia(image)||(/^\/img\/[A-Za-z0-9_-]+\.(webp|png|jpg)$/.test(image)&&existsSync(join(root,'public',image.slice(5))))),'Проверьте изображение интерьера')
    demand(Array.isArray(x.hotspots??[])&&(x.hotspots??[]).length<=25)
    return {title,image,description:clean(x.description,1000),hotspots:(x.hotspots??[]).map(h=>{
      const id=clean(h.id,80), px=Number(h.x),py=Number(h.y)
      demand(/^[0-9a-f]{14}$/.test(id)&&Number.isFinite(px)&&Number.isFinite(py)&&px>=0&&px<=100&&py>=0&&py<=100,'Проверьте точки интерьера')
      return {id,x:px,y:py}
    })}
  })
  s.designerResources=raw.designerResources.map(x=>{
    const title=clean(x.title,180),url=clean(x.url,1800)
    demand(title&&(validMedia(url)||/^https:\/\/[^\s]+$/.test(url)),'Проверьте ссылку на материал')
    return {title,url,description:clean(x.description,800)}
  })
  for (const k of ['primary', 'accent', 'paper']) demand(/^#[0-9a-f]{6}$/i.test(s[k]))
  for (const k of ['logo', 'favicon', 'cover']) demand(!s[k] || validMedia(s[k]))
  demand(s.brand && s.city && s.slogan && /^\d{0,14}$/.test(s.metrika) && /^[\w-]*$/.test(s.verification))
  if (s.acceptLeads)
    demand(
      s.legal && s.privacy && s.privacy !== defaults.privacy,
      'Укажите реквизиты и замените тестовый текст обработки данных',
    )
  sql('INSERT OR REPLACE INTO settings VALUES(1,?)').run(JSON.stringify(s))
}
const attrKeys=['doors','opening','mirror','construction','filling','kitchenShape','kitchenLength','facadeMaterial','surface','island','bedSize','lift','drawers','headboard']
const variantKeys=['label','color','body','facade','handles','mirror','filling','size','material','configuration']
const validPrice = x => x===null || (Number.isSafeInteger(x)&&x>0)
const validSize = x => !x || (/^\d{1,4}×\d{1,4}×\d{1,4}$/.test(x)&&x.split('×').every(v=>Number(v)>0))
function makeItem(x) {
  const doc = {
    id: x.id || random().slice(0, 14),
    live: x.live === true,
    kind: x.kind,
    price: x.price ? Number(x.price) : null,
  }
  demand(/^[0-9a-f]{14}$/.test(doc.id) && ['product', 'project', 'factory'].includes(x.kind))
  for (let k of ['name', 'size', 'material', 'color', 'style', 'collection', 'features', 'description'])
    doc[k] = clean(x[k], k === 'description' || k === 'features' ? 5000 : 160)
  for (let k of ['rooms', 'paths', 'images', 'sets']) {
    demand(Array.isArray(x[k]))
    doc[k] = [...new Set(x[k])]
  }
  demand(
    doc.images.every(validMedia) && doc.images.length <= 12 && doc.name && (!doc.live || doc.images.length),
    'Для публикации нужны название и хотя бы одно изображение',
  )
  demand(validPrice(doc.price), 'Проверьте цену')
  doc.sku=clean(x.sku,100)
  if(doc.sku&&doc.kind==='product') demand(!items().some(p=>p.kind==='product'&&p.sku===doc.sku&&p.id!==doc.id),'Артикул уже существует')
  doc.attributes=mapFields(x.attributes??{},attrKeys,v=>clean(v,140))
  doc.imageLabels=mapFields(x.imageLabels??{},doc.images,v=>clean(v,100))
  demand(Array.isArray(x.variants??[]) && (x.variants??[]).length<=80)
  const variantIds=new Set()
  doc.variants=(x.variants??[]).map(v=>{
    demand(v && typeof v === 'object')
    const variant={id:clean(v.id,60)||random().slice(0,14)}
    demand(/^[A-Za-z0-9_-]+$/.test(variant.id)&&!variantIds.has(variant.id),'Проверьте идентификаторы вариантов')
    variantIds.add(variant.id)
    for(const k of variantKeys) variant[k]=clean(v[k],160)
    variant.image=clean(v.image,200)
    variant.price=v.price===null||v.price===''||v.price===undefined?null:Number(v.price)
    demand(variant.label && validSize(variant.size) && validPrice(variant.price) && (!variant.image||validMedia(variant.image)),'Проверьте данные варианта')
    return variant
  })
  demand(doc.rooms.every((a) => rooms.includes(a)) && doc.sets.every((a) => sets.includes(a)))
  demand(doc.paths.every((k) => groups.some((g) => g.subs.some((_, i) => g.id + ':' + i === k))))
  if (doc.kind === 'product')
    demand(
      doc.paths.length && validSize(doc.size),
      'Выберите категорию и проверьте размеры',
    )
  doc.updatedAt=new Date().toISOString()
  return doc
}
const persistItem=doc=>{sql('INSERT OR REPLACE INTO items VALUES(?,?)').run(doc.id,JSON.stringify(doc));return doc.id}
const saveItem=x=>persistItem(makeItem(x))
const getItem=id=>items().find(p=>p.id===id)
function inTransaction(fn) {
  db.exec('BEGIN IMMEDIATE')
  try {const result=fn();db.exec('COMMIT');return result} catch(err){db.exec('ROLLBACK');throw err}
}
function doImport(x) {
  demand(typeof x.file==='string' && x.file.length<=7500000,'Загрузите XLSX до 5 МБ')
  let rows
  try {rows=importSheet(Buffer.from(x.file.split(',').pop(),'base64'))}
  catch(err){demand(false,err.message||'Неверный XLSX')}
  const errors=[], docs=[], seen=new Set(), skus=new Set()
  rows.forEach((v,i)=>{
    try{
      demand(!v.error,v.error)
      demand(v.id||v.sku,'Для новой модели укажите артикул sku')
      const old=v.id?getItem(v.id):v.sku?items().find(p=>p.kind==='product'&&p.sku===v.sku):null
      demand(!v.id||!old||old.kind==='product','ID не относится к товару')
      if(v.sku) demand(!items().some(p=>p.kind==='product'&&p.sku===v.sku&&p.id!==old?.id),'Артикул уже существует')
      const doc=makeItem({...old,...v,images:v.images??old?.images??[],rooms:v.rooms??old?.rooms??[],sets:v.sets??old?.sets??[],variants:v.variants??old?.variants??[],kind:'product',live:false,id:old?.id||v.id||undefined})
      demand(!seen.has(doc.id)&&(!doc.sku||!skus.has(doc.sku)),'Повторяющийся ID или артикул');seen.add(doc.id);if(doc.sku)skus.add(doc.sku);docs.push(doc)
    }catch(err){errors.push({row:i+2,message:err.codeHTTP?err.message:'Ошибка данных'})}
  })
  if(x.commit===true && !errors.length) inTransaction(()=>docs.forEach(persistItem))
  return {count:docs.length,errors,committed:x.commit===true&&!errors.length}
}
function lead(x) {
  demand(enabled(settings()), 'Приём заявок пока закрыт', 403)
  const doc = { consent: true }
  for (const k of [
    'name',
    'contact',
    'region',
    'type',
    'size',
    'style',
    'kind',
    'comment',
    'contactMethod', 'materials', 'colors', 'projectType',
    'utm_source',
    'utm_campaign',
    'utm_medium',
    'utm_content',
    'utm_term',
    'yclid',
  ])
    doc[k] = clean(x[k], k === 'comment' ? 3000 : 200)
  demand(x.consent === 'on' && doc.name && ['Расчёт', 'Корзина', 'Обращение', 'Дизайнерам'].includes(doc.kind))
  demand(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(doc.contact) ||
      (/^[\d+() -]+$/.test(doc.contact) && /^\d{7,15}$/.test(doc.contact.replace(/\D/g, ''))),
    'Укажите телефон или электронную почту',
  )
  const ps = products()
  demand(Array.isArray(x.items) && x.items.length <= 100 && (doc.kind !== 'Корзина' || x.items.length))
  doc.items = x.items.map(({ id, count, variantId }) => {
    const p = ps.find((p) => p.id === id)
    demand(
      p && Number.isInteger(count) && count > 0 && count <= 99,
      'Модель или количество изменились. Обновите корзину.',
    )
    const variant=variantId?p.variants?.find(v=>v.id===variantId):null
    demand(!variantId||variant,'Вариант изменился. Обновите модель.')
    const conf=variant?Object.fromEntries(['id',...variantKeys].map(k=>[k,variant[k]??''])):null
    return { id,count,name:p.name,price:variant?variant.price:p.price,size:variant?.size||p.size,color:variant?.color||p.color,material:variant?.material||p.material, ...(conf?{variantId,variant:conf}:{}) }
  })
  if (!dev) demand(!doc.items.some((p) => p.id.startsWith('demo-')))
  const { b, ext } = x.file ? fileData(x.file,true) : {}
  return sql('INSERT INTO leads(doc,file,mime) VALUES(?,?,?)').run(
    JSON.stringify(doc),
    b || null,
    ext || null,
  ).lastInsertRowid
}
const events = ['catalog', 'product', 'search', 'heart', 'compare', 'cart', 'checkout', 'custom', 'lead']
function track(k) {
  if (events.includes(k))
    sql("INSERT INTO events(day,name) VALUES(date('now'),?) ON CONFLICT(day,name) DO UPDATE SET n=n+1").run(
      k,
    )
}
const service = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://mc.yandex.ru; script-src 'self' https://mc.yandex.ru; connect-src 'self' https://mc.yandex.ru wss://mc.yandex.ru; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
  )
  const send = (b, type = 'application/json; charset=utf-8', code = 200) => {
    if (typeof b === 'object' && !Buffer.isBuffer(b)) b = JSON.stringify(b)
    res.setHeader('Content-Type', type)
    if (typeof b === 'string' && b.length > 900 && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      res.setHeader('Content-Encoding', 'gzip')
      res.setHeader('Vary', 'Accept-Encoding')
      b = gzipSync(b)
    }
    res.writeHead(code)
    res.end(b)
  }
  try {
    const url = new URL(req.url, origin),
      path = url.pathname
    if (dev)
      demand(['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host), 'Неверный адрес', 403)
    const sid = (req.headers.cookie || '').match(/(?:^|; *)factory=([0-9a-f]{48})/)?.[1]
    const auth = () => demand(sessions.get(sid) > Date.now(), 'Войдите в систему', 401)
    if (req.method === 'POST') {
      demand(
        req.headers['content-type'] === 'application/json' &&
          (!req.headers.origin || req.headers.origin === (dev ? 'http://' + req.headers.host : origin)),
        'Запрос отклонён',
        403,
      )
      const ip =
        env.TRUST_PROXY === '1'
          ? req.headers['x-real-ip'] || req.socket.remoteAddress
          : req.socket.remoteAddress
      if (path === '/api/login') limit('login' + ip, 10)
      else if (path === '/api/lead') limit('lead' + ip, 15)
      else if (path === '/api/event') limit('event' + ip, 500)
      else auth()
      let size = 0,
        buf = []
      for await (let b of req) {
        size += b.length
        demand(size < 8000000, 'Слишком большой файл', 413)
        buf.push(b)
      }
      let x
      try {
        x = JSON.parse(Buffer.concat(buf).toString())
      } catch {
        demand(false)
      }
      demand(x && typeof x === 'object')
      switch (path) {
        case '/api/login': {
          demand(
            typeof x.password === 'string' && timingSafeEqual(hash(x.password), secret),
            'Неверный пароль',
            401,
          )
          const token = random()
          sessions.set(token, Date.now() + 8 * 3600000)
          res.setHeader(
            'Set-Cookie',
            'factory=' +
              token +
              '; HttpOnly; SameSite=Strict; Max-Age=28800; Path=/' +
              (dev ? '' : '; Secure'),
          )
          break
        }
        case '/api/logout':
          sessions.delete(sid)
          res.setHeader('Set-Cookie', 'factory=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict')
          break
        case '/api/lead': {
          const token=clean(x.requestId,80)
          demand(!token||/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(token),'Неверный идентификатор заявки')
          const payload=token?hash(JSON.stringify(x)).toString('hex'):''
          const id=inTransaction(()=>{
            if(token){
              const prior=sql('SELECT payload,lead_id FROM lead_requests WHERE token=?').get(token)
              if(prior){demand(prior.payload===payload,'Данные заявки изменились',409);return prior.lead_id}
            }
            const result=lead(x)
            if(token)sql('INSERT INTO lead_requests(token,payload,lead_id) VALUES(?,?,?)').run(token,payload,result)
            track('lead')
            return result
          })
          return send({ id })
        }
        case '/api/event':
          if (x.name !== 'lead') track(x.name)
          break
        case '/api/settings':
          saveSettings(x)
          break
        case '/api/item':
          return send({ id: saveItem(x) })
        case '/api/upload': {
          const { b, ext } = fileData(x.file),
            src = '/media/' + random() + '.' + ext
          writeFileSync(join(data, src), b)
          return send({ src })
        }
        case '/api/bulk-price': {
          demand(Array.isArray(x.ids)&&x.ids.length && x.ids.length<=500)
          const ids=[...new Set(x.ids)], price=x.price===''||x.price===null?null:Number(x.price)
          demand(validPrice(price),'Проверьте цену')
          const docs=ids.map(id=>getItem(id));demand(docs.every(p=>p?.kind==='product'))
          inTransaction(()=>docs.forEach(p=>persistItem({...p,price,updatedAt:new Date().toISOString()})))
          return send({count:docs.length})
        }
        case '/api/duplicate': {
          const item=getItem(x.id);demand(item,'Модель не найдена',404)
          return send({id:saveItem({...item,id:undefined,sku:'',live:false,name:item.name.slice(0,150)+' (копия)'})})
        }
        case '/api/import':
          return send(doImport(x))
        case '/api/status':
          demand(['Новая','В обработке','Ожидается информация','Расчёт подготовлен','Согласование','Завершена','Отменена','В работе','Закрыта'].includes(x.status))
          sql('UPDATE leads SET status=? WHERE id=?').run(x.status, Number(x.id))
          break
        case '/api/remove':
          sql('DELETE FROM items WHERE id=?').run(clean(x.id))
          break
        case '/api/erase':
          inTransaction(()=>{sql('DELETE FROM lead_requests WHERE lead_id=?').run(Number(x.id));sql('DELETE FROM leads WHERE id=?').run(Number(x.id))})
          break
        default:
          demand(false, 'Не найдено', 404)
      }
      return send({ ok: true })
    }
    demand(['GET', 'HEAD'].includes(req.method), 'Метод не поддерживается', 405)
    if(path==='/api/export'){
      auth()
      res.setHeader('Content-Disposition','attachment; filename="catalog.xlsx"')
      return send(exportSheet(items().filter(x=>x.kind==='product')), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    }
    const previewId=path.match(/^\/api\/preview\/([0-9a-f]{14})$/)?.[1]
    if(previewId){
      auth()
      const p=getItem(previewId); demand(p?.kind==='product','Модель не найдена',404)
      res.setHeader('X-Robots-Tag','noindex, nofollow')
      // Preview exact draft without publishing it or making its ID public.
      const [status,html]=render({s:settings(),ps:[p],features:[],origin,dev:true,url:new URL('/product/'+p.id,origin),admin:false})
      return send(html,'text/html; charset=utf-8',status)
    }
    if (path === '/api/manage') {
      auth()
      return send({
        settings: settings(),
        items: items(),
        leads: sql('SELECT id,created,status,doc,mime FROM leads ORDER BY id DESC')
          .all()
          .map((x) => ({ ...x, doc: JSON.parse(x.doc) })),
        stats: sql(
          "SELECT name,sum(n) n FROM events WHERE day>=date('now','-29 days') GROUP BY name",
        ).all(),
      })
    }
    if (/^\/api\/file\/\d+$/.test(path)) {
      auth()
      let f = sql('SELECT mime,file FROM leads WHERE id=?').get(Number(path.split('/').pop()))
      demand(f?.mime, 'Нет файла', 404)
      res.setHeader('Content-Disposition', 'attachment; filename="sketch.' + f.mime + '"')
      return send(Buffer.from(f.file), f.mime==='pdf'?'application/pdf':mime['.' + f.mime])
    }
    if (!dev && path.startsWith('/img/demo-')) demand(false, 'Нет файла', 404)
    if (/^\/(img|media)\/[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(path)) {
      const file = path.startsWith('/img/') ? join(root, 'public', path.slice(5)) : join(data, path)
      demand(Object.hasOwn(mime, extname(path)) && existsSync(file), 'Нет файла', 404)
      res.setHeader(
        'Cache-Control',
        'public, max-age=' + (/\.(css|mjs)$/.test(path) ? '0, must-revalidate' : '86400'),
      )
      return send(readFileSync(file), mime[extname(path)])
    }
    if (path === '/robots.txt')
      return send(
        dev
          ? 'User-agent: *\nDisallow: /'
          : `User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /cart\nDisallow: /compare\nDisallow: /favorites\nSitemap: ${origin}/sitemap.xml`,
        'text/plain',
      )
    const ps = products()
    if (path === '/sitemap.xml') {
      const links = [
        '/',
        '/custom',
        ...Object.keys(pages)
          .filter((k) => k !== 'privacy')
          .map((k) => '/' + k),
      ]
      if (ps.length) links.push('/catalog')
      for (const p of ps.filter((p) => !p.demo)) {
        links.push('/product/' + p.id)
        for (const k of p.paths) {
          const [id, i] = k.split(':')
          links.push('/catalog/' + id, '/catalog/' + id + '/' + (+i + 1))
        }
      }
      return send(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...new Set(links)].map((x) => '<url><loc>' + origin + x + '</loc></url>').join('')}</urlset>`,
        'application/xml',
      )
    }
    const s = settings()
    s.acceptLeads = !!enabled(s)
    if (!dev && s.privacy === defaults.privacy) s.privacy = 'Приём заявок закрыт.'
    const [status, html] = render({
      s,
      ps,
      features: items().filter((x) => x.live && x.kind !== 'product'),
      dev,
      origin,
      url,
      admin: path === '/admin',
    })
    send(html, 'text/html; charset=utf-8', status)
  } catch (err) {
    if (!err.codeHTTP) console.error(err.message)
    send({ error: err.codeHTTP ? err.message : 'Ошибка сервера' }, undefined, err.codeHTTP || 500)
  }
})
service.listen(port, dev ? '127.0.0.1' : env.HOST || '127.0.0.1', () =>
  console.log(origin, dev ? 'Локальная версия. Пароль администратора в ' + pw : ''),
)
