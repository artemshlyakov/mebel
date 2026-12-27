import assert from 'node:assert/strict'
import {catalogChoices,keyFor,normalizeChoices,normalizeCart,normalizeBoards,readShared,shareFragment} from './public/selections.mjs'
const p={id:'product-a',price:null,variants:[{id:'oak',color:'Дуб'},{id:'graphite',color:'Графит'}]},q={id:'product-b'}
const pick=catalogChoices([p,q]), oak=keyFor(p.id,'oak'), graph=keyFor(p.id,'graphite')
assert.notEqual(oak,graph)
assert.deepEqual(normalizeChoices([oak,graph,oak,p.id,'old-id','product-a:removed'],pick),[oak,graph,p.id])
assert.equal(pick(oak).variantId,'oak')
assert.equal(pick('product-a:%20%wrong'),null)
assert.deepEqual({...normalizeCart({[oak]:2,[graph]:1,'old-id':42,[q.id]:-1},pick)},{[oak]:2,[graph]:1})
assert.equal(normalizeCart({[oak]:1234},pick)[oak],99)
const data=normalizeBoards([{id:'b1',title:'  Моя квартира  ',items:[graph,oak],notes:{[graph]:'Личная заметка о цвете и стоимости','deleted':'удалено'}}],pick)
assert.equal(data[0].title,'Моя квартира')
assert.deepEqual(Object.keys(data[0].notes),[graph])
const f=shareFragment(data[0].items,pick)
assert.deepEqual(readShared(f,pick),[graph,oak]);assert.ok(!f.includes('Моя')&&!f.includes('заметка'))
assert.equal(readShared('#other',pick),null)
assert.deepEqual(readShared(f,catalogChoices([q])),[])
assert.equal(normalizeBoards([{id:'a',title:'a',items:{},notes:{[graph]:'x'}}],pick)[0].items.length,0)
console.log('OK: independent configured selections, recall, stale records, cart quantities, share without notes/contacts/prices')

