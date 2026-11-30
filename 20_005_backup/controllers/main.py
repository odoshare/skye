# -*- coding: utf-8 -*-
"""Skye backup: the administrator of a database downloads a full copy of THIS database (data + attachments, zip),
from inside the program. No restore here (on purpose). Only for the settings administrators (base.group_system)."""
import datetime
import logging
import tempfile

from werkzeug.exceptions import Forbidden
from werkzeug.utils import send_file

import odoo.modules.db
from odoo import fields
from odoo.http import Controller, request, route

_logger = logging.getLogger(__name__)


class SkyeBackup(Controller):

    @route('/odo20/backup', type='http', auth='user', methods=['GET'])
    def odo20_backup(self, **kw):
        user = request.env.user
        if not user.has_group('base.group_system'):
            raise Forbidden()
        name = request.env.cr.dbname
        _logger.info("Skye backup of database %s by %s (uid %s)", name, user.login, user.id)
        dump_file = tempfile.TemporaryFile()  # noqa: SIM115
        try:
            odoo.modules.db.dump(name, dump_file, backup_format='zip', with_filestore=True)
        except Exception:
            dump_file.close()
            _logger.exception("Skye backup of database %s failed", name)
            raise
        dump_file.seek(0)
        # the time of the user (his time zone) in the file name
        stamp = fields.Datetime.context_timestamp(user, datetime.datetime.now()).strftime('%Y-%m-%d_%H-%M')
        return send_file(
            dump_file,
            request.httprequest.environ,
            mimetype='application/zip',
            as_attachment=True,
            download_name=f'{name}_{stamp}.zip',
        )
