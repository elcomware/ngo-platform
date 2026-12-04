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
| Responsive/keyboard | Frontend fixture inspected at 1440px and 320px, with no horizontal overflow, keyboard menu/skip link and search/error states. Full cross-browser/screen-reader certification is outside this check. |
| Recovery | Same-version offline PostgreSQL restore authenticated the owner; published content and three served media files matched source hashes. See recovery evidence. |

The development server exceeded the preview environment's memory limit while compiling the admin. The preview uses the successful production standalone build under the managed preview service. No source behaviour was weakened for the preview.

## Release finishing checks

Source publication, GitHub workflow results and live standalone authenticated HTTP acceptance are being recorded during handover. The source repository is the durable deliverable; the workspace preview is a review environment.

## Deployment boundaries

Production hosting/domain/TLS, SMTP delivery and a client S3 bucket are not provisioned. Docker is configured and statically checked; this workspace has no Docker daemon, so the container lifecycle and logical Docker restore have not been exercised. Object-storage restore remains an integration gate for a deployment that uses it. See [recovery evidence](engineering/recovery-evidence.md).

The public interface is English. EN/FR localisation fields and fallback exist in the CMS; a full translated interface and public language routing belong to a client release. Public Media is never private document storage. Enquiries are received and stored; no newsletter subscription, payment, donor ledger, staff HR, grant workflow or outbound campaign is implied. Those workflows have explicit deliverables in the [roadmap](roadmap/README.md).

