# Upgrade and roll back a release

## Prepare and rehearse

1. Identify the deployed revision, database major version, image digests, media store and runtime settings. Compare release changes to the deployment's configuration and permissions.
2. Build the candidate `tools` and `runtime` images from the same reviewed revision. Use `npm ci` for source checks and update the manifest and lockfile together. Update compatible Payload packages together and review Next.js, React and Node compatibility when those versions change.
3. Restore a recent data and media backup into a restricted staging installation. Confirm it works on the current release. Rehearse the migration and candidate start on that data, record elapsed time, and run the [verification checklist](deployment.md#start-an-isolated-demonstration-with-docker-compose) using controlled test records. Verify the old release against the migrated schema if image-only rollback is being considered.
4. Confirm the recovery point, migration window and previous image are available. Plan any data diff or reconciliation required if writes resume on the candidate.

## Apply the release

1. Pause writes, including app replicas and background jobs. Save and verify a coordinated PostgreSQL and media backup as described in [backup and restore](backup-restore.md). Record the snapshot time and last accepted write.
2. Run `npm run migrate` once using the candidate `tools` image and the production runtime environment. For the Compose example, use the new revision and run `dc --profile tools build tools app` before the maintenance window, then `dc run --rm tools npm run migrate`. Stop and investigate if a migration exits unsuccessfully. Preserve the logs and determine whether a partial change committed before retrying.
3. Start the matching app release and check health, existing published content, admin login, draft preview, upload access and a controlled enquiry. Inspect logs for migration, storage or auth errors. Reopen traffic after the checks pass.
4. Record the deployed revision, migration result and backup identifier. Keep the previous release and backup available through the agreed observation period.

## Recover after a failed upgrade

- Before a schema change, restore service with the previously verified image and configuration.
- After a schema change proven compatible in the rehearsal, use the previous image only where its write paths are safe with the new schema. Recheck login, reads, writes and upload access before restoring traffic.
- After an incompatible or uncertain schema change, keep writes paused. Recover the pre-upgrade database and corresponding media into a new destination, start the prior release there and perform the restore checks before moving traffic. Preserve the failed database and media for diagnosis and reconciliation. Use a reviewed export or replay to recover accepted writes made after the snapshot when possible.
- Treat a PostgreSQL major upgrade as a separate operation. Follow the host's upgrade or dump/restore procedure with a rehearseable recovery point. The included persistent volume belongs to its existing PostgreSQL major version.
