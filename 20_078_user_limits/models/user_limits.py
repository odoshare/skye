# -*- coding: utf-8 -*-
from odoo import _, api, fields, models, tools
from odoo.exceptions import AccessError, ValidationError

# Skye support accounts (as in 20_075_admin_access): the only ones who see and change the limits, not the customer's admin
SUPPORT_LOGINS = ('info@saudiodoo.com', 'odoo@saudiodoo.com', 'help@saudiodoo.com')


def _is_support(env):
    return env.uid == 1 or env.user.login in SUPPORT_LOGINS


PARAMS = {
    'regular_user': '20_078_user_limits.max_users',
    'light_user': '20_078_user_limits.max_light_users',
}


def _get_limit(env, role):
    try:
        return max(env['ir.config_parameter'].sudo().get_int(PARAMS[role], 0) or 0, 0)
    except (TypeError, ValueError):
        return 0


def _count(env, role):
    """Active internal users of this role (administrators have their own role and are never counted)."""
    return env['res.users'].sudo().with_context(active_test=True).search_count([('share', '=', False), ('role', 'in', [role])])


class ResUsers(models.Model):
    _inherit = 'res.users'

    @api.constrains('group_ids', 'active', 'share')
    def _check_odo20_user_limits(self):
        users = self.sudo().filtered(lambda u: u.active and not u.share and u.role in PARAMS)
        for role in set(users.mapped('role')):
            limit = _get_limit(self.env, role)
            if not limit:
                continue
            count = _count(self.env, role)
            if count > limit:
                if role == 'light_user':
                    raise ValidationError(self.env._(
                        "The maximum number of light users (%(limit)s) has been reached. "
                        "Archive a light user or contact support to raise the limit.", limit=limit))
                raise ValidationError(self.env._(
                    "The maximum number of users (%(limit)s) has been reached. "
                    "Archive a user or contact support to raise the limit.", limit=limit))


class ResConfigSettings(models.TransientModel):
    _inherit = 'res.config.settings'

    x_odo20_max_users = fields.Integer(string="Maximum number of users")
    x_odo20_max_light_users = fields.Integer(string="Maximum number of light users")
    x_odo20_users_count = fields.Integer(string="Current users", compute='_compute_odo20_users_count')
    x_odo20_light_users_count = fields.Integer(string="Current light users", compute='_compute_odo20_users_count')
    x_odo20_is_support = fields.Boolean(compute='_compute_odo20_is_support')

    def _compute_odo20_is_support(self):
        support = _is_support(self.env)
        for rec in self:
            rec.x_odo20_is_support = support

    def _compute_odo20_users_count(self):
        regular, light = _count(self.env, 'regular_user'), _count(self.env, 'light_user')
        for rec in self:
            rec.x_odo20_users_count = regular
            rec.x_odo20_light_users_count = light

    @api.model
    def get_values(self):
        res = super().get_values()
        res['x_odo20_max_users'] = _get_limit(self.env, 'regular_user')
        res['x_odo20_max_light_users'] = _get_limit(self.env, 'light_user')
        return res

    def set_values(self):
        super().set_values()
        icp = self.env['ir.config_parameter'].sudo()
        old = (_get_limit(self.env, 'regular_user'), _get_limit(self.env, 'light_user'))
        new = (max(self.x_odo20_max_users, 0), max(self.x_odo20_max_light_users, 0))
        if new != old:
            # Skye support accounts only, whatever the way in (the customer's administrators may not)
            if not _is_support(self.env):
                raise AccessError(self.env._("Only Skye support can change the maximum number of users."))
            icp.set_int(PARAMS['regular_user'], new[0])
            icp.set_int(PARAMS['light_user'], new[1])


class IrModelFieldsSelection(models.Model):
    _inherit = 'ir.model.fields.selection'

    @api.model
    def _odo20_role_terms(self):
        """The roles of the user form in Arabic (Odoo leaves «Light» and «User» untranslated)."""
        terms = {'light_user': 'مستخدم محدود', 'regular_user': 'مستخدم'}
        sels = self.sudo().search([('field_id.model', '=', 'res.users'), ('field_id.name', '=', 'role'), ('value', 'in', list(terms))])
        for sel in sels:
            for lang in self.env['res.lang'].sudo().search([('code', '=like', 'ar%')]).mapped('code'):
                sel.with_context(lang=lang).name = terms[sel.value]


class ResGroups(models.Model):
    _inherit = 'res.groups'

    @tools.ormcache()
    def _odo20_skye_group_xmlids(self):
        data = self.env['ir.model.data'].sudo().search_read(
            [('model', '=', 'res.groups'), ('module', '=like', '20\\_%')], ['module', 'name'])
        return tuple(f"{d['module']}.{d['name']}" for d in data)

    def _get_light_group_xmlids(self):
        """Skye's permission groups (20_002 and the section modules) only narrow what a user may do: they are kept on a
        light user, so that the «Light» role holds (without this, they made every user a regular user)."""
        return tuple(super()._get_light_group_xmlids()) + self._odo20_skye_group_xmlids()
