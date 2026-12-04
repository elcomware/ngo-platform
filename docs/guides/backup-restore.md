# Back up and restore an installation

Back up the PostgreSQL database and the corresponding media together. The database holds content, draft versions, media references, users, settings and enquiries. The filesystem upload volume or S3 bucket holds the uploaded bytes. Record the app release, PostgreSQL major version, backup time, media snapshot identifier and relevant deployment configuration. Keep access to required secrets in the deployment secret store and store the backup itself encrypted off the app host with restricted access.

Agree a recovery point and recovery time with the client and schedule backups to suit the recovery point. Record when the last backup completed and rehearse a restore after changes to storage, database version or deployment topology. Record the newest recovered write and elapsed recovery time during the rehearsal.

## Create a consistent Compose backup

Run the commands in Bash from the repository root with the actual environment file and project. Set `NGO_BACKUP_ROOT` to an existing protected backup destination outside the source tree. The example uses the filesystem media mode. Schedule a maintenance window and pause any other process that can write application data while taking the backup.

```bash
dc() { docker compose --env-file .env.compose -p ngo-demo "$@"; }
umask 077
backup_dir=$(mktemp -d "${NGO_BACKUP_ROOT:?Set the backup destination}/ngo-demo-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXX")

dc stop app
dc exec -T db sh -c 'pg_dump --format=custom -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$backup_dir/database.dump"
dc run --rm -T tools tar -czf - -C /app/media . > "$backup_dir/media.tar.gz"

dc exec -T db pg_restore --list < "$backup_dir/database.dump" > "$backup_dir/database.contents"
tar -tzf "$backup_dir/media.tar.gz" > "$backup_dir/media.contents"
(cd "$backup_dir" && sha256sum database.dump media.tar.gz > SHA256SUMS)
```

Check each command succeeds. If a backup or verification command fails, preserve the current system, discard the incomplete backup from the backup catalogue and restart the app when the maintenance window allows. Save deployment metadata separately and verify the encrypted off-host copy is available. For a routine backup, resume the app with `dc up -d --wait app`. For an upgrade, keep writes paused and continue the upgrade procedure.

For managed PostgreSQL use the provider’s verified point-in-time backup or a version-compatible `pg_dump` client. For S3 use a bucket backup or bucket versioning with a recorded manifest or recovery point. Pause writes while obtaining the database/media recovery pair. A PostgreSQL snapshot alone cannot restore the contents of a media object. Keep the app-facing bucket separate from the backup target.

## Recover into a new Compose project

Use the backed-up application revision and a separate project name, database and media volume. Create a separate `.env.restore` with a new PostgreSQL password and separate Payload secret for the isolated rehearsal, `APP_PORT=13000`, and `SERVER_URL=http://localhost:13000`. Keep access to any temporary private restore tightly restricted. For a production cutover use the approved secret configuration for that installation and expect sessions to be invalidated if the Payload secret is rotated.

```bash
# Set backup_dir to the backup directory before running these commands.
restore() { docker compose --env-file .env.restore -p ngo-restore "$@"; }

(cd "$backup_dir" && sha256sum -c SHA256SUMS)
restore up -d --wait db
restore --profile tools build tools app
restore exec -T db sh -c 'pg_restore --single-transaction --exit-on-error --no-owner --no-privileges -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$backup_dir/database.dump"
restore run --rm -T tools tar --no-same-owner -xzf - -C /app/media < "$backup_dir/media.tar.gz"
restore up -d --wait app
curl --fail --silent --show-error http://localhost:13000/api/health
```

For a managed restore, bring the database up on a fresh database endpoint, restore media to a separate destination, and set the candidate app's storage config to that destination. Use the restore mechanism corresponding to the backup. Confirm image URLs and storage operations resolve to the recovered media before moving traffic.

Sign in with an authorised account, check a known published page and draft, open an uploaded image and confirm an authorised user can locate a known enquiry. Verify anonymous users receive only published content and cannot read enquiries. If checking a newer release, run its migration as a separate upgrade step after confirming the original revision works. Document the oldest missing or newest recovered record, duration and remaining gaps before any production cutover.
