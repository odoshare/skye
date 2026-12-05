# SKYE20_START — brief for a new chat (read this first)

> **Source of truth = GitHub repo `odoshare/skye` (private, branch `main`).** Everything is there: the 89 modules at the repo root (all `20_*`), and `_dev/docs` (this file + `SKYE20_HANDOFF.md`) plus `_dev/tools` (generators / test scripts).
> First steps in a new chat:
> 1. `add_repo` owner `odoshare`, repo `skye`, access **push**, then clone it.
> 2. Read `_dev/docs/SKYE20_START.md` (this file) and the top of `_dev/docs/SKYE20_HANDOFF.md` (sections «فروق أودو 20», «الأسماء الجديدة», «سجل التسليم»).
> 3. Rebuild the test environment (§4).
> Last batch = **313** (2026-12-05).

## 1. Who / what
- User: **Wael** (Egyptian developer). **Always reply in Egyptian Arabic.** Product: **Skye (سكاي)**, accounting software on **Odoo 20 Community** (pure, no third-party modules), ported from the Odoo 17 version.
- Publisher in every manifest: author/maintainer **OdoShare company**, website **https://odoshare.com**, support **info@odoshare.com**, license LGPL-3.
- **Demo server:** Contabo, IP 169.58.184.142, Ubuntu, Docker containers `sademo20` (Odoo 20) and `nginx-proxy`. Skye modules live in `/opt/docker/sademo20/odoo-data/addons/20.0`, which is a git checkout of `odoshare/skye` (deploy key «Skye Key», read-only, `/root/.ssh/skye_deploy`, host alias `github-skye` in `/root/.ssh/config`, `safe.directory` set). The container name is saved in `/root/.skye_container`. Cron every 1 min (`* * * * *`; was 5 min until 2026-12-01) runs `skye-autopull.sh`: on a new commit it pulls and restarts the container, and (because `/root/.skye_autoupdate_dbs` exists on the demo) runs `skye-update-dbs.sh` = «تحديث الجديد» + «تثبيت الكل» in every DB via `odoo shell` in the container; log in `/var/log/skye-autopull.log`. **Demo only.** (batch 86)
- **Client servers (future, about 30 DBs):** NEVER auto-pull or auto-restart. Update manually with `skye-update.sh` only when Wael decides. Idea, not done yet: a `stable` branch for the clients.
- Wael logs in with `ssh root@169.58.184.142` (Windows PowerShell). He is not a Git user: give him copy-paste commands, one block at a time, and ask for a screenshot.

## 2. Standing rules
- **Modules are data-only (no Python logic)**, but every module has an `__init__.py` (comment only), because they are installed **from the server addons folder** (not Import Module). Python code is possible now if really needed (Wael was told a backup button would need a small Python controller), but keep data-only by default.
- **Delivery workflow now:**
  1. Edit in the clone.
  2. Test on a local Odoo 20 DB with screenshots.
  3. Bump the version, update the README and the HANDOFF (`_dev/docs`).
  4. Commit, then push to `main`.
  5. Tell Wael which modules changed. On the demo server the cron pulls them within 5 min and updates every DB by itself (batch 86); he only needs Ctrl+F5. Client servers: manual.
  - No zips any more, unless he asks.
- `20_004_update` = the «تحديث سكاي» screen (admins). Buttons: Update the new, Update all, Install all. A new DB: activate Arabic, Update Apps List, install `20_004_update`, then press «تثبيت الكل».
- Never edit files directly inside the server folder: `git pull --ff-only` would stop.
- **Language inside the program (Wael, 2026-12-01, strict): every Arabic text the user sees — labels, messages, dialogs, hints, permission names, reports, `.po` — is Modern Standard Arabic (الفصحى) only, never Egyptian colloquial.** (Talking to Wael in chat stays Egyptian; READMEs / HANDOFF are developer docs and may stay as they are.) Before delivering, scan new UI strings for colloquial words (مش، مفيش، اللي، ده/دي، عشان، بيـ/هيـ verbs, اختار, لسه, زي, بس, فاضي...).
- **Naming (done in batch 74):** module `20_<NNN>_<english>` (number also in the display name «NNN · Name», category `Skye/...`). Plan of numbers in `SKYE20_HANDOFF.md` «خطة الترقيم». 25 numbers per section: 1st screen, 2nd permissions, 3rd print layout; reports 500–649; new sections from 650. Internal names stay `x_odo20_*` fields, `o_odo20_*` CSS, `--odo20-*` vars, `odo20_*` JS registry keys.
- Versions `20.0.x.y.z`. Every change: **bump the version**, update the module **README.md (Arabic)**, update **`_dev/docs/SKYE20_HANDOFF.md`** (versions table + «كان / أصبح» entry at the top of «سجل التسليم», batches numbered — last = **130**) and the version in `INSTALL_ORDER.md`. Test everything on a real Odoo 20 DB with screenshots first.
- UI bilingual AR/EN by user language; Latin digits; Saudi riyal symbol U+20C1.
- xpath: no `@string`; optional targets: hidden-anchor union `(//span[@name='anchor'] | target)[last()]` with the anchor earlier in the document. Labels in `div`, not `span` (translation terms). SCSS: avoid `min()`.

## 3. Odoo 20 facts (verified) — the full, growing list is in SKYE20_HANDOFF.md «فروق أودو 20»
Key ones found while porting: `ir.access` (operation "crud" + domain) replaces ir.model.access AND ir.rule; ICP `get_bool/set_bool/get_str/set_str`; no Font Awesome (Material Symbols `<i class="oi" data-icon="..."/>`, list in web/tooling/icons/icons_wishlist.txt); JS `_t` of imported modules is NOT served → AR/EN dictionaries by `user.lang`; `user.lang` is "ar-001"; safe_eval forbids `rec.x = v`; `t-esc` gone (also QWeb reports); `ir.actions.report` has no `report_file`; attachment XML `<field name="raw" type="bytes" file=.../>`; `ir.filters.user_ids`; search model `query` is a proxy array; Dropdown: no togglerClass, `closingMode`; FormController `this.rootRef()`; ListRenderer `columns`, `createViewKey`; values set after await → keep in a `proxy` read by the template (or `render(this)` from `@web/owl2/utils`); `mail` replaces the user avatar by `DiscussAvatar`; new users get an SVG letter avatar in image_1920.

- **Owl 3** (3.0.0-beta) + Odoo's compatibility layer (loaded by default):
  - `static props`/`defaultProps` **throw** → `props = useProps({ x: t.string() })` (`import { t, useProps } from "@odoo/owl"`).
  - `useState` gone → `proxy({...})` or `signal()`. Refs: `myRef = signal.ref()`, `t-ref="this.myRef"`, read `this.myRef()`.
  - Templates: use `this.` for component members; `t-esc` → `t-out`. `useExternalListener` → `useListener`.
  - `useService("user")` gone → `import { user } from "@web/core/user"` (isSystem, isAdmin, lang, userId, partnerId, name, activeCompany).
  - Some services are plugins (`usePlugin(DebugModePlugin)`...). `standardActionServiceProps` in `@web/webclient/actions/action_plugin`.
  - `patch()` (`@web/core/utils/patch`) still used on FormController / ListController / KanbanController / UserMenu.
  - Menu service: getAll/getApps/getCurrentApp (computed), setCurrentMenu, selectMenu, getMenuAsTree; bus events `MENUS:APP-CHANGED`, `ACTION_MANAGER:UI-UPDATED` exist. Action service: `useService("action")`.
  - Dropdown: default slot = toggler button, slot `content` = menu items.
  - List/Kanban control panel slots: `control-panel-buttons` (was `control-panel-create-button`), `control-panel-actions`, `control-panel-navigation-additional`, `control-panel-additional-actions`, `control-panel-selection-actions`.
  - WebClient template: `NavBar` (if not fullscreen), `ActionContainer`, `MainComponentsContainer`. NavBar: `.o_main_navbar`, `.o_menu_systray`.
  - UserMenu: `this.source` (avatar) set in setup; items from registry `user_menuitems`.
- **base_import_module loads `i18n/ar.po` of imported modules** (menus, fields, view arch, JS `_t`) → no `i18n_apply.xml` workaround.
  Data files .xml/.csv/.sql only; asset paths without wildcards.
- `account.payment`: **no internal transfer** (no `is_internal_transfer`, no `destination_journal_id`); memo field = `memo`.
- `product.template`: `type` (consu/service/combo) + `is_storable` (no `detailed_type`).
- `ir.cron`: no `numbercall`. `base.automation` triggers unchanged (on_create, on_create_or_write...).
- Arabic shows Arabic-Indic digits by default (luxon numbering "arab") → `odo20_base` resets to "latn".
- SAR symbol in base data is "SR". Tajawal font shipped at `/web/static/fonts/google/Tajawal/`.
- Odoo 20 still uses purple `#71639e` (+ new shades `#463d63 #393250 #b9b2cf #eae8f0 #605487 ...`).

- More found later (see HANDOFF «Key Technical Concepts» of each batch): Owl 3 no `this.render()` → `proxy()` state; template extension does not reach primary copies (extend `web.FormView` / `web.ControlPanel`); `FormController.className` returns an object; `ir.access` operations are letter sets like `r`, `ru`, `crud`; `.o_action` is `overflow: hidden` (pages need `overflow-y: auto !important`); in server actions use `record` in `on_change` automations and return `action = {'value': {...}}`; `'field' in record` works in QWeb to test optional fields; non-stored computed fields cache across users in the same env (fine per request); purchase line UoM is `uom_id`, quantity `product_qty`; sale line `product_uom_id`, `tax_ids`.

## 4. Environment to rebuild (new sandbox)
- `git clone --depth 1 --branch 20.0 https://github.com/odoo/odoo.git src` in `/home/claude/odoo20`; Python venv; `pip install -r requirements.txt` without `psycopg2` / `python-ldap`, plus `psycopg2-binary`. Also `npm i -g rtlcss` and run the server with `PATH=$HOME/.npm-global/bin:$PATH` (real RTL), `pip install rlPyCairo` (QR).
- Postgres: `useradd postgres; initdb -D /home/claude/pg/data -A trust -U postgres`; `/home/claude/pgstart.sh` starts it (socket /tmp); `create user odoo superuser`. odoo.conf: db_host /tmp, db_user odoo, addons_path src/addons,src/odoo/addons, without_demo, data_dir.
- Test DB: `odoo-bin -d t21 -i sale_management,purchase,point_of_sale,stock,l10n_sa,base_automation,base_import_module,purchase_stock,sale_stock --load-language=ar_001 --stop-after-init`; admin lang ar_001, company country SA; then either `tools/impall.sh t21 <repo>` (Import Module, in dependency order), or better, like the server: an odoo.conf whose addons_path also contains the repo clone (`/tmp/odoo_disk.conf` style), `-i 20_004_update`, then run the `20_004_update.action_install_all` server action from `odoo-bin shell` (installs all 63; verified on t24).
- Tools (in the repo `_dev/tools`; older paths in the scripts say `/home/claude/skye20/tools` and `/home/claude/skye20/mods`: adapt them to the clone):
  - `impall.sh DB DIR [mods]` import all / some modules in order; `imp.sh mods...` import into DB `s20` and restart (edit DB name if needed); `up.sh` start pg + odoo.
  - `shot.py out.png path [selectors | js:... | wait:N]` (Playwright screenshots; env `W`, `H`, `L`=login) — run with `/usr/local/bin/python3`; `rshot.py` report HTML screenshot.
  - `build_section.py <nums>` generator of the 11 section modules (150…425), extra files in `section_extra/<num>/`, versions/logs in `BUMP` (line 11). Note: regenerating 225/275/300/375/400 brings in the newer generator code (settings tabs, scroll fix) → bump and test them when you do.
  - `rename20.py` old→new name map (`MAP`) and text rewriter.
  - `build_perm_*.py`, `po.py`, `build_i18n.py`…

## 5. Modules now (89, all `20_*`; `90_demo_data` was deleted in batch 298) — full list with versions in `INSTALL_ORDER.md` / HANDOFF
- 001 base · 002 permissions (custom permissions engine) · 004 update («تحديث سكاي») · 005 backup (download of this DB, Python controller) · 025 main_dashboard
- 050–059 look: theme, tiles, app_menus, company_name, footer, form_bar, user_menu, user_avatar, lang_switcher, branding · 060 arabic_terms («اعتماد» instead of «تصديق»)
- 075 admin_access · 076 subscription · 077 activity_log
- 100 print_design · 101 print_layout
- 125–140 others: hide_chatter, row_numbers, columns_menu, hide_title, global_rules, list_dates, doc_columns, list_export, list_filters, 134 invoice_form (shared document screen), 135 partner_form, 136 bilingual_search (Arabic / English / transliteration / keyboard layout in every search), 137 no_duplicates (same name refused / similar name asked: partners, products, accounts), 138 currency (currency box shown and editable only with the section permission 128/328/228/425/815; hidden for the others), 139 invoice_stock, 140 entry_form (journal entry screen: lines always shown, debit / credit totals and balance), 141 print_options (Print → window: Open / Download / Print), 142 excel_style (styled Excel exports; Python)
- Sections: 150 sales_dashboard / 151 sales_permissions / 152 quotation_layout / 153 sales_discount; 176 pos_permissions / 177 pos_cash_customer / 178 pos_print_options / 179 pos_reports / 180 pos_discounts; 200 invoice_dashboard / 201 invoice_permissions / 202 invoice_layout; 225 rinvoice_dashboard; 250 purchase_dashboard / 251 purchase_permissions / 252 purchase_layout / 253 purchase_discount; 275 bill_dashboard / 276 bill_permissions / 277 bill_layout; 300 rbill_dashboard; 325 customer_dashboard / 326 customer_permissions / 327 statement_layout; 350 vendor_dashboard / 351 vendor_permissions; 375 receipt_dashboard / 376 voucher_permissions / 377 voucher_layout; 400 payment_dashboard; 425 products_dashboard / 426 products_permissions; 450 accounting_dashboard / 451 accounting_permissions / 452 journal_entry_layout / 453 accounting_menus
- 500 reports_dashboard · 501 reports_permissions

## 6. Latest features (batches 58–74) — details in HANDOFF
- List toolbar compaction; **gear button** before the view switcher (colour of the document, permission `*_list_gear`) opening the **section settings page** (client action `odo20_s<num>_settings`, tabs from `settings_tabs()` in the generator: «الطباعة» = print layout settings form embedded, «الخصم» for 150/200).
- Period filter Today/Week/Month/Year in every documents list; Odoo figures dashboards hidden; export/import permissions per section (export ticked by default, import not).
- Status bar + notebook tabs in the document colour; purchase order screen like the bill screen (fields row, lines, totals table); vouchers without «نوع السداد»; returns without discount.
- **Sales discount (153):** 4 permissions per section (line %, line amount, total %, total amount; not auto-ticked); the way (percent or amount, one of them) chosen per section in the gear page «الخصم» (default amount/amount). Line amount discount → Odoo `discount` % at full precision. **Total discount: taken off the total with VAT without touching lines/VAT; on posting a sales invoice a discount entry (debit discount-allowed account, credit receivable) is posted and reconciled with it** (account / journal in the «الخصم» tab, fallback the company cash-discount-loss account + first general journal). Quotation → invoice carries the discounts. Prints (202, 152) show «خصم على الإجمالي» and «الصافي المستحق», and amount-discount lines show the amount.
- 252 purchase order print (R / L).

## 6b. Server-folder install (since batch 75)
- Wael installs from the server addons folder (`/opt/docker/sademo20/odoo-data/addons/20.0`), about 30 DBs. Every module **must have `__init__.py`**, otherwise Odoo skips the directory.
- Never add a manual `monetary` field whose `currency_field` isn't `x_`. It is skipped while the registry loads from disk. Use `float` with `widget="monetary"`.
- `20_004_update`: Settings → «تحديث سكاي» with the buttons «تحديث الجديد» / «تحديث الكل». No auto-update (Wael's choice). After uploading files: restart, then click the button in each DB.
- RTL bundles flip `direction: ltr`. Write `direction: ltr #{"/*rtl:ignore*/"};`.

## 6c. GitHub (since batch 77)
- Repo: https://github.com/odoshare/skye (private, `main`, flat layout). Local clone: `/home/claude/skye20-repo` (remote `origin`). Push needs `add_repo odoshare/skye access=push` in the session first.
- Server: Contabo 169.58.184.142, container `sademo20`. The addons folder is a git checkout (deploy key, read-only).
- Demo server only: cron `skye-autopull.sh` every 1 min (pull + restart on a new commit). Client servers: NEVER auto-pull or auto-restart. Manual `skye-update.sh` only, when Wael decides.
- Delivery = commit + push to `main`; Wael runs `skye-update.sh`, then «تحديث الجديد» in each DB.

## 6d. Batches 75–80 (2026-11-29/30)
- **75:** `__init__.py` in all modules; float fields instead of manual monetary in 134/153/250; new `20_004_update`.
- **76:** logo column in the update screen.
- **77:** GitHub repo + server git checkout.
- **78:** «تثبيت الكل» button.
- **79:** `20_076_subscription` 20.0.1.1.0, the admin side notice opens the subscription page (subscription managers only).
- **80:** demo auto-pull cron.

## 6e. Batch 81 (2026-11-30)
- **81:** purchase discount `20_253_purchase_discount` (PO + vendor bill, same as 153; bill total discount entry: debit payable / credit discount received, reconciled), permissions 224–227 / 421–424, gear «الخصم» tab in 250/275, 153 account.move fields per `move_type`, 277 print. Generator `_dev/tools/build_purchase_discount.py`. `build_section.py` synced with batch 75 (`__init__.py`, float fields).

## 6f. Batch 82
- **82:** totals row colour = `var(--odo20-new)` (colour of the open tile) in 134/150/250; returns have no total discount (153 computes 0 outside out_invoice/in_invoice) and no discount column on purchase returns.
- **83:** a posted return reverses the returned share of its invoice total discount (153: entry with the accounts / journal of the invoice discount entry, reconciled; sales and purchases); discount-entry links not copied on duplicate.
- **84:** 129 global rules: a new document is saved only when complete (partner + product line; voucher partner + amount; entry account + amount); incomplete new ones are dropped on leave without asking; complete / edited ones ask «مستند غير محفوظ» Save / Discard / Back.
- **85:** 201: sales returns only from the invoice (325 direct return, not ticked; New hidden by `refund_new.js`), price of the invoice (326, not ticked), and for everyone returned qty (all returns of the invoice) ≤ invoiced, product must be on the invoice. Strict permissions 310 reset to draft (batch 92), 325 (batch 88), 326 (batch 89) and 327 (product / description / taxes of a return, batch 90) are required from everyone, admin included — read from the tick `x_odo20_perm_ids` (`strict_ok`), never from the group (an enabled admin gets every permission group); a return from an invoice: only the quantity, notes and deleting a line (Skye permissions enabled + 325 ticked), and a return's «المستند المصدر» = its invoice.

## 6g. Colours (batch 95)
- The colour of a document screen = `--odo20-new` on body: set by 20_051_tiles from the open tile, else from the section module of the screen (body.dataset odo20SecAction → that tile's colour, else odo20SecColor = `SECCOLOR` in build_section.py). Never use `--odo20-doc-c` (never ported).

## 7. Pending / backlog
- **Backup (decided 2026-12-01):** the button only = `20_005_backup` (done, batch 125). No daily server backup script (not chosen; if ever: demo only first).
- Small: the RST warning «Unexpected indentation» in `20_076_subscription` manifest description (cosmetic).
- Wael to say: other contents of the gear settings page («واشياء اخرى هحددها مع بعض»), other discount points («أولاً…»).
- Earlier backlog: migrate the remaining parts fully into section modules (lines, filters, export…); 003 install_all + categories; vendor-bill import (AI) design awaiting answers; hide tiles per permission; document settings screen (odo17_doc_settings) and print dialog (odo17_print_dialog) not ported; leftover English strings («Add Line», «Description», «Download»); layout settings are writable by managers only (gear page Save fails for normal users); multi-document PDF needs patched wkhtmltopdf on the server.

## 7. Key Skye design decisions to keep (from the 17 work)
- Colours per document: sales invoice green `#2B8A3E`, purchases blue `#1C7ED6`, quotations/orders orange `#E8590C`, sales return red `#C92A2A`, purchase return `#A61E4D`, receipt `#0C8599` (print: green), payment voucher orange/red, transfer purple `#7048E8`, journal entry `#495057`, customer `#364FC7`, vendor `#0B7285`, product `#D6336C`.
- Fields as inset boxes, labels beside / centered as on each screen; big readable prints for weak eyesight; no amount in words anywhere; voucher number large black on white in the print.
- Leave a document: not complete (partner + product) → leave without asking, not saved; complete or edited → dialog «مستند غير محفوظ» (حفظ / تجاهل / عودة) (batch 84). Any other screen: a new record with nothing entered → dropped silently (batch 91).
- Vouchers: «جهة القبض» / «جهة الصرف» = journal, «البـيــــــــان» memo centered, «ترحيل» instead of «تأكيد» (quotation keeps «تأكيد»), no «قيد اليومية» smart button, Print button always visible.
- Default user avatar: man in a suit picture (in `odo17_backend_theme/static/img/user_default.png`).


## 9. Files for the new chat
- Nothing is required: everything is in GitHub (`odoshare/skye`: modules + `_dev/docs` + `_dev/tools`).
- Wael also keeps `SKYE20_START.md` as an attachment, in case GitHub access isn't linked yet. In that case ask him to link GitHub in claude.ai Settings → Connectors, give the Claude app access to `skye`, and say «شيك تاني».
- Optional reference of the 17 features: `SKYE_ALL_MODULES.zip`, `ODO17_MODULES_README.md`.
