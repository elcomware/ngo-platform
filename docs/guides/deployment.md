# Deploy the website and CMS

Give each organisation and environment its own application instance, PostgreSQL database, media store and secrets. Use Node 24.22.3 and the committed lockfile when building from source. Run one migration job against a database before starting an app release that needs the new schema.

## Start an isolated demonstration with Docker Compose

Run these Bash commands from the repository root with Docker Compose v2 and OpenSSL. The environment file is local and contains two independently generated values. The command fails if the file already exists.

```bash
(
  umask 077
  set -o noclobber
  {
    printf 'POSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)"
    printf 'PAYLOAD_SECRET=%s\n' "$(openssl rand -hex 32)"
    printf 'SERVER_URL=http://localhost:3000\n'
  } > .env.compose
)

dc() { docker compose --env-file .env.compose -p ngo-demo "$@"; }

dc up -d --wait db
dc --profile tools build tools app
dc run --rm tools npm run migrate
```

The included database is reachable on the Compose network. `app` binds to the host loopback address. Its default port is 3000. Set `APP_PORT` and change `SERVER_URL` together if you need a different local port. Keep the generated PostgreSQL password URL-safe because Compose uses it to construct the connection URI. Use `dc config --quiet` to check configuration without displaying resolved credentials.

Provision the first owner from the terminal using an address and strong password you control. Bash reads the password without echoing it. The bootstrap process is an explicit operator command.

```bash
read -r -p 'First owner email ' BOOTSTRAP_EMAIL
read -r -s -p 'First owner password ' BOOTSTRAP_PASSWORD
printf '\n'
export BOOTSTRAP_EMAIL BOOTSTRAP_PASSWORD
dc run --rm -e BOOTSTRAP_EMAIL -e BOOTSTRAP_PASSWORD tools npm run bootstrap
unset BOOTSTRAP_EMAIL BOOTSTRAP_PASSWORD
```

For the fictional Common Ground demonstration, seed an empty installation. Omit the seed step for a client site. Start the app and check the health endpoint after migration.

```bash
dc run --rm -e ALLOW_DEMO_SEED=true tools npm run seed
dc up -d --wait app
curl --fail --silent --show-error http://localhost:3000/api/health
```

Open `http://localhost:3000/admin` and sign in. Create a draft page with a distinctive title, verify the draft is absent from a signed-out session, publish it with a publisher account and reload its public URL. Submit one fictional enquiry and confirm only authorised staff can see it. Upload a small test photograph with alt text, recreate the app container and verify the file still opens. See [CMS customisation](customisation.md) for the editor workflow.

Use `dc stop` to stop the services and keep their data. Compose associates its named database and media volumes with `-p ngo-demo`. Use a distinct project name and environment file for each installation.

## Set up a client environment

1. Build the `runtime` and `tools` targets of the [Dockerfile](../../Dockerfile) at the same reviewed revision. Record the image digests for deployment and rollback.
2. Provision a dedicated PostgreSQL instance or database, an application login that can manage this application's schema, and a dedicated media volume or bucket. For managed PostgreSQL use the provider’s TLS settings and backup tooling.
3. Supply the variables below through the host’s secret and configuration facilities. For a managed deployment, set `DATABASE_URL` to that service. Run the `tools` image once with `npm run migrate` and then once with the bootstrap command and first-owner credentials. Use the same release revision and database settings for both images.
4. Run the `runtime` image with an ingress or reverse proxy that terminates HTTPS and forwards the canonical host and protocol. Route `/api/health` to the host’s readiness check. Keep PostgreSQL on a private network. If enabling per-IP form limits, prevent direct access to the app, strip client-supplied values for the selected header, have the ingress set it from the trusted client address, and verify a submission from the public origin.
5. In the CMS, apply the client's identity, publish real approved content and turn off **Demo Mode** for the client environment. Verify `/`, content routes, `/admin`, draft preview, uploaded media and a safe test enquiry. Train the content owner and record the operator contacts.
6. Configure backup scheduling, check disk usage and health alerts, and complete a recovery rehearsal using the [backup and restore guide](backup-restore.md).

| Variable | Operator-supplied value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL URL with the organisation-specific credentials and any required TLS settings. Compose constructs this from `POSTGRES_PASSWORD`. |
| `PAYLOAD_SECRET` | Unique high-entropy secret for the installation. Preserve it across normal restarts and releases. |
| `SERVER_URL` | Canonical public origin including scheme and any nonstandard port. Use the exact browser origin for contact and preview checks. |
| `MEDIA_DIR` | The writable upload directory for local storage. Mount it persistently at `/app/media` when using the supplied image. The app runs as the `node` user. |
| `TRUSTED_CLIENT_IP_HEADER` | Optional `cf-connecting-ip` or `x-real-ip`, set only when the app is reachable exclusively through an ingress that replaces the selected header. Leave empty for local Compose and for deployments without that trust boundary. |
| `S3_BUCKET`, `S3_REGION` | Bucket and region for S3-compatible public website media. Keep `S3_BUCKET` unset or empty to use filesystem storage. |
| `S3_ENDPOINT` | Endpoint for an S3-compatible provider when required. |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Scoped storage credentials. Set both with `S3_BUCKET` when enabling the adapter and preserve the bucket's access controls. |
| `SMTP_HOST`, `SMTP_FROM_ADDRESS`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_NAME` | Optional account recovery email transport. Configure the host and sender and supply port and authentication details as required by the provider. Website enquiries remain in the CMS inbox. |
| `BOOTSTRAP_EMAIL`, `BOOTSTRAP_PASSWORD` | Temporary inputs to the one-off first-owner command. |
| `ALLOW_DEMO_SEED` | Set to `true` only on the explicit seed command for a fictional demonstration database. |

Verify storage by uploading as an editor and retrieving the file from a signed-out browser after the app restarts. For S3 also verify the upload and retrieval with the selected provider. Store public website assets only in this media collection. Give sensitive operational content a dedicated private workflow when one is delivered.

## Share a standalone build

Use the repository's `npm run build` command to prepare the standalone output. Its post-build step removes generated dotenv copies and fails if Next.js included the local `.cache`, `.data` or `media` inputs. Provide production environment settings at runtime through the deployment host. The standalone directory can be staged with `public` and `.next/static` when you are packaging outside Docker. Keep uploaded media in its persistent volume or bucket.
