"""usage: python shot.py out.png [path] [clicks...]
Login as admin, open /odoo/<path>, optional clicks (CSS selectors, or 'js:<code>'), screenshot. Prints console errors."""
import sys, time, os
from playwright.sync_api import sync_playwright

out = sys.argv[1]
path = sys.argv[2] if len(sys.argv) > 2 else "odoo"
steps = sys.argv[3:]
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": int(os.environ.get("W", "1440")), "height": int(os.environ.get("H", "860"))})
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.goto("http://localhost:8069/web/login")
    import os; pg.fill("input[name=login]", os.environ.get("L","admin"))
    pg.fill("input[name=password]", os.environ.get("L","admin"))
    pg.click("button[type=submit]")
    pg.wait_for_selector(".o_main_navbar", timeout=30000)
    if path != "odoo":
        pg.goto("http://localhost:8069/" + path)
        pg.wait_for_selector(".o_main_navbar", timeout=30000)
    time.sleep(2.5)
    for s in steps:
        if s.startswith("js:"):
            print("JS>", pg.evaluate(s[3:]))
        elif s.startswith("wait:"):
            time.sleep(float(s[5:]))
        else:
            pg.click(s)
            time.sleep(1.8)
    pg.screenshot(path=out)
    for e in errs:
        print("ERR", e[:600])
    b.close()
