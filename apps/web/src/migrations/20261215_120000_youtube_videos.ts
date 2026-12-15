import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Zaviya TV video overrides (15 Dec 2026): one new table plus the locked-documents column. Additive only, safe while the old release still runs. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE IF NOT EXISTS "youtube_videos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"video_id" varchar NOT NULL,
  	"title" varchar,
  	"active" boolean DEFAULT true,
  	"pinned" boolean DEFAULT false,
  	"is_short" boolean DEFAULT false,
  	"not_short" boolean DEFAULT false,
  	"tags" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "youtube_videos_id" integer;
  CREATE UNIQUE INDEX IF NOT EXISTS "youtube_videos_video_id_idx" ON "youtube_videos" USING btree ("video_id");
  CREATE INDEX IF NOT EXISTS "youtube_videos_updated_at_idx" ON "youtube_videos" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "youtube_videos_created_at_idx" ON "youtube_videos" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_youtube_videos_fk" FOREIGN KEY ("youtube_videos_id") REFERENCES "public"."youtube_videos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_youtube_videos_id_idx" ON "payload_locked_documents_rels" USING btree ("youtube_videos_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_youtube_videos_fk";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_youtube_videos_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "youtube_videos_id";
  DROP TABLE IF EXISTS "youtube_videos" CASCADE;`)
}
