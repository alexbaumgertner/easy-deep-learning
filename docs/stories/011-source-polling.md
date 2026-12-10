---
id: 011
title: New items from monitored sources land in an inbox for the editor
status: approved
---

# 011 — Source polling into candidates

**As** the editor
**I want** a daily job that reads every active source and stores new items as candidates
**so that** I review one inbox instead of 52 websites.

Data model change (`candidates`). Builds on 008. Adapters are pluggable: one module per `method`.

## Acceptance criteria

1. `[happy]` **Given** active sources with method `rss`/`atom` **when** the poll runs **then** each new item becomes a
   `candidates` record (title, url, published date, summary, source) with status `new`.
2. `[happy]` **Given** sources with method `api` and a known adapter (OpenAlex, Crossref by ISSN, ERIC) **when** the
   poll runs **then** their new works become candidates too, with DOI when known.
3. `[edge]` **Given** an item seen before (same normalized URL or DOI) **when** the poll runs again **then** no
   duplicate is created.
4. `[edge]` **Given** one source that times out, returns an error or invalid XML **when** the poll runs **then** the
   others still import; the source gets `lastPolledAt`, `lastError` and the run reports counts per source.
5. `[edge]` **Given** a source whose `needsTopicFilter` is `yes` **when** items arrive **then** only items matching
   the learning keyword list become candidates.
6. `[edge]` **Given** `/api/cron/poll` **when** called without the cron secret on Vercel **then** 401
   (`cronAuthorized`, fails closed). Methods without an adapter (`scrape`, `manual`) are skipped and reported.
7. `[edge]` Candidates are admin only; anonymous reads and writes are refused.

## Out of scope

- Scrapers for sources without feeds (adapter slot exists, implementation later). AI triage (012). Digest (013).
