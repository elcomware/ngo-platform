# CiviCRM constituent adapter (read-only)

This opt-in integration allows an NGO to keep its existing CiviCRM installation
as the **source of truth** for contacts, contributions, memberships, and events.
It does not copy records into Payload or attempt to replace CiviCRM's fundraising,
finance, membership, or constituent-management features.

## Where this sits

The public website and editorial CMS remain in Payload. A restricted staff
widget on the Payload dashboard can check the connection and browse a small page
of explicitly selected CiviCRM record fields. Drupal, Joomla, WordPress or another
supported host may run CiviCRM independently of the website. The adapter uses
CiviCRM APIv4 HTTP bindings, not Drupal internal APIs. An installation must
provide the correct APIv4 endpoint and enabled AuthX authentication.

## Configure an individual NGO installation

Set the following server-side environment variables, then restart the app:

    CIVICRM_ENABLED=true
    CIVICRM_API4_URL=https://crm.example.org/civicrm/ajax/api4
    CIVICRM_API_KEY=<a unique secret created for this deployment>

CIVICRM_ENABLED is false by default. The URL must use HTTPS, end in
/civicrm/ajax/api4, and contain no username, password, fragment, or query.
CMS-specific CiviCRM installations with different routing need a dedicated
reviewed endpoint adapter; do not rewrite URLs in the browser.

Configure CiviCRM AuthX to accept X-Civi-Auth with Bearer API keys. Give the
integration user only the CiviCRM permissions it requires for the records
the organisation agrees to expose. Use an organisation-owned secret store;
never save the API key inside Payload content, browser storage, test fixtures,
source files, screenshots, request URLs, or CI logs.

Current access grants (assigned by an owner in Roles):
- integrations.inspect: display the integration widget and test connection.
- constituents.read: view the read-only records through the dashboard and
  protected JSON endpoint.

The owner inherently has both grants. Existing roles receive neither automatically.
The new PostgreSQL role-option values are introduced by migration
20261204_120000_civicrm_read_permissions. Apply migrations before deploying code.
Role grants take effect through the existing server-side stored-principal check.

## Test and use

1. Apply migrations and restart the app with a configured CiviCRM test instance.
2. Sign in as an owner or an authorised staff member.
3. On the admin dashboard, locate "Constituent integration".
4. Test connection. The test requests one contact identifier, but returns
   only a connection state to the browser.
5. If permitted, load Contacts, Contributions, Memberships, or Events.
   Results are read on demand and are neither cached nor written to Payload.
6. Use the client's CiviCRM administrative tools for edits, acknowledgements,
   duplicate resolution, campaign management, and transactional workflows.

A protected JSON view is also available at:
    GET /api/integrations/civicrm?resource=status
    GET /api/integrations/civicrm?resource=status&check=true
    GET /api/integrations/civicrm?resource=contacts&limit=20&offset=0
    GET /api/integrations/civicrm?resource=contributions&limit=20&offset=0
    GET /api/integrations/civicrm?resource=memberships&limit=20&offset=0
    GET /api/integrations/civicrm?resource=events&limit=20&offset=0

Supported page sizes are 1–50; all queries use a fixed allowlist of fields.
CiviCRM errors are translated into generic failures without exposing keys,
upstream response bodies or internal URLs. Requests are non-cacheable, use
HTTPS, no redirects, a timeout, and the AuthX header. This integration has
no create/update/delete action, automated sync, bulk export, payments,
outbound email, or webhooks. No real CiviCRM tenant is configured by default.

## Operational and privacy boundaries

- Treat donor/contact data as confidential, even for read-only access.
- Do not grant constituents.read to website editors by default.
- CiviCRM owns data corrections, consent, retention, backup and audit for
  its underlying records; Payload owns staff login, gateway authorization
  and its own admin content.
- A connection test is not evidence that every CRM permission or query works.
  Exercise each resource against an authorised CiviCRM sandbox before go-live.
- A broken CiviCRM integration must not block the public website or publishing.
  Disable CIVICRM_ENABLED and restart if the external system is unhealthy.
- Do not enable background replication before defining idempotency,
  source-of-truth rules, retention, consent, retry and reconciliation.
- Confirm both organisations' privacy responsibilities and applicable Canadian
  rules before using personal beneficiary, donor or staff records.

## Documentation

Official APIv4 REST specification:
https://docs.civicrm.org/dev/en/latest/api/v4/rest/

Official API general information:
https://docs.civicrm.org/dev/en/latest/api/

These are external system interfaces, not a deployment of Drupal or CiviCRM.
