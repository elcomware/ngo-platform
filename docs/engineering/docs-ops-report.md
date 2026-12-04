# Foundation operations and roadmap handoff

## Delivered

- The [delivery roadmap](../roadmap/README.md) defines eight release phases, 16 sprint goals and 34 uniquely identified stories. Each sprint ends with a workflow the client can try. Each phase specifies acceptance, dependencies, risk, exclusions and release gates. Capacity and sequence are estimates.
- The [architecture overview](../architecture/overview.md) defines the isolated deployment model, website and CMS interfaces, permissions, and public and private data boundaries. The [editor guide](../guides/customisation.md) and [operator guides](../guides/deployment.md) cover content/configuration, installation, [backup and restore](../guides/backup-restore.md), and [upgrade and rollback](../guides/upgrade.md).
- The [Dockerfile](../../Dockerfile) builds from locked dependencies and generates Payload types and the admin import map. It supplies a non-root standalone app with a readiness check and a separate tools target for migrations, first-owner provisioning and demo seed. [Compose](../../compose.yaml) provides health-checked PostgreSQL, a persistent filesystem media volume, S3-compatible settings and loopback app access. The runtime and tools images are intended to be deployed from the same revision.
- [CI](../../.github/workflows/ci.yml) installs from the lockfile, generates contracts, checks types, runs unit tests, applies migrations, provisions a synthetic owner, runs the demo seed and PostgreSQL integration tests, then builds the app. [CodeQL](../../.github/workflows/codeql.yml), [Dependabot](../../.github/dependabot.yml), issue forms, a pull request template and a [security policy](../../.github/SECURITY.md) are configured. The setup does not deploy production or dispatch workflows.

## Verified locally

- Parsed the six workflow, issue-form, dependency and Compose YAML files with PyYAML. Confirmed the application and tools share database and media settings and the same PostgreSQL image is used by CI. Checked workflow and Docker npm script names against `package.json`.
- Checked repository-relative guide links, parsed example Bash blocks with `bash -n`, and counted eight release gates, 16 sprints and 34 distinct story IDs. Checked files written in this lane for trailing whitespace.
- Verified the exact action pins against official tag releases and their linked commits. [Checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1), [setup-node v7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0), [CodeQL action v4.39.5](https://github.com/github/codeql-action/releases/tag/v4.39.5).
- Verified the multi-architecture base image indices on Docker Hub. [Node 24.22.3 Bookworm Slim](https://hub.docker.com/layers/library/node/24.22.3-bookworm-slim/images/sha256-221646a62126710eec41d5acdb3e220ce1f16fa0a5ae223ebe339853a78b4824?tab=layers), [PostgreSQL 17.12 Bookworm](https://hub.docker.com/layers/library/postgres/17.12-bookworm/images/sha256-c7a16500f728a9c09731e772f228ee7a29615585e8019772f05b620522f62d03).

## Runtime verification and assumptions

This environment has no Docker CLI or daemon. The container build, Compose start, named-volume persistence and Compose recovery exercise remain runtime checks on a Docker host. The build uses dummy settings scoped to its compilation command and expects Next.js to build without a live database. Running the image requires the actual environment settings. Object-storage verification requires a designated bucket and scoped credentials.

CI uses a disposable PostgreSQL service and synthetic credentials. GitHub workflow results depend on source publication and Actions policy. An existing default CodeQL setup must be coordinated with the advanced workflow in this branch. See [Phase 0 status](../STATUS.md) for application and browser evidence produced during integration.

## CMS integration runner

The [integration runner](../../tests/integration/run.ts) exercises Payload with PostgreSQL. CI runs it with `INTEGRATION_EXPECT_EMPTY=true` immediately after migrations to check for zero preinstalled accounts and deny public first registration. After explicit owner bootstrap and the repeat demo seed, CI runs the main suite against that same disposable database.

The main suite exercises the in-process REST handler, authenticated JWT calls, Local API access, published and draft revisions, delegation and immediate grant revocation, enquiry and audit visibility, branding validation and concurrent owner changes. Fixture identities and slugs are unique per run. The test restores branding, removes its own records and verifies the independently provisioned owner remains. Error output identifies the case and safe status information without printing passwords or tokens. Run against an isolated test database because the suite briefly changes the branding global.

The operations lane checked compilation and workflow configuration locally. The integration coordinator runs the PostgreSQL-backed checks in the database runtime namespace and records those results in [Phase 0 status](../STATUS.md).

## Integrated release review

- Next.js copies loaded `.env` and `.env.production` separately from traced files into raw standalone output. The [sanitizer](../../scripts/sanitize-build.mjs) now runs after `next build`. It removes ordinary dotenv copies inside standalone, refuses a missing or symlinked build location, and fails if the root output contains local `.cache`, `.data` or `media` inputs. Docker also filters dotenv inputs before building. Before distribution, verify the current package instead of reusing any standalone build produced before this change.
- The enquiry limiter checks sender quotas before advancing the shared allowance. Compose passes the optional trusted client-IP header through to the app, and the [deployment guide](../guides/deployment.md) describes the proxy boundary. Readiness also checks the database table used by the limiter. Both the public form and password session test suites now run through the actual Request/Response handlers in the PostgreSQL integration runner.
- The demo seed checks the deployment's demo setting before writing records. Public metadata resolves sharing images under the configured origin. The public layout and admin are dynamically rendered. Preview requires the current authenticated user to have edit access and published-only access remains in force for other users. The public section switches govern site routes and navigation. Access control remains a server-side concern.
- The public list initially fetched at most 100 records before search and category filtering. The integration coordinator is addressing discovery beyond that first page. Live ingress, S3 and container checks remain dependent on the respective deployment environments.

Static checks for the review pass included `npm run typecheck`, `npm test` with 66 passing tests, `node --check scripts/sanitize-build.mjs`, workflow and Compose config parsing, Markdown links and shell syntax checks. The unit suite verifies output sanitization against isolated temporary fixtures. A fresh production artifact check and the new route integration tests require the coordinated full build and database run.
