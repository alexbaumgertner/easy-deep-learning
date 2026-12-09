---
id: 005
title: A reader opens an entry and sees how sure we are
status: done
---

# 005 — Entry page

**As** an adult beginner
**I want** to read one review with its TL;DR, what it means for me, and its sources with levels
**so that** I know what research says and how much to trust it.

Depends on 004. UI only (no schema change).

## Acceptance criteria

1. `[happy]` **Given** a published entry **when** I open `/{rubric}/{slug}` (`/ru/{rubric}/{slug}` in Russian)
   **then** I see title, rubric, overall evidence badge with its meaning in words, TL;DR, "What this means for a
   beginner", body, the rubric's extra fields, the sources table (citation link, type, sample, level) and
   "Sources checked on <date>".
2. `[happy]` **Given** the entry has a practice link **when** I open it **then** I see a link to it on GrowToMiddle.
3. `[edge]` **Given** the entry has no Russian text **when** I open it under `/ru` **then** I see the English text and a
   note in Russian that this entry is not translated yet; `<html lang>` of the content block is `en`.
4. `[edge]` **Given** a draft, an unknown slug, or a slug under the wrong rubric **when** I open it **then** I get 404.
5. `[happy]` **Given** published entries **when** a crawler reads `sitemap.xml` **then** every entry is listed with
   hreflang alternates; the page has its own title, description (TL;DR) and canonical URL.
6. `[edge]` **Given** a 360px screen **when** I open an entry with a long sources table **then** nothing overflows
   the page (the table scrolls inside its box).

## Out of scope

- Rubric list pages (`/research`), search, tags pages, per-entry share images, comments.

## Verification

| #   | Test (file › name)                                                                                                  | Layer     |
| --- | ------------------------------------------------------------------------------------------------------------------- | --------- |
| 1,2 | `tests/e2e/entry.e2e.spec.ts` › shows an entry with sources and levels                                              | e2e       |
| 1   | `tests/e2e/entry.e2e.spec.ts` › shows the Russian translation when there is one                                     | e2e       |
| 3   | `tests/e2e/entry.e2e.spec.ts` › falls back to English under /ru with a note                                         | e2e       |
| 4   | `tests/e2e/entry.e2e.spec.ts` › 404 for drafts, unknown slugs and the wrong rubric                                  | e2e       |
| 5   | `tests/unit/seo.unit.spec.ts` › lists entries with alternates; `tests/e2e/seo.e2e.spec.ts` (sitemap = public pages) | unit, e2e |
| 6   | `tests/e2e/entry.e2e.spec.ts` › nothing overflows at 360px; `a11y.e2e.spec.ts` (demo entries in public pages)       | e2e       |

Demo entries (translated research, English-only myth, draft) live in `scripts/seed-demo.ts` and are seeded by
`pnpm seed` and the e2e global setup. The route is `[locale]/(entry)/[rubric]/[slug]`: outside `(site)` because its
`loading.tsx` would turn `notFound()` into HTTP 200.
