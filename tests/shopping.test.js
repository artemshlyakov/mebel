import test from 'node:test'
import assert from 'node:assert/strict'
import {
  avitoLink,
  count,
  has,
  orderText,
  parseStore,
  saveSelection,
  shareLink,
  shopping,
  toggle,
  viewed,
} from '../js/shopping.js'

const wardrobe = 'demo-0'
const graphite = 'graphite-demo'
const dark = wardrobe + ':' + graphite

test('local data is limited to current models, finishes and valid quantities', () => {
  const clean = parseStore({
    cart: {
      [dark]: 2,
      'demo-8': 400,
      'demo-10': 0,
      'demo-11': 1.5,
      'demo-6': -1,
      'demo-9': '2',
      'demo-0:gone': 1,
    },
    favorites: [wardrobe, wardrobe, dark, '__proto__', null, [], 'demo-0:', 'demo-0:unknown'],
    boards: [null, {}, { id: 1, title: '  Для дома ', items: [dark, 'old'] }, { id: 1, title: 'Дубликат' }],
    history: 'wrong',
  })
  assert.deepEqual({ ...clean.cart }, { [dark]: 2, 'demo-8': 99 })
  assert.deepEqual(clean.favorites, [wardrobe, dark])
  assert.deepEqual(clean.boards, [{ id: 1, title: 'Для дома', items: [dark] }])
  assert.deepEqual(clean.history, [])
  assert.deepEqual(parseStore(null), parseStore())
})

test('variants stay separate when saved, compared, added to cart or removed', () => {
  for (const list of ['favorites', 'compare']) {
    toggle(list, wardrobe)
    toggle(list, wardrobe, graphite)
    toggle(list, wardrobe)
    assert.equal(count(list), 1)
    assert.equal(has(list, wardrobe), false)
    assert.equal(has(list, wardrobe, graphite), true)
    assert.match(shopping(list), /assets\/demo-graphite.webp/)
  }
  toggle('cart', wardrobe)
  toggle('cart', wardrobe, graphite)
  toggle('cart', wardrobe, graphite)
  toggle('cart', wardrobe, 'unknown')
  assert.equal(count('cart'), 3)
  const cart = shopping('cart')
  assert.match(cart, /3 шт./)
  assert.match(cart, /По запросу/)
  assert.doesNotMatch(cart, /авито/i)
  const copy = orderText({ [wardrobe]: 1, [dark]: 2 })
  assert.match(copy, /Песочный.*1 шт./)
  assert.match(copy, /Графит.*2 шт./)
})

test('shared URLs contain only valid choices, excluding private titles and previous query', () => {
  const route = saveSelection('<img onerror=alert()>', [{ id: wardrobe, variantId: graphite }])
  assert.match(route, /^#favorites\?board=\d+$/)
  const params = new URLSearchParams(route.split('?')[1])
  const local = shopping('favorites', params)
  assert.match(local, /&lt;img onerror=alert\(\)&gt;/)
  assert.doesNotMatch(local, /<img onerror/)
  const publicLink = shareLink('https://host.test/sub/?tracking=a#favorites?board=12', [
    dark,
    dark,
    'unknown',
    wardrobe,
  ])
  assert.equal(publicLink, 'https://host.test/sub/#favorites?items=demo-0%3Agraphite-demo%2Cdemo-0')
  const shared = shopping('favorites', new URLSearchParams(publicLink.split('?')[1]))
  assert.match(shared, /Сохранить у себя/)
  assert.match(shared, /demo-graphite.webp/)
  assert.doesNotMatch(shared, /Изменить подборку/)
  assert.match(shopping('favorites', new URLSearchParams('items=missing')), /Нет доступных моделей/)
})

test('view history stores the actual finish', () => {
  viewed(wardrobe, graphite)
  const history = shopping('favorites').split('Недавно смотрели')[1]
  assert.match(history, /demo-graphite.webp/)
})

test('only explicit HTTPS links to Avito listings are shown', () => {
  const listing = 'https://www.avito.ru/city/model_123'
  assert.equal(avitoLink(listing), listing)
  for (const value of [
    undefined,
    '',
    'javascript:alert(1)',
    'https://avito.ru',
    'https://avito.ru.example.org/item',
    'https://avito.ru@host.test/item',
  ]) {
    assert.equal(avitoLink(value), '')
  }
})
