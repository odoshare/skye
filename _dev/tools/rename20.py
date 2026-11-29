"""Rename every Skye 20 module to the approved numbering 20_<NNN>_<name> (plan in SKYE20_HANDOFF.md).
usage: rename20.py SRC_MODS DST_MODS   -> writes the renamed tree into DST (SRC untouched)
       rename20.py --text FILE...      -> rewrites module references in text files in place (tools)"""
import os, re, sys, shutil, ast

MAP = {
    'odo20_base': '20_001_base',
    'odo20_sec_permissions': '20_002_permissions',
    'odo20_home_dashboard': '20_025_main_dashboard',
    'odo20_theme': '20_050_theme',
    'odo20_theme_tiles': '20_051_tiles',
    'odo20_theme_app_menus': '20_052_app_menus',
    'odo20_theme_company_name': '20_053_company_name',
    'odo20_theme_footer': '20_054_footer',
    'odo20_theme_form_bar': '20_055_form_bar',
    'odo20_theme_user_menu': '20_056_user_menu',
    'odo20_theme_user_avatar': '20_057_user_avatar',
    'odo20_lang_switcher': '20_058_lang_switcher',
    'odo20_branding': '20_059_branding',
    'odo20_admin_access': '20_075_admin_access',
    'odo20_subscription': '20_076_subscription',
    'odo20_doc_activity_log': '20_077_activity_log',
    'odo20_print_design': '20_100_print_design',
    'odo20_print_layout': '20_101_print_layout',
    'odo20_hide_chatter': '20_125_hide_chatter',
    'odo20_list_row_numbers': '20_126_row_numbers',
    'odo20_list_columns_menu': '20_127_columns_menu',
    'odo20_list_hide_title': '20_128_hide_title',
    'odo20_global_rules': '20_129_global_rules',
    'odo20_list_dates': '20_130_list_dates',
    'odo20_list_doc_columns': '20_131_doc_columns',
    'odo20_list_export': '20_132_list_export',
    'odo20_list_filters': '20_133_list_filters',
    'odo20_screen_invoice': '20_134_invoice_form',
    'odo20_screen_partner': '20_135_partner_form',
    'odo20_perm_sales': '20_151_sales_permissions',
    'odo20_sales_discount': '20_153_sales_discount',
    'odo20_perm_pos': '20_176_pos_permissions',
    'odo20_perm_sale_invoice': '20_201_invoice_permissions',
    'odo20_perm_purchase': '20_251_purchase_permissions',
    'odo20_perm_purchase_invoice': '20_276_bill_permissions',
    'odo20_perm_customers': '20_326_customer_permissions',
    'odo20_statement_layout': '20_327_statement_layout',
    'odo20_perm_vendors': '20_351_vendor_permissions',
    'odo20_perm_payments': '20_376_voucher_permissions',
    'odo20_perm_products': '20_426_products_permissions',
    'odo20_acc_dashboard': '20_450_accounting_dashboard',
    'odo20_perm_accounts': '20_451_accounting_permissions',
    'odo20_journal_entry_layout': '20_452_journal_entry_layout',
    'odo20_acc_menus': '20_453_accounting_menus',
    'odo20_acc_reports': '20_500_reports_dashboard',
    'odo20_perm_reports': '20_501_reports_permissions',
}
# superseded, not carried over: odo20_voucher_layout (replaced by 20_377_voucher_layout)
DROP = {'odo20_voucher_layout'}
CATEGORY = [  # (from, to, category)
    (1, 24, 'Skye/Base'), (25, 49, 'Skye/Home'), (50, 74, 'Skye/Look'), (75, 99, 'Skye/Protection'),
    (100, 124, 'Skye/Print'), (125, 149, 'Skye/Others'), (150, 499, 'Skye/Sections'), (500, 649, 'Skye/Reports'),
]
RX = re.compile(r'(?<![A-Za-z0-9_])(' + '|'.join(sorted(map(re.escape, MAP), key=len, reverse=True)) + r')(?![A-Za-z0-9_])')
TEXT_EXT = ('.py', '.xml', '.js', '.scss', '.css', '.po', '.pot', '.md', '.txt', '.csv', '.json', '.html', '.sh')

# special replacements (patterns that are not exact module names)
SPECIAL = [
    # section permission modules found by name: now 20_NNN_..._permissions
    ("('module', '=like', 'odo20_perm_%')", "('module', '=like', '20\\\\_%\\\\_permissions')"),
]


def rewrite(text):
    for a, b in SPECIAL:
        text = text.replace(a, b)
    return RX.sub(lambda m: MAP[m.group(1)], text)


def display_name(new, old_name):
    num = new.split('_')[1]
    n = old_name
    for p in ('Skye ', ):
        if n.startswith(p):
            n = n[len(p):]
    if re.match(r'^\d{3} · ', n):
        return n
    return '%s · %s' % (num, n)


def category(new):
    num = int(new.split('_')[1])
    for a, b, c in CATEGORY:
        if a <= num <= b:
            return c
    return 'Skye'


def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    for m in sorted(os.listdir(src)):
        if not os.path.isfile(os.path.join(src, m, '__manifest__.py')) or m in DROP:
            continue
        new = MAP.get(m, m)
        out = os.path.join(dst, new)
        if os.path.exists(out):
            shutil.rmtree(out)
        shutil.copytree(os.path.join(src, m), out, ignore=shutil.ignore_patterns('__pycache__'))
        for root, _, files in os.walk(out):
            for f in files:
                p = os.path.join(root, f)
                if not f.endswith(TEXT_EXT):
                    continue
                s = open(p, encoding='utf-8').read()
                t = rewrite(s)
                if t != s:
                    open(p, 'w', encoding='utf-8').write(t)
        mp = os.path.join(out, '__manifest__.py')
        s = open(mp, encoding='utf-8').read()
        d = ast.literal_eval(s)
        nm = display_name(new, d['name'])
        s = s.replace(repr(d['name']), repr(nm), 1) if repr(d['name']) in s else s.replace('"%s"' % d['name'], repr(nm), 1)
        s = re.sub(r"'category': '[^']*'", "'category': '%s'" % category(new), s, count=1)
        open(mp, 'w', encoding='utf-8').write(s)
        print(m, '->', new, '|', nm)


if __name__ == '__main__':
    if sys.argv[1] == '--text':
        for p in sys.argv[2:]:
            s = open(p, encoding='utf-8').read(); t = rewrite(s)
            if t != s:
                open(p, 'w', encoding='utf-8').write(t); print('rewrote', p)
    else:
        main(sys.argv[1], sys.argv[2])
