import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_entries_populations" AS ENUM('university_students', 'school_students', 'adults', 'adult_self_learners', 'weird_samples', 'non_weird_samples');
  CREATE TYPE "public"."enum_entries_course_design_checklist" AS ENUM('retrieval', 'spacing', 'worked_examples', 'feedback', 'cognitive_load', 'assessment_alignment');
  CREATE TYPE "public"."enum_entries_sources_level" AS ENUM('A', 'B', 'C', 'D');
  CREATE TYPE "public"."enum_entries_rubric" AS ENUM('research', 'myths', 'tools', 'courses', 'news', 'explainers');
  CREATE TYPE "public"."enum_entries_evidence_level" AS ENUM('A', 'B', 'C', 'D');
  CREATE TYPE "public"."enum_entries_research_design" AS ENUM('meta_analysis', 'systematic_review', 'rct', 'quasi_experiment', 'correlational', 'cross_sectional', 'qualitative', 'lab_experiment', 'theory');
  CREATE TYPE "public"."enum_entries_myth_verdict" AS ENUM('myth', 'partly', 'supported');
  CREATE TYPE "public"."enum_entries_news_event_type" AS ENUM('publication', 'report', 'policy', 'platform', 'university');
  CREATE TYPE "public"."enum_entries_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__entries_v_version_populations" AS ENUM('university_students', 'school_students', 'adults', 'adult_self_learners', 'weird_samples', 'non_weird_samples');
  CREATE TYPE "public"."enum__entries_v_version_course_design_checklist" AS ENUM('retrieval', 'spacing', 'worked_examples', 'feedback', 'cognitive_load', 'assessment_alignment');
  CREATE TYPE "public"."enum__entries_v_version_sources_level" AS ENUM('A', 'B', 'C', 'D');
  CREATE TYPE "public"."enum__entries_v_version_rubric" AS ENUM('research', 'myths', 'tools', 'courses', 'news', 'explainers');
  CREATE TYPE "public"."enum__entries_v_version_evidence_level" AS ENUM('A', 'B', 'C', 'D');
  CREATE TYPE "public"."enum__entries_v_version_research_design" AS ENUM('meta_analysis', 'systematic_review', 'rct', 'quasi_experiment', 'correlational', 'cross_sectional', 'qualitative', 'lab_experiment', 'theory');
  CREATE TYPE "public"."enum__entries_v_version_myth_verdict" AS ENUM('myth', 'partly', 'supported');
  CREATE TYPE "public"."enum__entries_v_version_news_event_type" AS ENUM('publication', 'report', 'policy', 'platform', 'university');
  CREATE TYPE "public"."enum__entries_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__entries_v_published_locale" AS ENUM('en', 'ru');
  CREATE TABLE "entries_populations" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_entries_populations",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "entries_course_design_checklist" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_entries_course_design_checklist",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "entries_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"citation" varchar,
  	"url" varchar,
  	"type" varchar,
  	"sample" varchar,
  	"level" "enum_entries_sources_level"
  );
  
  CREATE TABLE "entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"rubric" "enum_entries_rubric",
  	"evidence_level" "enum_entries_evidence_level",
  	"published_at" timestamp(3) with time zone,
  	"reviewed_at" timestamp(3) with time zone,
  	"reading_list_featured" boolean,
  	"reading_list_order" numeric,
  	"research_design" "enum_entries_research_design",
  	"research_effect_size" varchar,
  	"myth_verdict" "enum_entries_myth_verdict",
  	"course_language" varchar,
  	"news_event_type" "enum_entries_news_event_type",
  	"practice_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_entries_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "entries_locales" (
  	"title" varchar,
  	"reading_list_note" varchar,
  	"tldr" varchar,
  	"for_beginners" varchar,
  	"body" jsonb,
  	"research_sample" varchar,
  	"research_limitations" varchar,
  	"research_not_proven" varchar,
  	"myth_statement" varchar,
  	"myth_origin" varchar,
  	"tool_mechanism" varchar,
  	"tool_independent_evidence" varchar,
  	"tool_price" varchar,
  	"course_audience" varchar,
  	"course_price" varchar,
  	"news_why_it_matters" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "entries_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_entries_v_version_populations" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__entries_v_version_populations",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_entries_v_version_course_design_checklist" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__entries_v_version_course_design_checklist",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_entries_v_version_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"citation" varchar,
  	"url" varchar,
  	"type" varchar,
  	"sample" varchar,
  	"level" "enum__entries_v_version_sources_level",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_entries_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar,
  	"version_rubric" "enum__entries_v_version_rubric",
  	"version_evidence_level" "enum__entries_v_version_evidence_level",
  	"version_published_at" timestamp(3) with time zone,
  	"version_reviewed_at" timestamp(3) with time zone,
  	"version_reading_list_featured" boolean,
  	"version_reading_list_order" numeric,
  	"version_research_design" "enum__entries_v_version_research_design",
  	"version_research_effect_size" varchar,
  	"version_myth_verdict" "enum__entries_v_version_myth_verdict",
  	"version_course_language" varchar,
  	"version_news_event_type" "enum__entries_v_version_news_event_type",
  	"version_practice_url" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__entries_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__entries_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_entries_v_locales" (
  	"version_title" varchar,
  	"version_reading_list_note" varchar,
  	"version_tldr" varchar,
  	"version_for_beginners" varchar,
  	"version_body" jsonb,
  	"version_research_sample" varchar,
  	"version_research_limitations" varchar,
  	"version_research_not_proven" varchar,
  	"version_myth_statement" varchar,
  	"version_myth_origin" varchar,
  	"version_tool_mechanism" varchar,
  	"version_tool_independent_evidence" varchar,
  	"version_tool_price" varchar,
  	"version_course_audience" varchar,
  	"version_course_price" varchar,
  	"version_news_why_it_matters" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_entries_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "entries_id" integer;
  ALTER TABLE "entries_populations" ADD CONSTRAINT "entries_populations_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "entries_course_design_checklist" ADD CONSTRAINT "entries_course_design_checklist_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "entries_sources" ADD CONSTRAINT "entries_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "entries_locales" ADD CONSTRAINT "entries_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "entries_texts" ADD CONSTRAINT "entries_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_entries_v_version_populations" ADD CONSTRAINT "_entries_v_version_populations_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_entries_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_entries_v_version_course_design_checklist" ADD CONSTRAINT "_entries_v_version_course_design_checklist_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_entries_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_entries_v_version_sources" ADD CONSTRAINT "_entries_v_version_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_entries_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_entries_v" ADD CONSTRAINT "_entries_v_parent_id_entries_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."entries"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_entries_v_locales" ADD CONSTRAINT "_entries_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_entries_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_entries_v_texts" ADD CONSTRAINT "_entries_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_entries_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "entries_populations_order_idx" ON "entries_populations" USING btree ("order");
  CREATE INDEX "entries_populations_parent_idx" ON "entries_populations" USING btree ("parent_id");
  CREATE INDEX "entries_course_design_checklist_order_idx" ON "entries_course_design_checklist" USING btree ("order");
  CREATE INDEX "entries_course_design_checklist_parent_idx" ON "entries_course_design_checklist" USING btree ("parent_id");
  CREATE INDEX "entries_sources_order_idx" ON "entries_sources" USING btree ("_order");
  CREATE INDEX "entries_sources_parent_id_idx" ON "entries_sources" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "entries_slug_idx" ON "entries" USING btree ("slug");
  CREATE INDEX "entries_rubric_idx" ON "entries" USING btree ("rubric");
  CREATE INDEX "entries_published_at_idx" ON "entries" USING btree ("published_at");
  CREATE INDEX "entries_reading_list_reading_list_featured_idx" ON "entries" USING btree ("reading_list_featured");
  CREATE INDEX "entries_updated_at_idx" ON "entries" USING btree ("updated_at");
  CREATE INDEX "entries_created_at_idx" ON "entries" USING btree ("created_at");
  CREATE INDEX "entries__status_idx" ON "entries" USING btree ("_status");
  CREATE UNIQUE INDEX "entries_locales_locale_parent_id_unique" ON "entries_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "entries_locales_parent_id_idx" ON "entries_locales" USING btree ("_parent_id");
  CREATE INDEX "entries_texts_order_parent" ON "entries_texts" USING btree ("order","parent_id");
  CREATE INDEX "_entries_v_version_populations_order_idx" ON "_entries_v_version_populations" USING btree ("order");
  CREATE INDEX "_entries_v_version_populations_parent_idx" ON "_entries_v_version_populations" USING btree ("parent_id");
  CREATE INDEX "_entries_v_version_course_design_checklist_order_idx" ON "_entries_v_version_course_design_checklist" USING btree ("order");
  CREATE INDEX "_entries_v_version_course_design_checklist_parent_idx" ON "_entries_v_version_course_design_checklist" USING btree ("parent_id");
  CREATE INDEX "_entries_v_version_sources_order_idx" ON "_entries_v_version_sources" USING btree ("_order");
  CREATE INDEX "_entries_v_version_sources_parent_id_idx" ON "_entries_v_version_sources" USING btree ("_parent_id");
  CREATE INDEX "_entries_v_parent_idx" ON "_entries_v" USING btree ("parent_id");
  CREATE INDEX "_entries_v_version_version_slug_idx" ON "_entries_v" USING btree ("version_slug");
  CREATE INDEX "_entries_v_version_version_rubric_idx" ON "_entries_v" USING btree ("version_rubric");
  CREATE INDEX "_entries_v_version_version_published_at_idx" ON "_entries_v" USING btree ("version_published_at");
  CREATE INDEX "_entries_v_version_reading_list_version_reading_list_fea_idx" ON "_entries_v" USING btree ("version_reading_list_featured");
  CREATE INDEX "_entries_v_version_version_updated_at_idx" ON "_entries_v" USING btree ("version_updated_at");
  CREATE INDEX "_entries_v_version_version_created_at_idx" ON "_entries_v" USING btree ("version_created_at");
  CREATE INDEX "_entries_v_version_version__status_idx" ON "_entries_v" USING btree ("version__status");
  CREATE INDEX "_entries_v_created_at_idx" ON "_entries_v" USING btree ("created_at");
  CREATE INDEX "_entries_v_updated_at_idx" ON "_entries_v" USING btree ("updated_at");
  CREATE INDEX "_entries_v_snapshot_idx" ON "_entries_v" USING btree ("snapshot");
  CREATE INDEX "_entries_v_published_locale_idx" ON "_entries_v" USING btree ("published_locale");
  CREATE INDEX "_entries_v_latest_idx" ON "_entries_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_entries_v_locales_locale_parent_id_unique" ON "_entries_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_entries_v_locales_parent_id_idx" ON "_entries_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_entries_v_texts_order_parent" ON "_entries_v_texts" USING btree ("order","parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_entries_fk" FOREIGN KEY ("entries_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "changelog_locales_parent_id_idx" ON "changelog_locales" USING btree ("_parent_id");
  CREATE INDEX "payload_locked_documents_rels_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("entries_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "entries_populations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "entries_course_design_checklist" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "entries_sources" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "entries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "entries_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "entries_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_entries_v_version_populations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_entries_v_version_course_design_checklist" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_entries_v_version_sources" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_entries_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_entries_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_entries_v_texts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "entries_populations" CASCADE;
  DROP TABLE "entries_course_design_checklist" CASCADE;
  DROP TABLE "entries_sources" CASCADE;
  DROP TABLE "entries" CASCADE;
  DROP TABLE "entries_locales" CASCADE;
  DROP TABLE "entries_texts" CASCADE;
  DROP TABLE "_entries_v_version_populations" CASCADE;
  DROP TABLE "_entries_v_version_course_design_checklist" CASCADE;
  DROP TABLE "_entries_v_version_sources" CASCADE;
  DROP TABLE "_entries_v" CASCADE;
  DROP TABLE "_entries_v_locales" CASCADE;
  DROP TABLE "_entries_v_texts" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_entries_fk";
  
  DROP INDEX IF EXISTS "changelog_locales_parent_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_entries_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "entries_id";
  DROP TYPE "public"."enum_entries_populations";
  DROP TYPE "public"."enum_entries_course_design_checklist";
  DROP TYPE "public"."enum_entries_sources_level";
  DROP TYPE "public"."enum_entries_rubric";
  DROP TYPE "public"."enum_entries_evidence_level";
  DROP TYPE "public"."enum_entries_research_design";
  DROP TYPE "public"."enum_entries_myth_verdict";
  DROP TYPE "public"."enum_entries_news_event_type";
  DROP TYPE "public"."enum_entries_status";
  DROP TYPE "public"."enum__entries_v_version_populations";
  DROP TYPE "public"."enum__entries_v_version_course_design_checklist";
  DROP TYPE "public"."enum__entries_v_version_sources_level";
  DROP TYPE "public"."enum__entries_v_version_rubric";
  DROP TYPE "public"."enum__entries_v_version_evidence_level";
  DROP TYPE "public"."enum__entries_v_version_research_design";
  DROP TYPE "public"."enum__entries_v_version_myth_verdict";
  DROP TYPE "public"."enum__entries_v_version_news_event_type";
  DROP TYPE "public"."enum__entries_v_version_status";
  DROP TYPE "public"."enum__entries_v_published_locale";`)
}
