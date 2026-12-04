# NGO Platform Phase 0 Implementation Plan

> For agentic workers: use the task briefs in docs/engineering. Root coordinates implementation, integration and independent review. Checkbox items track evidence, not aspiration.

**Goal:** Deliver a reusable running NGO website and authenticated CMS foundation, together with a staged client delivery plan.

**Architecture:** Payload CMS and Next.js modular monolith. Isolated organisation deployments use PostgreSQL, public media storage and CMS-managed configuration. A validated token resolver and structured section registry govern all frontend variants.

**Tech Stack:** Payload 3.94.2, Next.js 16.5.0, React 19.3.1, Node 24.22.3, TypeScript 6.0.3, PostgreSQL, Vitest, Playwright, GitHub Actions.

**Spec:** docs/superpowers/specs/2026-12-04-ngo-platform-design.md

## Global constraints

Public repository elcomware/ngo-platform. No force pushes or committed secrets. No default owner password. No fake implemented modules or real NGO claims. Runtime configuration is validated, server access is enforced, and public queries use overrideAccess:false. Keep code, documentation and assets in the repository. No paid subscriptions or domain changes.

## Review focus

Unpublished content via REST/Local API; role and owner escalation; script-bearing URLs or CSS tokens; missing configuration and failing database; editing content/theme while the public site is running.

## Task 1 — Buildable application and database

- [ ] Pin dependencies and create Next.js/Payload routes and configuration.
- [ ] Validate environment and provision local PostgreSQL without committing secrets.
- [ ] Generate types/import map and migrations; apply clean migrations and repeatable seed.
- [ ] Verify build, health check, empty-install and populated-install behaviour.

## Task 2 — Publishing and access control

- [ ] Implement collections, globals, blocks, role grants and protected owner provisioning.
- [ ] Test anonymous, editor, publisher and owner behaviour, including escalation attempts.
- [ ] Implement private enquiries and audit metadata with public media separation.
- [ ] Review schema and permission code before acceptance.

## Task 3 — Runtime design and public experience

- [ ] Implement strict token/URL validation and allowlisted visual variants.
- [ ] Build reusable public renderer, content routes, forms and organisation/navigation shell.
- [ ] Provide fictional seed content, original SVG identity and replaceable raster imagery.
- [ ] Verify mobile/desktop, keyboard flow, empty content, long text and live configuration changes.

## Task 4 — Operations and delivery plan

- [ ] Add CI, container/deployment configuration, environment example, dependency policy and security scanning.
- [ ] Write staff setup, customisation, backup/restore and upgrade procedures.
- [ ] Write staged Scrum roadmap and acceptance matrix with usable increments.
- [ ] Independently review the integrated foundation, fix material findings, publish verified source and report exact acceptance evidence.

