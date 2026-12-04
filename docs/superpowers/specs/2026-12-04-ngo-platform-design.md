# Elcomware NGO Platform — Phase 0 design

## Authority and purpose

The owner accepted Payload and the reusable NGO-platform direction and explicitly instructed implementation now, public repository creation under elcomware, runtime design configuration, and an entire delivery plan. This document records implementation choices made under that authorisation; it does not introduce another approval gate.

The product is Elcomware NGO Platform; repository elcomware/ngo-platform. A fictional demonstration organisation, Common Ground, demonstrates a mature public website and real CMS. Each client receives an isolated deployment using the same maintained codebase, content schema and theme system.

## Approaches considered

The previous discussion compared Wix, WordPress, Laravel/Filament/Statamic/Twill and Payload/Next.js. The owner selected Payload. We choose a modular monolith with organisation-specific configuration. A shared multi-tenant SaaS and a custom freeform HTML/CSS editor add risk without serving the initial website contract.

## Phase 0 acceptance

1. Public GitHub repository with a pinned, reproducible, buildable application.
2. Public home, about, programmes, stories, resources, events and contact experiences, populated with clearly identified demonstration content.
3. Real Payload /admin login; authorised users can create pages, content and media and publish changes to the frontend.
4. Protected first-owner provisioning, configurable roles, field protection, published-only public reads, audit metadata and test evidence.
5. Runtime organisation identity, navigation and theme settings: colours, font presets, density, corner style, content width, header layout and light/dark presentation. Changes must affect rendered pages without code edits or rebuilds.
6. Structured page building with eight or more reusable, accessible blocks, supported variants, draft versioning and authorised preview.
7. PostgreSQL migration, deterministic demo seed, deployment/container configuration, health check, object-storage wiring, environment validation, backup/restore and upgrade runbooks.
8. A complete Scrum delivery roadmap with useful increments, epics/stories, acceptance checks, dependencies and release gates. Future operational modules have explicit boundaries, never fabricated working controls.
9. Original reusable vector identity/patterns, consistent icons, generated demonstration raster imagery with provenance and replaceable media.

## Implementation choices

- Compatible package versions discovered from npm: Payload 3.94.2, Next.js 16.5.0, React 19.3.1. Node 24.22.3 is available and supported. TypeScript 6.0.3 is the documented baseline. All versions must be pinned in the final manifest and lockfile.
- PostgreSQL only, with an ephemeral local PostgreSQL for acceptance if infrastructure permits; production uses an externally managed PostgreSQL service or the provided compose setup.
- Roles use permission grants and an explicit protected owner status. Ordinary users cannot grant themselves privileges or publish without permission. Permission changes take effect on the next request.
- Public media is explicitly public website material. No beneficiary, clinical, safeguarding or employee-sensitive records belong there.
- Content localisation foundations use en/fr, with a clear default language. Generated fictional content is marked as demonstration material.
- Server-rendered published content uses dynamic reads initially, avoiding stale content after editing. Later cache optimisation must preserve invalidation correctness.
- Original source remains reserved to Elcomware; public visibility does not imply an open-source licence. Dependencies retain their licences.

## Domain boundaries

Platform: configuration, module registry, runtime tokens, permissions, security and observability.
Publishing: pages, stories, programmes, events, resources, navigation, media and public team profiles.
Engagement: non-sensitive contact enquiries and external donation links. Later registration/newsletter provider integrations are separate increments.
Operations roadmap: donors, campaigns, grants, volunteers, recruitment, workforce and governance. Sensitive modules require explicit models, retention, permission and audit requirements before release.

## UI contract

Demo visual direction: restrained editorial nonprofit design, deep forest green, warm coral accent, bright neutral surfaces, generous typography and genuine working content. No invented partner endorsements. Header and footer come from navigation settings. Structured blocks keep responsive and accessible behaviour in code, while authorised staff choose content and allowlisted variants.

Routes: /, /about, /programmes, /programmes/[slug], /stories, /stories/[slug], /events, /events/[slug], /resources, /contact, /privacy, /accessibility, /[slug], /admin, /api/health, /api/contact and authorised preview entry/exit.

## Boundaries on promises

Phase 0 is a tested website/CMS foundation and operational skeleton, not a completed donor CRM, payroll, case-management or grant-compliance product. Paid hosting, domain changes and external emails are not authorised by this build. The owner can review the actual site and admin; if hosting access prevents durable deployment, state that exact gap rather than presenting screenshots as a running production service.

