---
id: 008
title: The editor keeps the list of monitored sources in the admin
status: done
---

# 008 — Sources registry

**As** the editor
**I want** the 52 sources from the registry (universities, platforms, sciences) as records in `/admin`
**so that** the future poller reads one list, and I can switch sources on and off without code.

Data model change (migration). Sequential after 004. No polling yet — that is the next epic.

## Acceptance criteria

1. `[happy]` **Given** `data/sources-registry.csv` (columns as in the registry: id, section, subsection, name,
   rank_qs2027, lang, method, url, status, newest_item_seen, needs_topic_filter, fallback, notes) **when** I run
   `pnpm sources:import` locally or on a Preview **then** each row becomes a `sources` record keyed by `id`.
2. `[edge]` **Given** the import ran before **when** I run it again **then** records are updated, not duplicated,
   and fields I changed in the admin that the CSV does not have (`active`) are kept.
3. `[edge]` **Given** a row with an unknown `method` (`rss | atom | api | scrape | manual`; the registry uses `atom` for a few feeds) or an invalid URL **when** the
   import runs **then** that row is reported and skipped; the rest import.
4. `[edge]` **Given** an anonymous client **when** it reads or writes `sources` **then** it is refused (admin only).
5. `[happy]` **Given** the admin list **when** I open Sources **then** I can filter by section, method and status
   and toggle `active`.

## Out of scope

- Fetching feeds, scraping, ERIC/OpenAlex/Crossref adapters, candidates table, AI triage, digest (next epic).
- Running the import against production (human step, like `create-admin`).

## Verification

| #   | Test (file › name)                                                                                                    | Layer |
| --- | --------------------------------------------------------------------------------------------------------------------- | ----- |
| 1,2 | `tests/int/sources-import.int.spec.ts` › imports and re-imports idempotently, keeping admin-only fields               | int   |
| 1   | `tests/unit/sources-csv.unit.spec.ts` › accepts every row of the committed registry (52)                              | unit  |
| 3   | `tests/unit/sources-csv.unit.spec.ts` › reports and skips rows with an unknown method or an invalid URL               | unit  |
| 4   | `tests/int/sources-import.int.spec.ts` › refuses anonymous reads and writes (broken on purpose: fails, then restored) | int   |
| 5   | `tests/e2e/admin.e2e.spec.ts` › lists sources with an active toggle; filters are Payload's built-in list filters      | e2e   |
