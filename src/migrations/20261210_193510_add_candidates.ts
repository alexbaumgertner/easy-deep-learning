import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_candidates_status" AS ENUM('new', 'triaged', 'accepted', 'rejected');
  CREATE TABLE "candidates" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"status" "enum_candidates_status" DEFAULT 'new' NOT NULL,
  	"url" varchar NOT NULL,
  	"doi" varchar,
  	"source_id" integer,
  	"published_at" timestamp(3) with time zone,
  	"summary" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "sources" ADD COLUMN "last_polled_at" timestamp(3) with time zone;
  ALTER TABLE "sources" ADD COLUMN "last_found" numeric;
  ALTER TABLE "sources" ADD COLUMN "last_error" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "candidates_id" integer;
  ALTER TABLE "candidates" ADD CONSTRAINT "candidates_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "candidates_status_idx" ON "candidates" USING btree ("status");
  CREATE UNIQUE INDEX "candidates_url_idx" ON "candidates" USING btree ("url");
  CREATE INDEX "candidates_doi_idx" ON "candidates" USING btree ("doi");
  CREATE INDEX "candidates_source_idx" ON "candidates" USING btree ("source_id");
  CREATE INDEX "candidates_published_at_idx" ON "candidates" USING btree ("published_at");
  CREATE INDEX "candidates_updated_at_idx" ON "candidates" USING btree ("updated_at");
  CREATE INDEX "candidates_created_at_idx" ON "candidates" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_candidates_fk" FOREIGN KEY ("candidates_id") REFERENCES "public"."candidates"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_candidates_id_idx" ON "payload_locked_documents_rels" USING btree ("candidates_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "candidates" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "candidates" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_candidates_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_candidates_id_idx";
  ALTER TABLE "sources" DROP COLUMN "last_polled_at";
  ALTER TABLE "sources" DROP COLUMN "last_found";
  ALTER TABLE "sources" DROP COLUMN "last_error";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "candidates_id";
  DROP TYPE "public"."enum_candidates_status";`)
}
