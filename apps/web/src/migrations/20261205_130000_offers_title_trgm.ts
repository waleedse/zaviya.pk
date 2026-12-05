import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * 5 Dec incident: a scraper hit /prices/item/* (~1,400 of 3,000 requests). Every item page runs sameProductOffers
 * (title ILIKE '%word%' x4 over ~264K fresh offers), a full scan each time; Postgres sat at 360% CPU, the web pool
 * timed out and /prices returned 500. A trigram index makes those ILIKE lookups index scans. Created on production by
 * hand with CONCURRENTLY first; IF NOT EXISTS keeps this a no-op there. Additive only.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
  CREATE INDEX IF NOT EXISTS "store_offers_title_trgm_idx" ON "store_offers" USING gin ("title" gin_trgm_ops);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP INDEX IF EXISTS "store_offers_title_trgm_idx";`)
}
