const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true});
 for(const viewport of [{width:1024,height:650},{width:1280,height:670},{width:1366,height:900}]){
  const page=await browser.newPage({viewport,reducedMotion:'reduce'});await page.goto((process.env.QA_BASE_URL||'http://127.0.0.1:8080/')+'?category=wardrobes');const card=page.locator('#catalog-results [data-card=liniya]');
  await card.locator('.product-image').hover();
  // Scroll with stationary pointer: preview should remain open.
  await page.mouse.wheel(0,320);await page.waitForTimeout(100);
  if(await card.locator('.card-extra').evaluate(e=>getComputedStyle(e).visibility)!=='visible')throw Error('preview collapsed on scroll '+viewport.width);
  await card.locator('[data-action=card-color][data-value=graphite]').click();
  if(await card.getAttribute('data-color')!=='graphite')throw Error('wrong color '+viewport.width);
  await card.locator('.card-more').click();
  if(!page.url().includes('product=liniya&color=graphite'))throw Error('wrong product '+page.url());
  console.log('PASS scroll + click '+viewport.width+'×'+viewport.height);await page.close();
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)});
