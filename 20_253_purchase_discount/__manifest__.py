# -*- coding: utf-8 -*-
{
    'name': '253 · Purchase Discount',
    'summary': 'Purchase discounts: on the line and on the total (percent or amount), in the purchase orders and the purchase invoices',
    'description': """
Skye Purchase Discount
======================
RFQs / purchase orders and purchase invoices, like the sales discount (20_153_sales_discount):

* Discount on the line: percent or fixed amount (on the line total), the way chosen in the settings of the section
* Discount on the total: percent or fixed amount, in the totals table; taken off the total with VAT, without
  changing the bill (lines, VAT, total). When the purchase invoice is posted, a discount entry (vendor payable /
  discount received) is posted and reconciled with it: the company owes the vendor the net. Carried from the purchase
  order to the bill (in proportion to what is billed)
* Settings of the sections 250 and 275 (tab "Discount" of the gear page) and 4 permissions in each section

Data-only module.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'purchase', 'account', 'base_automation', '20_153_sales_discount', '20_250_purchase_dashboard'],
    'data': [
        'data/settings.xml',
        'data/fields.xml',
        'data/automation.xml',
        'views/purchase_views.xml',
    ],
    'installable': True,
    'application': False,
}
