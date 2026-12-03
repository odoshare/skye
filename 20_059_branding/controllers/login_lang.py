# -*- coding: utf-8 -*-
"""Language switch of the login page (Skye).

Before the login, Odoo takes the language of the page from the browser once and keeps it in the session; there is no
way to change it without a request to the server. /skye/login_lang/<code> puts an installed language in the session
and goes back to the login page (or to the page given in "redirect", when it is a local path)."""
from odoo.http import Controller, request, route


class SkyeLoginLang(Controller):

    @route('/skye/login_lang/<string:code>', type='http', auth='none', methods=['GET'], sitemap=False)
    def skye_login_lang(self, code, redirect='/web/login', **kwargs):
        if request.db:
            installed = dict(request.env['res.lang'].sudo().get_installed())
            if code in installed:
                # a new dict: the session is saved only when one of its keys is set
                request.session.context = dict(request.session.context, lang=code)
        if not redirect.startswith('/') or redirect.startswith('//'):
            redirect = '/web/login'
        return request.redirect(redirect, local=True)
