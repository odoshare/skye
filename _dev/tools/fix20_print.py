"""Common Odoo 20 fixes after port17.py for print modules: usage fix20_print.py MODULE_DIR"""
import re, sys, os, glob
d = sys.argv[1]
def conv(m):
    call, body = m.group(1), m.group(2)
    sets = re.findall(r'<t t-set="(\w+)" t-value="([^"]*)"\s*/>', body)
    if re.sub(r'<t t-set="(\w+)" t-value="([^"]*)"\s*/>', '', body).strip():
        return m.group(0)
    return '<t t-call="%s" %s/>' % (call, ' '.join('%s="%s"' % kv for kv in sets))
for p in glob.glob(os.path.join(d, 'report', '*.xml')) + glob.glob(os.path.join(d, 'views', '*.xml')):
    s = open(p).read(); o = s
    s = re.sub(r'<t t-call="([^"]+)">((?:\s*<t t-set="\w+" t-value="[^"]*"\s*/>\s*)+)</t>', conv, s)
    # registry: only when the field exists
    s = re.sub(r'(\w+)\.company_registry', lambda m: "('company_registry' in %s and %s.company_registry)" % (m.group(1), m.group(1)), s)
    s = re.sub(r'\((\w+)\.phone or \1\.mobile\)', r'\1.phone', s)
    s = re.sub(r'(\w+)\.phone or \1\.mobile', r'\1.phone', s)
    s = s.replace('icon="fa-print"', 'icon="print"').replace('<tree>', '<list>').replace('</tree>', '</list>')
    if s != o:
        open(p, 'w').write(s); print('fixed', p)
    left = re.findall(r'<t t-call="[^"]+">\s*<t t-set', s)
    if left: print('  t-call bodies left:', len(left), p)
