# Elcomware NGO Platform — engineering rules

## Product

Build a reusable NGO platform. One isolated deployment, database, media store and set of secrets per organisation. Organisation-specific identity, content, links and supported design decisions belong in CMS configuration. The demo organisation is fictional. Never present example partners, impact figures or generated photographs as evidence about a real NGO.

## Ownership and safety

The owner authorised creating and developing this public repository. No force pushes, secrets, real donor/beneficiary records, private email contents or production credentials in Git. Original code is reserved to Elcomware unless the owner chooses a licence. Record third-party and generated asset provenance. Keep all implementation and plans in this repository.

## Architecture

Payload CMS v3 in Next.js App Router. PostgreSQL is the one supported production database. Use pinned compatible versions and the lockfile. Modules expose explicit contracts; do not introduce microservices or a generic plugin runtime for speculative needs. Runtime themes use validated tokens, allowlisted variants and structured blocks, never executable CSS/JavaScript supplied through the CMS.

## Permissions

Enforce privileges on the server, including REST, Local API and field changes. Public readers receive published records only. Use overrideAccess:false for public CMS reads. Protect role assignment and publication against escalation. Keep confidential operations separate from public media. Never ship a default administrator password. Seed commands must be explicit and idempotent.

## Delivery

Meaningful tests cover authorisation, publishing, unsafe URLs/tokens, migrations, seed repeatability and critical forms. Production builds and browser smoke checks are acceptance evidence. Record exact commands, results and limitations. A planned module is never described as implemented. Every sprint must end in a usable client-facing increment. Update docs/STATUS.md before each handoff.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
