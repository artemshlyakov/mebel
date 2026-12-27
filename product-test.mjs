import assert from 'node:assert/strict'
import { card, variantFor, selectedProduct, productPhotos, productViewContent, matchConfig, variantHref, dimensions } from './public/ui.mjs'
import { product } from './product-page.mjs'
const p={
 id:'123456789abcde', live:true, name:'Тестовый шкаф',price:12000,size:'180×240×60',material:'МДФ',color:'Светлый дуб',
 sku:'QA-13', description:'Только тестовая модель',images:['/img/0.webp','/img/12.webp'],
 imageLabels:{'/img/12.webp':'Открытые дверцы'},paths:['shkafy:1'],rooms:['Спальня'],
 attributes:{doors:'2',opening:'Распашной'},
 variants:[
  {id:'dark',label:'Графит',color:'Графит',size:'180×240×60',body:'Графит',facade:'Графит',image:'/img/1.webp',price:14000},
  {id:'oak',label:'Дуб',color:'Светлый дуб',size:'181×240×60',facade:'Дуб',price:null},
 ]
}
assert.equal(dimensions(p.size),'180 × 240 × 60 см')
assert.equal(variantFor(p,'wrong'),undefined)
assert.equal(selectedProduct(p,'').price,12000)
assert.equal(selectedProduct(p,'dark').price,14000)
assert.equal(selectedProduct(p,'oak').price,null)
assert.equal(selectedProduct(p,'oak').size,'181×240×60')
assert.equal(matchConfig(p,'dark','size','181×240×60'),'oak')
assert.equal(matchConfig(p,'dark','color','Графит'),'dark')
assert.equal(variantHref(p,'dark'),'/product/123456789abcde?variant=dark')
assert.equal(variantHref(p,'wrong'),'/product/123456789abcde')
assert.equal(productPhotos(p,'dark')[0].src,'/img/1.webp')
assert.match(productPhotos(p,'dark')[1].label,/Основная модель/)
assert.ok(productPhotos(p,'oak')[0].base)
assert.match(card(p,'dark'),/data-selected-variant="dark"/)
assert.match(card(p,'dark'),/data-cart="123456789abcde" data-variant="dark"/)
assert.match(card(p,'dark'),/\/product\/123456789abcde\?variant=dark/)
assert.match(card(p,'oak'),/По запросу/)
assert.doesNotMatch(card(p,'oak'),/12.?000 ₽/)
assert.match(card(p),/card-secondary/)
assert.doesNotMatch(card(p,'dark'),/card-secondary/)
assert.doesNotMatch(card({...p,images:[]} ),/src=""/)
assert.doesNotMatch(card(p,2),/data-selected-variant="2"/)
const html=product(p,[p],{},new URLSearchParams('variant=oak'))
assert.match(html,/Фото выбранного варианта пока не добавлено/)
assert.match(html,/Артикул QA-13/)
assert.match(html,/Количество дверей/)
assert.match(html,/Запросить стоимость/)
assert.match(html,/custom\?product=123456789abcde&amp;variant=oak|custom\?product=123456789abcde&variant=oak/)
assert.doesNotMatch(html,/aria-controls="detail-pane-delivery"/)
assert.doesNotMatch(html,/Похожие модели/)
assert.match(productViewContent(p,'dark','Подтверждённые условия доставки'),/detail-pane-delivery/)
assert.match(productViewContent(p,'dark','',true),/Полная информация/)
assert.doesNotMatch(productViewContent(p,'dark','',true),/role="tablist"/)
const xss={...p,name:'<img onload="bad">',sku:'" x=',variants:[{id:'safe',label:'<script>alert(1)</script>',color:'"><svg/onload=bad>'}]}
assert.doesNotMatch(card(xss,'safe'),/<script>|<svg\/onload|<img onload=/)
assert.doesNotMatch(product(xss,[xss]),/<script>|<svg\/onload|<img onload=/)
console.log('OK: карточки · ссылка и цена варианта · честная галерея · вкладки · конфигурации · экранирование')
