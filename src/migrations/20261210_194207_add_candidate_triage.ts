import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_candidates_suggested_rubric" AS ENUM('research', 'myths', 'tools', 'courses', 'news', 'explainers');
  CREATE TYPE "public"."enum_candidates_suggested_level" AS ENUM('A', 'B', 'C', 'D');
  ALTER TABLE "candidates" ADD COLUMN "relevance" numeric;
  ALTER TABLE "candidates" ADD COLUMN "suggested_rubric" "enum_candidates_suggested_rubric";
  ALTER TABLE "candidates" ADD COLUMN "suggested_level" "enum_candidates_suggested_level";
  ALTER TABLE "candidates" ADD COLUMN "ai_summary" varchar;
  ALTER TABLE "candidates" ADD COLUMN "triaged_at" timestamp(3) with time zone;
  ALTER TABLE "candidates" ADD COLUMN "triage_error" varchar;
  CREATE INDEX "candidates_relevance_idx" ON "candidates" USING btree ("relevance");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "candidates_relevance_idx";
  ALTER TABLE "candidates" DROP COLUMN "relevance";
  ALTER TABLE "candidates" DROP COLUMN "suggested_rubric";
  ALTER TABLE "candidates" DROP COLUMN "suggested_level";
  ALTER TABLE "candidates" DROP COLUMN "ai_summary";
  ALTER TABLE "candidates" DROP COLUMN "triaged_at";
  ALTER TABLE "candidates" DROP COLUMN "triage_error";
  DROP TYPE "public"."enum_candidates_suggested_rubric";
  DROP TYPE "public"."enum_candidates_suggested_level";`)
}
