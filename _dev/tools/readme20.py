"""usage: readme20.py MODULE_DIR NUMBER SECTION_AR SRC17 SRCVER 'extra notes (markdown lines)' — update the head of a ported README"""
import sys, re
d, num, sec, src, ver, extra = sys.argv[1:7]
p = d + '/README.md'; s = open(p).read()
s = re.sub(r'\*\*الإصدار:\*\* 17\.[0-9.]+ *\n\*\*التوافق:\*\* أودو 17[^\n]*\n',
           '**الإصدار:** 20.0.1.0.0  \n**التوافق:** أودو 20 نسخة المجتمع  \n**الرقم:** %s، الطباعة في قسم %s  \n' % (num, sec), s, count=1)
s = re.sub(r'\*\*يعتمد على:\*\* `account`', '**يعتمد على:** `20_001_base`، `account`', s, count=1)
block = '''

## فروق أودو 20 (عن %s %s)
- الاسم بالترقيم الجديد، والرقم في الاسم الظاهر.
- المتغيرات بتتبعت للقوالب الفرعية كخصائص على `t-call`، لأن `t-set` جوه جسم `t-call` مبقاش بيوصل.
- السجل التجاري بيظهر بس لو حقل `company_registry` موجود، ومفيش `mobile` (بيظهر `phone` بس).
- `print` بدل `fa-print`، و`list` بدل `tree`، ونص التنبيه في شاشة الإعدادات بالعربي، واتشال `i18n_apply.xml`.
- عند التثبيت بيضبط مقاس الورق على هيدر «التصميم» (`data/design_sync.xml`، لو `20_100_print_design` متثبت).
%s
''' % (src, ver, extra)
lines = s.split('\n')
# insert after the header block (first blank line after the "يعتمد على" line)
i = next(k for k, l in enumerate(lines) if l.startswith('**يعتمد على:**'))
lines.insert(i + 1, block)
open(p, 'w').write('\n'.join(lines))
