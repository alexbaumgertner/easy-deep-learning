import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_waitlist_signups_locale" AS ENUM('en', 'ru');
  CREATE TYPE "public"."enum_digests_status" AS ENUM('sending', 'sent');
  CREATE TABLE "digests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"week" varchar NOT NULL,
  	"status" "enum_digests_status" DEFAULT 'sending' NOT NULL,
  	"recipients" numeric DEFAULT 0,
  	"failed" numeric DEFAULT 0,
  	"entries" numeric DEFAULT 0,
  	"picks" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "waitlist_signups" ADD COLUMN "locale" "enum_waitlist_signups_locale" DEFAULT 'en';
  ALTER TABLE "waitlist_signups" ADD COLUMN "unsubscribed_at" timestamp(3) with time zone;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "digests_id" integer;
  CREATE UNIQUE INDEX "digests_week_idx" ON "digests" USING btree ("week");
  CREATE INDEX "digests_updated_at_idx" ON "digests" USING btree ("updated_at");
  CREATE INDEX "digests_created_at_idx" ON "digests" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_digests_fk" FOREIGN KEY ("digests_id") REFERENCES "public"."digests"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_digests_id_idx" ON "payload_locked_documents_rels" USING btree ("digests_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Hand-ordered: drop the locked-documents link before the table (CASCADE would remove the constraint first).
  await db.execute(sql`
   ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_digests_fk";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_digests_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "digests_id";
  DROP TABLE IF EXISTS "digests" CASCADE;
  ALTER TABLE "waitlist_signups" DROP COLUMN IF EXISTS "locale";
  ALTER TABLE "waitlist_signups" DROP COLUMN IF EXISTS "unsubscribed_at";
  DROP TYPE IF EXISTS "public"."enum_waitlist_signups_locale";
  DROP TYPE IF EXISTS "public"."enum_digests_status";`)
}
