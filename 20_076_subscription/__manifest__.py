# -*- coding: utf-8 -*-
{
    'name': '076 · System Subscription',
    'summary': 'Subscription end date (monthly, 6 months, yearly or a set date): notice during the last month, full lock for non-administrators after expiry',
    'description': """
System Subscription
===================
The provider sets the subscription period (monthly, 6 months, yearly or a specific end date).
- During the last 30 days (configurable): non-administrator users get a message they can close
  (it comes back 24 hours after closing).
- Top bar: small badge with the end date and the days left (lowest priority: hidden when the menu needs the space).
- After expiry: non-administrator users (Access Rights and ordinary users) only see a full-screen
  message until the subscription is renewed.
- While no start date is set: non-administrator users are fully blocked with a
  "subscription not set" message (so the provider never forgets to set it).
- Administrators (Settings) see a small notice on the side and keep working normally.
  For subscription managers a click on the notice opens the subscription page.
Only members of the hidden group "Subscription Manager" (the user who installed the module) can renew,
grant that group, or uninstall the module. Status is computed from the server date.

Data-only module (no Python): can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.1.2',
    'category': 'Skye/Protection',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'base_automation'],
    'data': [
        'security/groups.xml',
        'data/subscription_model.xml',
        'security/access.xml',
        'data/actions.xml',
        'data/subscription_record.xml',
        'views/subscription_views.xml',
        'data/install.xml',
        'data/guard_rules.xml',
        'data/i18n_selections.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_076_subscription/static/src/subscription_notice.js',
            '20_076_subscription/static/src/subscription_notice.xml',
            '20_076_subscription/static/src/subscription_notice.scss',
        ],
    },
    'installable': True,
    'application': False,
}
