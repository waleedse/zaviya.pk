import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * SEO reset 2 (12 Dec 2026): `seo.gone` (the story answers 410) and `seo.prunedAt` (when the prune script changed it, feeds
 * /removed-sitemap.xml) on articles and on their versions. Additive and idempotent; existing rows read as not gone.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "seo_gone" boolean DEFAULT false;
  ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "seo_pruned_at" timestamp(3) with time zone;
  ALTER TABLE "_articles_v" ADD COLUMN IF NOT EXISTS "version_seo_gone" boolean DEFAULT false;
  ALTER TABLE "_articles_v" ADD COLUMN IF NOT EXISTS "version_seo_pruned_at" timestamp(3) with time zone;
  CREATE INDEX IF NOT EXISTS "articles_seo_gone_idx" ON "articles" USING btree ("seo_gone") WHERE "seo_gone" IS TRUE;
  CREATE INDEX IF NOT EXISTS "articles_seo_pruned_at_idx" ON "articles" USING btree ("seo_pruned_at") WHERE "seo_pruned_at" IS NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP INDEX IF EXISTS "articles_seo_gone_idx";
  DROP INDEX IF EXISTS "articles_seo_pruned_at_idx";
  ALTER TABLE "_articles_v" DROP COLUMN IF EXISTS "version_seo_gone";
  ALTER TABLE "_articles_v" DROP COLUMN IF EXISTS "version_seo_pruned_at";
  ALTER TABLE "articles" DROP COLUMN IF EXISTS "seo_gone";
  ALTER TABLE "articles" DROP COLUMN IF EXISTS "seo_pruned_at";`)
}
