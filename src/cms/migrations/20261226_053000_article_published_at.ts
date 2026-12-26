import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds immutable first-publication timestamp `published_at` to articles (backfilled from the
// earliest published version in `_articles_v` or `created_at`) so routine content edits do not
// scramble homepage/category chronology or omit `datePublished` in BlogPosting schema, and
// aligns default `body_format` to `markdown`.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "cms"."articles" ADD COLUMN IF NOT EXISTS "published_at" timestamp(3) with time zone;
  ALTER TABLE "cms"."_articles_v" ADD COLUMN IF NOT EXISTS "version_published_at" timestamp(3) with time zone;

  ALTER TABLE "cms"."articles" ALTER COLUMN "body_format" SET DEFAULT 'markdown';
  ALTER TABLE "cms"."_articles_v" ALTER COLUMN "version_body_format" SET DEFAULT 'markdown';

  UPDATE "cms"."articles" AS article
    SET "published_at" = COALESCE(
      (
        SELECT MIN(version."created_at")
        FROM "cms"."_articles_v" AS version
        WHERE version."parent_id" = article."id"
          AND version."version__status" = 'published'
      ),
      article."created_at"
    )
    WHERE article."published_at" IS NULL
      AND article."_status" = 'published';

  UPDATE "cms"."_articles_v" AS version
    SET "version_published_at" = article."published_at"
    FROM "cms"."articles" AS article
    WHERE version."parent_id" = article."id"
      AND version."version_published_at" IS NULL
      AND article."published_at" IS NOT NULL;

  CREATE INDEX IF NOT EXISTS "articles_published_at_idx"
    ON "cms"."articles" USING btree ("published_at");
  CREATE INDEX IF NOT EXISTS "_articles_v_version_version_published_at_idx"
    ON "cms"."_articles_v" USING btree ("version_published_at");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP INDEX IF EXISTS "cms"."_articles_v_version_version_published_at_idx";
  DROP INDEX IF EXISTS "cms"."articles_published_at_idx";

  ALTER TABLE "cms"."_articles_v" ALTER COLUMN "version_body_format" SET DEFAULT 'richtext';
  ALTER TABLE "cms"."articles" ALTER COLUMN "body_format" SET DEFAULT 'richtext';

  ALTER TABLE "cms"."_articles_v" DROP COLUMN IF EXISTS "version_published_at";
  ALTER TABLE "cms"."articles" DROP COLUMN IF EXISTS "published_at";`)
}
