import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Official city rate lists (22 Dec 2026): one new table plus the locked-documents column. Additive only, safe while the old release still runs. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE IF NOT EXISTS "official_rates" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"city" varchar NOT NULL,
  	"list" varchar NOT NULL,
  	"list_date" timestamp(3) with time zone NOT NULL,
  	"issuer" varchar NOT NULL,
  	"source_url" varchar NOT NULL,
  	"items" jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "official_rates_id" integer;
  CREATE UNIQUE INDEX IF NOT EXISTS "official_rates_label_idx" ON "official_rates" USING btree ("label");
  CREATE INDEX IF NOT EXISTS "official_rates_city_idx" ON "official_rates" USING btree ("city");
  CREATE INDEX IF NOT EXISTS "official_rates_list_date_idx" ON "official_rates" USING btree ("list_date");
  CREATE INDEX IF NOT EXISTS "official_rates_updated_at_idx" ON "official_rates" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "official_rates_created_at_idx" ON "official_rates" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_official_rates_fk" FOREIGN KEY ("official_rates_id") REFERENCES "public"."official_rates"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_official_rates_id_idx" ON "payload_locked_documents_rels" USING btree ("official_rates_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_official_rates_fk";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_official_rates_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "official_rates_id";
  DROP TABLE IF EXISTS "official_rates" CASCADE;`)
}
