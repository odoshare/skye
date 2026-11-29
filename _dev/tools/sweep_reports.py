import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1440,"height":860})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto("http://localhost:8069/web/login"); pg.fill("input[name=login]","admin"); pg.fill("input[name=password]","admin"); pg.click("button[type=submit]")
    pg.wait_for_selector(".o_odo20_tile"); time.sleep(2); pg.click(".o_odo20_tile:nth-child(13)"); time.sleep(3)
    nsec=pg.eval_on_selector_all(".o_odo20_rep_nav .o_odo20_rep_navbtn","e=>e.length")
    for si in range(1,nsec):
        pg.locator(".o_odo20_rep_nav .o_odo20_rep_navbtn").nth(si).click(); time.sleep(1.5)
        sec=pg.locator(".o_odo20_rep_nav .o_odo20_rep_navbtn").nth(si).inner_text().strip()
        cards=pg.locator(".o_odo20_acc_reports_catalog > *, .o_odo20_rep_catalog > *")
        n=cards.count()
        for ri in range(n):
            pg.locator(".o_odo20_rep_nav .o_odo20_rep_navbtn").nth(si).click(); time.sleep(1.2)
            c=pg.locator(".o_odo20_rep_catalog > *").nth(ri)
            name=c.inner_text().strip().split("\n")[0]
            c.click(); time.sleep(3)
            txt=pg.evaluate("(()=>{const e=document.querySelector('.o_odo20_rep_msg_error, .o_odo20_rep_msg');return e?e.innerText:''})()")
            rows=pg.evaluate("document.querySelectorAll('.o_odo20_rv_card tbody tr').length")
            print(f"{sec} / {name}: rows={rows} {('MSG: '+txt[:150]) if txt else ''}")
    print("PAGE ERRORS", errs[:5]); b.close()
