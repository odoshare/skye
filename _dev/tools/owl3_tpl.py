"""Owl 2 (Odoo 17) -> Owl 3 (Odoo 20) template conversion.

usage: python owl3_tpl.py file.xml TEMPLATE_PREFIX=path/to/component.js:ClassName [...]
- t-esc -> t-out
- in every template whose t-name starts with TEMPLATE_PREFIX, bare names of component members (methods, getters,
  this.x = ... fields, plus "props") get "this." (Owl 3 resolves only this.x for component members)
- <t t-call="X"/> preceded by <t t-set="v" t-value="e"/> siblings: the variables are also passed as attributes
  (Owl 3 does not give the caller's t-set scope to the sub-template)
String literals ('...') inside expressions are left alone. Loop / t-set variables are never touched.
"""
import re
import sys

KEEP = {'t-name', 't-as', 't-set', 't-inherit', 't-inherit-mode', 't-call', 't-slot', 't-set-slot', 'class', 'style',
        'href', 'd', 'viewBox', 'x', 'y', 'cx', 'cy', 'r', 'width', 'height', 'fill', 'stroke', 'points', 'transform',
        'text-anchor', 'role', 'dir', 'title', 'alt', 'src', 'xml:space', 'aria-hidden', 'aria-label', 'stroke-width',
        'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin', 'x1', 'x2', 'y1', 'y2', 'rx', 'ry',
        'preserveAspectRatio', 'font-size', 'opacity', 'id', 'colspan', 'rowspan', 'target', 'rel', 'name', 'value',
        'placeholder', 'for', 'tabindex', 'scope', 'dominant-baseline', 'data-tooltip'}


def members_of(js_path, class_name):
    js = open(js_path, encoding='utf-8').read()
    start = js.index(f'class {class_name}')
    nxt = re.search(r'\n(export )?class \w+', js[start + 10:])
    body = js[start: start + 10 + nxt.start()] if nxt else js[start:]
    names = set(re.findall(r'this\.([A-Za-z_]\w*)\s*=(?!=)', body))
    names |= set(re.findall(r'^    (?:async |get |set |static )?([A-Za-z_]\w*)\s*\(', body, re.M))
    names |= {'props', 'env'}
    names -= {'constructor', 'setup', 'if', 'for', 'while', 'switch', 'catch', 'return', 'template', 'components'}
    return names


def fixer(members):
    pat = re.compile(r"(?<![\w.$'\"])(%s)\b(?!\s*:(?!:))" % '|'.join(sorted(members, key=len, reverse=True)))

    def fix(e):
        out, i = [], 0
        for m in re.finditer(r"'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`", e):
            out.append(pat.sub(r'this.\1', e[i:m.start()]))
            seg = m.group(0)
            if seg.startswith('`'):  # template literal: fix inside ${...}
                seg = re.sub(r'\$\{(.*?)\}', lambda mm: '${' + pat.sub(r'this.\1', mm.group(1)) + '}', seg)
            out.append(seg)
            i = m.end()
        out.append(pat.sub(r'this.\1', e[i:]))
        return ''.join(out)
    return fix


def convert_block(block, fix):
    def tag(m):
        t, name = m.group(0), m.group(1)
        comp = name[:1].isupper()

        def attr(a):
            k, v = a.group(1), a.group(2)
            if k.startswith('t-attf-') or (k in ('class', 'style', 'href', 'title') and False):
                return f'{k}="' + re.sub(r'\{\{(.*?)\}\}', lambda mm: '{{' + fix(mm.group(1)) + '}}', v) + '"'
            if k in KEEP and not (comp and k not in ('class',)) and not (name == 't' and k not in KEEP):
                return a.group(0)
            if k.startswith('t-') or comp or name == 't':
                return f'{k}="{fix(v)}"'
            return a.group(0)
        return re.sub(r'([\w:.@-]+)="([^"]*)"', attr, t)
    return re.sub(r'<([A-Za-z][\w.]*)\b(?:[^<>"\']|"[^"]*"|\'[^\']*\')*?/?>', tag, block)


def pass_tset_to_tcall(x):
    def rep(m):
        sets, call, attrs = m.group(1), m.group(2), ''
        for v, e in re.findall(r'<t t-set="(\w+)" t-value="([^"]*)"/>', sets):
            attrs += f' {v}="{e}"'
        return f'{sets}<t t-call="{call}"{attrs}/>'
    return re.sub(r'((?:<t t-set="\w+" t-value="[^"]*"/>\s*)+)<t t-call="([^"]+)"/>', rep, x)


def main():
    path = sys.argv[1]
    x = open(path, encoding='utf-8').read().replace('t-esc=', 't-out=')
    x = re.sub(r'<t t-call="([^"]+)">\s*((?:<t t-set="\w+" t-value="[^"]*"/>\s*)+)</t>',
               lambda m: m.group(2) + f'<t t-call="{m.group(1)}"/>', x)
    x = pass_tset_to_tcall(x)
    rules = []
    for arg in sys.argv[2:]:
        prefix, rest = arg.split('=', 1)
        js, cls = rest.split(':')
        rules.append((prefix, fixer(members_of(js, cls))))
    parts = re.split(r'(<t t-name="[^"]+")', x)
    out, current = [parts[0]], None
    for i in range(1, len(parts), 2):
        name = re.search(r't-name="([^"]+)"', parts[i]).group(1)
        fix = next((f for p, f in rules if name.startswith(p)), None)
        body = parts[i] + parts[i + 1]
        out.append(convert_block(body, fix) if fix else body)
    open(path, 'w', encoding='utf-8').write(''.join(out))


if __name__ == '__main__':
    main()
