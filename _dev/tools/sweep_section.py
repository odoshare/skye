"""usage: python3 sweep_section.py "<section name>" [screenshot_prefix] -- opens every report of one section of the reports page"""
import sys, time
from playwright.sync_api import sync_playwright
SEC = sys.argv[1]; PREF = sys.argv[2] if len(sys.argv) > 2 else None
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1440, "height": 860})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto("http://localhost:8069/web/login"); pg.fill("input[name=login]", "admin"); pg.fill("input[name=password]", "admin"); pg.click("button[type=submit]")
    pg.wait_for_selector(".o_odo20_tile"); time.sleep(2)
    pg.locator(".o_odo20_tile", has_text="تقارير").first.click(); time.sleep(3)
    nav = pg.locator(".o_odo20_rep_nav .o_odo20_rep_navbtn", has_text=SEC).first
    nav.click(); time.sleep(1.5)
    if PREF: pg.screenshot(path=PREF + "_section.png")
    n = pg.locator(".o_odo20_rep_catalog > *").count()
    for ri in range(n):
        nav.click(); time.sleep(1.2)
        c = pg.locator(".o_odo20_rep_catalog > *").nth(ri)
        name = c.inner_text().strip().split("\n")[0]
        c.click(); time.sleep(3)
        txt = pg.evaluate("(()=>{const e=document.querySelector('.o_odo20_rep_msg_error, .o_odo20_rep_msg');return e?e.innerText:''})()")
        rows = pg.evaluate("document.querySelectorAll('.o_odo20_rv_card tbody tr').length")
        print(f"{name}: rows={rows} {('MSG: ' + txt[:150]) if txt else ''}")
        if PREF and ri in (0, 3, 5):
            pg.screenshot(path="%s_%d.png" % (PREF, ri))
    print("PAGE ERRORS", errs[:5]); b.close()
