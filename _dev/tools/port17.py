"""Mechanical Odoo 17 -> 20 port of a Skye data-only module.

usage: python3 port17.py SRC_MODULE_DIR NEW_NAME [extra_depends,comma,separated]

Copies SRC into skye20/mods/NEW_NAME and applies:
- module renames (odo17_xxx -> odo20 names of the map), odo17 -> odo20, o17 css prefixes kept
- t-esc -> t-out, report_file removed, groups_id -> group_ids
- ir.model.access.csv -> security/access.xml (ir.access, operation crud subset)
- get_param/set_param left for manual review (printed)
- data/i18n_apply.xml dropped; data/i18n_selections.xml dropped when empty, else clear_cache removed
- version 20.0.1.0.0, depends: 20_001_base + renamed deps
Prints the remaining spots that need a human look.
"""
import csv, os, re, shutil, sys

RENAMES = {
    'odo17_report_design': '20_100_print_design',
    'odo17_design_layout': '20_101_print_layout',
    'odo17_partner_statement': '20_327_statement_layout',
    'odo17_journal_entry_print': '20_452_journal_entry_layout',
    'odo17_payment_voucher': 'odo20_voucher_layout',
    'odo17_subscription': '20_076_subscription',
    'odo17_partner_form': '20_135_partner_form',
    'odo17_invoice_form': '20_134_invoice_form',
    'odo17_reports': '20_500_reports_dashboard',
    'odo17_print_dialog': 'odo20_print_dialog',
    'odo17_report_filename': 'odo20_print_filename',
    'odo17_doc_settings': 'odo20_doc_settings',
}

src, new = sys.argv[1].rstrip('/'), sys.argv[2]
extra = [d for d in (sys.argv[3].split(',') if len(sys.argv) > 3 else []) if d]
old = os.path.basename(src)
dst = os.path.join('/home/claude/skye20/mods', new)
if os.path.exists(dst):
    shutil.rmtree(dst)
shutil.copytree(src, dst)
os.chdir(dst)


def ren(t):
    t = t.replace(old, new)
    for a, b in RENAMES.items():
        t = t.replace(a, b)
    return t.replace('odo17', 'odo20')


# access csv -> ir.access
acc = 'security/ir.model.access.csv'
access_xml = None
if os.path.exists(acc):
    rows = list(csv.DictReader(open(acc, encoding='utf-8')))
    out = ['<?xml version="1.0" encoding="utf-8"?>', '<odoo>',
           '    <!-- Odoo 20: access rights are ir.access (operation = subset of "crud") -->']
    for r in rows:
        op = ''.join(c for c, k in zip('crud', ('perm_create', 'perm_read', 'perm_write', 'perm_unlink')) if r.get(k, '0').strip() == '1')
        model = r['model_id:id']
        out.append('    <record id="%s" model="ir.access">' % r['id'])
        out.append('        <field name="name">%s</field>' % r['name'])
        out.append('        <field name="model_id" ref="%s"/>' % model)
        if r.get('group_id:id'):
            out.append('        <field name="group_id" ref="%s"/>' % r['group_id:id'])
        out.append('        <field name="operation">%s</field>' % (op or 'r'))
        out.append('    </record>')
    out.append('</odoo>')
    open('security/access.xml', 'w', encoding='utf-8').write(ren('\n'.join(out) + '\n'))
    os.remove(acc)
    access_xml = 'security/access.xml'

def xml_access(mo):
    body = mo.group(2)
    op = ''.join(c for c, k in zip('crud', ('perm_create', 'perm_read', 'perm_write', 'perm_unlink'))
                 if re.search(r'name="%s" eval="(True|1)"' % k, body))
    keep = '\n'.join(l for l in body.split('\n') if 'perm_' not in l and l.strip())
    return '<record id="%s" model="ir.access">\n%s\n        <field name="operation">%s</field>\n    </record>' % (mo.group(1), keep, op or 'r')


# i18n helpers
if os.path.exists('data/i18n_apply.xml'):
    os.remove('data/i18n_apply.xml')
sel = 'data/i18n_selections.xml'
keep_sel = False
if os.path.exists(sel):
    s = open(sel, encoding='utf-8').read()
    body = s[s.index('SELECTIONS = [') + 14:s.index(']\nlangs')]
    keep_sel = bool(body.strip())
    if keep_sel:
        a = s.find('    <!-- Name and summary of the module')
        if a > -1:
            s = s[:a] + s[s.index('</odoo>'):]
        s = s.replace('    env.registry.clear_cache()\n', '')
        open(sel, 'w', encoding='utf-8').write(s)
    else:
        os.remove(sel)

for dp, dn, fn in os.walk('.'):
    for f in fn:
        if not f.endswith(('.xml', '.py', '.po', '.md', '.scss', '.js', '.csv')):
            continue
        p = os.path.join(dp, f)
        t = open(p, encoding='utf-8').read()
        t2 = ren(t)
        if f.endswith('.xml'):
            t2 = t2.replace('t-esc=', 't-out=')
            t2 = re.sub(r'<record id="([^"]+)" model="ir\.model\.access">(.*?)</record>', xml_access, t2, flags=re.S)
            t2 = re.sub(r'\s*<field name="report_file">[^<]*</field>', '', t2)
            t2 = t2.replace('<field name="groups_id"', '<field name="group_ids"')
        if t2 != t:
            open(p, 'w', encoding='utf-8').write(t2)

m = open('__manifest__.py', encoding='utf-8').read()
m = re.sub(r"'version': '[^']*'", "'version': '20.0.1.0.0'", m)
deps = eval(re.search(r"'depends': (\[[^\]]*\])", m).group(1))
deps = ['20_001_base'] + [d for d in deps if d not in ('web', '20_001_base')] + extra
m = re.sub(r"'depends': \[[^\]]*\]", "'depends': %r" % deps, m)
m = m.replace("        'data/i18n_apply.xml',\n", "")
if not keep_sel:
    m = m.replace("        'data/i18n_selections.xml',\n", "")
if access_xml:
    m = m.replace("'security/ir.model.access.csv'", "'%s'" % access_xml)
open('__manifest__.py', 'w', encoding='utf-8').write(m)

print('->', dst, 'depends', deps)
os.system(r"grep -rnE 'get_param|set_param|ir\.rule|numbercall|fa fa-|fa-[a-z]|t-raw|\bdatas\b|payment_id\b|company_registry|\.mobile\b|readGroup|read_group|useState|static props|useService\(\"(company|user)\"\)|attrs=|states=|<tree' --include=*.xml --include=*.js --include=*.py . | cut -c1-200")
