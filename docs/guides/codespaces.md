# Open a private, browser-accessible demonstration with GitHub Codespaces

The original Phase 0 preview at 127.0.0.1:4173 was tied to a temporary
execution environment. It is **not a permanent URL** and cannot reliably be
opened from another computer or a new browser session.

This repository includes an opt-in Codespaces configuration so the
repository owner can create a *new*, independently managed demonstration
in a browser. This is not a public production deployment.

## Open the demo

1. Sign in to GitHub as an account with access to this repository.
2. Open https://github.com/elcomware/ngo-platform.
3. Click Code -> Codespaces -> Create codespace on main.
4. The included container setup installs pinned Node 24.22.3, PostgreSQL 17,
   dependencies, migrations and the fictional Common Ground demo.
5. Open the forwarded **private port 3000** in the Codespaces Ports panel.
   The forwarded URL is the public site **for your authenticated GitHub session**.
6. Add /admin to that forwarded URL to open Payload's staff login.
7. In the Codespaces editor, open:
      .devcontainer-private/owner-access.txt
   The automatically generated first-owner credentials are stored there,
   not in Git or chat.
8. Log in and change the password in Payload. Keep Codespaces port visibility
   **Private**; do not expose a demo using a temporary account to the public.

This process uses your GitHub Codespaces compute/storage allowance. It is
optional, can incur charges after free quotas, and must be stopped when idle.
Use Codespaces -> Stop codespace to avoid unnecessary usage.

## What the setup does

- Starts a dedicated development PostgreSQL container, never published on a
  public port; its fixed password is development-only.
- Creates an installation secret, media directory and local .env file.
- Provisions one random owner password in a Git-ignored private file.
- Runs migrations, then adds fictional sample content idempotently.
- Starts the Next.js development server; logs are in .data/dev.log.

The development setup is not a substitute for production backups, security,
domain/TLS, hosting, email configuration or client launch acceptance.

If the setup encounters resource limits, use the logs inside Codespaces.
If there is an earlier demo installation, its credentials are not reused:
every Codespace starts with its own isolated database and owner.

## ChatGPT Cloud Browser

ChatGPT's Cloud Browser belongs to **Work mode**, not to the old local
127.0.0.1 server. Opening that old URL in a new Cloud Browser will not make
its server available. Codespaces provides a distinct GitHub-hosted preview
through an authenticated forwarded port. For the native ChatGPT Cloud Browser,
open this conversation in Work mode and use its browser there.

## Troubleshooting

If the port does not open, check the Ports panel and .data/dev.log. If
the application reports origin or CSRF errors, confirm that SERVER_URL in .env
matches the exact forwarded private-port URL and restart the development
server. A Codespace's forwarded hostname can differ after recreation.

If changing the password, do not share its value in project chat or commit
the access note. Remove or securely update the note when finished testing.
