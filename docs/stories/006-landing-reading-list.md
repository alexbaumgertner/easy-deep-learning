---
id: 006
title: A visitor understands the site in one screen and subscribes to the digest
status: done
---

# 006 — Landing: what this is, reading list, digest signup

**As** a visitor (maybe one who searched for "deep learning")
**I want** to see at once what this site is, a short reading list to start with, and a way to get the digest
**so that** I stay if I came for learning science, and leave quickly if I came for neural networks.

Depends on 004 (reading list query) and 005 (links). Replaces the template's landing copy. Brief → "MVP page".

## Acceptance criteria

1. `[happy]` **Given** `/` (or `/ru`) **when** it loads **then** I see the hero "The science of how people learn —
   translated for beginners", and right under it the term note: deep vs surface learning, not neural networks,
   linking to the About page (007).
2. `[happy]` **Given** reading-list entries **when** the page loads **then** they are grouped by rubric, each with one
   line "why read", its level badge and a link to the entry; order follows the editor's order.
3. `[edge]` **Given** no reading-list entries **when** the page loads **then** the section is hidden (no empty heading).
4. `[happy]` **Given** the signup form **when** I submit a valid email **then** it behaves as story 001 with
   `source: "digest"` and copy about a weekly digest ("one email a week, unsubscribe anytime").
5. `[happy]` **Given** any public page **when** I look at the footer **then** I see the term note, the evidence scale
   A–D in one line, a link to GrowToMiddle for practice, and the language switch.
   _Built:_ the language switch stays in the header only. A second switcher in the footer would give the page two
   "Language" groups (ambiguous for screen readers and for the existing i18n tests).
6. `[edge]` **Given** the template's "Ship your SaaS"/"Indie Starter" copy **when** I search the repo
   (`grep -ri "indie starter\|ship your saas"`) **then** nothing is left in `messages/`, `src/` or `README.md`.
7. `[edge]` **Given** a 360px screen in either locale **when** the page loads **then** nothing overflows and axe passes.

## Out of scope

- Sending the digest (later epic), double opt-in. The changelog page and nav link are removed from the header
  (kept in code; decide later whether to delete).

## Verification

| #   | Test (file › name)                                                                                                    | Layer     |
| --- | --------------------------------------------------------------------------------------------------------------------- | --------- |
| 1,5 | `tests/e2e/landing.e2e.spec.ts` › explains the term, lists the reading list and the evidence scale; renders … Russian | e2e       |
| 2   | `tests/unit/reading-list.unit.spec.ts` › groupByRubric; `tests/int/entries.int.spec.ts` › reading list in order       | unit, int |
| 3   | `tests/int/entries.int.spec.ts` › returns an empty reading list…; the page renders the section only when non-empty    | int       |
| 4   | `tests/e2e/landing.e2e.spec.ts` › subscribes to the digest with a valid email (checks `source=digest`)                | e2e       |
| 6   | `tests/unit/copy.unit.spec.ts` › has no leftover template marketing copy (broken on purpose: fails, then restored)    | unit      |
| 7   | `tests/e2e/a11y.e2e.spec.ts`, `tests/e2e/i18n.e2e.spec.ts` › fits the longer Russian header on a 320px phone          | e2e       |
