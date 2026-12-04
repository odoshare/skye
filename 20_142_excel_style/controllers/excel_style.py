# -*- coding: utf-8 -*-
"""Skye Excel style (20_142_excel_style).

Odoo's Excel exports are plain (bold header, nothing else). Here:
* list exports (/web/export/xlsx, flat and grouped): a header block (company, title, date, records, filters),
  a styled table with a first column «م» (serial) and a totals row;
* table / report exports (/web/pivot/export_xlsx, used by the Skye reports and the pivot views): the same header
  block and table style.
Exports "compatible with import" keep Odoo's plain format, so that they can be imported again.
The writer of Odoo is extended in place (only while this module is installed in the database of the request).
"""
import datetime
import io
import json
import threading
from collections import deque

from werkzeug.datastructures import FileStorage
from werkzeug.exceptions import UnprocessableEntity

from odoo import http
from odoo.http import request
from odoo.http.stream import content_disposition
from odoo.tools import osutil
from odoo.addons.web.controllers import export as web_export
from odoo.addons.web.controllers.pivot import TableExporter

MODULE = '20_142_excel_style'
NAVY = '#233D78'
BLUE = '#01509B'
SKY = '#64B5E4'
HEAD_TEXT = '#FFFFFF'
ZEBRA = '#F3F8FC'
GROUP_BG = '#DCEBF7'
TOTAL_BG = '#C9DEF2'
BORDER = '#C9D6E3'
MUTED = '#6B7785'
TOP_ROWS = 4  # company, title, information line, empty row; the table header comes after

_local = threading.local()


def _active():
    """This module installed in the database of the current request."""
    try:
        env = request.env
    except Exception:
        return False
    try:
        if MODULE in env.registry._init_modules:
            return True
    except Exception:
        pass
    try:
        return bool(env['ir.module.module'].sudo().search_count([('name', '=', MODULE), ('state', '=', 'installed')]))
    except Exception:
        return False


def _is_ar():
    try:
        return (request.env.user.lang or request.env.lang or '').startswith('ar')
    except Exception:
        return False


def _texts():
    if _is_ar():
        return {'printed': 'تاريخ الطباعة', 'records': 'عدد السجلات', 'filters': 'الفلاتر', 'serial': 'م', 'total': 'الإجمالي'}
    return {'printed': 'Printed on', 'records': 'Records', 'filters': 'Filters', 'serial': '#', 'total': 'Total'}


def _now_text():
    try:
        tz = request.env.user.tz
        now = datetime.datetime.now(datetime.timezone.utc)
        if tz:
            import pytz  # noqa: PLC0415
            now = now.astimezone(pytz.timezone(tz))
        return now.strftime('%d/%m/%Y  %H:%M')
    except Exception:
        return datetime.datetime.now().strftime('%d/%m/%Y  %H:%M')


def _width_of(value):
    if value is None or value is False:
        return 0
    if isinstance(value, (int, float)):
        return len(f'{value:,.2f}')
    if isinstance(value, (datetime.date, datetime.datetime)):
        return 10 if not isinstance(value, datetime.datetime) else 16
    text = str(value)
    return max((len(part) for part in text.split('\n')), default=0)


class Styles:
    """The formats of one workbook."""

    def __init__(self, workbook, decimals=2):
        add = workbook.add_format
        side = 'right' if _is_ar() else 'left'
        money = '#,##0.' + '0' * (decimals or 2)
        cell = {'border': 1, 'border_color': BORDER, 'valign': 'vcenter', 'font_size': 10}
        self.company = add({'bold': True, 'font_size': 16, 'font_color': NAVY, 'valign': 'vcenter', 'align': side})
        self.title = add({'bold': True, 'font_size': 13, 'font_color': BLUE, 'valign': 'vcenter', 'align': side})
        self.info = add({'font_size': 9, 'font_color': MUTED, 'valign': 'vcenter', 'align': side})
        self.line = add({'bottom': 2, 'bottom_color': SKY})
        self.head = add({'bold': True, 'font_size': 10.5, 'font_color': HEAD_TEXT, 'bg_color': NAVY, 'align': 'center',
                         'valign': 'vcenter', 'text_wrap': True, 'border': 1, 'border_color': NAVY})
        self.data = {}
        for zebra in (False, True):
            bg = {'bg_color': ZEBRA} if zebra else {}
            self.data[zebra] = {
                'text': add({**cell, **bg, 'text_wrap': True, 'align': side}),
                'date': add({**cell, **bg, 'num_format': 'dd/mm/yyyy', 'align': 'center'}),
                'datetime': add({**cell, **bg, 'num_format': 'dd/mm/yyyy hh:mm', 'align': 'center'}),
                'float': add({**cell, **bg, 'num_format': '#,##0.00'}),
                'money': add({**cell, **bg, 'num_format': money}),
                'int': add({**cell, **bg, 'num_format': '0'}),
                'serial': add({**cell, **bg, 'align': 'center', 'font_color': MUTED, 'font_size': 9}),
            }
        group = {**cell, 'bold': True, 'bg_color': GROUP_BG, 'font_color': NAVY}
        self.group = add({**group, 'text_wrap': True, 'align': side})
        self.group_float = add({**group, 'num_format': '#,##0.00'})
        self.group_money = add({**group, 'num_format': money})
        total = {**cell, 'bold': True, 'bg_color': TOTAL_BG, 'font_color': NAVY, 'top': 2, 'top_color': NAVY}
        self.total = add({**total, 'align': 'center'})
        self.total_num = add({**total, 'num_format': money})
        self.bold_text = {z: add({**cell, 'bold': True, 'font_color': NAVY, 'align': side, **({'bg_color': ZEBRA} if z else {})}) for z in (False, True)}
        self.bold_num = {z: add({**cell, 'bold': True, 'font_color': NAVY, 'num_format': '#,##0.00', **({'bg_color': ZEBRA} if z else {})}) for z in (False, True)}


def write_top(sheet, styles, last_col, title, info):
    """Company, title and information rows (0..2) and a sky blue line under them (row 3)."""
    company = request.env.company.name or ''
    sheet.set_row(0, 26)
    sheet.set_row(1, 20)
    sheet.set_row(2, 16)
    sheet.set_row(3, 8)
    if last_col > 0:
        sheet.merge_range(0, 0, 0, last_col, company, styles.company)
        sheet.merge_range(1, 0, 1, last_col, title or '', styles.title)
        sheet.merge_range(2, 0, 2, last_col, info or '', styles.info)
        sheet.merge_range(3, 0, 3, last_col, '', styles.line)
    else:
        sheet.write(0, 0, company, styles.company)
        sheet.write(1, 0, title or '', styles.title)
        sheet.write(2, 0, info or '', styles.info)
        sheet.write(3, 0, '', styles.line)


def finish_sheet(sheet, header_row, last_row, last_col, widths):
    for col, width in widths.items():
        sheet.set_column(col, col, max(8, min(55, width * 1.15 + 3)))
    sheet.freeze_panes(header_row + 1, 0)
    if last_row > header_row and last_col >= 0:
        sheet.autofilter(header_row, 0, last_row, last_col)
    if _is_ar():
        sheet.right_to_left()
    sheet.set_landscape()
    sheet.set_paper(9)  # A4
    sheet.fit_to_pages(1, 0)
    sheet.repeat_rows(header_row)
    sheet.set_margins(left=0.4, right=0.4, top=0.5, bottom=0.5)


# ------------------------------------------------------------------ list exports (/web/export/xlsx)
W = web_export.ExportXlsxWriter
G = web_export.GroupExportXlsxWriter
_orig_init = W.__init__
_orig_write_header = W.write_header
_orig_write = W.write
_orig_close = W.close


def _w_init(self, fields, columns_headers):
    _orig_init(self, fields, columns_headers)
    info = getattr(_local, 'info', None)
    self.odo20 = bool(info) and _active()
    if not self.odo20:
        return
    self.odo20_info = info
    decimals = 2
    try:
        decimals = request.env['res.currency']._read_group([], aggregates=['decimal_places:max'])[0][0] or 2
    except Exception:
        pass
    st = Styles(self.workbook, decimals)
    self.odo20_st = st
    # Odoo's group styles become the Skye group styles
    self.header_bold_style = st.group
    self.header_bold_style_float = st.group_float
    self.header_bold_style_monetary = st.group_money
    # Odoo's data styles -> kind of data
    self.odo20_kinds = {
        id(self.base_style): 'text', id(self.date_style): 'date', id(self.datetime_style): 'datetime',
        id(self.float_style): 'float', id(self.monetary_style): 'money',
    }
    self.odo20_serial = 0
    self.odo20_last = TOP_ROWS  # last sheet row written (the table header)
    self.odo20_sums = {}
    self.odo20_widths = {0: 3}
    self.odo20_tx = _texts()


def _w_write_header(self):
    if not getattr(self, 'odo20', False):
        return _orig_write_header(self)
    st, tx, info = self.odo20_st, self.odo20_tx, self.odo20_info
    last_col = len(self.columns_headers)  # + the serial column
    parts = [f"{tx['printed']}: {_now_text()}", f"{tx['records']}: {info.get('count', 0)}"]
    if info.get('filters'):
        parts.append(f"{tx['filters']}: {info['filters']}")
    write_top(self.worksheet, st, last_col, info.get('title'), '   |   '.join(parts))
    self.worksheet.set_row(TOP_ROWS, 24)
    self.worksheet.write(TOP_ROWS, 0, tx['serial'], st.head)
    for i, header in enumerate(self.columns_headers):
        self.worksheet.write(TOP_ROWS, i + 1, header, st.head)
        self.odo20_widths[i + 1] = max(self.odo20_widths.get(i + 1, 0), len(header or ''))


def _w_write(self, row, column, cell_value, style=None):
    if not getattr(self, 'odo20', False):
        return _orig_write(self, row, column, cell_value, style)
    st = self.odo20_st
    sheet_row = row + TOP_ROWS
    kind = self.odo20_kinds.get(id(style)) if style is not None else None
    if kind:
        # a data row: serial number in the first column, alternate colours
        if column == 0:
            self.odo20_serial += 1
            self.odo20_zebra = not (self.odo20_serial % 2)
            self.worksheet.write(sheet_row, 0, self.odo20_serial, st.data[self.odo20_zebra]['serial'])
            self.odo20_widths[0] = max(self.odo20_widths[0], len(str(self.odo20_serial)))
        zebra = getattr(self, 'odo20_zebra', False)
        if kind == 'text' and isinstance(cell_value, bool):
            cell_value = '' if cell_value is False else cell_value
        if kind == 'text' and isinstance(cell_value, int) and not isinstance(cell_value, bool):
            ftype = (self.fields[column] or {}).get('type') if column < len(self.fields) else None
            kind = {'monetary': 'money', 'float': 'float'}.get(ftype, 'int')
        style = st.data[zebra][kind]
        if kind in ('float', 'money') and isinstance(cell_value, (int, float)):
            self.odo20_sums[column] = self.odo20_sums.get(column, 0.0) + cell_value
    elif style in (st.group, st.group_float, st.group_money) and column == 0:
        # a group row: the serial cell in the group colour
        self.worksheet.write(sheet_row, 0, '', st.group)
    self.odo20_widths[column + 1] = max(self.odo20_widths.get(column + 1, 0), _width_of(cell_value))
    self.odo20_last = max(self.odo20_last, sheet_row)
    if self.worksheet.write(sheet_row, column + 1, cell_value, style) == -1:
        return _orig_write(self, row, column, cell_value, style)


def _w_close(self):
    if getattr(self, 'odo20', False):
        st, tx = self.odo20_st, self.odo20_tx
        last_col = len(self.columns_headers)
        if self.odo20_sums and self.odo20_serial:
            row = self.odo20_last + 1
            self.worksheet.set_row(row, 20)
            for col in range(last_col + 1):
                data_col = col - 1
                if data_col in self.odo20_sums:
                    self.worksheet.write(row, col, self.odo20_sums[data_col], st.total_num)
                else:
                    self.worksheet.write(row, col, tx['total'] if col == 1 else '', st.total)
            self.odo20_widths[1] = max(self.odo20_widths.get(1, 0), len(tx['total']))
            last_row = row - 1
        else:
            last_row = self.odo20_last
        finish_sheet(self.worksheet, TOP_ROWS, last_row, last_col, self.odo20_widths)
    return _orig_close(self)


W.__init__ = _w_init
W.write_header = _w_write_header
W.write = _w_write
W.close = _w_close


class SkyeExcelExport(web_export.ExcelExport):
    """The title, filters and number of records of the export are kept for the writer (header of the sheet)."""

    @http.route('/web/export/xlsx', type='http', auth='user')
    def web_export_xlsx(self, data):
        _local.info = None
        try:
            params = json.loads(data)
            if not params.get('import_compat'):
                model = params.get('model')
                title = (params.get('odo20_title') or '').strip()
                if not title and model in request.env:
                    title = request.env['ir.model']._get(model).name
                _local.info = {'title': title, 'filters': (params.get('odo20_filters') or '').strip(), 'count': 0}
        except Exception:
            _local.info = None
        try:
            return super().web_export_xlsx(data)
        finally:
            _local.info = None

    def filename(self, base):
        info = getattr(_local, 'info', None)
        if info and info.get('title'):
            return info['title']
        return super().filename(base)

    def from_data(self, fields, columns_headers, rows):
        info = getattr(_local, 'info', None)
        if info is not None:
            rows = list(rows)
            info['count'] = len(rows)
        return super().from_data(fields, columns_headers, rows)

    def from_group_data(self, fields, columns_headers, groups):
        info = getattr(_local, 'info', None)
        if info is not None:
            try:
                info['count'] = sum(g.count for g in groups.children.values())
            except Exception:
                info['count'] = 0
        return super().from_group_data(fields, columns_headers, groups)


# ------------------------------------------------------------------ tables and reports (/web/pivot/export_xlsx)
class SkyeTableExporter(TableExporter):

    @http.route('/web/pivot/export_xlsx', type='http', auth='user', readonly=True)
    def export_xlsx(self, data, **kw):
        if not _active():
            return super().export_xlsx(data, **kw)
        import xlsxwriter  # noqa: PLC0415
        jdata = json.load(data) if isinstance(data, FileStorage) else json.loads(data)
        if not jdata:
            raise UnprocessableEntity(request.env._('No data to export'))
        tx = _texts()
        output = io.BytesIO()
        workbook = xlsxwriter.Workbook(output, {'in_memory': True})
        sheet = workbook.add_worksheet((jdata.get('title') or 'Sheet')[:31])
        st = Styles(workbook)
        measure_count = min(jdata.get('measure_count') or 1, 100000)
        col_group_headers = jdata.get('col_group_headers') or []
        measure_headers = jdata.get('measure_headers') or []
        rows = jdata.get('rows') or []
        # last column: the widest row (title + values) or header
        last_col = max([len(r.get('values') or []) for r in rows] + [len(measure_headers)] + [0])
        title = jdata.get('title') or ''
        subtitle = jdata.get('model') or ''
        info = [f"{tx['printed']}: {_now_text()}"]
        if subtitle and subtitle != title:
            info.insert(0, subtitle)
        write_top(sheet, st, last_col, title, '   |   '.join(info))
        widths = {0: len(jdata.get('odo20_first_header') or '')}
        y = TOP_ROWS
        # column group headers (pivot views)
        x, carry = 1, deque()
        for header_row in col_group_headers:
            sheet.write(y, 0, '', st.head)
            for header in header_row:
                while carry and carry[0]['x'] == x:
                    cell = carry.popleft()
                    for j in range(measure_count):
                        sheet.write(y, x + j, '', st.head)
                    if cell['height'] > 1:
                        carry.append({'x': x, 'height': cell['height'] - 1})
                    x += measure_count
                width = min(header['width'], 100000)
                for j in range(width):
                    sheet.write(y, x + j, header['title'] if j == 0 else '', st.head)
                widths[x] = max(widths.get(x, 0), _width_of(header['title']) // max(1, width))
                if header['height'] > 1:
                    carry.append({'x': x, 'height': header['height'] - 1})
                x += width
            while carry and carry[0]['x'] == x:
                cell = carry.popleft()
                for j in range(measure_count):
                    sheet.write(y, x + j, '', st.head)
                if cell['height'] > 1:
                    carry.append({'x': x, 'height': cell['height'] - 1})
                x += measure_count
            x, y = 1, y + 1
        header_row = y
        if measure_headers or not col_group_headers:
            sheet.set_row(y, 24)
            sheet.write(y, 0, jdata.get('odo20_first_header') or '', st.head)
            for i, measure in enumerate(measure_headers):
                sheet.write(y, i + 1, measure['title'], st.head)
                widths[i + 1] = max(widths.get(i + 1, 0), _width_of(measure['title']))
            header_row = y
            y += 1
        first_data = y
        for n, row in enumerate(rows):
            zebra = bool(n % 2)
            values = row.get('values') or []
            bold_row = all(v.get('is_bold') for v in values) if values else False
            label = f"{(row.get('indent') or 0) * '     '}{row.get('title') or ''}"
            if bold_row:
                sheet.write(y, 0, label, st.bold_text[zebra])
            else:
                sheet.write(y, 0, label, st.data[zebra]['text'])
            widths[0] = max(widths.get(0, 0), _width_of(label))
            for i, cell in enumerate(values):
                value = cell.get('value')
                numeric = isinstance(value, (int, float)) and not isinstance(value, bool)
                if numeric:
                    style = st.bold_num[zebra] if cell.get('is_bold') else st.data[zebra]['float']
                else:
                    style = st.bold_text[zebra] if cell.get('is_bold') else st.data[zebra]['text']
                    value = '' if value in (None, False) else value
                sheet.write(y, i + 1, value, style)
                widths[i + 1] = max(widths.get(i + 1, 0), _width_of(value))
            y += 1
        # the last row of the Skye reports is the totals row (all bold): totals colours
        if rows and jdata.get('odo20_first_header') is not None:
            last = rows[-1]
            values = last.get('values') or []
            if values and all(v.get('is_bold') for v in values):
                ty = y - 1
                sheet.write(ty, 0, last.get('title') or tx['total'], st.total)
                for i, cell in enumerate(values):
                    value = cell.get('value')
                    numeric = isinstance(value, (int, float)) and not isinstance(value, bool)
                    sheet.write(ty, i + 1, value if numeric else ('' if value in (None, False) else value), st.total_num if numeric else st.total)
        finish_sheet(sheet, header_row, max(y - 1, first_data), last_col, widths)
        workbook.close()
        filename = osutil.clean_filename(title or 'Report')
        return request.make_response(output.getvalue(), headers=[
            ('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
            ('Content-Disposition', content_disposition(filename + '.xlsx')),
        ])
