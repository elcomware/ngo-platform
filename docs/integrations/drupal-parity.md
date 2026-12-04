# Drupal and CiviCRM parity strategy

Elcomware NGO Platform remains based on Payload CMS. We will evaluate a
separate Drupal-based product later; no shared database or application runtime
is implied. This document identifies mature Drupal/CiviCRM practices worth
adopting where they reduce user effort and long-term operational risk.

| Mature nonprofit capability | Payload foundation today | Proposed increment |
| --- | --- | --- |
| Structured editorial content and layout composition | Collections, 10 block types, page drafts and version history | Extend editorial patterns based on client evidence rather than clone a builder |
| Publication rights and user roles | Stored server-side grants, protected publication, owner-safe role changes | Two-person approval queue and content lifecycle state with recorded reviewer decisions |
| Multilingual publishing | EN/FR field localisation and fallback foundation | Locale-specific routing, translated navigation, search and editorial review |
| Taxonomy and curated content discovery | Collections and search filters | Named vocabularies and reusable cross-collection content relationships |
| CiviCRM constituent records | **Read-only, opt-in APIv4 adapter** for contacts, gifts, memberships, events | Provider-neutral CRM service registry, field mappings and audit-safe reporting |
| Donation and payment handling | External donation link only | Integrate established hosted giving and accounting tools, with signed callbacks and reconciliation |
| Event registration and communication | Public events and private enquiries | Use a mature provider where suitable; otherwise bounded registrations and opt-in messaging |
| Workflow automation | Explicit publishing and enquiry submission | A restricted event/outbox framework with retries, idempotency and human approval gates |
| Case management and sensitive family data | **Not built**; never store private records in public Media | Adopt a specialist case system and safeguards assessment before any data access |
| Organisation-specific configuration | Isolated deployment, runtime brand/nav/themes | Safe organisation-configured labels, views and approved module capabilities |
| NGO grants/workforce/volunteers | Roadmap only | Prefer proven integrations where available, with bespoke UI only for gaps |
| Reporting | Site content, collections and current analytics groundwork | Scoped aggregates from authoritative providers, provenance and permission-tested exports |
| Reliability and upgrades | Pinned releases, migrations, CI, test/recovery runbooks | Schema contracts, provider compatibility tests and upgrade canaries across installs |

## Principles

1. Integrate before rebuilding mature sector functionality.
2. Declare one source of truth for every important business record.
3. Staff access remains least privilege and must be enforced by every API.
4. No silent replication of personal data across systems.
5. Each installation controls its own provider credentials and data region.
6. New modules enter through contract tests, migration tests and a demonstrated client workflow.
7. An NGO must be able to export and move its content and records in agreed formats.
8. Changes to design are runtime tokens and content blocks; changes to domain logic remain versioned code.
9. Never present planned or mocked integrations as operational donor/HR systems.
10. Do not force an NGO to adopt the entire platform when an external system already meets its needs.

## Commercial and delivery impact

For the FECAE initial website contract, do not add an unsolicited CRM migration.
Ship a premium accessible site and maintainable CMS. Integration modules are
offered separately after inventorying the client's current software, data
protection obligations, budget and authorised staff roles.

Sprint reviews must demonstrate data access on an approved sandbox with
non-sensitive sample records before a client decides to connect live data.
