# ترتيب تثبيت موديولات سكاي 20 (77 موديول)

## الأسرع: زر «تثبيت الكل»
في القاعدة الجديدة: فعّل العربي، وبعدين التطبيقات ← تحديث قائمة التطبيقات ← ثبّت **`20_004_update`** بس. بعدها الإعدادات ← **تحديث سكاي** ← **«تثبيت الكل»**، وده بيثبّت الـ 77 موديول وتطبيقات أودو اللي محتاجاها مرة واحدة (بياخد كام دقيقة).

## الطريقة الأولى (المناسبة لعدد كبير من القواعد): فولدر الموديولات على السيرفر
1. فك `SKYE20_addons_folder.zip` وارفع الـ 77 فولدر جوه فولدر الموديولات على السيرفر (عندك: `/opt/docker/sademo20/odoo-data/addons/20.0`). **امسح الفولدرات اللي رفعتها قبل كده الأول**، لأنها كانت ناقصة ملف `__init__.py` وأودو بيتجاهلها.
2. اعمل **Restart للكونتينر**.
3. في كل قاعدة جديدة: ثبّت تطبيقات أودو الأول (المبيعات، والمشتريات، والفوترة / المحاسبة، ونقاط البيع، والمخزون، والمحاسبة السعودية `l10n_sa`)، وفعّل العربي. بعدها التطبيقات ← **تحديث قائمة التطبيقات**، وثبّت الموديولات بالترتيب اللي تحت.
4. **التحديث بعد كده:** ارفع الفولدرات الجديدة فوق القديمة، واعمل Restart، وبعدين في كل قاعدة: الإعدادات ← **تحديث سكاي** ← «تحديث الجديد».

## الطريقة التانية: استيراد موديول (قاعدة واحدة)
التطبيقات ← **استيراد موديول**: كل ملف `.zip` جوه الأجزاء لوحده، **بالترتيب ده بالظبط** (Force init). وبعد آخر واحد Ctrl+F5.

> الأجزاء الأربعة مقسّمة على حسب الترتيب ده.

## الجزء 1: الأساس والشكل والحماية (001–077) (`SKYE20_1_base_look_protection.zip`)

1. `20_001_base` — 001 · Base (20.0.1.0.1)
2. `20_002_permissions` — 002 · Custom Permissions (20.0.1.5.0)
3. `20_004_update` — 004 · Skye Update (20.0.1.1.1) **جديد**
4. `20_005_backup` — 005 · Backup (20.0.1.0.0) — the one module with Python: from the server addons folder only
5. `20_025_main_dashboard` — 025 · Home Dashboard (20.0.1.6.1)
6. `20_050_theme` — 050 · Theme (20.0.1.5.2)
7. `20_051_tiles` — 051 · Tiles (20.0.1.4.8)
8. `20_052_app_menus` — 052 · App Menus (20.0.1.1.3)
9. `20_053_company_name` — 053 · Company Name (20.0.1.0.1)
10. `20_054_footer` — 054 · Footer (20.0.1.1.1)
11. `20_055_form_bar` — 055 · Form Bar (20.0.1.1.0)
12. `20_056_user_menu` — 056 · User Menu (20.0.1.0.1)
13. `20_057_user_avatar` — 057 · User Avatar (20.0.1.2.0)
14. `20_058_lang_switcher` — 058 · Language Switcher (20.0.1.0.1)
15. `20_059_branding` — 059 · Branding (20.0.1.6.6)
- `20_060_arabic_terms` — 060 · Arabic Terms (20.0.1.2.2) — after 059
16. `20_075_admin_access` — 075 · Admin Access (20.0.1.0.2)
17. `20_076_subscription` — 076 · System Subscription (20.0.1.1.2)
18. `20_077_activity_log` — 077 · Document Activity Log (20.0.1.1.0) — after 100 (depends on `20_100_print_design`)
- `20_078_user_limits` — 078 · User Limits (20.0.1.0.1) — after 001 (Python: restart)
- `20_079_units` — 079 · Units of Measure (20.0.1.0.1) — after 001 (needs `product`)

## الجزء 2: الطباعة وأخرى (100–135) + كشف الحساب 327 (`SKYE20_2_print_others.zip`)

19. `20_100_print_design` — 100 · Design (20.0.1.0.3)
20. `20_101_print_layout` — 101 · Odoo Documents Header from Design (20.0.1.0.1)
21. `20_125_hide_chatter` — 125 · Hide Chatter (20.0.1.0.1)
22. `20_126_row_numbers` — 126 · Row Numbers (20.0.1.1.0)
23. `20_127_columns_menu` — 127 · Columns Menu (20.0.1.0.2)
24. `20_128_hide_title` — 128 · Lists Without Title (20.0.1.0.1)
25. `20_129_global_rules` — 129 · Global Rules (20.0.1.4.14)
26. `20_130_list_dates` — 130 · List Dates (20.0.1.1.0)
27. `20_131_doc_columns` — 131 · Document Columns (20.0.1.0.2)
28. `20_132_list_export` — 132 · List Export (20.0.1.4.1)
29. `20_133_list_filters` — 133 · List Filters (20.0.1.1.4)
30. `20_134_invoice_form` — 134 · Invoice Form (20.0.1.0.36)
31. `20_327_statement_layout` — 327 · Statement of Account (20.0.1.6.7)
32. `20_135_partner_form` — 135 · Customer and Vendor Screen (20.0.1.5.8)
33. `20_136_bilingual_search` — 136 · Bilingual Search (20.0.1.0.0)
34. `20_137_no_duplicates` — 137 · No Duplicate Names (20.0.1.0.1)
- `20_140_entry_form` — 140 · Journal Entry Form (20.0.1.0.0) — after 134
- `20_141_print_options` — 141 · Print Options (20.0.1.0.1) — after 001
- `20_142_excel_style` — 142 · Excel Style (20.0.1.0.0) — after 001 (Python: restart)
- `20_143_whatsapp_send` — 143 · WhatsApp Send (20.0.1.0.0) — after 001 (needs sale, account)

## الجزء 3: الأقسام (150–453) (`SKYE20_3_sections.zip`)

35. `20_150_sales_dashboard` — 150 · Sales Dashboard (20.0.1.3.17)
36. `20_151_sales_permissions` — 151 · Permissions: Sales (20.0.1.5.0)
37. `20_152_quotation_layout` — 152 · Quotation Layout (Quotation R / L) (20.0.1.2.0)
38. `20_153_sales_discount` — 153 · Sales Discount (20.0.1.1.3)
39. `20_176_pos_permissions` — 176 · Permissions: Point of Sale (20.0.1.1.1)
- `20_177_pos_cash_customer` — 177 · Point of Sale: Cash Customer (20.0.1.0.0) — after 176
- `20_178_pos_print_options` — 178 · Point of Sale: Print Options (20.0.1.0.0) — after 177
- `20_179_pos_reports` — 179 · Point of Sale: Register Reports (20.0.1.0.0) — after 176
- `20_180_pos_discounts` — 180 · Point of Sale: Discounts (20.0.1.0.0) — after pos_discount (Odoo)
40. `20_200_invoice_dashboard` — 200 · Invoice Dashboard (20.0.1.2.11)
41. `20_201_invoice_permissions` — 201 · Permissions: Sales invoices (20.0.1.11.0)
42. `20_202_invoice_layout` — 202 · Sales Invoice Layout (Tax Invoice 1) (20.0.1.3.5)
- `20_205_invoice_layout_2` — 205 · Sales Invoice Layout 2 (Tax Invoice 2) (20.0.1.0.3) — after 202 (optional design)
- `20_206_invoice_layout_3` — 206 · Sales Invoice Layout 3 (Tax Invoice 3) (20.0.1.0.3) — after 202 (optional design)
- `20_207_invoice_layout_4` — 207 · Sales Invoice Layout 4 (Tax Invoice 4) (20.0.1.2.1) — after 202 (optional design)
43. `20_225_rinvoice_dashboard` — 225 · Sales Return Dashboard (20.0.1.0.9)
44. `20_250_purchase_dashboard` — 250 · Purchase Dashboard (20.0.1.2.10)
45. `20_251_purchase_permissions` — 251 · Permissions: Purchases (20.0.1.5.0)
46. `20_252_purchase_layout` — 252 · Purchase Order Layout (Purchase Order R / L) (20.0.1.0.6)
47. `20_253_purchase_discount` — 253 · Purchase Discount (20.0.1.0.2) **جديد**
48. `20_275_bill_dashboard` — 275 · Bill Dashboard (20.0.1.2.5)
49. `20_276_bill_permissions` — 276 · Permissions: Purchase invoices (20.0.1.8.0)
50. `20_277_bill_layout` — 277 · Bill Layout (Purchase Invoice 1) (20.0.1.0.8)
51. `20_300_rbill_dashboard` — 300 · Purchase Return Dashboard (20.0.1.0.6)
52. `20_325_customer_dashboard` — 325 · Customer Dashboard (20.0.1.0.2)
53. `20_326_customer_permissions` — 326 · Permissions: Customers (20.0.1.4.0)
54. `20_350_vendor_dashboard` — 350 · Vendor Dashboard (20.0.1.0.3)
55. `20_351_vendor_permissions` — 351 · Permissions: Vendors (20.0.1.3.0)
56. `20_375_receipt_dashboard` — 375 · Receipt Dashboard (20.0.1.0.7)
57. `20_376_voucher_permissions` — 376 · Permissions: Payments (20.0.1.4.0)
58. `20_377_voucher_layout` — 377 · Voucher Layout (Voucher 1) (20.0.1.0.3)
59. `20_400_payment_dashboard` — 400 · Payment Dashboard (20.0.1.0.6)
60. `20_425_products_dashboard` — 425 · Products Dashboard (20.0.1.0.2)
61. `20_426_products_permissions` — 426 · Permissions: Products (20.0.1.1.1)
62. `20_450_accounting_dashboard` — 450 · Accounts Dashboard (20.0.1.7.6)
63. `20_451_accounting_permissions` — 451 · Permissions: Accounts (20.0.1.0.2)
64. `20_452_journal_entry_layout` — 452 · Journal Entry Print (20.0.1.0.2)
65. `20_453_accounting_menus` — 453 · Accounting Menus (20.0.1.0.1)

## الجزء 4: التقارير (500–501) (`SKYE20_4_reports.zip`)

66. `20_500_reports_dashboard` — 500 · Reports (20.0.1.13.1)
67. `20_501_reports_permissions` — 501 · Permissions: Reports (20.0.1.9.1)
68. `20_138_currency` — 138 · Currency (20.0.1.1.0) — after the sections (depends on 134, 150, 250 and the permissions 151 / 201 / 251 / 276 / 376)

**ملاحظات:**
- `20_327_statement_layout` (كشف الحساب) متحطوط في الجزء 2 عشان `20_135_partner_form` محتاجه، فلازم يترفع قبله.
- `odo20_voucher_layout` القديم مش موجود، لأن `20_377_voucher_layout` بيغني عنه.
- الأسامي الجديدة لقاعدة جديدة بس. ماترفعهاش على قاعدة فيها موديولات `odo20_*`.
69. `20_203_invoice_options` — 203 · Sales Invoice Options (20.0.1.1.0) — after 134 and 201
70. `20_278_bill_options` — 278 · Vendor Bill Options (20.0.1.1.0) — after 134 and 276
71. `20_378_voucher_options` — 378 · Voucher Options (20.0.1.0.0) — after 134 and 376
72. `20_427_product_form` — 427 · Product Form (20.0.1.2.1) — after 426
73. `20_139_invoice_stock` — 139 · Stock from Invoices (20.0.1.1.1) — after 134, 201 and 276 (needs stock, sale_stock, purchase_stock)
74. `20_475_inventory_dashboard` — 475 · Inventory Dashboard (20.0.1.1.4) — needs stock_account
75. `20_454_fixed_assets` — 454 · Fixed Assets (20.0.1.0.1) — after 002 and 450 (needs base_automation)
76. `20_455_budgets` — 455 · Budgets (20.0.1.0.1) — after 002 and 450 (needs base_automation)
77. `20_204_invoice_side_menu` — 204 · WITHDRAWN trial, does nothing (20.0.1.1.0) — uninstall it where it is installed

