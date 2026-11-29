"""Generate i18n files (data/i18n_apply.xml, data/i18n_selections.xml, i18n/ar.po) of a data-only module.

records: [(xmlid, field, ar)]  e.g. ('odo17_assets.field_x_odo17_asset__x_name', 'field_description', 'اسم الأصل')
terms:   [(view_xmlid, {source: ar})]  translated terms of the arch of views
selections: [(model_xmlid, field_name, {value: ar})]
"""
from xml.sax.saxutils import escape


def py(v):
    return repr(v)


def apply_xml(module, records, terms):
    recs = ''.join(f'    ({py(x)}, {py(f)}, {py(a)}),\n' for x, f, a in records)
    trm = ''.join(f'    ({py(x)}, \'arch_db\', {py(d)}),\n' for x, d in terms)
    return f'''<?xml version="1.0" encoding="utf-8"?>
<odoo>
    <!-- Arabic translations (same content as i18n/ar.po) applied by code: the .po file is read only while
         the module is imported, so an Arabic language activated later gets them from here.
         Run at install / update and when an Arabic language is activated. -->
    <record id="action_i18n_apply" model="ir.actions.server">
        <field name="name">{module}: apply the Arabic translations</field>
        <field name="model_id" ref="base.model_res_lang"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
RECORDS = [
{recs}]
TERMS = [
{trm}]
langs = env['res.lang'].sudo().search([('active', '=', True), ('code', '=like', 'ar%')]).mapped('code')
if langs:
    for xmlid, field, value in RECORDS:
        rec = env.ref(xmlid, raise_if_not_found=False)
        if rec and field in rec._fields:
            rec.sudo().update_field_translations(field, dict((code, value) for code in langs))
    for xmlid, field, terms in TERMS:
        rec = env.ref(xmlid, raise_if_not_found=False)
        if not rec or field not in rec._fields:
            continue
        by_lang = {{}}
        for term in rec.sudo().get_field_translations(field)[0]:
            if term['lang'] in langs and term['source'] in terms:
                by_lang.setdefault(term['lang'], {{}})[term['value'] or term['source']] = terms[term['source']]
        if by_lang:
            rec.sudo().update_field_translations(field, by_lang)
    env.registry.clear_cache()
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_i18n_apply')]"/>

    <record id="rule_i18n_apply_lang" model="base.automation">
        <field name="name">{module}: language activated (translations)</field>
        <field name="model_id" ref="base.model_res_lang"/>
        <field name="trigger">on_write</field>
        <field name="trigger_field_ids" eval="[(6, 0, [ref('base.field_res_lang__active')])]"/>
        <field name="filter_domain">[('active', '=', True), ('code', '=like', 'ar%')]</field>
    </record>
    <record id="action_i18n_apply_lang" model="ir.actions.server">
        <field name="name">{module}: language activated (translations)</field>
        <field name="model_id" ref="base.model_res_lang"/>
        <field name="base_automation_id" ref="rule_i18n_apply_lang"/>
        <field name="usage">base_automation</field>
        <field name="state">code</field>
        <field name="code">env.ref('{module}.action_i18n_apply').sudo().run()</field>
    </record>
</odoo>
'''


def selections_xml(module, selections, name, summary):
    sels = ''.join(f'    ({py(m)}, {py(f)}, {py(d)}),\n' for m, f, d in selections)
    return f'''<?xml version="1.0" encoding="utf-8"?>
<odoo>
    <!-- Arabic labels of the selection values of the manual fields (no xml id, so not reachable by i18n/ar.po).
         Applied for every active Arabic language at install / update, and when a language is activated. -->
    <record id="action_i18n_selections" model="ir.actions.server">
        <field name="name">{module}: Arabic selection labels</field>
        <field name="model_id" ref="base.model_res_lang"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
SELECTIONS = [
{sels}]
langs = env['res.lang'].sudo().search([('active', '=', True), ('code', '=like', 'ar%')]).mapped('code')
if langs:
    for model_xmlid, fname, labels in SELECTIONS:
        model = env.ref('{module}.' + model_xmlid).sudo()
        field = env['ir.model.fields'].sudo().search([('model_id', '=', model.id), ('name', '=', fname)], limit=1)
        for sel in field.selection_ids:
            if sel.value in labels:
                sel.update_field_translations('name', dict((code, labels[sel.value]) for code in langs))
    env.registry.clear_cache()
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_i18n_selections')]"/>

    <!-- Name and summary of the module in Apps: English source + Arabic -->
    <record id="rule_i18n_module_meta" model="base.automation">
        <field name="name">{module}: module name and summary</field>
        <field name="model_id" ref="base.model_ir_module_module"/>
        <field name="trigger">on_write</field>
        <field name="trigger_field_ids" eval="[(6, 0, [ref('base.field_ir_module_module__shortdesc'), ref('base.field_ir_module_module__summary')])]"/>
        <field name="filter_domain">[('name', '=', '{module}')]</field>
    </record>
    <record id="action_i18n_module_meta" model="ir.actions.server">
        <field name="name">{module}: module name and summary</field>
        <field name="model_id" ref="base.model_ir_module_module"/>
        <field name="base_automation_id" ref="rule_i18n_module_meta"/>
        <field name="usage">base_automation</field>
        <field name="state">code</field>
        <field name="code"><![CDATA[
NAME = {py(name)}
SUMMARY = {py(summary)}
langs = env['res.lang'].sudo().search([('active', '=', True)]).mapped('code')
for rec in records.sudo():
    for field, (en, ar) in (('shortdesc', NAME), ('summary', SUMMARY)):
        vals = dict((code, ar if code.startswith('ar') else en) for code in langs)
        vals['en_US'] = en
        rec.update_field_translations(field, vals)
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_i18n_module_meta')]"
              context="{{'active_model': 'ir.module.module', 'active_ids': [ref('base.module_{module}')], 'active_id': ref('base.module_{module}')}}"/>

    <record id="rule_i18n_lang_activated" model="base.automation">
        <field name="name">{module}: language activated</field>
        <field name="model_id" ref="base.model_res_lang"/>
        <field name="trigger">on_write</field>
        <field name="trigger_field_ids" eval="[(6, 0, [ref('base.field_res_lang__active')])]"/>
        <field name="filter_domain">[('active', '=', True), ('code', '=like', 'ar%')]</field>
    </record>
    <record id="action_i18n_lang_activated" model="ir.actions.server">
        <field name="name">{module}: language activated</field>
        <field name="model_id" ref="base.model_res_lang"/>
        <field name="base_automation_id" ref="rule_i18n_lang_activated"/>
        <field name="usage">base_automation</field>
        <field name="state">code</field>
        <field name="code"><![CDATA[
env.ref('{module}.action_i18n_selections').sudo().run()
meta = env.ref('{module}.action_i18n_module_meta', raise_if_not_found=False)
module = env.ref('base.module_{module}', raise_if_not_found=False)
if meta and module:
    meta.sudo().with_context(active_model='ir.module.module', active_ids=module.ids, active_id=module.id).run()
]]></field>
    </record>
</odoo>
'''


def po(module, records, terms, model_of):
    """model_of: xmlid -> model name used in the po reference (e.g. ir.model.fields)"""
    out = [f'''# Translation of Odoo Server.
# This file contains the translation of the following modules:
# \t* {module}
#
msgid ""
msgstr ""
"Project-Id-Version: Odoo Server 17.0\\n"
"Language: ar\\n"
"MIME-Version: 1.0\\n"
"Content-Type: text/plain; charset=UTF-8\\n"
"Content-Transfer-Encoding: \\n"
"Plural-Forms: \\n"
''']
    q = lambda s: s.replace('\\', '\\\\').replace('"', '\\"')
    seen = {}
    for xmlid, field, ar in records:
        out.append(f'#. module: {module}\n#: model:{model_of(xmlid)},{field}:{xmlid}\nmsgid "{q(source_of[xmlid, field])}"\nmsgstr "{q(ar)}"\n')
    for xmlid, d in terms:
        for src, ar in d.items():
            seen.setdefault((src, ar), []).append(xmlid)
    for (src, ar), xs in seen.items():
        refs = '\n'.join(f'#: model_terms:ir.ui.view,arch_db:{x}' for x in xs)
        out.append(f'#. module: {module}\n{refs}\nmsgid "{q(src)}"\nmsgstr "{q(ar)}"\n')
    return '\n'.join(out)


source_of = {}
