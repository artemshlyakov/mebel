import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { groups, rooms, defaults } from './data.mjs'
const pw = randomBytes(20).toString('hex')
const data = mkdtempSync(join(tmpdir(), 'furniture-test-'))
const port = String(12000 + Math.floor(Math.random() * 20000))
const host = 'http://127.0.0.1:' + port
const run = async (prod) => {
  const child = spawn(process.execPath, [fileURLToPath(new URL('server.mjs', import.meta.url))], {
    env: {
      ...process.env,
      PORT: port,
      ADMIN_PASSWORD: pw,
      NODE_ENV: prod ? 'production' : 'development',
      DATA_DIR: data,
      HOST: '127.0.0.1',
      SITE_URL: 'https://shop.example.invalid',
    },
    stdio: ['ignore', 'pipe', 'inherit'],
    windowsHide: true,
  })
  try {
    await Promise.race([
      once(child.stdout, 'data'),
      once(child, 'exit').then(() => {
        throw Error('Ошибка запуска')
      }),
    ])
    let cookie = ''
    const get = async (path, status = 200) => {
      const res = await fetch(host + path, { headers: { cookie } })
      assert.equal(res.status, status, path)
      return res.text()
    }
    const post = async (path, body, status = 200) => {
      const res = await fetch(host + '/api/' + path, {
        method: 'POST',
        headers: { cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      assert.equal(res.status, status, path + ' ' + JSON.stringify(json))
      if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0]
      return json
    }
    const home = await get('/')
    const hero = home.match(/<section class="hero"[\s\S]*?<\/section>/)?.[0]
    assert.ok(hero)
    assert.equal(hero.match(/<img /g)?.length, 1)
    assert.doesNotMatch(hero, /data-slide|<button|slidebar|arrows/)
    assert.match(hero, /interior-tall.webp/)
    assert.match(hero, /<em>созданная<\/em>/)
    assert.equal(hero.match(/href="\/catalog\//g)?.length, 3)
    // The requested footer now links to «Мебель на заказ»; the hero is still free of extra promotions.
    assert.doesNotMatch(hero, /project-label|Обсудить проект|Мебель на заказ|class="final"|class="split"/)
    assert.equal(home.match(/Рассчитать стоимость/g)?.length, 1)
    assert.match(home, /class="tile" href="\/catalog\/stoly"/)
    const panel = home.split('id="catalog-panel"')[1].split('id="site-panel"')[0]
    assert.equal(panel.match(/data-catalog-category=/g)?.length, groups.length)
    for (const g of groups) assert.ok(panel.includes('id="mega-'+g.id+'"'))
    assert.doesNotMatch(panel, /Обсудить проект|Рассчитать стоимость|\/contacts|\/custom/)
    assert.doesNotMatch(await get('/catalog?q=zzzzz'), /Обсудить проект|Рассчитать стоимость/)
    assert.match(await get('/custom'), /id="studio-custom"/)
    assert.match(await get('/contacts'), /Обсудить проект/)
    const gallery = home.match(/<nav class="room-gallery"[\s\S]*?<\/nav>/)?.[0]
    assert.ok(gallery)
    const miniatures = [...gallery.matchAll(/src="(\/img\/room-[a-z]+\.webp)"/g)].map((m) => m[1])
    assert.equal(new Set(miniatures).size, rooms.length)
    for (const [i, name] of rooms.entries()) {
      const path = '/catalog?room=' + encodeURIComponent(name)
      assert.ok(gallery.includes('href="' + path + '"'))
      await get(miniatures[i])
      const page = await get(path)
      assert.ok(page.includes('<h1>' + name + '</h1>') && page.includes(miniatures[i]))
    }
    for (const asset of [
      'front.css',
      'cormorant-latin.woff2',
      'cormorant-cyrillic.woff2',
      'prata-cyrillic.woff2',
      'prata-latin.woff2',
      'interior.webp',
      'interior-tall.webp',
    ])
      await get('/img/' + asset)
    assert.match(home, /<body class="dark-page">/)
    assert.match(home, /<h2>Частые <em>вопросы<\/em><\/h2>/)
    assert.doesNotMatch(home, /<h2>(Материалы и цвета|О фабрике|Как заказать мебель)<\/h2>/)
    assert.match(await get('/catalog'), /<body class="catalog-page">/)
    await get('/admin')
    await get('/api/manage', 401)
    await post('settings', {}, 401)
    await post('login', { password: 'test' }, 401)
    await post('login', { password: pw })
    if (!prod) {
      assert.match(home, /demo-0/)
      const variant = await get('/product/demo-0?variant=graphite-demo')
      assert.match(variant, /data-selected-variant="graphite-demo"/)
      assert.match(variant, /Графитовый фасад/)
      for (const media of ['/img/demo-graphite.webp','/img/demo-open.webp']) {
        const response=await fetch(host+media);assert.ok(response.ok)
        assert.equal(response.headers.get('Content-Type'),'image/webp')
      }
      for (const g of groups) {
        await get('/catalog/' + g.id)
        for (const i of g.subs.keys()) await get('/catalog/' + g.id + '/' + (i + 1))
      }
      for (const r of rooms)
        assert.match(await get('/catalog?room=' + encodeURIComponent(r)), /class="card product-card"/)
      for (const id of [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15]) await get('/product/demo-' + id)
      await get('/catalog/unknown', 404)
      await get('/product/demo-7', 404)
      assert.match(await get('/catalog?width=120'), /Найдено моделей — 3/)
      assert.match(await get('/catalog?q=шкаф-купе'), /Шкаф-купе с зеркалом/)
      for (const p of [
        'custom',
        'payment',
        'delivery',
        'contacts',
        'help',
        'privacy',
        'designers',
        'about',
        'compare',
        'favorites',
        'cart',
        'robots.txt',
        'sitemap.xml',
      ])
        await get('/' + p)
      console.log('OK: 16 groups / 119 subcategories / 9 rooms / 15 products / filters / pages')
    } else {
      assert.doesNotMatch(
        home,
        /demo-|<h2>(Популярные решения|Реализованные проекты|Рекомендуемая мебель|Как заказать мебель|Материалы и цвета)<\/h2>/,
      )
      await get('/product/demo-0', 404)
      await get('/img/demo-graphite.webp',404)
      await get('/img/demo-open.webp',404)
      const lead = {
        name: 'Тест',
        contact: 'qa@example.invalid',
        kind: 'Расчёт',
        consent: 'on',
        items: [],
        utm_campaign: 'test',
      }
      await post('lead', lead, 403)
      await post('settings', { ...defaults, acceptLeads: true }, 400)
      const s = {
        ...defaults,
        brand: 'QA <script>',
        legal: 'Тестовые данные',
        privacy: 'Тестовый текст',
        acceptLeads: true,
      }
      await post('settings', s)
      assert.match(await get('/'), /QA &lt;script&gt;/)
      const file =
        'data:image/webp;base64,' +
        readFileSync(new URL('./public/0.webp', import.meta.url)).toString('base64')
      await post('upload', { file: 'invalid' }, 400)
      const { src } = await post('upload', { file })
      await get(src)
      const item = {
        kind: 'product',
        live: false,
        images: [src],
        name: 'QA oak',
        size: '45×90×30',
        paths: ['stoly:0', 'kabinet:0'],
        rooms: [rooms[1], rooms[2]],
        sets: ['Новинки'],
        price: 1234,
      }
      const { id } = await post('item', item)
      await get('/product/' + id, 404)
      await post('item', { ...item, id, live: true })
      for (const path of [
        '/',
        '/catalog/stoly/1',
        '/catalog/kabinet',
        '/catalog?room=Кухня',
        '/catalog?room=Гостиная',
        '/catalog?q=oak',
        '/product/' + id,
      ])
        assert.match(await get(path), /QA oak/)
      assert.match(await get('/sitemap.xml'), new RegExp('/product/' + id))
      assert.doesNotMatch(await get('/catalog?price=1000'), /class="card product-card"/)
      await post('lead', { ...lead, consent: '' }, 400)
      await post('lead', { ...lead, items: [{ id: 'demo-1', count: 1 }] }, 400)
      const result = await post('lead', { ...lead, file, items: [{ id, count: 2, price: 1 }] })
      const { leads } = JSON.parse(await get('/api/manage'))
      assert.equal(leads.at(0).doc.items[0].price, 1234)
      assert.equal(leads.at(0).doc.utm_campaign, 'test')
      await get('/api/file/' + result.id)
      await post('status', { id: result.id, status: 'В работе' })
      assert.equal(JSON.parse(await get('/api/manage')).leads[0].status, 'В работе')
      await post('remove', { id })
      await get('/product/' + id, 404)
      await post('logout', {})
      await get('/api/file/' + result.id, 401)
      console.log(
        'OK: public mode, authentication, CMS, publication, price, lead, sketch access, status, sitemap',
      )
    }
  } finally {
    child.kill()
    if (child.exitCode === null && child.signalCode === null) await once(child, 'exit')
  }
}
await run(false)
await run(true)
