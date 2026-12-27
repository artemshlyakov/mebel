import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { groups, rooms, products, resolve } from '../js/data.js'
import { picture } from '../js/assets.js'
import { productUrl } from '../js/ui.js'

test('У всех моделей есть существующая категория, помещение и локальные фото', () => {
  const paths = new Set(groups.flatMap((g) => g.subs.map((_, i) => g.id + ':' + i)))
  assert.equal(new Set(products.map((p) => p.id)).size, products.length)
  for (const g of groups) assert.ok(existsSync(picture(g.pic)))
  for (const p of products) {
    assert.ok(p.paths.length && p.paths.every((path) => paths.has(path)), p.id)
    assert.ok(p.rooms.length && p.rooms.every((room) => rooms.includes(room)), p.id)
    for (const variant of ['', ...(p.variants || []).map((v) => v.id)]) {
      const offer = resolve(p.id, variant)
      assert.ok(offer.images.length && offer.images.every((image) => existsSync(image)), p.id)
      const link = new URLSearchParams(productUrl(offer).split('?')[1])
      assert.equal(link.get('id'), p.id)
      assert.equal(link.get('variant') || '', variant)
    }
  }
})

test('У вариантов отдельные фото и ссылки, неизвестную отделку не подменяем базовой', () => {
  const base = resolve('demo-0')
  const variant = resolve('demo-0', 'graphite-demo')
  assert.notDeepEqual(base.images, variant.images)
  assert.equal(variant.images.length, 1)
  assert.equal(resolve('demo-0', 'removed'), undefined)
  assert.equal(resolve('missing'), undefined)
})
