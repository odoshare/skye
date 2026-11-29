"""usage: python3 rshot.py out.png report_path  (e.g. report/html/mod.report/12) — full-page screenshot as admin"""
import sys, time, os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1000, "height": 1400})
    pg.goto("http://localhost:8069/web/login"); pg.fill("input[name=login]", os.environ.get("L","admin")); pg.fill("input[name=password]", os.environ.get("L","admin")); pg.click("button[type=submit]")
    pg.wait_for_selector(".o_main_navbar", timeout=30000)
    r = pg.goto("http://localhost:8069/" + sys.argv[2]); time.sleep(1.5)
    print("status", r.status)
    pg.screenshot(path=sys.argv[1], full_page=True); b.close()
