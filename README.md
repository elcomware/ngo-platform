# Elcomware NGO Platform

A reusable nonprofit website and publishing workspace built with Next.js App Router, Payload CMS and PostgreSQL. Each organisation runs a separate installation with its own content, theme, database, media and credentials. Common Ground is a fictional demo that shows the editor and visitor experience with sample content.

Phase 0 includes a public website, staff sign-in and publishing permissions, structured page blocks, preview, branding and navigation settings, private contact enquiries and audit metadata. The [Scrum roadmap](docs/roadmap/README.md) tracks client launch and future workflows for community engagement, donors, volunteers, grants, workforce, governance and reporting. Check [Phase 0 status](docs/STATUS.md) for release and verification evidence.

## Run a demonstration

Use the [Docker Compose quickstart](docs/guides/deployment.md#start-an-isolated-demonstration-with-docker-compose) to build the application, start the included PostgreSQL database, migrate its schema and provision your own first owner. Run the explicit seed command for Common Ground and open `http://localhost:3000` for the site or `http://localhost:3000/admin` for the staff workspace.

For local development, use Node **24.22.3**, npm and a PostgreSQL database dedicated to this checkout. Copy `.env.example` to `.env` and set the local database URL, a unique Payload secret and the public origin. Use the environment variables in the [deployment guide](docs/guides/deployment.md) to provision the first owner. Run these commands from the repository root after configuring the environment.

```bash
npm ci
npm run generate:types
npm run generate:importmap
npm run migrate
npm run bootstrap
ALLOW_DEMO_SEED=true npm run seed
npm run dev
```

Use `.env` only for your own local settings. Supply distinct runtime credentials to each client installation and omit the fictional seed for a client site.

## Verify a change

```bash
npm run typecheck
npm test
npm run test:integration
npm run build
```

Run integration tests against an isolated, migrated PostgreSQL database with a provisioned owner. CI also checks the account-free installation before bootstrap. The build sanitizes its standalone artifact. Runtime configuration, credentials and uploaded media are supplied by the target environment.

## Reference

- [Architecture](docs/architecture/overview.md)
- [CMS and design customisation](docs/guides/customisation.md)
- [Premium administration design and safe Payload upgrades](docs/architecture/admin-workspace.md)
- [Deployment and environment settings](docs/guides/deployment.md)
- [Secure Laragon/Windows setup](docs/guides/laragon-windows.md)
- [Backup and recovery](docs/guides/backup-restore.md)
- [Upgrades and rollback](docs/guides/upgrade.md)
- [CiviCRM constituent integration (optional)](docs/integrations/civicrm.md)
- [Drupal/CiviCRM capability comparison and roadmap](docs/integrations/drupal-parity.md)
- [Private browser preview using GitHub Codespaces](docs/guides/codespaces.md)
- [Security reporting](.github/SECURITY.md)

Elcomware reserves rights in the original source. Third-party software retains its own terms.
