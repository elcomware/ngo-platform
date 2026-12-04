# Elcomware Digital Workspace — upgrade-safe admin architecture

The NGO Platform is a reusable product, not a Payload fork. Payload provides
authentication, authorisation, collections, drafts, versions, uploads, APIs,
and the underlying editor. Elcomware supplies the organisation-facing design
system, role-filtered navigation, dashboard, login identity and module shells.

## Supported extension boundaries

- Admin Nav component: custom responsive workspace navigation. It uses
  Payload's exported useNav hook in one client component to participate
  in the existing mobile/menu state. This exported hook is marked internal
  upstream, so it is tracked as an explicit compatibility risk on major upgrades.
  No source file in node_modules is patched.
- Root Dashboard view: a supported admin.components.views.dashboard
  override that retains Payload's DefaultTemplate and replaces generic
  collection cards with a server-rendered dashboard from real collection
  counts, recent content and permitted quick actions. There is no
  fabricated donor, HR or grant data.
- Before Login and graphics components: organisation identity, accessible
  vector mark and styled login introduction; Payload's actual form,
  password reset and sessions remain unchanged.
- Dedicated workspace.css with --ngo-* semantic design variables.
  The wrapper styles are scoped; editing controls continue to be rendered
  and maintained by Payload. Public and admin share the same verified
  resolveTheme contract.
- The organisation's branding global is read on server render. Changes
  to an approved preset, colours, density, font, width and corners
  update the workspace without changing source code. New structural
  components or token categories still need versioned implementation.
- A local SVG and favicon use original source artwork.

## Staff design-system discipline

The admin uses one body/heading sans-serif font (resolved from the public theme's verified body font); the public NGO website can retain its editorial heading font. A compact server-generated semantic token map bounds staff corner radius to 0/8/12/16-pixel tiers instead of independently rounded panels and controls. Primary/accent brand choices continue to drive logo treatment and navigation, while staff surfaces use consistent neutral ink, backgrounds and borders. No new arbitrary style attributes enter from CMS data.

The dashboard uses a shorter, task-first overview banner, real counts and action panels. A restricted user's action description must describe **their** actual grant: a `content.edit` user without `content.publish` prepares drafts for someone authorised to publish. The access panel displays role scope computed on the server and can verify the user's existing session from `/api/users/me` only on request. It cannot elevate privileges or replace server authorisation.

## Trust and permissions

workspaceNavSections only exposes links a staff user may need. It is not
the security layer. Payload's collection and global access handlers
still authorise each read/write, and resolvePrincipal resolves current
stored grants rather than trusting stale token claims.

Dashboard counts and recently edited content use overrideAccess: false for
the authenticated user. Private enquiries are never rendered to users without
enquiry grants. Missing data displays as unavailable instead of a fake zero.
Disabled or unimplemented modules are not represented as functional.

The public website and admin use the same installation. The branding global
contains public visual choices, not secrets.

## Upgrade process

1. Record the last accepted release SHA, exact Payload and Next.js versions,
   Node version, and PostgreSQL migration state. Do not widen semver ranges.
2. Back up database and media and test restoring them in an isolated
   staging installation. Preserve Payload secret and backup access rights.
3. Update all Payload packages together to compatible stable versions.
   Regenerate contracts and import map. Review changelogs, especially
   changes to the Nav extension and exported useNav interface.
4. Run npm ci, dependency audit, typecheck, unit tests, database integration,
   migration repeat, production build and authenticated browser smoke tests.
5. Exercise owner and delegated editor flows: sign-in, sign-out, nav
   collapse/expand, drafts, preview, publishing, media upload,
   branding changes and enquiry isolation. Test phone and keyboard use.
6. Rehearse client data on staging; ship one installation at a time. Never
   automatically run a major schema migration across every NGO.
7. Preserve the previous compatible image and rollback instructions. Some
   migrations cannot safely roll back in place; restore the rehearsed
   database/media snapshot if needed.

## Windows development and observed logs

- ngo-platform.test is forwarded from Laragon Apache to Next.js at loopback.
  allowedDevOrigins includes only that named local development host to permit
  development HMR assets. Do not add wildcard origins.
- dev:laragon now uses Webpack plus a bounded 3-GiB old space as a stability
  alternative to Turbopack on Windows; dev:laragon:turbopack is available
  for comparison. Neither mode guarantees memory safety on all machines.
- The original module loading error happened while node_modules changed.
  Stop the dev server before npm ci; never change dependencies during startup.
  If errors persist when dependencies are stable, retain reproduction evidence.
- Preferences POST 401 can arise from missing or stale session cookies; the
  custom nav updates local state without calling this preference endpoint.
  An authenticated session regression is still required before client rollout.
  Never disable Payload authentication to hide these errors.
- /admin/tenants is not a platform-owned route. The product uses separate
  installations per organisation; only supported CMS modules are navigable.
- favicon.ico 404 is resolved with a real static browser icon.

## Validation scope

This increment requires generated types, role/navigation/token tests, CI
migrations and production build. A full WCAG audit, cross-browser rendering,
and a live admin screenshot review remain client-release gates.

## Website Management Studio

The Pages workspace is a supported collection custom view (`admin.components.views.workspace`, exact `/workspace` under the pages collection). Payload supplies the existing template and navigation; no additional template wrapper is mounted. The view checks the authenticated user's current stored editorial grant, queries with `overrideAccess: false`, and uses an allowlisted query model. Latest versions (`draft: true`) are queried separately from current published snapshots (`draft: false`, published status), so a saved draft over a live page is labelled Changes pending, not Draft only. Historical publication is not evidence of current publication. A live action exits browser preview mode through a validated same-origin slug; Preview uses the existing authenticated preview endpoint. Search and sort use English; native editor and Advanced list retain Payload's localisation, filters, bulk operations, revisions, rich text and media tools.

The ten section types use Payload's documented `Block.admin.images.thumbnail` and group metadata. Original SVG diagrams in `public/admin-blocks` show representative layouts, not live renderings or NGO evidence. Block slugs and stored fields remain unchanged. CSS is scoped to the workspace and uses existing brand tokens, responsive nav and dark palette. No migration or dependency upgrade is intended for this UI increment.
