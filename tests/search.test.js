import test from 'node:test'
import assert from 'node:assert/strict'
import { products, groups, rooms } from '../js/data.js'
import { findProducts } from '../js/search.js'
import { catalog } from '../js/catalog.js'

const search = (params, items = products) => findProducts(items, groups, new URLSearchParams(params))
const ids = (params, items) => search(params, items).results.map((row) => row.product.id)
const variants = (params, items) => search(params, items).results.map((row) => row.offer.variantId)

test('Категории, подкатегории и помещения соответствуют описаниям моделей', () => {
  for (const { id, name, subs } of groups) {
    const expected = products
      .filter((p) => p.paths.some((path) => path.startsWith(id + ':')))
      .map((p) => p.id)
    assert.deepEqual(ids({ group: id }), expected)
    assert.deepEqual(ids({ q: name }), expected)
    subs.forEach((_, sub) => {
      const expectedSub = products.filter((p) => p.paths.includes(id + ':' + sub)).map((p) => p.id)
      assert.deepEqual(ids({ group: id, sub }), expectedSub)
    })
  }
  for (const room of rooms) {
    assert.deepEqual(
      ids({ room }),
      products.filter((p) => p.rooms.includes(room)).map((p) => p.id),
    )
  }
})

test('Поиск понимает артикул, опечатки, неверную раскладку, варианты названия и назначение', () => {
  assert.deepEqual(ids({ q: 'demo012' }), ['demo-12'])
  assert.deepEqual(ids({ q: 'DEMO-999' }), [])
  assert.equal(search({ q: 'irfa' }).corrected, 'шкаф')
  assert.equal(ids({ q: 'шкап' })[0], 'demo-0')
  assert.equal(ids({ q: 'шкфа' })[0], 'demo-0')
  assert.deepEqual(ids({ q: 'тумба под телевизор' }), ['demo-5'])
  assert.deepEqual(ids({ q: 'шкаф на балкон' }), ['demo-15'])
  assert.deepEqual(ids({ q: 'шкаф купе с зеркалом' }), ['demo-12'])
  assert.deepEqual(ids({ q: 'неизвестныйтовар' }), [])
  assert.deepEqual(ids({ q: '!!!' }), [])
})

test('Измерения в запросе учитывают единицы, порядок осей и границы', () => {
  assert.deepEqual(ids({ q: 'ширина до 1,2 м' }), ids({ width: 120 }))
  assert.deepEqual(ids({ q: 'высота до 950 мм' }), ids({ height: 95 }))
  assert.deepEqual(ids({ q: 'до 120х240х50 см' }), ids({ width: 120, height: 240, depth: 50 }))
  assert.deepEqual(ids({ q: 'шкаф 2100 x 2400 x 620 мм' }), ['demo-12'])
  assert.deepEqual(ids({ q: 'светлый шкаф в спальню шириной до 210 см' }), ['demo-12'])
  assert.deepEqual(ids({ q: 'светлый шкаф в спальню шириной меньше 210 см' }), [])
  assert.deepEqual(ids({ q: 'комод шириной от 130 см глубиной 46 см' }), ['demo-11'])
  assert.deepEqual(ids({ width: 120 }), ['demo-9', 'demo-13', 'demo-15'])
  assert.deepEqual(ids({ width: 120 }, [{ ...products[0], size: '' }]), [])
})

test('Цвет, размер и материал проверяются у одного варианта, а карточка не дублируется', () => {
  assert.deepEqual(variants({ q: 'тёмный шкаф' }), ['graphite-demo'])
  assert.deepEqual(variants({ color: 'Графит', material: 'МДФ' }), ['graphite-demo'])
  const fixtures = [
    {
      ...products[0],
      size: '220×190×55',
      variants: [
        { id: 'narrow', color: 'Графит', size: '120×200×55' },
        { id: 'short', color: 'Графит', size: '200×150×55' },
      ],
    },
  ]
  assert.deepEqual(variants({ color: 'Графит' }, fixtures), ['narrow'])
  assert.deepEqual(variants({ width: 125, height: 160 }, fixtures), [])
  assert.deepEqual(variants({ height: 160 }, fixtures), ['short'])
  assert.deepEqual(variants({ q: 'песочный шкаф', width: 125 }, fixtures), [])
})

test('Сортировка сохраняет отбор и использует размеры выбранного варианта', () => {
  const narrow = ids({ width: 120, sort: 'narrow' })
  assert.deepEqual(narrow, ['demo-13', 'demo-9', 'demo-15'])
  assert.deepEqual(ids({ width: 120, sort: 'wide' }), narrow.reverse())
  assert.deepEqual(ids({ width: 120, sort: 'name' }), ['demo-15', 'demo-13', 'demo-9'])
})

test('Каталог экранирует пользовательский текст и передаёт выбранную отделку в карточку', () => {
  const html = catalog(new URLSearchParams({ q: '<img src=x onerror=alert(1)>' }))
  assert.doesNotMatch(html, /<img src=x/)
  assert.match(html, /&lt;img/)
  const variant = catalog(new URLSearchParams({ color: 'Графит' }))
  assert.match(variant, /variant=graphite-demo/)
  assert.match(variant, /demo-graphite.webp/)
})
