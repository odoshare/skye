"""Build the section screen modules (20_<num>_<name>): the screen as in Skye 17 — no Odoo menu bar, list toolbar,
form buttons (list button, Save / Discard instead of New, Post, More Actions). Each module is self-contained (the
shared code is copied into each, with its own names). usage: python3 build_section.py [num ...]"""
import json, os, shutil, sys

MODS = '/home/claude/skye20/mods'
ICON = MODS + '/20_050_theme/static/description/icon.png'

LISTPRED = {150: 'true', 250: 'true', 200: 'ctx.default_move_type === "out_invoice"', 225: 'ctx.default_move_type === "out_refund"', 275: 'ctx.default_move_type === "in_invoice"', 300: 'ctx.default_move_type === "in_refund"', 375: 'ctx.default_payment_type === "inbound"', 400: 'ctx.default_payment_type === "outbound"'}

BUMP = {150: ('20.0.1.2.4', '- **20.0.1.2.4:** كل النصوص العربية اللي بتظهر في البرنامج من الموديول ده بقت بالفصحى (كانت فيها عامية).\n- **20.0.1.2.3:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي.\n- **20.0.1.2.2:** صف «الإجمالي مع الضريبة» (وصف «الصافي المستحق») في جدول المبالغ بقى بلون الشاشة المفتوحة (`--odo20-new`)، بدل اللون الثابت.\n- **20.0.1.2.1:** إضافة ملف `__init__.py` عشان الموديول يتثبت من فولدر الموديولات على السيرفر (addons path) كمان، مش من «استيراد وحدة» بس. مفيش تغيير في الشغل.\n- **20.0.1.2.0:** صفحة إعدادات القسم (ترس القائمة) فيها تاب جديد «الخصم»: طريقة الخصم على البند وعلى الإجمالي، نسبة أو قيمة (`20_153_sales_discount`).\n- **20.0.1.1.0:** عمود «خصم %» في بنود عرض السعر وأمر البيع بقى ظاهر للكل، زي الفواتير وأوامر الشراء.\n- **20.0.1.0.3:** الضغط على ترس الإعدادات في القائمة بقى بيفتح **صفحة إعدادات القسم**: عنوان بلون المستند، وزر «رجوع» وزر «حفظ»، وتابات على الجنب. أول تاب «الطباعة» وجواه إعدادات تصميم الطباعة بتاع القسم في نفس الصفحة، وبتتحفظ بزر «حفظ» أو لما تخرج من الصفحة. الطباعة السريعة للمستندات المختارة بقت من زر «طباعة» اللي بيظهر لما تعلّم على مستند.\n- **20.0.1.0.2:** لوحة أرقام أودو اللي فوق عروض الأسعار (To Confirm / To Deliver / بانتظار الفاتورة / إيراد المبيعات) اتشالت من الأساس.\n- **20.0.1.0.1:** ترس الإعدادات (بلون المستند) في شريط القائمة قبل «قائمة / بطاقات»، وبيظهر بصلاحية القسم. جواه: طباعة عرض السعر للمستندات المختارة.'), 200: ('20.0.1.2.4', '- **20.0.1.2.4:** صفحة إعدادات القسم فيها تابين جداد من `20_203_invoice_options`: «الحقول الظاهرة» (إظهار تاريخ الاستحقاق ومندوب المبيعات والمرجع أو إخفاؤهم)، و«القيم الافتراضية» (شروط الدفع ومندوب المبيعات الافتراضيين وقفلهم، وقفل الضرائب والسعر).\n- **20.0.1.2.3:** كل النصوص العربية اللي بتظهر في البرنامج من الموديول ده بقت بالفصحى (كانت فيها عامية).\n- **20.0.1.2.2:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي.\n- **20.0.1.2.1:** الفاتورة المرتجعة بالكامل (بمرتجعات مرحّلة): زر «ارتجاع الفاتورة» بيتحول لـ «تم الإرجاع» ومش بيتضغط.\n- **20.0.1.2.0:** «إشعار دائن» بقى «ارتجاع الفاتورة»، و«إشعار مدين» مخفي في فاتورة المبيعات. ونافذة الارتجاع فيها «إنشاء فاتورة مرتجع» بس، من غير «عكس وإنشاء الفاتورة».\n- **20.0.1.1.1:** إضافة ملف `__init__.py` عشان الموديول يتثبت من فولدر الموديولات على السيرفر (addons path) كمان، مش من «استيراد وحدة» بس. مفيش تغيير في الشغل.\n- **20.0.1.1.0:** صفحة إعدادات القسم (ترس القائمة) فيها تاب جديد «الخصم»: طريقة الخصم على البند وعلى الإجمالي، نسبة أو قيمة (`20_153_sales_discount`).\n- **20.0.1.0.3:** الضغط على ترس الإعدادات في القائمة بقى بيفتح **صفحة إعدادات القسم**: عنوان بلون المستند، وزر «رجوع» وزر «حفظ»، وتابات على الجنب. أول تاب «الطباعة» وجواه إعدادات تصميم الطباعة بتاع القسم في نفس الصفحة، وبتتحفظ بزر «حفظ» أو لما تخرج من الصفحة. الطباعة السريعة للمستندات المختارة بقت من زر «طباعة» اللي بيظهر لما تعلّم على مستند.\n- **20.0.1.0.2:** ترس الإعدادات (بلون المستند) في شريط القائمة قبل «قائمة / بطاقات»، وبيظهر بصلاحية القسم. جواه: طباعة الفاتورة للمستندات المختارة.'), 225: ('20.0.1.0.6', '- **20.0.1.0.6:** كل النصوص العربية اللي بتظهر في البرنامج من الموديول ده بقت بالفصحى (كانت فيها عامية).\n- **20.0.1.0.5:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي. و«إشعار مدين» مخفي في شاشة مرتجع المبيعات (من `20_200`).\n- **20.0.1.0.4:** إضافة ملف `__init__.py` عشان الموديول يتثبت من فولدر الموديولات على السيرفر (addons path) كمان، مش من «استيراد وحدة» بس. مفيش تغيير في الشغل.\n- **20.0.1.0.3:** الضغط على ترس الإعدادات في القائمة بقى بيفتح **صفحة إعدادات القسم**: عنوان بلون المستند، وزر «رجوع» وزر «حفظ»، وتابات على الجنب. أول تاب «الطباعة» وجواه إعدادات تصميم الطباعة بتاع القسم في نفس الصفحة، وبتتحفظ بزر «حفظ» أو لما تخرج من الصفحة. الطباعة السريعة للمستندات المختارة بقت من زر «طباعة» اللي بيظهر لما تعلّم على مستند.\n- **20.0.1.0.2:** ترس الإعدادات (بلون المستند) في شريط القائمة قبل «قائمة / بطاقات»، وبيظهر بصلاحية القسم. جواه: طباعة المرتجع للمستندات المختارة.'), 250: ('20.0.1.2.6', '- **20.0.1.2.6:** بنود المشتريات بقت بنفس ترتيب فاتورة المبيعات: الكمية والسعر والخصم ثم الضرائب. وعمود زر «تقرير التوقعات» الفاضي اللي كان بين الكمية والسعر اتشال.\n- **20.0.1.2.5:** خانة «تاريخ الطلب» بقت تملا خليتها (كانت 141 بكسل جوه خلية 249 بسبب `flex-grow-0` بتاع أودو)، فالمسافة بينها وبين «الوصول المتوقع» بقت زي باقي الخانات.\n- **20.0.1.2.4:** تاب «معلومات أخرى» اتشال من شاشة المشتريات (حقوله فضلت مخفية في الفيو).\n- **20.0.1.2.3:** كل النصوص العربية اللي بتظهر في البرنامج من الموديول ده بقت بالفصحى (كانت فيها عامية).\n- **20.0.1.2.2:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي.\n- **20.0.1.2.1:** صف «الإجمالي مع الضريبة» (وصف «الصافي المستحق») في جدول المبالغ بقى بلون الشاشة المفتوحة (`--odo20-new`)، بدل اللون الثابت.\n- **20.0.1.2.0:** صفحة إعدادات القسم (ترس القائمة) فيها تاب جديد «الخصم»: طريقة الخصم على البند وعلى الإجمالي، نسبة أو قيمة (`20_253_purchase_discount`).\n- **20.0.1.1.3:** حقول المبالغ اليدوية بقت `float` بعرض `monetary` بدل `monetary` (أودو بيتخطى حقل monetary يدوي عملته مش `x_` وهو بيحمّل من السيرفر). وإضافة ملف `__init__.py` للتثبيت من السيرفر.\n- **20.0.1.1.2:** أمر الشراء: زر «مطابقة الفاتورة» وزر «مقارنة السعر» اتشالوا، و«إقرار» بقى «تأكيد»، والشريط بقى سطر واحد.\n- **20.0.1.1.1:** خانات البنود (المنتج · الكمية · السعر · الخصم) وتجميع المبالغ (جدول عربي / إنجليزي، والإجمالي بلون القسم) زي فاتورة المشتريات.\n- **20.0.1.1.0:** شاشة طلب عرض السعر / أمر الشراء بقت بنفس شكل وتنظيم شاشة فاتورة المشتريات: الخانات في صف واحد وعنوان كل خانة فوقها، والإجمالي فوق، والبنود (المنتج · البيان · الكمية · السعر · خصم % · الضرائب · المبلغ).\n- **20.0.1.0.3:** الضغط على ترس الإعدادات في القائمة بقى بيفتح **صفحة إعدادات القسم**: عنوان بلون المستند، وزر «رجوع» وزر «حفظ»، وتابات على الجنب. أول تاب «الطباعة» وجواه إعدادات تصميم الطباعة بتاع القسم في نفس الصفحة، وبتتحفظ بزر «حفظ» أو لما تخرج من الصفحة. الطباعة السريعة للمستندات المختارة بقت من زر «طباعة» اللي بيظهر لما تعلّم على مستند.\n- **20.0.1.0.2:** شريط أرقام أودو اللي فوق المشتريات (جديد / تم إرسال طلب عرض السعر / طلب عرض سعر متأخر / غير معترف به / إيصال متأخر / التوصيل في الوقت المحدد / الأيام حتى الطلب) اتشال من القائمة والبطاقات.\n- **20.0.1.0.1:** ترس الإعدادات (بلون المستند) في شريط القائمة قبل «قائمة / بطاقات»، وبيظهر بصلاحية القسم. جواه: طباعة أمر الشراء للمستندات المختارة.'), 275: ('20.0.1.2.3', '- **20.0.1.2.3:** صفحة إعدادات القسم فيها تابين جداد من `20_278_bill_options`: «الحقول الظاهرة» (إظهار تاريخ الاستحقاق ورقم فاتورة المورد أو إخفاؤهم)، و«القيم الافتراضية» (شروط الدفع الافتراضية وقفلها، وقفل الضرائب والسعر).\n- **20.0.1.2.2:** كل النصوص العربية اللي بتظهر في البرنامج من الموديول ده بقت بالفصحى (كانت فيها عامية).\n- **20.0.1.2.1:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي.\n- **20.0.1.2.0:** صفحة إعدادات القسم (ترس القائمة) فيها تاب جديد «الخصم»: طريقة الخصم على البند وعلى الإجمالي، نسبة أو قيمة (`20_253_purchase_discount`).\n- **20.0.1.1.5:** إضافة ملف `__init__.py` عشان الموديول يتثبت من فولدر الموديولات على السيرفر (addons path) كمان، مش من «استيراد وحدة» بس. مفيش تغيير في الشغل.\n- **20.0.1.1.4:** الضغط على ترس الإعدادات في القائمة بقى بيفتح **صفحة إعدادات القسم**: عنوان بلون المستند، وزر «رجوع» وزر «حفظ»، وتابات على الجنب. أول تاب «الطباعة» وجواه إعدادات تصميم الطباعة بتاع القسم في نفس الصفحة، وبتتحفظ بزر «حفظ» أو لما تخرج من الصفحة. الطباعة السريعة للمستندات المختارة بقت من زر «طباعة» اللي بيظهر لما تعلّم على مستند.\n- **20.0.1.1.3:** ترس الإعدادات (بلون المستند) في شريط القائمة قبل «قائمة / بطاقات»، وبيظهر بصلاحية القسم. جواه: طباعة فاتورة المشتريات للمستندات المختارة.'), 300: ('20.0.1.0.6', '- **20.0.1.0.6:** كل النصوص العربية اللي بتظهر في البرنامج من الموديول ده بقت بالفصحى (كانت فيها عامية).\n- **20.0.1.0.5:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي.\n- **20.0.1.0.4:** إضافة ملف `__init__.py` عشان الموديول يتثبت من فولدر الموديولات على السيرفر (addons path) كمان، مش من «استيراد وحدة» بس. مفيش تغيير في الشغل.\n- **20.0.1.0.3:** الضغط على ترس الإعدادات في القائمة بقى بيفتح **صفحة إعدادات القسم**: عنوان بلون المستند، وزر «رجوع» وزر «حفظ»، وتابات على الجنب. أول تاب «الطباعة» وجواه إعدادات تصميم الطباعة بتاع القسم في نفس الصفحة، وبتتحفظ بزر «حفظ» أو لما تخرج من الصفحة. الطباعة السريعة للمستندات المختارة بقت من زر «طباعة» اللي بيظهر لما تعلّم على مستند.\n- **20.0.1.0.2:** ترس الإعدادات (بلون المستند) في شريط القائمة قبل «قائمة / بطاقات»، وبيظهر بصلاحية القسم. جواه: طباعة مرتجع المشتريات للمستندات المختارة.'), 375: ('20.0.1.0.6', '- **20.0.1.0.6:** صفحة إعدادات القسم فيها تاب جديد «القيم الافتراضية» من `20_378_voucher_options` (جهة القبض وطريقة الدفع الافتراضيتين، وقفلهم).\n- **20.0.1.0.5:** كل النصوص العربية اللي بتظهر في البرنامج من الموديول ده بقت بالفصحى (كانت فيها عامية).\n- **20.0.1.0.4:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي.\n- **20.0.1.0.3:** إضافة ملف `__init__.py` عشان الموديول يتثبت من فولدر الموديولات على السيرفر (addons path) كمان، مش من «استيراد وحدة» بس. مفيش تغيير في الشغل.\n- **20.0.1.0.2:** الضغط على ترس الإعدادات في القائمة بقى بيفتح **صفحة إعدادات القسم**: عنوان بلون المستند، وزر «رجوع» وزر «حفظ»، وتابات على الجنب. أول تاب «الطباعة» وجواه إعدادات تصميم الطباعة بتاع القسم في نفس الصفحة، وبتتحفظ بزر «حفظ» أو لما تخرج من الصفحة. الطباعة السريعة للمستندات المختارة بقت من زر «طباعة» اللي بيظهر لما تعلّم على مستند.\n- **20.0.1.0.1:** ترس الإعدادات (بلون المستند) في شريط القائمة قبل «قائمة / بطاقات»، وبيظهر بصلاحية القسم. جواه: طباعة السندات للمستندات المختارة.'), 400: ('20.0.1.0.6', '- **20.0.1.0.6:** صفحة إعدادات القسم فيها تاب جديد «القيم الافتراضية» من `20_378_voucher_options` (جهة الصرف وطريقة الدفع الافتراضيتين، وقفلهم).\n- **20.0.1.0.5:** كل النصوص العربية اللي بتظهر في البرنامج من الموديول ده بقت بالفصحى (كانت فيها عامية).\n- **20.0.1.0.4:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي.\n- **20.0.1.0.3:** إضافة ملف `__init__.py` عشان الموديول يتثبت من فولدر الموديولات على السيرفر (addons path) كمان، مش من «استيراد وحدة» بس. مفيش تغيير في الشغل.\n- **20.0.1.0.2:** الضغط على ترس الإعدادات في القائمة بقى بيفتح **صفحة إعدادات القسم**: عنوان بلون المستند، وزر «رجوع» وزر «حفظ»، وتابات على الجنب. أول تاب «الطباعة» وجواه إعدادات تصميم الطباعة بتاع القسم في نفس الصفحة، وبتتحفظ بزر «حفظ» أو لما تخرج من الصفحة. الطباعة السريعة للمستندات المختارة بقت من زر «طباعة» اللي بيظهر لما تعلّم على مستند.\n- **20.0.1.0.1:** ترس الإعدادات (بلون المستند) في شريط القائمة قبل «قائمة / بطاقات»، وبيظهر بصلاحية القسم. جواه: طباعة السندات للمستندات المختارة.'), 325: ('20.0.1.0.2', '- **20.0.1.0.2:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي.\n- **20.0.1.0.1:** إضافة ملف `__init__.py` عشان الموديول يتثبت من فولدر الموديولات على السيرفر (addons path) كمان، مش من «استيراد وحدة» بس. مفيش تغيير في الشغل.'), 350: ('20.0.1.0.2', '- **20.0.1.0.2:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي.\n- **20.0.1.0.1:** إضافة ملف `__init__.py` عشان الموديول يتثبت من فولدر الموديولات على السيرفر (addons path) كمان، مش من «استيراد وحدة» بس. مفيش تغيير في الشغل.'), 425: ('20.0.1.0.2', '- **20.0.1.0.2:** الشاشة بقت بتدّي لونها للثيم وهي مفتوحة، فالإجمالي والحالة والتابات و«إضافة منتج» ولوحة التحكم بياخدوا لون المستند، حتى لو الشاشة اتفتحت من غير المربع بتاعها (زي زر «إشعارات دائنة» في الفاتورة). اللون هو لون المربع بتاع القسم، ولو مفيش مربع، اللون الافتراضي.\n- **20.0.1.0.1:** إضافة ملف `__init__.py` عشان الموديول يتثبت من فولدر الموديولات على السيرفر (addons path) كمان، مش من «استيراد وحدة» بس. مفيش تغيير في الشغل.')}

GEAR = {150: ('20_151_sales_permissions.g_sale_list_gear', 'طباعة عرض السعر', 'Print Quotation'), 200: ('20_201_invoice_permissions.g_si_list_gear', 'طباعة الفاتورة', 'Print Invoice'), 225: ('20_201_invoice_permissions.g_si_list_gear', 'طباعة المرتجع', 'Print Return'), 250: ('20_251_purchase_permissions.g_pur_list_gear', 'طباعة أمر الشراء', 'Print Purchase Order'), 275: ('20_276_bill_permissions.g_pb_list_gear', 'طباعة فاتورة المشتريات', 'Print Bill'), 300: ('20_276_bill_permissions.g_pb_list_gear', 'طباعة مرتجع المشتريات', 'Print Purchase Return'), 375: ('20_376_voucher_permissions.g_pay_list_gear', 'طباعة السندات', 'Print Vouchers'), 400: ('20_376_voucher_permissions.g_pay_list_gear', 'طباعة السندات', 'Print Vouchers')}

S = [
    dict(num=150, name='sales_dashboard', title='Sales Dashboard', ar='عروض الأسعار', dep='sale',
         actions=['sale.action_quotations_with_onboarding', 'sale.action_quotations', 'sale.action_orders'],
         open='sale.action_quotations_with_onboarding', model='sale.order', pred='true',
         list_ar='قائمة عروض الأسعار', list_en='Quotations List', color='#F76707',
         post=False, more=True, preview=None, prefix='20_152_', view='sale.view_order_form', inv='False',
         upload=False, domain=None),
    dict(num=200, name='invoice_dashboard', title='Invoice Dashboard', ar='فاتورة المبيعات', dep='account',
         actions=['account.action_move_out_invoice_type'], open='account.action_move_out_invoice_type',
         model='account.move', pred='root.data.move_type === "out_invoice"',
         list_ar='قائمة الفواتير', list_en='Invoices List', color='#2B8A3E',
         post=True, more=True, preview='preview_invoice', prefix='20_202_', view='account.view_move_form',
         inv="move_type != 'out_invoice'", upload=True,
         ver='20.0.1.0.1', log='%s' % ('- **20.0.1.0.1:** زر «عناصر دفتر اليومية» اتشال من شريط الأزرار، وبقى في «المزيد» زي 17.'),
         domain=('account.action_move_out_invoice_type', "[('move_type', '=', 'out_invoice')]", "{'default_move_type': 'out_invoice'}")),
    dict(num=225, name='rinvoice_dashboard', title='Sales Return Dashboard', ar='مرتجع المبيعات', dep='account',
         actions=['account.action_move_out_refund_type'], open='account.action_move_out_refund_type',
         model='account.move', pred='root.data.move_type === "out_refund"',
         list_ar='قائمة مرتجعات المبيعات', list_en='Sales Returns List', color='#E03131',
         post=True, more=True, preview='preview_invoice', prefix='20_202_', view='account.view_move_form',
         inv="move_type != 'out_refund'", upload=True,
         ver='20.0.1.0.1', log='- **20.0.1.0.1:** زر «عناصر دفتر اليومية» اتشال من شريط الأزرار، وبقى في «المزيد» زي 17.',
         domain=('account.action_move_out_refund_type', "[('move_type', '=', 'out_refund')]", "{'default_move_type': 'out_refund'}")),
    dict(num=250, name='purchase_dashboard', title='Purchase Dashboard', ar='المشتريات', dep='purchase',
         actions=['purchase.purchase_rfq', 'purchase.purchase_form_action'], open='purchase.purchase_rfq',
         model='purchase.order', pred='true',
         list_ar='قائمة المشتريات', list_en='Purchases List', color='#5F3DC4',
         post=False, more=True, preview=None, prefix='20_252_', view='purchase.purchase_order_form', inv='False',
         upload=False, domain=None),
    dict(num=275, name='bill_dashboard', title='Bill Dashboard', ar='فاتورة المشتريات', dep='account',
         actions=['account.action_move_in_invoice_type'], open='account.action_move_in_invoice_type',
         model='account.move', pred='root.data.move_type === "in_invoice"',
         list_ar='قائمة فواتير المشتريات', list_en='Bills List', color='#1971C2',
         post=True, more=True, preview=None, prefix='20_277_', view='account.view_move_form',
         inv="move_type != 'in_invoice'", upload=True,
         ver='20.0.1.1.2', log='- **20.0.1.1.2:** زر «عناصر دفتر اليومية» اتشال من شريط الأزرار، وبقى في «المزيد» زي 17.',
         domain=('account.action_move_in_invoice_type', "[('move_type', '=', 'in_invoice')]", "{'default_move_type': 'in_invoice'}")),
    dict(num=300, name='rbill_dashboard', title='Purchase Return Dashboard', ar='مرتجع المشتريات', dep='account',
         actions=['account.action_move_in_refund_type'], open='account.action_move_in_refund_type',
         model='account.move', pred='root.data.move_type === "in_refund"',
         list_ar='قائمة مرتجعات المشتريات', list_en='Purchase Returns List', color='#A61E4D',
         post=True, more=True, preview=None, prefix='20_277_', view='account.view_move_form',
         inv="move_type != 'in_refund'", upload=True,
         ver='20.0.1.0.1', log='- **20.0.1.0.1:** زر «عناصر دفتر اليومية» اتشال من شريط الأزرار، وبقى في «المزيد» زي 17.',
         domain=('account.action_move_in_refund_type', "[('move_type', '=', 'in_refund')]", "{'default_move_type': 'in_refund'}")),
    dict(num=325, name='customer_dashboard', title='Customer Dashboard', ar='العملاء', dep='account',
         actions=['account.res_partner_action_customer'], open='account.res_partner_action_customer',
         model='res.partner', pred='ctx.res_partner_search_mode === "customer"',
         list_ar='قائمة العملاء', list_en='Customers List', color='#364FC7',
         post=False, more=False, preview=None, prefix='', view=None, inv='', upload=False, domain=None),
    dict(num=350, name='vendor_dashboard', title='Vendor Dashboard', ar='الموردون', dep='account',
         actions=['account.res_partner_action_supplier'], open='account.res_partner_action_supplier',
         model='res.partner', pred='ctx.res_partner_search_mode === "supplier"',
         list_ar='قائمة الموردين', list_en='Vendors List', color='#0B7285',
         post=False, more=False, preview=None, prefix='', view=None, inv='', upload=False, domain=None),
    dict(num=375, name='receipt_dashboard', title='Receipt Dashboard', ar='سند القبض', dep='account',
         actions=['account.action_account_payments'], open='account.action_account_payments',
         model='account.payment', pred='root.data.payment_type === "inbound"',
         list_ar='قائمة سندات القبض', list_en='Receipts List', color='#2F9E44',
         post=True, more=True, preview=None, prefix='20_377_', view='account.view_account_payment_form',
         inv="payment_type != 'inbound'", upload=False, domain=None),
    dict(num=400, name='payment_dashboard', title='Payment Dashboard', ar='سند الصرف', dep='account',
         actions=['account.action_account_payments_payable'], open='account.action_account_payments_payable',
         model='account.payment', pred='root.data.payment_type === "outbound"',
         list_ar='قائمة سندات الصرف', list_en='Payment Vouchers List', color='#E03131',
         post=True, more=True, preview=None, prefix='20_377_', view='account.view_account_payment_form',
         inv="payment_type != 'outbound'", upload=False, domain=None),
    dict(num=425, name='products_dashboard', title='Products Dashboard', ar='المنتجات', dep='product',
         actions=['account.product_product_action_sellable', 'product.product_template_action'],
         open='account.product_product_action_sellable', model='product.template', pred='true',
         list_ar='قائمة المنتجات', list_en='Products List', color='#D6336C',
         post=False, more=False, preview=None, prefix='', view=None, inv='', upload=False, domain=None),
]

MANIFEST = '''# -*- coding: utf-8 -*-
{{
    'name': '{num} · {title}',
    'summary': '{ar}: the screen as in Skye 17 (no Odoo menu bar; list button, Save / Discard{post_s}{more_s})',
    'description': """
{title} ({num})
{line}
The {ar_en} screen as in Skye 17:

* The Odoo menu bar of the app (Invoicing / Sales... and its menus) is hidden on this screen.
{list_d}* Form: "{list_en}" button first; "Save" and "Discard" instead of "New" while the document is new or changed;
  no gear menu, no breadcrumb, no small save / discard icons.
{post_d}{more_d}
Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web', '{dep}'],
    'data': [{data}
    ],
    'assets': {{
        'web.assets_backend': [
            '{mod}/static/src/section.js',
            '{mod}/static/src/section.xml',
            '{mod}/static/src/section.scss',
        ],
    }},
    'installable': True,
    'application': False,
}}
'''

ACTION_XML = '''<?xml version="1.0" encoding="utf-8"?>
<odoo>
    <!-- The screen lists this kind of document only, without a filter in the search (Odoo's action lists several
         kinds, or opens with a filter on) -->
    <record id="action_screen_domain" model="ir.actions.server">
        <field name="name">{num} · {title}: this kind only, no default filter</field>
        <field name="model_id" ref="base.model_ir_actions_act_window"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
a = env.ref('{xid}', raise_if_not_found=False)
if a:
    a.sudo().write({{'domain': "{domain}", 'context': "{context}"}})
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_screen_domain')]"/>
</odoo>
'''

VIEW_XML = '''<?xml version="1.0" encoding="utf-8"?>
<odoo>
    <!-- "More Actions" menu ({preview_w}Duplicate, the prints) in the buttons of the document -->
    <record id="view_form_s{num}" model="ir.ui.view">
        <field name="name">{model}.form.{mod}</field>
        <field name="model">{model}</field>
        <field name="inherit_id" ref="{view}"/>
        <field name="priority">90</field>
        <field name="arch" type="xml">
            <xpath expr="//header" position="inside">
                <widget name="odo20_s{num}_more_actions" invisible="{inv}"/>
            </xpath>
        </field>
    </record>
</odoo>
'''

JS = r'''/** @odoo-module **/
/*
 * {num} · {title}: the {ar_en} screen as in Skye 17. Owl 3 (Odoo 20). Self-contained (same code as the other
 * section modules, with its own names: o_odo20_s{num}, odo20S{num}...).
 *  - body class o_odo20_s{num} while this screen (list or form) is open: the Odoo menu bar of the app is hidden
 *    (section.scss);
 *  - form: "{list_en}" button first; "Save" / "Discard" instead of "New" while the document is new or changed
 *    (class o_odo20_s{num}_dirty on the form hides "New"){more_c}.
 * Texts follow the user's language (Odoo 20 does not send the JS translations of imported modules to the browser).
 */
import {{ Component, onWillStart, proxy, signal, useProps, useSubEnv }} from "@odoo/owl";
import {{ View }} from "@web/views/view";
import {{ Dropdown }} from "@web/core/dropdown/dropdown";
import {{ DropdownItem }} from "@web/core/dropdown/dropdown_item";
import {{ registry }} from "@web/core/registry";
import {{ user }} from "@web/core/user";
import {{ useService }} from "@web/core/utils/hooks";
import {{ patch }} from "@web/core/utils/patch";
import {{ FormController }} from "@web/views/form/form_controller";
import {{ ListController }} from "@web/views/list/list_controller";
import {{ ControlPanel }} from "@web/search/control_panel/control_panel";
import {{ standardWidgetProps }} from "@web/views/widgets/standard_widget_props";

const ACTIONS = {actions};
const OPEN = "{open}";
const MODEL = "{model}";
const PREVIEW = {preview};
const PREFIX = "{prefix}";
const TEXT = {{
    ar: {{ list: "{list_ar}", save: "حفظ", discard: "تجاهل", more: "أوامر إضافية", preview: "معاينة", duplicate: "إنشاء نسخة مطابقة", prints: "المطبوعات" }},
    en: {{ list: "{list_en}", save: "Save", discard: "Discard", more: "More Actions", preview: "Preview", duplicate: "Duplicate", prints: "Prints" }},
}};
const tx = () => TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];
const SEC_COLOR = "{sec_color}";

function isSection(controller) {{
    const root = controller.model && controller.model.root;
    const ctx = controller.props.context || {{}};
    if (controller.env.inDialog || controller.props.resModel !== MODEL || !root || !root.data) {{
        return false;
    }}
    return !!({pred});
}}

// ---------------- the screen is open: body class ----------------
registry.category("services").add("odo20_s{num}_section", {{
    dependencies: ["action"],
    start(env, {{ action }}) {{
        const update = () => {{
            const c = action.currentController;
            const a = (c && c.action) || {{}};
            const form = document.querySelector(".o_action_manager .o_odo20_s{num}_form");
            const page = document.querySelector(".o_action_manager .o_odo20_s{num}_settings");
            const on = ACTIONS.includes(a.xml_id) || !!form || !!page;
            document.body.classList.toggle("o_odo20_s{num}", on);
            // colour of the screen for the theme (20_051_tiles): the colour of this section's tile, also when the
            // screen is opened without its tile (a smart button, a link...); SEC_COLOR when no tile opens it
            const d = document.body.dataset;
            if (on && d.odo20SecNum !== "{num}") {{
                d.odo20SecNum = "{num}";
                d.odo20SecColor = SEC_COLOR;
                d.odo20SecAction = tileActionId;
                env.bus.trigger("ODO20:SECTION-COLOR");
            }} else if (!on && d.odo20SecNum === "{num}") {{
                delete d.odo20SecNum;
                delete d.odo20SecColor;
                delete d.odo20SecAction;
                env.bus.trigger("ODO20:SECTION-COLOR");
            }}
        }};
        // id of the action of this section's tile (its colour as set in "Interface Shortcuts")
        let tileActionId = "";
        action.loadAction(ACTIONS[0]).then((act) => {{
            tileActionId = String((act && act.id) || "");
            if (document.body.dataset.odo20SecNum === "{num}") {{
                document.body.dataset.odo20SecAction = tileActionId;
                env.bus.trigger("ODO20:SECTION-COLOR");
            }}
        }}).catch(() => {{}});
        env.bus.addEventListener("ACTION_MANAGER:UI-UPDATED", update);
    }},
}});

// ---------------- the form: buttons of the control panel ----------------
patch(FormController.prototype, {{
    setup() {{
        super.setup(...arguments);
        this.odo20S{num}Action = useService("action");
    }},
    get className() {{
        const cls = super.className;
        if (!isSection(this)) {{
            return cls;
        }}
        return {{ ...cls, o_odo20_s{num}_form: true, o_odo20_s{num}_dirty: this.odo20S{num}Dirty }};
    }},
    get odo20S{num}() {{
        return isSection(this);
    }},
    get odo20S{num}Dirty() {{
        const p = this.statusIndicator && this.statusIndicator.props();
        return !!(p && (p.isNew || p.isDirty));
    }},
    get odo20S{num}Text() {{
        return tx();
    }},
    odo20S{num}OpenList() {{
        return this.odo20S{num}Action.doAction(OPEN, {{ clearBreadcrumbs: true }});
    }},
}});
{more_js}{gear_js}'''

MORE_JS = r'''
// ---------------- "More Actions" menu ----------------
export class Odo20S{num}MoreActions extends Component {{
    static template = "{mod}.MoreActions";
    static components = {{ Dropdown, DropdownItem }};
    props = useProps({{ ...standardWidgetProps }});

    setup() {{
        this.root = signal.ref();
        this.orm = useService("orm");
        this.action = useService("action");
        this.text = tx();
        this.hasPreview = !!PREVIEW;
        this.state = proxy({{ prints: [] }});
    }}
    async beforeOpen() {{
        const bindings = await this.orm.call("ir.actions.actions", "get_bindings", [MODEL]);
        let reports = (bindings && bindings.report) || [];
        // the Skye prints of this document (PREFIX) when installed, else Odoo's prints
        let skye = [];
        if (PREFIX && reports.length) {{
            const names = await this.orm.read("ir.actions.report", reports.map((r) => r.id), ["report_name"]);
            const ok = new Set(names.filter((n) => String(n.report_name || "").startsWith(PREFIX)).map((n) => n.id));
            skye = reports.filter((r) => ok.has(r.id));
        }}
        if (skye.length) {{
            reports = skye;
        }}
        this.state.prints = reports.map((r) => ({{ id: r.id, name: r.name }}));
    }}
    async saved() {{
        const record = this.props.record;
        if (record.isNew || record.dirty) {{
            if ((await record.save()) === false) {{
                return null;
            }}
        }}
        return record.resId;
    }}
    async preview() {{
        const id = await this.saved();
        if (id) {{
            const act = await this.orm.call(MODEL, PREVIEW, [[id]]);
            if (act) {{
                await this.action.doAction(act);
            }}
        }}
    }}
    async duplicate() {{
        if (await this.saved()) {{
            await this.props.record.duplicate();
        }}
    }}
    async print(report) {{
        const id = await this.saved();
        if (id) {{
            await this.action.doAction(report.id, {{
                additionalContext: {{ active_id: id, active_ids: [id], active_model: MODEL }},
            }});
        }}
    }}
}}
registry.category("view_widgets").add("odo20_s{num}_more_actions", {{ component: Odo20S{num}MoreActions }});
'''

XML = '''<?xml version="1.0" encoding="UTF-8"?>
<templates xml:space="preserve">
    <!-- Form of this screen: "{list_en}" first; "Save" / "Discard" while new or changed ("New" is hidden then).
         In Odoo's form template itself (web.FormView), before the buttons of the screen: some screens use their own
         copy of the buttons template (the quotation: sale_management), which an extension would not reach -->
    <t t-name="{mod}.FormView" t-inherit="web.FormView" t-inherit-mode="extension">
        <xpath expr="//t[@t-set-slot='control-panel-buttons']/t[1]" position="before">
            <t t-if="this.odo20S{num}">
                <button type="button" class="btn o_odo20_sec_list" t-on-click.stop="() => this.odo20S{num}OpenList()">
                    <i class="oi" data-icon="format_list_bulleted"/> <span t-out="this.odo20S{num}Text.list"/>
                </button>
                <t t-if="this.odo20S{num}Dirty">
                    <button type="button" class="btn btn-primary o_odo20_sec_save" data-hotkey="s" t-on-click.stop="() => this.saveButtonClicked({{closable: true}})">
                        <i class="oi" data-icon="save"/> <span t-out="this.odo20S{num}Text.save"/>
                    </button>
                    <button type="button" class="btn o_odo20_sec_discard" data-hotkey="j" t-on-click.stop="() => this.discard()">
                        <i class="oi" data-icon="undo"/> <span t-out="this.odo20S{num}Text.discard"/>
                    </button>
                </t>
            </t>
        </xpath>
    </t>
{more_xml}</templates>
'''

MORE_XML = '''
    <!-- "More Actions": {preview_w}Duplicate, prints -->
    <t t-name="{mod}.MoreActions">
        <span t-ref="this.root" class="o_odo20_sec_more_root">
            <Dropdown position="'bottom-end'" menuClass="'o_odo20_more_menu'" beforeOpen.bind="this.beforeOpen">
                <button class="btn btn-secondary o_odo20_sec_more">
                    <i class="oi" data-icon="description"/> <span t-out="this.text.more"/> <i class="oi o_odo20_more_caret" data-icon="arrow_drop_down"/>
                </button>
                <t t-set-slot="content">
                    <DropdownItem t-if="this.hasPreview" onSelected="() => this.preview()">
                        <i class="oi" data-icon="visibility"/> <span t-out="this.text.preview"/>
                    </DropdownItem>
                    <DropdownItem onSelected="() => this.duplicate()">
                        <i class="oi" data-icon="content_copy"/> <span t-out="this.text.duplicate"/>
                    </DropdownItem>
                    <t t-if="this.state.prints.length">
                        <div class="dropdown-header o_odo20_sec_hdr" t-out="this.text.prints"/>
                        <t t-foreach="this.state.prints" t-as="rep" t-key="rep.id">
                            <DropdownItem onSelected="() => this.print(rep)">
                                <i class="oi" data-icon="print"/> <span t-out="rep.name"/>
                            </DropdownItem>
                        </t>
                    </t>
                </t>
            </Dropdown>
        </span>
    </t>
'''

SCSS = '''// {num} · {title}
$s{num}-c: var(--odo20-new, {color});

// ---------------- the Odoo menu bar of the app: hidden on this screen ----------------
// (Skye shows it in its own bar o_odo20_bar, 20_052_app_menus; Odoo's own items too)
body.o_odo20_s{num} {{
    .o_odo20_bar .o_odo20_sections,
    .o_main_navbar .o_menu_brand,
    .o_main_navbar .o_menu_sections {{
        display: none !important;
    }}
}}
{upload_css}
// ---------------- form ----------------
html body.o_web_client .o_odo20_s{num}_form {{
    // no gear menu, no breadcrumb (the list button goes back), no small save / discard icons
    .o_control_panel :is(.o_cp_action_menus, .o_breadcrumb, .o_form_status_indicator) {{
        display: none !important;
    }}
    .o_control_panel :is(.o_odo20_sec_list, .o_odo20_sec_save, .o_odo20_sec_discard) {{
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-weight: 800;
        border-radius: 9px;
        padding: 6px 14px;
        margin-inline-end: 6px;
        white-space: nowrap;
    }}
    .o_odo20_sec_list {{
        color: $s{num}-c !important;
        background: color-mix(in srgb, #{{$s{num}-c}} 8%, #FFFFFF) !important;
        border: 1px solid color-mix(in srgb, #{{$s{num}-c}} 35%, #FFFFFF) !important;
    }}
    .o_odo20_sec_save {{
        background: $s{num}-c !important;
        border-color: $s{num}-c !important;
        color: #FFFFFF !important;
    }}
    .o_odo20_sec_discard {{
        background: #FFFFFF !important;
        border: 1px solid #DEE2E6 !important;
        color: #212529 !important;
    }}
    .o_statusbar_buttons {{
        > .o_widget_odo20_s{num}_more_actions {{
            order: 5 !important;
        }}
        > .o_widget_odo20_invoice_more {{
            order: 6 !important;
        }}{post_order}{preview_hide}{jitems_hide}
    }}
}}
// while the document is new or changed: "Save" / "Discard" instead of "New"
html body.o_web_client .o_odo20_s{num}_dirty .o_control_panel .o_form_button_create {{
    display: none !important;
}}
.o_odo20_sec_hdr {{
    font-size: 0.75rem;
    font-weight: 800;
    color: #868E96;
}}
{post_css}'''

UPLOAD_CSS = '''
// ---------------- list: "Upload" reads "Import" ----------------
body.o_odo20_s{num} .o_control_panel .o_button_upload_bill {{
    font-size: 0 !important;
    &::before {{
        content: "upload";
        font-family: "Material Symbols Rounded", "Material Symbols Outlined", sans-serif;
        font-size: 1.1rem;
        margin-inline-end: 6px;
        vertical-align: -3px;
    }}
    &::after {{
        content: "Import";
        font-size: 0.95rem;
    }}
}}
body.o_rtl.o_odo20_s{num} .o_control_panel .o_button_upload_bill::after {{
    content: "استيراد";
}}
'''

POST_CSS = '''// "Confirm" reads "Post"
html body.o_web_client .o_odo20_s{num}_form .o_statusbar_buttons button[name="action_post"] {{
    > span {{
        display: none;
    }}
    &::after {{
        content: "Post";
    }}
}}
html body.o_web_client.o_rtl .o_odo20_s{num}_form .o_statusbar_buttons button[name="action_post"]::after {{
    content: "ترحيل";
}}
'''

EXTRA = {
    200: dict(data=['data/returned.xml', 'views/return_buttons.xml'], assets=['static/src/return_buttons.scss'],
              readme='''- **ارتجاع الفاتورة:** زر «إشعار دائن» بقى اسمه **«ارتجاع الفاتورة»**، وزر «إشعار مدين» مش ظاهر في فاتورة المبيعات. ونافذة الارتجاع في فاتورة المبيعات مفيهاش «عكس وإنشاء الفاتورة»، و«عكس» بقى اسمه **«إنشاء فاتورة مرتجع»** (`views/return_buttons.xml` و`static/src/return_buttons.scss`).
  - الزر نفسه هو بتاع فاتورة المشتريات كمان في أودو، فاسمه بقى «ارتجاع الفاتورة» هناك برضه. أما النافذة في فاتورة المشتريات والقيود فزي أودو.
- **الفاتورة المرتجعة بالكامل:** لما كل منتجات الفاتورة تترجع بكميتها في مرتجعات **مرحّلة** (المسودة مش بتتحسب)، زر «ارتجاع الفاتورة» بيتحول لـ **«تم الإرجاع»** بالأحمر ومش بيتضغط (`x_odo20_fully_returned` في `data/returned.xml`). والارتجاع الجزئي بيسيب الزر زي ما هو.
'''),
    250: dict(assets=['static/src/no_dashboard.xml', 'static/src/order_screen.scss'], data=['data/fields.xml', 'views/order_screen.xml'],
              readme='''- **شاشة طلب عرض السعر / أمر الشراء بنفس شكل شاشة فاتورة المشتريات:**
  - الرقم والإجمالي (بلون القسم) في سطر واحد.
  - الخانات في صف واحد، وعنوان كل خانة فوقها: اسم المورد، وتاريخ الطلب (أو تاريخ التأكيد بعد التأكيد)، والوصول المتوقع، وشروط الدفع، ورقم مرجع المورد، والتوصيل إلى (مع `purchase_stock`)، والعملة (لو فيه أكتر من عملة).
  - البنود: المنتج، والبيان، والكمية، والسعر، وخصم %، والضرائب، والمبلغ. وتحتهم «إضافة منتج» و«إضافة ملاحظة». المنتج والكمية والسعر والخصم في خانات زي الفاتورة.
  - الشروط والأحكام في خانة، وتجميع المبالغ جدول زي الفاتورة: المبلغ قبل الخصم، ومبلغ الخصم، والمبلغ بعد الخصم، ومبلغ الضريبة، والإجمالي مع الضريبة (بلون القسم). الحقلين `x_odo20_amount_before_discount` و`x_odo20_amount_discount` على `purchase.order` (`data/fields.xml`).
  - الأنماط نسخة من `20_134_invoice_form` (الكلاس `o_odo20_invform`).
- **شريط أرقام أودو مش ظاهر** فوق قائمة وبطاقات المشتريات: جديد، وتم إرسال طلب عرض السعر، وطلب عرض سعر متأخر، وغير معترف به، وإيصال متأخر، والتوصيل في الوقت المحدد، والأيام حتى الطلب.
'''),
    275: dict(version='20.0.1.1.1', data=['views/bill_list.xml'],
              readme='''- **قائمة فواتير المشتريات:** عمود **«فاتورة المورد»** (رقم فاتورة المورد، `ref`) ظاهر في القائمة من الأول، وموجود في قائمة «عرض». و«المستند المصدر» بتاع أودو (أمر الشراء) مخفي، وتقدر تظهره من «عرض».
''', log='- **20.0.1.1.1:** اسم العمود بقى «فاتورة المورد» بس.\n- **20.0.1.1.0:** عمود رقم فاتورة المورد في القائمة (كان «المستند المصدر» في `20_277_bill_layout`).'),
    150: dict(depends=['sale_management'], data=['data/discount_group.xml', 'views/order_screen.xml'],
              assets=['static/src/new_direct.js', 'static/src/order_screen.scss', 'static/src/no_dashboard.xml'],
              readme='''- **شاشة عرض السعر بنفس شكل شاشة الفاتورة:**
  - الرقم والإجمالي في سطر واحد.
  - الخانات في صف واحد، وعنوان كل خانة فوقها: اسم العميل، وتاريخ الانتهاء، وتاريخ عرض السعر، وشروط السداد، ورقم العميل المرجعي، ومندوب المبيعات.
  - في البنود: المنتج والبيان كل واحد في عمود، و«إضافة منتج» و«إضافة ملاحظة».
  - زر «Download» اتشال، والمطبوعات في «أوامر إضافية».
  - الأنماط نسخة من `20_134_invoice_form` (الكلاس `o_odo20_invform`).
- **عمود «خصم %» في بنود عرض السعر / أمر البيع ظاهر للكل** (`data/discount_group.xml`: `base.group_user` بيشمل `sale.group_discount_per_so_line`، زي إعداد «الخصومات» في إعدادات المبيعات).
- **«جديد» بيفتح عرض سعر على طول:** من غير قائمة «عرض سعر جديد / قوالب عروض الأسعار» اللي `sale_management` بيعرضها لما يكون فيه قوالب.
'''),
}

GEAR_JS = '\n// ---------------- gear of the list (before the view switcher): prints of the selected documents ----------------\n// Shown to the users with the permission GEAR_GROUP (section permissions). In the colour of the document.\nconst GEAR_GROUP = "{group}";\nconst GEAR_TEXT = {{\n    ar: {{ print: "{print_ar}", none: "اختر مستنداً واحداً على الأقل من القائمة.", settings: "الإعدادات" }},\n    en: {{ print: "{print_en}", none: "Select at least one document in the list.", settings: "Settings" }},\n}};\nconst gtx = () => GEAR_TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];\nconst LISTS = new WeakMap();\nlet gearAllowed = null;\n\npatch(ListController.prototype, {{\n    setup() {{\n        super.setup(...arguments);\n        if (this.env.searchModel) {{\n            LISTS.set(this.env.searchModel, this);\n        }}\n    }},\n}});\n\nexport class Odo20S{num}Gear extends Component {{\n    static template = "{mod}.Gear";\n    static components = {{ Dropdown, DropdownItem }};\n\n    setup() {{\n        this.orm = useService("orm");\n        this.action = useService("action");\n        this.notification = useService("notification");\n        this.text = gtx();\n        this.state = proxy({{ prints: [] }});\n        this.allowed = gearAllowed;\n        onWillStart(async () => {{\n            if (gearAllowed === null) {{\n                // the permission of the section; users without Skye permissions (not enabled) keep the full access of Odoo\n                const [granted, rec] = await Promise.all([\n                    user.hasGroup(GEAR_GROUP).catch(() => false),\n                    this.orm.read("res.users", [user.userId], ["x_odo20_perm_enabled"]).catch(() => null),\n                ]);\n                gearAllowed = granted || !(rec && rec[0] && rec[0].x_odo20_perm_enabled);\n            }}\n            this.allowed = gearAllowed;\n        }});\n    }}\n    async beforeOpen() {{\n        const bindings = await this.orm.call("ir.actions.actions", "get_bindings", [MODEL]);\n        let reports = (bindings && bindings.report) || [];\n        let skye = [];\n        if (PREFIX && reports.length) {{\n            const names = await this.orm.read("ir.actions.report", reports.map((r) => r.id), ["report_name"]);\n            const ok = new Set(names.filter((n) => String(n.report_name || "").startsWith(PREFIX)).map((n) => n.id));\n            skye = reports.filter((r) => ok.has(r.id));\n        }}\n        if (skye.length) {{\n            reports = skye;\n        }}\n        this.state.prints = reports.map((r) => ({{ id: r.id, name: r.name }}));\n    }}\n    async selectedIds() {{\n        const ctrl = LISTS.get(this.env.searchModel);\n        const root = ctrl && ctrl.model && ctrl.model.root;\n        if (!root) {{\n            return [];\n        }}\n        if (root.isDomainSelected) {{\n            return this.orm.search(MODEL, root.domain || []);\n        }}\n        return (root.selection || []).map((r) => r.resId).filter(Boolean);\n    }}\n    async print(report) {{\n        const ids = await this.selectedIds();\n        if (!ids.length) {{\n            this.notification.add(this.text.none, {{ type: "warning" }});\n            return;\n        }}\n        await this.action.doAction(report.id, {{\n            additionalContext: {{ active_id: ids[0], active_ids: ids, active_model: MODEL }},\n        }});\n    }}\n}}\n\npatch(ControlPanel.prototype, {{\n    get odo20S{num}Gear() {{\n        if (!this.env.config || this.env.config.viewType !== "list" || this.env.inDialog) {{\n            return false;\n        }}\n        const sm = this.env.searchModel;\n        if (!sm || sm.resModel !== MODEL) {{\n            return false;\n        }}\n        const ctx = sm.globalContext || {{}};\n        return !!({lpred});\n    }},\n}});\nControlPanel.components = {{ ...ControlPanel.components, Odo20S{num}Gear }};\n'
GEAR_XML = '\n    <!-- the gear of the list, before the view switcher ("List" / "Cards") -->\n    <t t-name="{mod}.ControlPanel" t-inherit="web.ControlPanel" t-inherit-mode="extension">\n        <xpath expr="//t[@t-if=\'this.env.config.viewSwitcherEntries?.length &gt; 1\']" position="before">\n            <Odo20S{num}Gear t-if="this.odo20S{num}Gear"/>\n        </xpath>\n    </t>\n    <t t-name="{mod}.Gear">\n        <div class="o_odo20_gear" t-if="this.allowed">\n            <Dropdown position="\'bottom-end\'" menuClass="\'o_odo20_gear_menu\'" beforeOpen.bind="this.beforeOpen">\n                <button class="btn o_odo20_gear_btn" t-att-title="this.text.settings">\n                    <i class="oi" data-icon="settings"/>\n                </button>\n                <t t-set-slot="content">\n                    <div class="dropdown-header o_odo20_sec_hdr" t-out="this.text.print"/>\n                    <t t-foreach="this.state.prints" t-as="rep" t-key="rep.id">\n                        <DropdownItem onSelected="() => this.print(rep)">\n                            <i class="oi" data-icon="print"/> <span t-out="rep.name"/>\n                        </DropdownItem>\n                    </t>\n                </t>\n            </Dropdown>\n        </div>\n    </t>\n'
GEAR_CSS = '\n// ---------------- gear of the list ----------------\nhtml body.o_web_client .o_control_panel .o_odo20_gear .o_odo20_gear_btn {\n    height: 34px;\n    width: 38px;\n    padding: 0 !important;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    border-radius: 10px;\n    color: var(--odo20-new, #1971C2) !important;\n    background: color-mix(in srgb, var(--odo20-new, #1971C2) 8%, #FFFFFF) !important;\n    border: 1px solid color-mix(in srgb, var(--odo20-new, #1971C2) 35%, #FFFFFF) !important;\n    .oi {\n        font-size: 1.25rem;\n    }\n    &:hover {\n        background: color-mix(in srgb, var(--odo20-new, #1971C2) 16%, #FFFFFF) !important;\n    }\n}\n'

# ---------------- settings page of the section (opened by the gear of the list) ----------------
# num -> (action of the print settings, its module, note ar, note en)
PRINTSET = {
    150: ('20_152_quotation_layout.action_x_odo20_quotation_settings', '20_152_quotation_layout', '', ''),
    200: ('20_202_invoice_layout.action_x_odo20_invoice_settings', '20_202_invoice_layout',
          'نفس الإعدادات بتطبق على فاتورة مرتجع المبيعات.', 'The same settings apply to the sales return.'),
    225: ('20_202_invoice_layout.action_x_odo20_invoice_settings', '20_202_invoice_layout',
          'نفس إعدادات طباعة فاتورة المبيعات.', 'The same print settings as the sales invoice.'),
    250: ('20_252_purchase_layout.action_x_20_252_purchase_layout_settings', '20_252_purchase_layout', '', ''),
    275: ('20_277_bill_layout.action_x_20_277_bill_layout_settings', '20_277_bill_layout',
          'نفس الإعدادات بتطبق على مرتجع المشتريات.', 'The same settings apply to the purchase return.'),
    300: ('20_277_bill_layout.action_x_20_277_bill_layout_settings', '20_277_bill_layout',
          'نفس إعدادات طباعة فاتورة المشتريات.', 'The same print settings as the purchase invoice.'),
    375: ('20_377_voucher_layout.action_x_odo20_voucher_settings', '20_377_voucher_layout',
          'نفس الإعدادات بتطبق على سند الصرف.', 'The same settings apply to the payment voucher.'),
    400: ('20_377_voucher_layout.action_x_odo20_voucher_settings', '20_377_voucher_layout',
          'نفس إعدادات طباعة سند القبض.', 'The same print settings as the receipt voucher.'),
}

# colour of each section screen when no tile is found for it: the default colour of its tile (20_051_tiles)
SECCOLOR = {150: '#E8590C', 200: '#2B8A3E', 225: '#C92A2A', 250: '#5F3DC4', 275: '#1C7ED6', 300: '#A61E4D',
            325: '#364FC7', 350: '#0B7285', 375: '#495057', 400: '#212529', 425: '#D6336C'}

# extra tabs of the settings page: num -> [(key, icon, action, ar(label, title, note, missing), en(...))]
DISCTAB = {
    150: '20_153_sales_discount.action_disc_cfg_150',
    200: '20_153_sales_discount.action_disc_cfg_200',
    250: '20_253_purchase_discount.action_disc_cfg_250',
    275: '20_253_purchase_discount.action_disc_cfg_275',
}

def settings_tabs(num, c):
    import json
    tabs = [{
        'key': 'print', 'icon': 'print', 'action': PRINTSET[num][0],
        'ar': {'label': 'الطباعة', 'title': 'إعدادات الطباعة', 'note': PRINTSET[num][2],
               'missing': 'ثبّت وحدة تصميم الطباعة %s لتظهر إعداداتها هنا.' % PRINTSET[num][1]},
        'en': {'label': 'Print', 'title': 'Print settings', 'note': PRINTSET[num][3],
               'missing': 'Install the print layout module %s to see its settings here.' % PRINTSET[num][1]},
    }]
    if num in DISCTAB:
        tabs.append({
            'key': 'discount', 'icon': 'percent', 'action': DISCTAB[num],
            'ar': {'label': 'الخصم', 'title': 'إعدادات الخصم',
                   'note': 'اختر طريقة الخصم التي تظهر في %s: نسبة أو قيمة، على البند وعلى الإجمالي. ويظهر للمستخدم النوع الذي يملك صلاحيته.' % c['ar'],
                   'missing': 'ثبّت وحدة الخصم %s لتظهر إعداداتها هنا.' % DISCTAB[num].split('.')[0]},
            'en': {'label': 'Discount', 'title': 'Discount settings',
                   'note': 'Choose the way of the discount shown in the documents: percent or amount, on the line and on the total.',
                   'missing': 'Install the module %s to see its settings here.' % DISCTAB[num].split('.')[0]},
        })
    # sales invoices: the options of 20_203_invoice_options (shown boxes, default values and locks)
    if num == 200:
        tabs.append({
            'key': 'fields', 'icon': 'visibility', 'action': '20_203_invoice_options.action_si_opt_fields',
            'ar': {'label': 'الحقول الظاهرة', 'title': 'الحقول الظاهرة في فاتورة المبيعات',
                   'note': 'اختر الحقول التي تظهر في فاتورة المبيعات.',
                   'missing': 'ثبّت وحدة خيارات فاتورة المبيعات 20_203_invoice_options لتظهر إعداداتها هنا.'},
            'en': {'label': 'Shown boxes', 'title': 'Boxes shown on the sales invoice',
                   'note': 'Choose the boxes shown on the sales invoice.',
                   'missing': 'Install the module 20_203_invoice_options to see its settings here.'},
        })
        tabs.append({
            'key': 'defaults', 'icon': 'tune', 'action': '20_203_invoice_options.action_si_opt_defaults',
            'ar': {'label': 'القيم الافتراضية', 'title': 'القيم الافتراضية في فاتورة المبيعات',
                   'note': 'القيم الافتراضية وما لا يمكن تغييره في فاتورة المبيعات. ولا يغيّر المستخدم أي قيمة إلا إذا كانت غير مقفلة هنا وكان يملك صلاحيتها.',
                   'missing': 'ثبّت وحدة خيارات فاتورة المبيعات 20_203_invoice_options لتظهر إعداداتها هنا.'},
            'en': {'label': 'Default values', 'title': 'Default values of the sales invoice',
                   'note': 'Default values and what cannot be changed on the sales invoice. A user changes a value only when it is not locked here and he has its permission.',
                   'missing': 'Install the module 20_203_invoice_options to see its settings here.'},
        })
    # vendor bills: the options of 20_278_bill_options (shown boxes, default values and locks)
    if num == 275:
        tabs.append({
            'key': 'fields', 'icon': 'visibility', 'action': '20_278_bill_options.action_pb_opt_fields',
            'ar': {'label': 'الحقول الظاهرة', 'title': 'الحقول الظاهرة في فاتورة المشتريات',
                   'note': 'اختر الحقول التي تظهر في فاتورة المشتريات.',
                   'missing': 'ثبّت وحدة خيارات فاتورة المشتريات 20_278_bill_options لتظهر إعداداتها هنا.'},
            'en': {'label': 'Shown boxes', 'title': 'Boxes shown on the vendor bill',
                   'note': 'Choose the boxes shown on the vendor bill.',
                   'missing': 'Install the module 20_278_bill_options to see its settings here.'},
        })
        tabs.append({
            'key': 'defaults', 'icon': 'tune', 'action': '20_278_bill_options.action_pb_opt_defaults',
            'ar': {'label': 'القيم الافتراضية', 'title': 'القيم الافتراضية في فاتورة المشتريات',
                   'note': 'القيم الافتراضية وما لا يمكن تغييره في فاتورة المشتريات. ولا يغيّر المستخدم أي قيمة إلا إذا كانت غير مقفلة هنا وكان يملك صلاحيتها.',
                   'missing': 'ثبّت وحدة خيارات فاتورة المشتريات 20_278_bill_options لتظهر إعداداتها هنا.'},
            'en': {'label': 'Default values', 'title': 'Default values of the vendor bill',
                   'note': 'Default values and what cannot be changed on the vendor bill. A user changes a value only when it is not locked here and he has its permission.',
                   'missing': 'Install the module 20_278_bill_options to see its settings here.'},
        })
    # receipts / payment vouchers: the default values of 20_378_voucher_options
    if num in (375, 400):
        kind = 'in' if num == 375 else 'out'
        ar_doc = 'سند القبض' if num == 375 else 'سند الصرف'
        en_doc = 'receipt' if num == 375 else 'payment voucher'
        tabs.append({
            'key': 'defaults', 'icon': 'tune', 'action': '20_378_voucher_options.action_pv_opt_%s' % kind,
            'ar': {'label': 'القيم الافتراضية', 'title': 'القيم الافتراضية في %s' % ar_doc,
                   'note': 'جهة %s وطريقة الدفع الافتراضيتان، وما لا يمكن تغييره. ولا يغيّر المستخدم أي قيمة إلا إذا كانت غير مقفلة هنا وكان يملك صلاحيتها.' % ('القبض' if num == 375 else 'الصرف'),
                   'missing': 'ثبّت وحدة خيارات السندات 20_378_voucher_options لتظهر إعداداتها هنا.'},
            'en': {'label': 'Default values', 'title': 'Default values of the %s' % en_doc,
                   'note': 'Default journal and payment method, and what cannot be changed. A user changes a value only when it is not locked here and he has its permission.',
                   'missing': 'Install the module 20_378_voucher_options to see its settings here.'},
        })
    return json.dumps(tabs, ensure_ascii=False, indent=4)

AR_EN = {150: 'quotation', 200: 'sales invoice', 225: 'sales return', 250: 'purchase', 275: 'purchase invoice',
         300: 'purchase return', 325: 'customer', 350: 'vendor', 375: 'receipt voucher', 400: 'payment voucher',
         425: 'product'}

README = '''# {num} · {title} — `{mod}`

**الإصدار:** {version}  
**التوافق:** أودو 20 نسخة المجتمع  
**الناشر:** OdoShare company — odoshare.com — info@odoshare.com — LGPL-3  
**نوع الوحدة:** بيانات فقط، تُرفع من: التطبيقات ← استيراد وحدة.  
**يعتمد على:** `20_001_base`، `web`، `{dep}`.  
**الرقم:** {num}، شاشة قسم «{ar}» (أول رقم في القسم).

## اللي بيعمله (شاشة {ar} زي سكاي 17)
- **مفيش شريط قوائم أودو** («الفوترة / لوحة الحسابات / ...») في الشاشة دي (القائمة والمستند).
{list_r}- **المستند:**
  - زر **«{list_ar}»** أول حاجة، بلون القسم، وبيفتح القائمة.
  - طول ما المستند جديد أو فيه تعديل: **«حفظ»** و**«تجاهل»** مكان «جديد». وبعد الحفظ أو التجاهل «جديد» بيرجع.
  - مفيش قائمة الترس، ولا مسار التنقل، ولا أيقونات الحفظ والتراجع الصغيرة.
{post_r}{more_r}{gear_r}{extra_r}
## ملاحظات
- الموديول مستقل: نفس الكود بتاع باقي موديولات الأقسام متنسخ فيه بأسماء خاصة بيه (`o_odo20_s{num}`، و`odo20S{num}`).
- معمول بالمولّد `tools/build_section.py`. أي تعديل مشترك يتعمل في المولّد، وبعدين الموديولات تتولّد تاني.
{domain_r}
## سجل التغييرات
{log}- **20.0.1.0.0:** أول إصدار.
'''


def build(c):
    num, mod = c['num'], '20_%03d_%s' % (c['num'], c['name'])
    if num in BUMP:
        c = dict(c)
        c['ver'], newlog = BUMP[num]
        c['log'] = newlog + ('\n' + c['log'] if c.get('log') else '')
    d = os.path.join(MODS, mod)
    if os.path.exists(d):
        shutil.rmtree(d)
    os.makedirs(d + '/static/src'); os.makedirs(d + '/static/description')
    shutil.copy(ICON, d + '/static/description/icon.png')
    data = []
    if c['domain']:
        os.makedirs(d + '/data', exist_ok=True)
        xid, dom, ctx = c['domain']
        open(d + '/data/action.xml', 'w').write(ACTION_XML.format(num=num, title=c['title'], xid=xid, domain=dom, context=ctx))
        data.append("'data/action.xml'")
    preview_w = 'Preview, ' if c['preview'] else ''
    if c['more']:
        os.makedirs(d + '/views', exist_ok=True)
        open(d + '/views/form_views.xml', 'w').write(VIEW_XML.format(num=num, model=c['model'], mod=mod, view=c['view'], inv=c['inv'], preview_w=preview_w))
        data.append("'views/form_views.xml'")
    f = dict(c, mod=mod, line='=' * len('%s (%s)' % (c['title'], num)), ar_en=AR_EN[num],
             post_s=', Post' if c['post'] else '', more_s=', More Actions' if c['more'] else '',
             list_d='* List: "Upload" reads "Import"; this kind of document only, without a default filter.\n' if c['upload'] else '',
             post_d='* "Confirm" reads "Post".\n' if c['post'] else '',
             more_d=('* "More Actions" menu: %sDuplicate, the prints of the document.\n' % preview_w) if c['more'] else '',
             data=''.join('\n        %s,' % x for x in data))
    ex = EXTRA.get(num)
    if ex:
        src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'section_extra', str(num))
        for root, _dirs, files in os.walk(src):
            for fn in files:
                rel = os.path.relpath(os.path.join(root, fn), src)
                os.makedirs(os.path.dirname(os.path.join(d, rel)), exist_ok=True)
                shutil.copy(os.path.join(root, fn), os.path.join(d, rel))
        f['data'] += ''.join("\n        '%s'," % x for x in ex.get('data', []))
    man = MANIFEST.format(**f)
    ver = c.get('ver') or (ex or {}).get('version')
    if ver:
        man = man.replace("'version': '20.0.1.0.0'", "'version': '%s'" % ver)
    if ex:
        man = man.replace("'depends': ['20_001_base', 'web', '%s']" % c['dep'], "'depends': ['20_001_base', 'web', '%s'%s]" % (c['dep'], ''.join(", '%s'" % x for x in ex.get('depends', []))))
        man = man.replace("            '%s/static/src/section.scss',\n" % mod, "            '%s/static/src/section.scss',\n%s" % (mod, ''.join("            '%s/%s',\n" % (mod, a) for a in ex.get('assets', []))))
    open(d + '/__manifest__.py', 'w').write(man)
    open(d + '/__init__.py', 'w').write('# -*- coding: utf-8 -*-\n# Data-only module (no Python code). This file lets Odoo load the module from the server addons path too.\n')
    more_js = MORE_JS.format(num=num, mod=mod) if c['more'] else ''
    open(d + '/static/src/section.js', 'w').write(JS.format(
        num=num, title=c['title'], ar_en=AR_EN[num], list_en=c['list_en'], list_ar=c['list_ar'],
        more_c=', "More Actions" menu' if c['more'] else '', actions=json.dumps(c['actions']), open=c['open'],
        model=c['model'], preview=json.dumps(c['preview']), prefix=c['prefix'], pred=c['pred'], more_js=more_js,
        sec_color=SECCOLOR[num],
        gear_js=GEAR_JS.format(num=num, mod=mod, group=GEAR[num][0], print_ar=GEAR[num][1], print_en=GEAR[num][2], lpred=LISTPRED[num], sec_ar=c['ar'], sec_en=c['title'].replace(' Dashboard', ''), ps=PRINTSET[num][0], psmod=PRINTSET[num][1], psnote_ar=PRINTSET[num][2], psnote_en=PRINTSET[num][3], tabs_json=settings_tabs(num, c)) if num in GEAR else ''))
    more_xml = MORE_XML.format(mod=mod, preview_w=preview_w) if c['more'] else ''
    more_xml += GEAR_XML.format(mod=mod, num=num, color=c['color']) if num in GEAR else ''
    open(d + '/static/src/section.xml', 'w').write(XML.format(mod=mod, num=num, list_en=c['list_en'], more_xml=more_xml))
    open(d + '/static/src/section.scss', 'w').write(SCSS.format(
        num=num, title=c['title'], color=c['color'],
        upload_css=UPLOAD_CSS.format(num=num) if c['upload'] else '',
        post_order='\n        > button[name="action_post"] {\n            order: 1 !important;\n        }' if c['post'] else '',
        preview_hide='\n        // Preview is in "More Actions"\n        > button[name="%s"] {\n            display: none !important;\n        }' % c['preview'] if c['preview'] else '',
        jitems_hide='\n        // "Journal Items" is in the "More" menu\n        > button[name="open_journal_items"] {\n            display: none !important;\n        }' if c['model'] == 'account.move' else '',
        post_css=POST_CSS.format(num=num) if c['post'] else ''))
    if num in GEAR:
        with open(d + '/static/src/section.scss', 'a') as fh:
            fh.write(GEAR_CSS)
    # the smart button "Journal Items" may also be shown in the control panel (20_055_form_bar)
    if c['model'] == 'account.move':
        with open(d + '/static/src/section.scss', 'a') as fh:
            fh.write('html body.o_web_client .o_odo20_s%d_form .o_control_panel button[name="open_journal_items"] {\n    display: none !important;\n}\n' % num)
    open(d + '/README.md', 'w').write(README.format(
        num=num, title=c['title'], mod=mod, dep=c['dep'], ar=c['ar'], list_ar=c['list_ar'],
        version=c.get('ver') or (EXTRA.get(num) or {}).get('version', '20.0.1.0.0'),
        list_r='- **القائمة:** زر «رفع» اسمه **«استيراد»**، والشاشة بتعرض النوع ده بس من غير فلتر في البحث.\n' if c['upload'] else '',
        post_r='- **«ترحيل»** بدل «تأكيد».\n' if c['post'] else '',
        more_r=('- **«أوامر إضافية»:** %sإنشاء نسخة مطابقة، والمطبوعات (مطبوعات سكاي `%s*` لو متثبتة، وإلا مطبوعات أودو).\n' % ('معاينة، و' if c['preview'] else '', c['prefix'])) if c['more'] else '',
        extra_r=(EXTRA.get(num) or {}).get('readme', ''),
        gear_r=('- **ترس الإعدادات في القائمة:** قبل «قائمة / بطاقات»، وبلون المستند. بيظهر للي معاه صلاحية `%s` (قسم الصلاحيات)، ولأي مستخدم مش مفعّل عنده صلاحيات سكاي.\n  - **الضغط عليه بيفتح صفحة «إعدادات %s»** (client action `odo20_s%d_settings`): زر «رجوع»، وزر «حفظ» بلون المستند، وتابات على الجنب.\n  - **تاب «الطباعة»:** جواه فورم إعدادات تصميم الطباعة (`%s`) في نفس الصفحة، ولو موديول التصميم مش متثبت بتظهر رسالة. الحفظ بزر «حفظ» أو لما تخرج من الصفحة.\n  - التابات الجاية هتتضاف في `settings_tabs()` في `tools/build_section.py`.\n' % (GEAR[num][0], c['ar'], num, PRINTSET[num][1]) + ('  - **تاب «الخصم»:** طريقة الخصم على البند وعلى الإجمالي (نسبة أو قيمة) في `%s`.\n' % DISCTAB[num].split('.')[0] if num in DISCTAB else '')) if num in GEAR else '',
        log=''.join(x + '\n' for x in [c.get('log', ''), (EXTRA.get(num) or {}).get('log', '')] if x),
        domain_r=('- `data/action.xml` بيعدّل إجراء أودو `%s` (المجال والسياق) عند التثبيت. وإلغاء التثبيت مش بيرجّعه، لكن تحديث `account` بيرجّعه.\n' % c['domain'][0]) if c['domain'] else ''))
    print('built', mod)
    return mod



# ======== gear = settings page of the section (batch 61): the gear opens the page, no menu any more ========
GEAR_JS = """
// ---------------- gear of the list (before the view switcher): opens the settings page of the section ----------------
// Shown to the users with the permission GEAR_GROUP (section permissions). In the colour of the document.
const GEAR_GROUP = "{group}";
const SETTINGS_TAG = "odo20_s{num}_settings";
// tabs of the settings page: each one is the settings form of an action (another module), inside the page
const SETTINGS_TABS = {tabs_json};
const GEAR_TEXT = {{
    ar: {{
        settings: "الإعدادات", title: "إعدادات {sec_ar}", back: "رجوع", save: "حفظ", saved: "تم الحفظ",
        print: "الطباعة", printTitle: "إعدادات الطباعة", printNote: "{psnote_ar}",
        missing: "ثبّت وحدة تصميم الطباعة {psmod} لتظهر إعداداتها هنا.",
    }},
    en: {{
        settings: "Settings", title: "{sec_en} Settings", back: "Back", save: "Save", saved: "Saved",
        print: "Print", printTitle: "Print settings", printNote: "{psnote_en}",
        missing: "Install the print layout module {psmod} to see its settings here.",
    }},
}};
const gtx = () => GEAR_TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];
let gearAllowed = null;

async function loadGearAllowed(orm) {{
    if (gearAllowed === null) {{
        // the permission of the section; users without Skye permissions (not enabled) keep the full access of Odoo
        const [granted, rec] = await Promise.all([
            user.hasGroup(GEAR_GROUP).catch(() => false),
            orm.read("res.users", [user.userId], ["x_odo20_perm_enabled"]).catch(() => null),
        ]);
        gearAllowed = granted || !(rec && rec[0] && rec[0].x_odo20_perm_enabled);
    }}
    return gearAllowed;
}}

export class Odo20S{num}Gear extends Component {{
    static template = "{mod}.Gear";

    setup() {{
        this.orm = useService("orm");
        this.action = useService("action");
        this.text = gtx();
        this.allowed = gearAllowed;
        onWillStart(async () => {{
            this.allowed = await loadGearAllowed(this.orm);
        }});
    }}
    open() {{
        this.action.doAction({{ type: "ir.actions.client", tag: SETTINGS_TAG, name: this.text.title }});
    }}
}}

patch(ControlPanel.prototype, {{
    get odo20S{num}Gear() {{
        if (!this.env.config || this.env.config.viewType !== "list" || this.env.inDialog) {{
            return false;
        }}
        const sm = this.env.searchModel;
        if (!sm || sm.resModel !== MODEL) {{
            return false;
        }}
        const ctx = sm.globalContext || {{}};
        return !!({lpred});
    }},
}});
ControlPanel.components = {{ ...ControlPanel.components, Odo20S{num}Gear }};

// ---------------- the settings page of the section ----------------
// Tabs on the side; the first one is "Print": the settings form of the print layout of the section, inside the page.
// Saved by the "Save" button of the page, and when leaving the page.
patch(FormController.prototype, {{
    setup() {{
        super.setup(...arguments);
        if (this.env.odo20S{num}Host) {{
            this.env.odo20S{num}Host.form = this;
        }}
    }},
}});

export class Odo20S{num}Settings extends Component {{
    static template = "{mod}.Settings";
    static components = {{ View }};

    setup() {{
        this.orm = useService("orm");
        this.action = useService("action");
        this.notification = useService("notification");
        this.text = gtx();
        this.host = {{ form: null }};
        useSubEnv({{ odo20S{num}Host: this.host }});
        this.tabsDef = SETTINGS_TABS;
        this.state = proxy({{ tab: SETTINGS_TABS[0].key, ready: false, allowed: true, forms: {{}} }});
        onWillStart(async () => {{
            this.state.allowed = await loadGearAllowed(this.orm);
            for (const tab of SETTINGS_TABS) {{
                try {{
                    const act = await this.action.loadAction(tab.action);
                    const views = act.views || [];
                    const form = views.find((v) => v[1] === "form");
                    this.state.forms[tab.key] = {{
                        resModel: act.res_model,
                        resId: act.res_id || false,
                        viewId: form ? form[0] : false,
                        context: act.context || {{}},
                    }};
                }} catch {{
                    this.state.forms[tab.key] = null;
                }}
            }}
            this.state.ready = true;
        }});
    }}
    get lang() {{
        return (user.lang || "").startsWith("ar") ? "ar" : "en";
    }}
    get tabs() {{
        return this.tabsDef.map((t) => ({{ key: t.key, icon: t.icon, ...t[this.lang] }}));
    }}
    get current() {{
        return this.tabs.find((t) => t.key === this.state.tab) || this.tabs[0];
    }}
    get currentForm() {{
        return this.state.forms[this.state.tab] || null;
    }}
    get viewProps() {{
        const p = this.currentForm;
        return {{
            type: "form",
            resModel: p.resModel,
            resId: p.resId,
            viewId: p.viewId,
            context: p.context,
            display: {{ controlPanel: false }},
            __beforeLeave__: this.env.__beforeLeave__,
            className: "o_odo20_secset_form",
        }};
    }}
    async selectTab(key) {{
        // the form of the tab left is saved first
        const form = this.host.form;
        const root = form && form.model && form.model.root;
        if (root && root.isDirty) {{
            await root.save();
        }}
        this.host.form = null;
        this.state.tab = key;
    }}
    async save() {{
        const form = this.host.form;
        const root = form && form.model && form.model.root;
        if (root && (await root.save())) {{
            this.notification.add(this.text.saved, {{ type: "success" }});
        }}
    }}
    back() {{
        if (this.env.config && this.env.config.historyBack) {{
            this.env.config.historyBack();
        }} else {{
            this.action.doAction(OPEN, {{ clearBreadcrumbs: true }});
        }}
    }}
}}
registry.category("actions").add(SETTINGS_TAG, Odo20S{num}Settings);
"""

GEAR_XML = """
    <!-- the gear of the list, before the view switcher ("List" / "Cards"): opens the settings page of the section -->
    <t t-name="{mod}.ControlPanel" t-inherit="web.ControlPanel" t-inherit-mode="extension">
        <xpath expr="//t[@t-if='this.env.config.viewSwitcherEntries?.length &gt; 1']" position="before">
            <Odo20S{num}Gear t-if="this.odo20S{num}Gear"/>
        </xpath>
    </t>
    <t t-name="{mod}.Gear">
        <div class="o_odo20_gear" t-if="this.allowed">
            <button class="btn o_odo20_gear_btn" t-att-title="this.text.settings" t-on-click="() => this.open()">
                <i class="oi" data-icon="settings"/>
            </button>
        </div>
    </t>
    <!-- the settings page of the section -->
    <t t-name="{mod}.Settings">
        <div class="o_action o_odo20_secset o_odo20_s{num}_settings" style="--odo20-new: {color};">
            <div class="o_odo20_secset_head">
                <button class="btn o_odo20_secset_back" t-on-click="() => this.back()">
                    <i class="oi" data-icon="arrow_back"/> <span t-out="this.text.back"/>
                </button>
                <div class="o_odo20_secset_title">
                    <i class="oi" data-icon="settings"/> <span t-out="this.text.title"/>
                </div>
                <button class="btn o_odo20_secset_save" t-if="this.state.allowed and this.currentForm"
                        t-on-click="() => this.save()" t-out="this.text.save"/>
            </div>
            <div class="o_odo20_secset_body" t-if="this.state.ready and this.state.allowed">
                <div class="o_odo20_secset_tabs">
                    <t t-foreach="this.tabs" t-as="tab" t-key="tab.key">
                        <button class="btn o_odo20_secset_tab" t-att-class="{{ active: this.state.tab === tab.key }}"
                                t-on-click="() => this.selectTab(tab.key)">
                            <i class="oi" t-att-data-icon="tab.icon"/> <span t-out="tab.label"/>
                        </button>
                    </t>
                </div>
                <div class="o_odo20_secset_content">
                    <t t-foreach="[this.current]" t-as="cur" t-key="cur.key">
                        <div class="o_odo20_secset_card">
                            <div class="o_odo20_secset_card_title" t-out="cur.title"/>
                            <div class="o_odo20_secset_note" t-if="cur.note" t-out="cur.note"/>
                            <t t-if="this.currentForm">
                                <View t-props="this.viewProps"/>
                            </t>
                            <div class="o_odo20_secset_missing" t-else="" t-out="cur.missing"/>
                        </div>
                    </t>
                </div>
            </div>
        </div>
    </t>
"""

GEAR_CSS = GEAR_CSS + """
// ---------------- settings page of the section ----------------
html body.o_web_client .o_odo20_secset {
    height: 100%;
    overflow-y: auto !important;
    padding: 14px 18px 24px;
    background: #F6F7F9;
    .o_odo20_secset_head {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 14px;
    }
    .o_odo20_secset_back {
        height: 36px;
        border-radius: 10px;
        border: 1px solid #DEE2E6;
        background: #FFFFFF;
        color: #495057;
        font-weight: 600;
        padding-inline: 12px;
    }
    .o_odo20_secset_title {
        flex: 1;
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--odo20-new, #1971C2);
        display: flex;
        align-items: center;
        gap: 8px;
    }
    .o_odo20_secset_save {
        height: 40px;
        min-width: 120px;
        border-radius: 10px;
        font-size: 1.05rem;
        font-weight: 700;
        color: #FFFFFF !important;
        background: var(--odo20-new, #1971C2) !important;
        border: 0;
    }
    .o_odo20_secset_body {
        display: flex;
        gap: 16px;
        align-items: flex-start;
    }
    .o_odo20_secset_tabs {
        flex: 0 0 200px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        background: #FFFFFF;
        border-radius: 14px;
        border: 1px solid #E9ECEF;
        padding: 8px;
        position: sticky;
        top: 0;
    }
    .o_odo20_secset_tab {
        display: flex;
        align-items: center;
        gap: 8px;
        justify-content: flex-start;
        border-radius: 10px;
        padding: 9px 12px;
        font-weight: 600;
        color: #495057;
        border: 0;
        &.active {
            color: var(--odo20-new, #1971C2);
            background: color-mix(in srgb, var(--odo20-new, #1971C2) 10%, #FFFFFF);
        }
    }
    .o_odo20_secset_content {
        flex: 1;
        min-width: 0;
    }
    .o_odo20_secset_card {
        background: #FFFFFF;
        border-radius: 14px;
        border: 1px solid #E9ECEF;
        padding: 14px 16px;
    }
    .o_odo20_secset_card_title {
        font-size: 1.1rem;
        font-weight: 700;
        color: #343A40;
        padding-bottom: 8px;
        border-bottom: 2px solid color-mix(in srgb, var(--odo20-new, #1971C2) 30%, #FFFFFF);
        margin-bottom: 10px;
    }
    .o_odo20_secset_note {
        color: #868E96;
        margin-bottom: 8px;
    }
    .o_odo20_secset_missing {
        padding: 18px;
        border-radius: 10px;
        background: #FFF9DB;
        color: #946800;
    }
    // the form inside the card: no sheet frame, no control panel
    .o_odo20_secset_form {
        .o_control_panel {
            display: none !important;
        }
        .o_form_sheet_bg {
            background: transparent !important;
            padding: 0 !important;
        }
        .o_form_sheet {
            border: 0 !important;
            box-shadow: none !important;
            margin: 0 !important;
            max-width: none !important;
            padding: 4px 0 !important;
        }
    }
}
"""

if __name__ == '__main__':
    want = [int(x) for x in sys.argv[1:]]
    for c in S:
        if not want or c['num'] in want:
            build(c)

