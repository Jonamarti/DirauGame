"""Offline DOM smoke tests; not an HTTP/module-loading or device test."""
from pathlib import Path
from importlib.metadata import version
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
html = (root / 'index.html').read_text()
fixture = (root / 'fixture.mjs').read_text()
view = (root / 'view.mjs').read_text()
assert view.splitlines()[0] == "import {makeFixture,advance,issueMove,select,camera} from './fixture.mjs';"
tag = '<script type="module" src="view.mjs"></script>'
assert html.count(tag) == 1
html = html.replace(tag, '<script type="module">' + fixture + '\n' + view.split('\n', 1)[1] + '</script>')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE', '/usr/bin/chromium'), headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    print('Chromium', browser.version, 'Playwright', version('playwright'))
    for width, height, touch in [(1280, 800, False), (390, 844, True)]:
        page = browser.new_page(viewport={'width': width, 'height': height}, has_touch=touch, is_mobile=touch)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.clock.install()
        page.set_content(html)
        page.wait_for_selector('#units circle')
        assert page.locator('#units circle').count() == 80
        assert page.locator('#clock').inner_text() == 't=0 s'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('[data-id="A-3"]').tap() if touch else page.locator('[data-id="A-3"]').click()
        assert page.locator('#unit').input_value() == 'A-3'
        page.locator('#group').click()
        assert '24 seleccionados' in page.locator('#info').inner_text()
        page.locator('#unit').select_option('A-2')
        assert '1 seleccionados' in page.locator('#info').inner_text()
        u = page.locator('[data-id="A-2"]')
        start = (u.get_attribute('cx'), u.get_attribute('cy'))
        page.locator('#x').fill('400'); page.locator('#y').fill('300')
        page.locator('#coords button').press('Enter')
        assert 't=5' in page.locator('#pending').inner_text()
        for _ in range(5): page.locator('#step').click()
        assert (u.get_attribute('cx'), u.get_attribute('cy')) == start
        assert page.locator('#pending').inner_text() == 'Ninguna'
        page.locator('#step').click()
        assert (u.get_attribute('cx'), u.get_attribute('cy')) != start
        page.locator('#zoomin').click()
        assert page.locator('#map').get_attribute('viewBox') == '250 150 500 300'
        assert page.locator('#clock').inner_text() == 't=6 s'
        page.locator('#reset').click()
        assert page.locator('#clock').inner_text() == 't=0 s'
        assert (u.get_attribute('cx'), u.get_attribute('cy')) == start
        page.locator('#order').click()
        pos = {'x': width * .4, 'y': width * .25}
        page.locator('#map').tap(position=pos) if touch else page.locator('#map').click(position=pos)
        assert page.locator('#pending').inner_text() != 'Ninguna'
        page.locator('#reset').click()
        page.locator('#speed').select_option('5')
        page.locator('#play').click()
        page.clock.run_for(1000)
        assert int(page.locator('#clock').inner_text().split('=')[1].split()[0]) >= 5
        page.locator('#play').click()
        paused = page.locator('#clock').inner_text()
        page.clock.run_for(2000)
        assert page.locator('#clock').inner_text() == paused
        page.locator('#reset').click()
        assert not errors, errors
        if os.getenv('SCREENSHOT_DIR'):
            page.screenshot(path=str(Path(os.environ['SCREENSHOT_DIR']) / f'military-lab-{width}.png'), full_page=True)
        print(f'PASS {width}x{height}: render, mouse/tap selection, keyboard order, delay, motion, zoom, reset, map destination, speed/pause, no overflow/errors')
        page.close()
    browser.close()
