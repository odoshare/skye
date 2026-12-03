import re,sys,tinycss2
# usage: gen_colors20.py [compiled.css] [output.css] [pos]  (defaults: the backend sheet and odoo_colors_auto.css)
SRC=sys.argv[1] if len(sys.argv)>1 else '/tmp/backend20.css'
DST=sys.argv[2] if len(sys.argv)>2 else '/home/claude/skye/20_050_theme/static/src/odoo_colors_auto.css'
POS=len(sys.argv)>3
s=open(SRC).read()
HEX={'#71639e':'#1971C2','#66598f':'#1864AB','#5a4f7e':'#155A9C','#5a4f7f':'#155A9C','#605486':'#1866B0','#554a77':'#155A9C','#4f456f':'#134F89',
 '#473e64':'#11487D','#443b60':'#11487D','#443b5f':'#11487D','#dddbe8':'#D4E4F5','#e3e0ec':'#DCE9F7','#f1eff5':'#EEF4FB','#714b67':'#1971C2',
 '#17a2b8':'#1971C2','#d1ecf1':'#E7F1FB','#0e616e':'#1864AB','#128293':'#1864AB','#148a9c':'#1866B0','#017e84':'#1971C2','#01666b':'#1864AB','#00a09d':'#1971C2',
 '#bee5eb':'#C5DCF3','#abdde5':'#B9D3EE','#0c5460':'#0F4C81','#117a8b':'#1864AB','#138496':'#1866B0','#10707f':'#155A9C',
 '#463d63':'#11487D','#393250':'#0F3D6B','#b9b2cf':'#B3CDEB','#eae8f0':'#E6EEF8','#605487':'#1866B0','#c6c1d8':'#C1D7EF',
 '#f5f4f8':'#F2F6FC','#e1deea':'#DDE8F6','#d1cee0':'#CEDFF2','#2d283f':'#0C3357','#d8d5e0':'#D6E3F3','#d7d4df':'#D6E3F3','#3e2f72':'#134F89'}
RGB={(113,99,158):(25,113,194),(99,87,139):(24,100,171),(23,162,184):(25,113,194),(58,176,195):(64,140,210),(17,122,139):(24,100,171),
 (1,126,132):(25,113,194),(113,75,103):(25,113,194),(0,160,157):(25,113,194)}
SKIP=re.compile(r'o_color_|o_tag_color|o_colorpicker|o_colorlist|o_kanban_color|o_calendar_color|o_status_|o_odo17|o_odo20|o_wael')
hexre=re.compile('|'.join(re.escape(k) for k in HEX),re.I)
rgbre=re.compile(r'(rgba?\(\s*)(\d+)(\s*,\s*)(\d+)(\s*,\s*)(\d+)',re.I)
def conv(v):
    n=[0]
    def h(m): n[0]+=1; return HEX[m.group().lower()]
    v=hexre.sub(h,v)
    def r(m):
        k=(int(m.group(2)),int(m.group(4)),int(m.group(6)))
        if k in RGB: n[0]+=1; a,b,c=RGB[k]; return '%s%d%s%d%s%d'%(m.group(1),a,m.group(3),b,m.group(5),c)
        return m.group()
    v=rgbre.sub(r,v)
    # "113, 99, 158" bare triplets inside custom properties (--primary-rgb)
    for k,t in RGB.items():
        pat=r'(?<![\d.])%d,\s*%d,\s*%d(?![\d.])'%k
        if re.search(pat,v): v=re.sub(pat,'%d, %d, %d'%t,v); n[0]+=1
    return v,n[0]
out=[]; stats=[0,0]
def walk(rules,indent=''):
    res=[]
    for rule in rules:
        if rule.type=='qualified-rule':
            sel=tinycss2.serialize(rule.prelude).strip()
            if SKIP.search(sel): continue
            parts=[]
            for p in sel.split(','):
                p=p.strip()
                if not p: continue
                if p.startswith('html'): parts.append(p)
                elif p.startswith(':root'): parts.append('html'+p)
                else: parts.append('html '+p)
            sel=', '.join(parts)
            decls=tinycss2.parse_declaration_list(rule.content, skip_comments=True, skip_whitespace=True)
            new=[]
            for d in decls:
                if d.type!='declaration': continue
                val=tinycss2.serialize(d.value).strip()
                v2,n=conv(val)
                if n and ('left' in d.name or 'right' in d.name):
                    # direction-dependent property (the sheet read is the right-to-left one): both sides
                    base=d.name.replace('-left','').replace('-right','')
                    for side in ('-left','-right'):
                        new.append('%s: %s%s;'%(d.name.replace('-left',side).replace('-right',side), v2, ' !important' if d.important else ''))
                    continue
                if n: new.append('%s: %s%s;'%(d.name if not d.name.startswith('--') else d.name, v2, ' !important' if d.important else ''))
            if new:
                stats[0]+=1; stats[1]+=len(new)
                res.append('%s%s {\n%s\n%s}'%(indent,sel,'\n'.join(indent+'    '+x for x in new),indent))
        elif rule.type=='at-rule' and rule.lower_at_keyword in ('media','supports') and rule.content:
            inner=walk(tinycss2.parse_rule_list(rule.content, skip_comments=True, skip_whitespace=True),indent+'    ')
            if inner: res.append('@%s %s {\n%s\n}'%(rule.at_keyword,tinycss2.serialize(rule.prelude).strip(),'\n'.join(inner)))
    return res
rules=tinycss2.parse_stylesheet(s, skip_comments=True, skip_whitespace=True)
out=walk(rules)
hdr='''/* Odoo colours (Community purple #71639E and its shades, teal #017E84 / #00A09D, Bootstrap "info" teal #17A2B8)
   replaced by Skye blue, rule by rule: the rules of Odoo's interface that use them, with the same selectors and the
   blue values. Generated from the compiled backend style sheet of Odoo 20 (palettes of colours to choose from are
   kept: tags, calendar, kanban colours). Each selector is prefixed with "html" (one level stronger than Odoo's, also over the style sheets Odoo loads later, such as the text editor's); the theme's own rules are stronger still. */
'''
if POS:
    hdr=hdr.replace('Generated from the compiled backend style sheet of Odoo 20','Generated from the compiled style sheet of the point of sale register of Odoo 20 (bundle point_of_sale._assets_pos)')
open(DST,'w').write(hdr+'\n'.join(out)+'\n')
print(stats, len(hdr+'\n'.join(out)))
