# -*- coding: utf-8 -*-
"""Language of the login page (Skye).

Before the login, Odoo takes the language of the page from the browser once and keeps it in the session.
* Arabic by default: the login page opens in Arabic (when Arabic is installed), whatever the browser language,
  until the visitor chooses another language with the switch.
* The switch: /skye/login_lang/<code> puts an installed language in the session, remembers that it was chosen,
  and goes back to the login page (or to the page given in "redirect", when it is a local path)."""
from odoo.addons.web.controllers.home import Home
from odoo.addons.web.controllers.utils import ensure_db
from odoo.http import Controller, request, route


def _skye_set_lang(code):
    # a new dict: the session is saved only when one of its keys is set
    request.session.context = dict(request.session.context, lang=code)
    request.update_context(lang=code)


class SkyeLoginLang(Controller):

    @route('/skye/login_lang/<string:code>', type='http', auth='none', methods=['GET'], sitemap=False)
    def skye_login_lang(self, code, redirect='/web/login', **kwargs):
        if request.db:
            installed = dict(request.env['res.lang'].sudo().get_installed())
            if code in installed:
                _skye_set_lang(code)
                request.session['skye_lang_chosen'] = True
        if not redirect.startswith('/') or redirect.startswith('//'):
            redirect = '/web/login'
        return request.redirect(redirect, local=True)


class SkyeHome(Home):

    @route()
    def web_login(self, redirect=None, **kw):
        ensure_db()
        if request.db and not request.session.uid and not request.session.get('skye_lang_chosen'):
            codes = [code for code, _name in request.env['res.lang'].sudo().get_installed()]
            arabic = next((code for code in codes if code.startswith('ar')), None)
            if arabic and request.env.lang != arabic:
                _skye_set_lang(arabic)
        return super().web_login(redirect=redirect, **kw)
