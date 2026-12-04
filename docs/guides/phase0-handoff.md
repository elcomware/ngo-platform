# Phase 0 handoff

The reusable website and CMS foundation is ready for an organisation-specific pilot. Use [STATUS](../STATUS.md) for the observed release checks and outstanding deployment integrations. Use the [Scrum roadmap](../roadmap/README.md) for the client-deliverable increments after this foundation.

## First visit

Open the website at the deployment's configured origin and the staff workspace at `/admin`. The private bootstrap credentials belong to that installation only. The public template contains no shared owner account or password.

1. In **Pages**, open Home or create a page with a unique slug. Add and reorder the ten supported section types, choose an available layout variant, and save a draft. Use the page preview while signed in. Publishing makes the approved revision public.
2. In **Branding**, choose a preset, font, corners, spacing, content width, header layout and colour mode. Optional validated colours override the palette. Refresh the public site to see the result without rebuilding.
3. In **Organisation** and **Navigation**, set the name, mission, logo, public contact information, donation destination and ordered links. In **Platform settings**, select the public sections the organisation needs.
4. In **Roles** and **Users**, assign the smallest useful grants. The demonstration supplies Publisher, Editor, Brand manager and Enquiries manager roles. Owner membership is managed by a different owner; an owner cannot remove their own protection.
5. In **Media**, upload cleared public images or PDFs and enter alt text and provenance. In **Enquiries**, review messages created by the website forms. Newsletter submissions record interest; they do not subscribe somebody to a mail provider.

## Reuse for another NGO

Use GitHub's template action to create an organisation-specific repository, or deploy a reviewed version of this source into a separate environment. Give the new installation its own database, media storage, secrets and public origin. Apply migrations and bootstrap its owner. Omit Common Ground seeding for real client content. Review any sample content before disabling demo mode.

Routine content, presentation and layout composition are CMS data. Developers add new block types, fonts, collection schemas and operational modules through reviewed source changes and migrations. Maintain an explicit core version and upgrade record per client deployment.

## Run the compiled HTTP checks

Use an isolated test installation with the fictional seed, a running built server, `SERVER_URL`, `DATABASE_URL` and the bootstrap credentials. Never target an active client site: the checks temporarily publish a uniquely named page and change the brand preset, then restore their state.

```bash
INTEGRATION_BASE_URL="$SERVER_URL" node --import tsx tests/integration/production.ts
INTEGRATION_BASE_URL="$SERVER_URL" node --import tsx tests/integration/http.ts
```

The first script verifies server-rendered admin forms, publishing, preview, runtime branding and the PDF over real HTTP. The second verifies form persistence/throttling and password/session behaviour. Neither script prints credentials or session tokens. The regular `npm run test:integration` exercises the same database and access boundaries through in-process request handlers and is used in CI.

## Optional existing systems

The read-only CiviCRM bridge is an opt-in integration for an NGO that already uses a dedicated CRM. It is disabled by default. Administrators can inspect its state in the admin dashboard; constituent records require a separate grant. Do not activate it without CiviCRM APIv4 access and a privacy review. See [the integration guide](../integrations/civicrm.md).

To reopen a browser-accessible demonstration after the local preview expires, see [GitHub Codespaces setup](codespaces.md). Each Codespace has independent temporary credentials.

## Next client increment

Phase 1 applies the first client's identity, content, domain and hosting configuration, trains an editor/publisher pair, and verifies production backup and recovery. Subsequent phases deliver engagement, fundraising, volunteers/partners, grants, workforce/governance and reporting in usable increments. A website demonstration does not imply those operational modules have already been implemented.
