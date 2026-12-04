import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_roles_permissions"
      ADD VALUE IF NOT EXISTS 'integrations.inspect';
    ALTER TYPE "public"."enum_roles_permissions"
      ADD VALUE IF NOT EXISTS 'constituents.read';
  `)
}

// PostgreSQL enum labels cannot simply be dropped. Rebuild the type only if
// no account still uses the newly introduced grants.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DO $$ BEGIN
      IF EXISTS (
        SELECT 1 FROM roles_permissions
        WHERE value::text IN ('integrations.inspect', 'constituents.read')
      ) THEN
        RAISE EXCEPTION 'Revoke constituent grants from roles before reverting this migration.';
      END IF;
    END $$;
    ALTER TYPE "public"."enum_roles_permissions" RENAME TO enum_roles_permissions_previous;
    CREATE TYPE "public"."enum_roles_permissions" AS ENUM(
      'content.edit', 'content.publish', 'media.manage',
      'organisation.manage', 'branding.manage', 'navigation.manage',
      'modules.manage', 'enquiries.read', 'enquiries.manage', 'audit.read'
    );
    ALTER TABLE roles_permissions
      ALTER COLUMN value TYPE "public"."enum_roles_permissions"
      USING value::text::"public"."enum_roles_permissions";
    DROP TYPE "public"."enum_roles_permissions_previous";
  `)
}
