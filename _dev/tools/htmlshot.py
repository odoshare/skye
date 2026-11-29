"""usage: python3 htmlshot.py in.html out.png [width] [height] — renders report HTML with the server's assets (logged in)."""
import sys
from playwright.sync_api import sync_playwright
src, out = sys.argv[1], sys.argv[2]
w = int(sys.argv[3]) if len(sys.argv) > 3 else 900
h = int(sys.argv[4]) if len(sys.argv) > 4 else 1100
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': w, 'height': h})
    pg.goto('http://localhost:8069/web/login'); pg.fill('input[name=login]', 'admin'); pg.fill('input[name=password]', 'admin')
    pg.click('button[type=submit]'); pg.wait_for_timeout(1500)
    pg.set_content(open(src, encoding='utf-8').read().replace('<head>', '<head><base href="http://localhost:8069/">', 1))
    pg.wait_for_timeout(1500); pg.screenshot(path=out); b.close()
