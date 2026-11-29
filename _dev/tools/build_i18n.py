"""Build the translation files of a data-only module from its XML files and an English→Arabic dictionary."""
import re, sys, os
from lxml import etree
sys.path.insert(0, '/home/claude/gen')
import geni18n


def build(module, path, AR, name, summary, selections):
    records = []
    terms = []
    missing = set()

    def ar(s):
        if s not in AR:
            missing.add(s)
            return s
        return AR[s]

    model_of = {}
    for root, _, files in os.walk(os.path.join(path, 'data')):
        pass
    xml_files = [os.path.join(d, f) for d in ('data', 'views', 'report') if os.path.isdir(os.path.join(path, d))
                 for f in sorted(os.listdir(os.path.join(path, d))) if f.endswith('.xml') and not f.startswith('i18n')]
    for fpath in xml_files:
        tree = etree.parse(os.path.join(path, fpath) if not fpath.startswith('/') else fpath)
        for rec in tree.getroot():
            if not isinstance(rec.tag, str):
                continue
            rid = rec.get('id')
            if rec.tag == 'menuitem':
                xid = f'{module}.{rid}'
                records.append((xid, 'name', ar(rec.get('name'))))
                geni18n.source_of[xid, 'name'] = rec.get('name')
                model_of[xid] = 'ir.ui.menu'
                continue
            if rec.tag != 'record':
                continue
            model = rec.get('model')
            xid = f'{module}.{rid}'
            fields = {f.get('name'): f for f in rec.findall('field')}
            def add(fname, text):
                if text and text.strip():
                    records.append((xid, fname, ar(text.strip())))
                    geni18n.source_of[xid, fname] = text.strip()
                    model_of[xid] = model
            if model == 'ir.model':
                if 'name' in fields:
                    add('name', fields['name'].text)
            elif model == 'ir.model.fields':
                if 'field_description' not in fields:
                    continue
                add('field_description', fields['field_description'].text)
                if 'help' in fields:
                    add('help', fields['help'].text)
            elif model in ('ir.actions.act_window', 'ir.actions.server', 'ir.actions.client', 'ir.actions.report'):
                if not (fields.get('name') is not None and fields['name'].text and fields['name'].text.startswith(module + ':')):
                    add('name', fields['name'].text)
                if model == 'ir.actions.act_window' and 'help' in fields:
                    h = fields['help']
                    for el in h.iter():
                        if el.text and el.text.strip():
                            pass
                    # help html: translate the paragraphs as terms of the field
                    src = ''.join(etree.tostring(c, encoding='unicode') for c in h)
                    texts = [t.strip() for t in re.findall(r'>([^<]+)<', src) if t.strip()]
                    if texts:
                        terms.append((xid, {t: ar(t) for t in texts}, 'help'))
            elif model == 'ir.ui.view':
                arch = fields['arch']
                found = {}
                for el in arch.iter():
                    if not isinstance(el.tag, str):
                        continue
                    for attr in ('string', 'placeholder', 'confirm', 'help', 'sum'):
                        v = el.get(attr)
                        if v and not v.startswith('%(') and attr in ('string', 'placeholder', 'confirm', 'help', 'sum'):
                            found[v] = ar(v)
                    if el.text and el.text.strip() and el.tag not in ('field',):
                        found[el.text.strip()] = ar(el.text.strip())
                if found:
                    terms.append((xid, found, 'arch_db'))
            elif model == 'ir.sequence':
                pass
    if missing:
        raise SystemExit('Missing translations:\n' + '\n'.join(sorted(missing)))
    apply_terms = [(x, d) for x, d, f in terms if f == 'arch_db']
    help_terms = [(x, d) for x, d, f in terms if f == 'help']
    xml = geni18n.apply_xml(module, records, apply_terms)
    # help of window actions: html terms
    if help_terms:
        extra = ''.join(f"    ({x!r}, 'help', {d!r}),\n" for x, d in help_terms)
        xml = xml.replace("TERMS = [\n", "TERMS = [\n" + extra, 1)
    open(os.path.join(path, 'data/i18n_apply.xml'), 'w', encoding='utf-8').write(xml)
    open(os.path.join(path, 'data/i18n_selections.xml'), 'w', encoding='utf-8').write(geni18n.selections_xml(module, selections, name, summary))
    os.makedirs(os.path.join(path, 'i18n'), exist_ok=True)
    po = geni18n.po(module, records, apply_terms, lambda x: model_of.get(x, 'ir.model'))
    for x, d in help_terms:
        for src, a in d.items():
            po += f'\n#. module: {module}\n#: model_terms:ir.actions.act_window,help:{x}\nmsgid "{src}"\nmsgstr "{a}"\n'
    open(os.path.join(path, 'i18n/ar.po'), 'w', encoding='utf-8').write(po)
    print('records', len(records), 'views', len(apply_terms))
