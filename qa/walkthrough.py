"""Run against a local Vite preview with Python Playwright and Chromium."""
import os
import shutil
from playwright.sync_api import sync_playwright

base = os.getenv('PREVIEW_URL', 'http://localhost:4173')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium'))
    for width in (320, 390, 1440):
        page = browser.new_page(viewport={'width': width, 'height': 850})
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda error: errors.append(error))
        page.route('https://**/*', lambda route: route.abort())

        def visit(path):
            page.goto(base + path, wait_until='domcontentloaded')
            page.wait_for_selector('#root > *')
            assert page.evaluate('document.documentElement.scrollWidth') <= width, path

        press = page.keyboard.press
        visit('/')
        assert not page.locator('.order-start').count()
        visit('/vehicles/7')
        page.fill('[name=code]', '123456')
        press('Enter')
        page.wait_for_selector('[role=alert]')
        pending = []
        page.route('**/7-front.webp', lambda route: pending.append(route))
        page.fill('[name=code]', '246810')
        press('Enter')
        page.wait_for_selector('.view-main [role=status]')
        page.wait_for_function("document.querySelector('.view-main img') !== null")
        page.wait_for_timeout(500)
        for route in pending:
            route.abort()
        page.unroute('**/7-front.webp')
        page.get_by_text('Retry image').first.click()
        page.wait_for_function("document.querySelector('.view-main img')?.naturalWidth > 0")
        page.focus('.view-main')
        press('Enter')
        press('ArrowRight')
        page.wait_for_selector('dialog[open] img[alt^=Side]')
        press('Escape')
        page.wait_for_selector(".view-main:focus")
        visit('/compare?ids=7,8')
        assert page.locator('.spec-row').count() == 12
        visit('/catalogue')
        search = page.get_by_label('Search vehicles')
        search.fill('Corolla')
        assert page.locator('.vehicle-grid article').count() == 1
        page.click('.favourite-btn')
        search.fill('Nonexistent')
        page.wait_for_selector('text=No vehicles match')
        press('Tab')
        press('Enter')
        page.wait_for_selector('.filter-panel')
        press('Escape')
        assert page.evaluate("document.activeElement.matches('[aria-label=Filters]')")
        page.locator('.shop-panel a[href^="/request-vehicle"]').first.click()
        assert page.input_value('[name=vehicle]') == 'Nonexistent'
        page.evaluate("sessionStorage.removeItem('dennis-demo-customer')")
        visit('/signup?next=/catalogue')
        page.fill('[name=name]', 'Ada')
        page.fill('[name=email]', 'ada@example.com')
        page.fill('[name=code]', '246810')
        press('Enter')
        page.wait_for_selector('.vehicle-grid article')
        assert not page.locator('.favourite-btn[aria-pressed=true], .recent-cars a').count()
        page.locator('.reserve-button').first.click()
        page.wait_for_selector('dialog[open] :text("Reservations are for eligible")')
        assert not errors, errors
        print(width, 'passed')
        page.context.close()
