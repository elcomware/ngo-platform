import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE ngo_request_limits (
      key varchar(128) PRIMARY KEY,
      window_start timestamptz NOT NULL DEFAULT now(),
      requests integer NOT NULL DEFAULT 0 CHECK (requests >= 0)
    );
    CREATE INDEX ngo_request_limits_expiry ON ngo_request_limits (window_start);
  `)
}
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE ngo_request_limits;`)
}
