import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sources_section" AS ENUM('universities', 'platforms', 'sciences');
  CREATE TYPE "public"."enum_sources_subsection" AS ENUM('school_of_education', 'cognitive', 'economics', 'policy_sociology', 'research_index', 'industry_watch');
  CREATE TYPE "public"."enum_sources_lang" AS ENUM('en', 'ru');
  CREATE TYPE "public"."enum_sources_method" AS ENUM('rss', 'atom', 'api', 'scrape', 'manual');
  CREATE TYPE "public"."enum_sources_status" AS ENUM('ok', 'partial', 'stale', 'no_feed', 'listed', 'unverified');
  CREATE TYPE "public"."enum_sources_needs_topic_filter" AS ENUM('yes', 'partial', 'no');
  CREATE TABLE "sources" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"section" "enum_sources_section" NOT NULL,
  	"subsection" "enum_sources_subsection",
  	"lang" "enum_sources_lang" NOT NULL,
  	"method" "enum_sources_method" NOT NULL,
  	"status" "enum_sources_status" NOT NULL,
  	"needs_topic_filter" "enum_sources_needs_topic_filter" NOT NULL,
  	"url" varchar NOT NULL,
  	"fallback_url" varchar,
  	"rank_qs" numeric,
  	"newest_item_seen" timestamp(3) with time zone,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "sources_id" integer;
  CREATE UNIQUE INDEX "sources_key_idx" ON "sources" USING btree ("key");
  CREATE INDEX "sources_active_idx" ON "sources" USING btree ("active");
  CREATE INDEX "sources_section_idx" ON "sources" USING btree ("section");
  CREATE INDEX "sources_method_idx" ON "sources" USING btree ("method");
  CREATE INDEX "sources_status_idx" ON "sources" USING btree ("status");
  CREATE INDEX "sources_updated_at_idx" ON "sources" USING btree ("updated_at");
  CREATE INDEX "sources_created_at_idx" ON "sources" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sources_fk" FOREIGN KEY ("sources_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_sources_id_idx" ON "payload_locked_documents_rels" USING btree ("sources_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sources" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "sources" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_sources_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_sources_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "sources_id";
  DROP TYPE "public"."enum_sources_section";
  DROP TYPE "public"."enum_sources_subsection";
  DROP TYPE "public"."enum_sources_lang";
  DROP TYPE "public"."enum_sources_method";
  DROP TYPE "public"."enum_sources_status";
  DROP TYPE "public"."enum_sources_needs_topic_filter";`)
}
