# Phase 0 CMS implementation

The CMS provides twelve application collections, four public configuration globals and ten page blocks. Seven publishing collections support draft versions. Editors can prepare revisions over a live document and obtain a page preview. Publishing, restoring a revision and deleting public content require both editorial grants. Enquiries and audit records use separate access rules from public website content and files.

## Configuration and fields

`src/cms/index.ts` exports `collections`, `globals`, `contentBlocks` and `resolvePrincipal(req)`. The names, fields, block variants and navigation schema follow `docs/engineering/contracts.md`.

- `pages`, `programmes`, `stories`, `events`, `resources`, `team`, `partners` use bounded titles and unique lowercase slugs. Page layout and SEO, titles, summaries, article bodies, media captions and alt text and selected global copy support the configured locales. Slugs remain shared across locales. The default language is set in the root Payload config.
- `pages.admin.preview` returns `/api/preview?collection=pages&slug=…`. The preview route is responsible for authenticating the current session and authorising `content.edit` on each preview request. Public renderers use the Local API with `overrideAccess: false`.
- `media` accepts JPEG, PNG, WebP, AVIF and PDF. Every upload is public. The operation hook enforces 20 MiB and the root configuration applies the limit to the upload parser. Payload checks upload content and file extensions against the MIME allowlist. Editor-provided files have alt, caption, credit, source type and source reference fields.
- `organisation`, `branding`, `navigation`, `platform-settings` expose public configuration. Each has a distinct management grant. Validators use the platform safe-link and colour helpers. Lexical link nodes undergo server-side URL checks, including nested links.
- `enquiries` holds name, email, message, kind and consent. Public collection creation is disabled. The root form endpoint validates the submission before creating the internal record.
- `audit-log` captures action, collection/global slug, document ID, actor ID and timestamp on successful mutations. The actor ID is text so deleting a user preserves historical attribution. System and anonymous submissions have a null actor. The log records no field values, accepts no administrative API mutations and has no hooks that recursively generate audit records.

## Access contracts

| Authority | Scope |
| --- | --- |
| Public | Published content and public media/configuration. Explicit draft read requests resolve to the live record. |
| `content.edit` | Draft creation and editing, including private revisions and version history. |
| `content.edit` and `content.publish` | Publish, restore versions, remove public content. |
| `media.manage` | Create, change and delete public files. |
| `organisation.manage`, `branding.manage`, `navigation.manage`, `modules.manage` | Update the corresponding website setting. |
| `enquiries.read`, `enquiries.manage` | Read enquiries. The management grant also allows updates and deletion. |
| `audit.read` | Read change metadata. |
| Owner | All grants, role administration, account creation and changes to other users’ grants. |

`src/platform/permissions.ts` exposes the grant list, `can`, `canPublish`, `publicationDecision`, `grantsChanged` and `canChangeGrants`. `src/cms/access.ts` resolves the authenticated subject’s stored user and assigned roles within the request transaction. Token and relationship population supplied with the request cannot grant privileges. Regular accounts can read and maintain their own account.

An editor may pass `draft: true` or explicitly request `_status: 'draft'`. The publication hook makes these version-only saves. It rejects implicit live updates, explicit publication, locale-wide publication/unpublication and historical restoration for editors without publication rights. Private versions require `content.edit`.

`npm run bootstrap` loads the deployment environment, normalizes `BOOTSTRAP_EMAIL`, and uses `BOOTSTRAP_PASSWORD` when the deployment has no accounts. Repeating the command with an existing matching owner preserves its credentials. An occupied deployment with a different owner returns a failure. Concurrent attempts recover when the same owner was created by the other transaction. The CLI log contains only a fixed status message. The bootstrap CLI and account create, password-change and reset operations require 12–128 Unicode characters, including a non-space character. An ordinary update with an empty password preserves the current password. Payload performs hashing and session revocation.

Bootstrap must call the Local API with `overrideAccess: true`, `context: { bootstrapOwner: true }`, and `data.owner: true`. The database must contain no user accounts. Payload’s register-first-user flow internally calls create with overridden access; the operation hook still requires the trusted bootstrap path. After bootstrap only a current owner can create another account. Owners can neither remove themselves nor change their own grants. Membership writes use a PostgreSQL transaction-scoped advisory lock and re-read the acting owner after acquiring it, preserving an owner during simultaneous changes. Bulk account changes are disabled. The trusted demo content seed uses `overrideAccess: true` and `context: { seedContent: true }` on a Local API request or supplies an authenticated owner.

## Verification

- `node_modules/.bin/vitest run tests/unit/access.test.ts` passed 16 tests. Cases cover public reads, explicit draft requests, stored grants and revocation, publication transitions, version restoration, trusted seed/bootstrap paths, rejected grant escalation, self-demotion/deletion, separation of private data, metadata-only auditing, nested rich-text links, bootstrap idempotence, concurrent creation, an occupied deployment and the password policy.
- `node_modules/.bin/tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution Bundler src/payload-types.ts src/cms/index.ts src/platform/permissions.ts scripts/bootstrap.ts tests/unit/access.test.ts tests/integration/http.ts` passed with the generated Payload types.
- Called the installed Payload 3.94.2 `buildConfig` with PostgreSQL, the Lexical editor, `en`/`fr`, and the exported schemas. It validated twelve application collections, four globals, ten blocks and seven draft-enabled collections. The page preview callback produced `/api/preview?collection=pages&slug=about`.

`INTEGRATION_BASE_URL=<test-server> node --import tsx tests/integration/http.ts` runs both suites over the network against a running Next server. These suites also accept an in-process HTTP transport using the contact route handler and Payload’s `handleEndpoints`. Both suites passed with that transport against a separate freshly migrated PostgreSQL 17.12 database, with real authentication, session storage and rate-limit counters. Invalid requests created no enquiries, all three valid form kinds persisted, and a concurrent batch filled exactly the remaining two slots before returning HTTP 429. A password change preserved the initiating session and revoked the peer. A password reset revoked all previous sessions and issued a working replacement. A rejected reset produced zero completion events. Successful recovery produced exactly one audit event for the recovered account, with only action, actor, collection, document ID, event ID and timestamp. Test data was disposable and reset email was disabled.

An authenticated password change uses the current session as authority. Payload validates a reset token on the recovery path. Account edits and recovery requests generate ordinary collection change events. The account after-operation hook also records a `password-reset` event on successful recovery. It takes the target account ID from the operation result and writes the same restricted metadata as other audit events. Payload invokes this hook after committing its own reset transaction.

The lane-level policy tests use a controlled request and mocked database responses. Full database migration, seed repeatability, actual HTTP first-user registration, end-to-end preview, media storage and production build checks belong to the root release integration. Consult `docs/STATUS.md` for the project-wide acceptance results.
