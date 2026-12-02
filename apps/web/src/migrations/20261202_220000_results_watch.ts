import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Results watch (2 Dec): every result/date-sheet link seen on a board's site, and every news headline about a board's
 * result, with when we first saw it. A new official link can mark an exam announced; news only raises a signal. Additive only.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE IF NOT EXISTS "result_watch_signals" (
    "id" serial PRIMARY KEY,
    "board_slug" varchar NOT NULL,
    "source" varchar NOT NULL,
    "url" varchar NOT NULL,
    "text" varchar NOT NULL,
    "kind" varchar,
    "info" jsonb,
    "action" varchar,
    "first_seen" timestamp(3) with time zone NOT NULL DEFAULT now(),
    UNIQUE ("board_slug", "source", "url", "text")
  );
  CREATE INDEX IF NOT EXISTS "result_watch_signals_seen_idx" ON "result_watch_signals" USING btree ("first_seen");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "result_watch_signals";`)
}
