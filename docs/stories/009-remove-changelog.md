---
id: 009
title: The site has no leftover template changelog
status: done
---

# 009 — Remove the template changelog

**As** the editor
**I want** the template's changelog page and collection gone
**so that** the admin and the sitemap only hold what this site publishes.

Decided 2026-12-10 (open question in PR #1). Data model change (migration drops `changelog`).

## Acceptance criteria

1. `[happy]` **Given** `/changelog` or `/ru/changelog` **when** I open it **then** I get the 404 page.
2. `[happy]` **Given** the sitemap **when** I read it **then** it has no `/changelog` URL.
3. `[edge]` **Given** the admin **when** I open it **then** there is no Changelog collection; the migration drops the
   table and its locales, and applies to an empty DB in CI.
4. `[edge]` **Given** tests that used the changelog for i18n/SEO checks **when** they run **then** they use entries
   and `/about` instead; nothing is skipped.

## Out of scope

- A public "what's new on the site" page (entries with `publishedAt` already cover it).

## Verification

| #   | Test (file › name)                                                                                          | Layer    |
| --- | ----------------------------------------------------------------------------------------------------------- | -------- |
| 1   | `tests/e2e/landing.e2e.spec.ts` › the template changelog is gone                                            | e2e      |
| 2   | `tests/e2e/seo.e2e.spec.ts` › dates the home page from the newest entry and lists no changelog              | e2e      |
| 3   | `tests/e2e/admin.e2e.spec.ts` › has no changelog collection…; CI `migrations` job; `migrations.unit`        | e2e, CI  |
| 4   | i18n/security/monitoring/analytics/backup specs moved to `/about`, entry pages and `entries` (none skipped) | e2e, int |

The generated migration dropped the tables before the `payload_locked_documents_rels` constraint that
`DROP TABLE … CASCADE` had already removed; the statements are reordered by hand (with `IF EXISTS`).
