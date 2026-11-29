"""Odoo 20 server QWeb: <t t-call="X"><t t-set="a" t-value="b"/>...</t> -> <t t-call="X" a="b" .../>
(t-set inside the body of a t-call is not passed to the called template any more).
usage: python3 tcall_attrs.py file.xml ...   (only bodies made of t-set elements are converted; others are listed)"""
import re, sys, html
SET = r'<t\s+t-set="([^"]+)"\s+t-value="([^"]*)"\s*/>'
PAT = re.compile(r'<t(\s+[^>]*?t-call="[^"]+"[^>]*?)(?<!/)>((?:\s*' + SET + r')+)\s*</t>', re.S)
for p in sys.argv[1:]:
    s = open(p, encoding='utf-8').read()
    n = 0
    def rep(m):
        global n; n += 1
        attrs = ' '.join('%s="%s"' % (k, v) for k, v in re.findall(SET, m.group(2)))
        return '<t%s %s/>' % (m.group(1).rstrip(), attrs)
    s2 = PAT.sub(rep, s)
    if s2 != s:
        open(p, 'w', encoding='utf-8').write(s2)
    left = [l.strip()[:120] for l in s2.splitlines() if 't-call=' in l and not l.rstrip().endswith('/>')]
    print(p, 'converted', n, '| t-call with a body left:', len(left))
    for l in left:
        print('    ', l)
