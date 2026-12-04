# Phase 0 recovery rehearsal

On 4 December 2026, the Common Ground demonstration database and public media were recovered from a stopped PostgreSQL 17.12 installation. The restored owner signed in successfully. Public reads returned 10 published pages, 3 programmes, 2 resources and 3 media records. The linked worksheet PDF and both WebP images were readable through Payload and matched the bytes in the source snapshot.

## Snapshot integrity

The source database was stopped before copying. Its data directory had no `postmaster.pid` at the beginning or end of the copy, and neither source tree contained symlinks. The operator copied the entire `.data/postgres` cluster and `media` directory and computed SHA-256 for every regular file. The source manifests taken before and after the copy matched the snapshot manifest exactly. The verified copy completed at 08:55:27 UTC, after which the original database was released for use.

| Evidence | Result |
| --- | --- |
| Database files verified | 1,972 |
| Media files verified | 3 |
| SHA-256 of the per-file manifest | `a1f170d408681f272593a7b8f647bd4af70d6bb2a1e8215b15c95e1a782bb31c` |
| Local rehearsal directory | `.cache/recovery/20261204T085527Z-095f4120` |

The local rehearsal directory holds `snapshot/`, `sha256-manifest.txt`, the restored working copy and `verification.json`. It is excluded from Git. Deployment secrets and the database copy are private operator material.

## Restore and verification

The rehearsal started a separate working copy of the snapshot on loopback port 55433 using the same PostgreSQL binary version. SQL confirmed both the 17.12 server version and the isolated data directory. Payload used the restored database and media directory. The original environment file was read for credentials, and its SHA-256 matched before and after the rehearsal.

- The operator authenticated with the provisioned owner's credentials. The returned account had owner status, and Payload issued a session token.
- The counts above came from anonymous Local API reads with `overrideAccess: false`. A populated resource document relationship resolved to `community-activity-worksheet.pdf`.
- The test read every uploaded file from disk and from Payload's public media handler using HTTP Request and Response objects. Each response returned HTTP 200 with the stored MIME type. The files had valid PDF or WebP signatures, and both sets of bytes matched the source manifest.
- The verified run closed the adapter connection pool, stopped the restored cluster and confirmed removal of its `postmaster.pid` at 08:58:12 UTC. Two earlier validation runs reached shutdown with idle pool connections still open. Explicitly draining the pool fixed the shutdown error for the final run.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `community-activity-worksheet.pdf` | 2,967 | `3fcb86de61f64adbfbffad14e798a80cf99de5cf8f4685fae8145a6940cba59c` |
| `community-learning.webp` | 229,488 | `a96cf3d5204ab8b35da026612afeef6c1891b9b7b64ff27acd922ea33ee56d03` |
| `community-hero.webp` | 324,936 | `bac0294e5781c1eaff8d67bfff8733782d837f3719c8f548a758b9705add014e` |

## Release scope

This rehearsal covers a cold physical restore with the same PostgreSQL version, filesystem media and existing deployment secrets. The documented Docker Compose logical backup and restore using `pg_dump` and `pg_restore` requires a separate rehearsal on a Docker-capable host. Object-storage recovery, off-host retention and point-in-time recovery also remain unverified. The operator procedure is in [Backup and restore](../guides/backup-restore.md).
