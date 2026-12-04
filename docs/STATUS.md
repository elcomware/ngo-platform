# Phase 0 verification status

4 December 2026. Elcomware NGO Platform v0.1.0. Repository: https://github.com/elcomware/ngo-platform.

## Implemented

Payload 3.94.2 / Next.js 16.5.0 / React 19.3.1 / PostgreSQL modular monolith with isolated organisation deployments. Twelve platform collections, four settings globals, ten page block types, protected owner bootstrap, stored role grants, drafts and version history, authenticated preview, public media, private enquiries and metadata audit events. Public collection search runs in PostgreSQL with 12 results per page.

Runtime organisation identity, navigation, module visibility, theme presets, validated colours, typography, density, width, corners, light/dark mode and header layout. Common Ground supplies ten fictional pages, ten content records, two generated illustrations and an original linked PDF. Demo seeding preserves existing records and refuses a non-demo deployment.

CI, CodeQL, dependency updates, pinned containers, source/build secret exclusions, deployment and recovery guides, and an eight-phase / sixteen-sprint Scrum roadmap with 34 acceptance stories are included.

## Observed verification

| Gate | Observed result |
| --- | --- |
| TypeScript | Strict project typecheck passed. |
| Unit tests | 72 passed, including access/password policies, links, themes/contrast, validation, pagination and standalone artifact sanitation. |
| PostgreSQL migrations | Generated schema plus private rate-limit table applied to PostgreSQL 17.12; repeat migration was a no-op. |
| Empty installation | Zero default accounts; public first-register returned 403 and created no account. |
| Bootstrap and seed | First owner created with supplied random credentials; repeat preserved credentials. Seed repeat created zero additional records and preserved 31 content/settings items. |
| Database integration | 23 named populated-install checks passed, including real Request/Response handlers for enquiries and authentication, plus two empty-install checks. |
| Concurrent changes | An editor draft preserved the published copy; existing sessions picked up grants/revocation; competing owner changes retained an owner; concurrent form cap held. |
| Production build | Optimized standalone build completed; sanitizer removed generated dotenv copies; source dotenv remained private. |
| Dependency audit | `npm audit --omit=dev` reported zero known vulnerabilities after documented targeted overrides. Point-in-time check only. |
| Live browser | Production homepage, catalogue search, detail page, PDF link and real enquiry submission worked in the managed cloud browser; admin login page rendered. |
| Live standalone HTTP | Owner login, dashboard and edit-form HTML, published hero rendering, signed-in draft preview, draft-cookie-only denial, runtime branding change, real PDF response, record deletion and public HTTP 404 passed. The actual network form and password/session suites also passed. |
| Responsive/keyboard | Frontend fixture inspected at 1440px and 320px, with no horizontal overflow, keyboard menu/skip link and search/error states. Full cross-browser/screen-reader certification is outside this check. |
| Recovery | Same-version offline PostgreSQL restore authenticated the owner; published content and three served media files matched source hashes. See recovery evidence. |

The development server exceeded the preview environment's memory limit while compiling the admin. The preview uses the successful production standalone build under the managed preview service. No source behaviour was weakened for the preview.

## Source and automated workflows

The public `elcomware/ngo-platform` repository is enabled as a GitHub template. Source publication used a normal push, with no credentials, environment files, private database copies or uploaded user media in Git. The initial revision `9f87a326dbacceba977c466799ebdfb99c08ac30` passed [CI](https://github.com/elcomware/ngo-platform/actions/runs/47303430934) and [CodeQL](https://github.com/elcomware/ngo-platform/actions/runs/47303431203). The final routing correction and live acceptance tests run through the same required workflow files on the final head; consult the current commit's checks for that result.

Dependabot is configured. Its initial GitHub Actions and Docker checks passed. The first npm update task hit its package-age filter because the deliberately pinned DOMPurify security patch was newer than the bot's minimum-age cutoff. Fresh `npm ci` and the production audit passed. The normal scheduled retry can reconsider that patch after the cutoff; the security pin was retained.

The source repository is the durable deliverable. The workspace preview is a review environment and is not a permanent client hosting service. Private preview credentials are delivered separately and are not in this repository.

## Post-Phase-0 interoperability increment

Phase 0.3 adds an opt-in read-only CiviCRM APIv4 constituent adapter for contacts, contributions, memberships and events. It remains disabled by default and does not import donor data, handle payment transactions or replace CiviCRM. A staff dashboard widget, server-side permission grants, tests, PostgreSQL migration, integration/architecture documentation and a private Codespaces preview configuration are included. The CI verification on the upgrade branch and any merged release are recorded on GitHub; a live CiviCRM sandbox and Codespaces runtime have not been verified in this repository's CI, and should be exercised before a client deployment. See [integration guide](integrations/civicrm.md) and [Codespaces preview setup](guides/codespaces.md).

## Deployment boundaries

Production hosting/domain/TLS, SMTP delivery and a client S3 bucket are not provisioned. Docker is configured and statically checked; this workspace has no Docker daemon, so the container lifecycle and logical Docker restore have not been exercised. Object-storage restore remains an integration gate for a deployment that uses it. See [recovery evidence](engineering/recovery-evidence.md).

The public interface is English. EN/FR localisation fields and fallback exist in the CMS; a full translated interface and public language routing belong to a client release. Public Media is never private document storage. Enquiries are received and stored; no newsletter subscription, payment, donor ledger, staff HR, grant workflow or outbound campaign is implied. Those workflows have explicit deliverables in the [roadmap](roadmap/README.md).


## Website Management Studio — first increment

A1 continuation introduces a Pages workspace at `/admin/collections/pages/workspace`: server-side search, sorting, pagination, latest-version filters, current live-copy comparison, role-scoped editing links, saved preview and explicit live links. The existing native list remains available through Advanced list. Native create/edit/version/publish APIs and permission rules are retained. All ten existing page section types have original schematic thumbnails, descriptive labels and groups in Payload's supported block picker. No new data fields, dependencies, migrations, or CMS fork. Default English content is listed; localisation is handled by the native document editor. The illustrated picker is not a full drag-and-drop website canvas. Integration assertions cover latest drafts, live copies and anonymous denial; browser and CI acceptance must be verified on the actual revision before release.
