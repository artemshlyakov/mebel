"""Run against the local demo with the Playwright Python package and Chromium."""
import os
import shutil
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get("DEMO_URL", "http://127.0.0.1:3210/")

def exercise(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 844},
                            has_touch=width < 768, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("request", lambda r: errors.append(r.url) if r.method != 'GET' or not r.url.startswith(URL) else None)
    get = page.locator
    page.goto(URL)
    get('[data-shift="1"]').click()
    expect(get('.scene-name')).to_contain_text('Зона отдыха')
    get('.pin').click()
    expect(get('#panel h2').first).to_have_text('Похожая модель')
    page.keyboard.press('Escape')
    get('.expand-categories').click()
    expect(get('.category')).to_have_count(16)
    get('.hero-copy .btn').click()
    expect(get('.model')).to_have_count(15)
    get('#cat-filters').click()
    get('[name=width]').fill('120')
    get('.cat-apply .btn').click()
    expect(get('.model')).to_have_count(3)
    get('#cat-search').click()
    get('input[type=search]').fill('графитовый шкаф')
    get('input[type=search]').press('Enter')
    expect(get('.model')).to_have_count(1)
    get('.model-cover').hover()
    get('[data-quick]').click()
    expect(get('#panel .detail')).to_have_attribute('data-finish','graphite-demo')
    for action in ('compare','favorites','cart'):
        get('#panel [data-shop='+action+']').click()
    get('#panel .detail-info > a.more').click()
    expect(get('#product .detail')).to_have_attribute('data-finish','graphite-demo')
    get('#product [data-color=""]').click()
    get('#product .gallery-open').click()
    page.keyboard.press('ArrowRight')
    expect(get('.zoom-photo img')).to_have_attribute('src','assets/demo-open.webp')
    get('.zoom-photo').click()
    page.keyboard.press('Escape')
    get('#product [data-shop=cart]').click()
    get('#product .in-basket').click()
    expect(get('.shop-line')).to_have_count(2)
    get('[data-basket=more]').first.click()
    page.reload()
    expect(get('[data-count=cart]')).to_have_text('3')
    expect(get('.shop-line').first).to_contain_text('Графит')
    page.go_back()
    expect(get('#product .detail')).to_have_attribute('data-finish','')
    get('#product a[href^="#custom"]').click()
    expect(get('[name=width]')).to_have_value('220')
    get('[data-project=next]').click()
    get('[data-project=next]').click()
    expect(get('[data-project=download]')).to_be_visible()
    expect(get('input[type=tel],input[type=email],input[type=file]')).to_have_count(0)
    page.goto(URL+'#interiors')
    get('[data-scene=hero]').click()
    expect(get('.shop-item')).to_have_count(2)
    get('[data-basket=compare]').click()
    expect(get('.shop-scroll')).to_be_visible()
    if width > 980:
        get('[data-menu=catalog]').click()
    else:
        get('.burger').click()
    get('[data-branch=shkafy]').click()
    get('.branches a[href$="shkafy&sub=0"]').click()
    expect(get('.model')).to_have_count(1)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    page.close()
    print('Passed at',width)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    for width in (1440,390):
        exercise(browser, width)
    browser.close()
