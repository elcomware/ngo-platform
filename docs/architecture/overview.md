# Platform architecture

One organisation runs one deployment of the Elcomware NGO Platform. The application combines Next.js App Router, Payload v3 and PostgreSQL in a modular monolith. Organisation identity, branding, navigation, content and public section switches are data in Payload. Every installation has an independent database, media store, secret and public origin. Use separate installations for staging and production.

```mermaid
flowchart TD
    Visitor[Public visitor] --> Site[Next.js website]
    Staff[Authorised staff] --> CMS[Payload admin and APIs]
    Site --> CMS
    CMS --> Data[(PostgreSQL)]
    CMS --> Media[Public media store]
```

## Current application contracts

| Boundary | Phase 0 responsibility |
| --- | --- |
| Public rendering | Render published pages and enabled collections using public data helpers. Render structured blocks, allowlisted variants and validated theme tokens. Present preview only through an authorised session. |
| Publishing | Versioned pages, programmes, stories, events, resources, public team and partners. Website media stores public assets with provenance. A page can reference media and content without copying their metadata. |
| Configuration | Organisation identity, branding, navigation and platform settings globals. Runtime values are resolved to supported theme choices. English and French locale settings provide a CMS foundation with English fallback. Translated client content and route selection require their own rollout. Use component changes in source for a new block or variant. |
| Accounts and audit | An explicit owner-bootstrap operation, named staff, server-side role grants and field access, and audit metadata about changes. Published and draft records are distinguished at access boundaries. |
| Enquiries | The public form endpoint validates origin and input, applies abuse controls and creates an internal enquiry. The Payload collection permits authorised staff access. The workflow collects contact, volunteering and newsletter interest. |
| Storage and release | PostgreSQL schema migrations, explicit demonstration seed, filesystem or configured S3-compatible media, health endpoint and independent environment settings. |
| NGO interoperability | A provider-neutral, read-only constituent contract with an opt-in CiviCRM APIv4 adapter. Existing CiviCRM remains the source of truth. API and admin access require new stored grants; the integration is disabled by default and never stores CRM secrets in Payload. |

Check [Phase 0 status](../STATUS.md) for verification of these contracts in the current revision. See [customisation](../guides/customisation.md) and [deployment](../guides/deployment.md) for the corresponding tasks.

## Trust and data boundaries

Public requests go through published-only reads that enforce Payload access, including Local API calls with `overrideAccess: false`. Authorised preview uses the user’s ability to edit content. User management, grant changes and publish operations have separate server controls. Public enquiry submissions use the dedicated form endpoint. Staff can access contact records only with the corresponding grant. Audit records keep metadata such as actor, action, target and time.

Media is public by design. It contains approved website images and PDFs. Keep intake data, donor information, personnel records, sensitive attachments and confidential meeting packs in purpose-built restricted workflows when delivered. Keep PostgreSQL behind the application network boundary. Treat the database and backups as private because they contain both public content and restricted records.

The configuration switches cover existing public content sections. Plan operational modules with their own records, permissions, retention, audit points and any external integration. The build does not supply donor or grant workflows through CMS setting switches. For future data that must be private, use dedicated access-controlled storage and explicit paths for reference and retrieval.

## Change and release boundaries

Preserve module contracts across releases. Introduce a new collection or field through a reviewed PostgreSQL migration and regenerate Payload contracts when the schema changes. Extend the public renderer with an allowlisted block or theme token when the site needs a new presentation feature. Commit dependency manifest and lockfile changes together, review Payload packages as a set, and retain third-party and generated asset provenance. Elcomware reserves rights in the original source. Dependencies retain their own terms.

Use the [delivery roadmap](../roadmap/README.md) to track the next usable client workflow and the acceptance checks for releasing it. Use the [upgrade guide](../guides/upgrade.md) to handle schema and image changes as one service release.
