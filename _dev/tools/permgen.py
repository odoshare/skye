"""Helpers to write a section module of the permissions (odo20_perm_*).

perm modules are generated from a small Python description (see build_sales.py ...):
  groups.xml   one hidden res.groups per permission (g_<code>)
  catalog.xml  SPECS + call of 20_002_permissions.action_apply_catalog
  flags.xml    computed (not stored) booleans x_odo20_can_<code> on the models that need them in views
  page         the user's tab page (general above, custom below)
  rules        base.automation + server action (PRELUDE gives ok(code) / deny(code))
  restrict     ir.access without group (= restriction, AND-ed for everybody)
"""
import os
from xml.sax.saxutils import escape

HEAD = '<?xml version="1.0" encoding="utf-8"?>\n<odoo>\n'
FOOT = '</odoo>\n'

PRELUDE = '''user = env.user
AR = (user.lang or '').startswith('ar')
ADMIN = user.has_group('base.group_system')
def ok(code):
    return ADMIN or user.has_group('%(mod)s.g_' + code)
def deny(code, extra=''):
    p = env['x_odo20_perm'].sudo().with_context(lang=user.lang).search([('x_code', '=', code)], limit=1)
    head = ('ليس لديك صلاحية رقم %%s: %%s' if AR else 'You do not have permission No. %%s: %%s') %% (p.x_number, p.x_label)
    raise UserError(head + extra)
'''


def w(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(text)


def groups_xml(mod, section_en, specs):
    out = [HEAD, '    <!-- One hidden group per permission (given / removed by 20_002_permissions sync rule) -->\n']
    for num, code, sec, lvl, ar, en, probe in specs:
        out.append('    <record id="g_%s" model="res.groups">\n        <field name="name">%s - %s: %s</field>\n    </record>\n' % (code, num, section_en, escape(en)))
    out.append(FOOT)
    return ''.join(out)


def catalog_xml(mod, specs):
    rows = ',\n'.join('    (%d, %r, %r, %r, %r, %r, %r)' % s for s in specs)
    return HEAD + '''    <!-- The permissions of this section: created / refreshed on every install or update -->
    <record id="action_catalog" model="ir.actions.server">
        <field name="name">Permissions: %(mod)s definitions</field>
        <field name="model_id" ref="20_002_permissions.model_x_odo20_perm"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
SPECS = [
%(rows)s
]
env.ref('20_002_permissions.action_apply_catalog').with_context(odo20_perm_module='%(mod)s', odo20_perm_specs=SPECS).sudo().run()
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_catalog')]"/>
''' % {'mod': mod, 'rows': rows} + FOOT


def flags_xml(mod, model_ref, codes):
    """computed booleans on a model: x_odo20_can_<code> (True when the current user has the permission)"""
    out = [HEAD, '    <!-- Flags for the views: may the CURRENT user ...? (computed, not stored) -->\n']
    for code in codes:
        out.append('''    <record id="field_%(m)s__x_odo20_can_%(c)s" model="ir.model.fields">
        <field name="model_id" ref="%(ref)s"/>
        <field name="name">x_odo20_can_%(c)s</field>
        <field name="field_description">Can %(c)s</field>
        <field name="ttype">boolean</field>
        <field name="store" eval="False"/>
        <field name="compute"><![CDATA[
v = self.env.user.has_group('base.group_system') or self.env.user.has_group('%(mod)s.g_%(c)s')
for rec in self:
    rec['x_odo20_can_%(c)s'] = v
]]></field>
        <field name="state">manual</field>
    </record>
''' % {'m': model_ref.split('.')[-1].replace('model_', ''), 'c': code, 'ref': model_ref, 'mod': mod})
    out.append(FOOT)
    return ''.join(out)


def page_xml(mod, section, page_en, sequence_after=None):
    def block(level):
        return '''                        <field name="x_odo20_perm_ids" widget="many2many_checkboxes" nolabel="1" class="o_odo20_perm_list" domain="[('x_section', '=', '%(s)s'), ('x_level', '=', '%(l)s')]" groups="base.group_system"/>
                        <field name="x_odo20_perm_ids" widget="many2many_checkboxes" nolabel="1" class="o_odo20_perm_list" domain="[('x_section', '=', '%(s)s'), ('x_level', '=', '%(l)s'), ('x_hidden', '=', False)]" groups="!base.group_system"/>
''' % {'s': section, 'l': level}
    return HEAD + '''    <!-- User page, "Permissions" tab: the page of this section -->
    <record id="view_users_form_%(mod)s" model="ir.ui.view">
        <field name="name">res.users.form.%(mod)s</field>
        <field name="model">res.users</field>
        <field name="inherit_id" ref="20_002_permissions.view_users_form_odo20_permissions"/>
        <field name="arch" type="xml">
            <xpath expr="//notebook[@name='odo20_perm_notebook']" position="inside">
                <page string="%(page)s" name="%(mod)s">
                    <div invisible="x_odo20_perm_scope == 'custom'">
                        <h5 class="mt-2 mb-2">General permissions</h5>
%(gen)s                    </div>
                    <hr invisible="x_odo20_perm_scope != 'both'"/>
                    <div invisible="x_odo20_perm_scope == 'general'">
                        <h5 class="mt-2 mb-2">Custom permissions</h5>
%(cus)s                    </div>
                </page>
            </xpath>
        </field>
    </record>
''' % {'mod': mod, 'page': page_en, 'gen': block('general'), 'cus': block('custom')} + FOOT


def rule(mod, rid, name, model_ref, trigger, code, fields=None, pre=None, post=None):
    """base.automation + its server action. fields: list of field refs (trigger fields)"""
    tf = ''
    if fields:
        tf = '\n        <field name="trigger_field_ids" eval="[(6, 0, [%s])]"/>' % ', '.join("ref('%s')" % f for f in fields)
    pd = '\n        <field name="filter_pre_domain">%s</field>' % escape(pre) if pre else ''
    fd = '\n        <field name="filter_domain">%s</field>' % escape(post) if post else ''
    return '''    <record id="rule_%(id)s" model="base.automation">
        <field name="name">Permissions: %(name)s</field>
        <field name="model_id" ref="%(model)s"/>
        <field name="trigger">%(trig)s</field>%(tf)s%(pd)s%(fd)s
    </record>
    <record id="action_%(id)s" model="ir.actions.server">
        <field name="name">Permissions: %(name)s</field>
        <field name="model_id" ref="%(model)s"/>
        <field name="base_automation_id" ref="rule_%(id)s"/>
        <field name="usage">base_automation</field>
        <field name="state">code</field>
        <field name="code"><![CDATA[
%(prelude)s%(code)s]]></field>
    </record>
''' % {'id': rid, 'name': escape(name), 'model': model_ref, 'trig': trigger, 'tf': tf, 'pd': pd, 'fd': fd,
       'prelude': PRELUDE % {'mod': mod}, 'code': code.strip('\n') + '\n'}


def restrict(rid, name, model_ref, operation, domain_expr):
    """ir.access without group = restriction (AND-ed for every user). domain_expr: python expression of a domain
    evaluated with `user` (portal users and superuser are not concerned: add `user.share or` in the expression)"""
    return '''    <record id="%s" model="ir.access">
        <field name="name">%s</field>
        <field name="model_id" ref="%s"/>
        <field name="operation">%s</field>
        <field name="domain">%s</field>
    </record>
''' % (rid, escape(name), model_ref, operation, escape(domain_expr))


def gate(mod, code):
    """domain expression: all records when the user has the permission (or is a portal user)"""
    return "user.share or user.has_group('%s.g_%s')" % (mod, code)


def po_file(mod, page_en, page_ar, extra=None):
    """Arabic translation of the user page of the section (and extra (en, ar, xmlid-of-view) terms)"""
    out = ['# Arabic translation of %s\nmsgid ""\nmsgstr ""\n"Content-Type: text/plain; charset=UTF-8\\n"\n"Content-Transfer-Encoding: \\n"\n"Language: ar\\n"\n' % mod]
    terms = [(page_en, page_ar, 'view_users_form_' + mod), ('General permissions', 'صلاحيات عامة', 'view_users_form_' + mod),
             ('Custom permissions', 'صلاحيات مخصصة', 'view_users_form_' + mod)] + list(extra or [])
    for en, ar, view in terms:
        out.append('\n#. module: %s\n#: model_terms:ir.ui.view,arch_db:%s.%s\nmsgid "%s"\nmsgstr "%s"\n' % (mod, mod, view, en, ar))
    return ''.join(out)


def cleanup_xml(mod, module_dir):
    """Imported modules (Apps > Import Module) do NOT delete the records removed from their XML on update.
    The last data file of the module removes its own records that are not in its XML any more."""
    import re, glob
    keep = set()
    for f in glob.glob(module_dir + '/**/*.xml', recursive=True):
        keep.update(re.findall(r'<(?:record|template|menuitem)[^>]*\bid="([^".]+)"', open(f, encoding='utf-8').read()))
    keep.add('action_cleanup')
    return HEAD + '''    <!-- Imported modules do not delete the records removed from their XML on update: remove them here -->
    <record id="action_cleanup" model="ir.actions.server">
        <field name="name">Permissions: %(mod)s clean-up</field>
        <field name="model_id" ref="base.model_ir_actions_server"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
KEEP = %(keep)r
models = ['base.automation', 'ir.actions.server', 'ir.access', 'ir.ui.view', 'res.groups', 'ir.model.fields']
for d in env['ir.model.data'].sudo().search([('module', '=', '%(mod)s'), ('model', 'in', models)]):
    if d.name not in KEEP:
        rec = env[d.model].sudo().browse(d.res_id).exists()
        if rec:
            rec.unlink()
        d.unlink()
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_cleanup')]"/>
''' % {'mod': mod, 'keep': sorted(keep)} + FOOT


def finish(mod, module_dir):
    """README (tools/perm_docs/<mod>.md) and icon: the build recreates the module folder"""
    import shutil
    here = os.path.dirname(os.path.abspath(__file__))
    shutil.copy(os.path.join(here, 'perm_docs', mod + '.md'), module_dir + '/README.md')
    os.makedirs(module_dir + '/static/description', exist_ok=True)
    shutil.copy('/home/claude/skye20/mods/20_002_permissions/static/description/icon.png', module_dir + '/static/description/icon.png')
