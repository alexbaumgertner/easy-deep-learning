---
id: 004
title: The editor writes an entry with sources and an evidence level
status: done
---

# 004 — Entries collection

**As** the editor
**I want** one place in `/admin` to write research reviews, myth checks, tool and course reviews and news
**so that** every published piece has a TL;DR, sources and an evidence level, and drafts stay private.

Data model change (migration). Blocks 005–007. Model: `docs/product.md` → Content model.

## Acceptance criteria

1. `[happy]` **Given** a logged-in editor **when** they create an entry with title, slug, rubric
   (`research | myths | tools | courses | news | explainers`), TL;DR, body, evidence level (`A–D`) and at least one
   source (citation, URL/DOI, level) **then** it saves as a draft and can be published.
2. `[happy]` **Given** the rubric is `research` (or `myths`, `tools`, `courses`, `news`) **when** the editor opens the
   entry **then** only that rubric's extra fields are shown (`docs/product.md` table); other rubrics' fields are hidden.
3. `[happy]` **Given** an entry **when** the editor switches the admin locale to Russian **then** title, TL;DR,
   "for beginners", body and the rubric's text fields are editable per locale; slug, rubric, level and sources are shared.
4. `[edge]` **Given** an anonymous REST/GraphQL client **when** it reads `entries` **then** it gets published entries
   only — never drafts or draft versions.
5. `[edge]` **Given** an anonymous client **when** it creates, updates or deletes an entry **then** it is refused.
6. `[edge]` **Given** a slug with capitals, spaces or one already used **when** the editor saves **then** saving fails
   with a clear field error.
7. `[edge]` **Given** a published entry without sources or without an evidence level **when** the editor publishes
   **then** publishing fails ("every claim has a source and a level"); drafts may be incomplete.
8. `[happy]` **Given** the editor ticks "Show in reading list" with an order number **when** the entry is published
   **then** `features/entries/queries.ts#getReadingList(locale)` returns it in that order.
9. `[happy]` **Given** a published entry changes **when** it saves **then** `/{locale}`, `/{locale}/{rubric}/{slug}`
   are revalidated for every locale, unless `req.context.disableRevalidate`.

## Out of scope

- Public pages (005, 006). Inline per-claim level badges inside the rich text (later: a Lexical inline block;
  for now the body writes `[A]` in bold). Tags as a separate collection (plain multi-text for now). Media in entries.

## Verification

| #   | Test (file › name)                                                                                                      | Layer |
| --- | ----------------------------------------------------------------------------------------------------------------------- | ----- |
| 1,3 | `tests/int/entries.int.spec.ts` › saves a localized draft and publishes it                                              | int   |
| 2   | `tests/unit/entries-collection.unit.spec.ts` › shows the <rubric> fields only for that rubric                           | unit  |
| 4   | `tests/int/entries.int.spec.ts` › shows anonymous readers published entries only, never drafts or versions              | int   |
| 5   | `tests/int/entries.int.spec.ts` › refuses anonymous create, update and delete                                           | int   |
| 6   | `tests/int/entries.int.spec.ts` › rejects invalid and duplicate slugs                                                   | int   |
| 7   | `tests/int/entries.int.spec.ts` › refuses to publish without sources or level, but keeps an incomplete draft            | int   |
| 8   | `tests/int/entries.int.spec.ts` › returns the reading list in the editor's order, published only; falls back to English | int   |
| 9   | `tests/unit/entries-collection.unit.spec.ts` › revalidation (4 tests)                                                   | unit  |
