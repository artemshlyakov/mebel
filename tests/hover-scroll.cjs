const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const baseURL=process.env.QA_BASE_URL||'http://127.0.0.1:8080/';
 const geometry=cards=>cards.evaluateAll(elements=>elements.map(element=>{
  const {x,y,width,height}=element.getBoundingClientRect();
  return [x+window.scrollX,y+window.scrollY,width,height];
 }));
 for(const viewport of [{width:1024,height:650},{width:1280,height:670},{width:1366,height:900}]){
  const page=await browser.newPage({viewport,reducedMotion:'reduce'});
  await page.goto(baseURL+'?category=wardrobes');
  await page.evaluate(()=>document.fonts.ready);
  const cards=page.locator('#catalog-results .product-card');
  const card=cards.and(page.locator('[data-card=liniya]'));
  const before=await geometry(cards);
  await card.locator('.product-image').hover();
  assert.deepEqual(await geometry(cards),before,'Opening a card must leave the grid in place');
  // Scroll with stationary pointer: preview should remain open.
  await page.mouse.wheel(0,320);await page.waitForTimeout(100);
  if(await card.locator('.card-extra').evaluate(e=>getComputedStyle(e).visibility)!=='visible')throw Error('preview collapsed on scroll '+viewport.width);
  await card.locator('[data-action=card-color][data-value=graphite]').click();
  if(await card.getAttribute('data-color')!=='graphite')throw Error('wrong color '+viewport.width);
  await card.locator('.card-more').click();
  if(!page.url().includes('product=liniya&color=graphite'))throw Error('wrong product '+page.url());
  console.log('PASS stable grid, scroll and click '+viewport.width+'×'+viewport.height);await page.close();
 }
 const home=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
 await home.goto(baseURL);
 await home.evaluate(()=>document.fonts.ready);
 const featured=home.locator('.product-row').first().locator('[data-card=liniya]');
 const nextSection=home.locator('.product-row').nth(1).locator('..');
 const before=await geometry(nextSection);
 await featured.locator('.product-image').hover();
 assert.deepEqual(await geometry(nextSection),before,'A carousel preview must leave the next section in place');
 await featured.locator('.card-more').click();
 assert.match(home.url(),/product=liniya/);
 console.log('PASS stable homepage carousel and preview link');
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)});
