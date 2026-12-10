---
id: 006
title: A visitor understands the site in one screen and subscribes to the digest
status: approved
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
6. `[edge]` **Given** the template's "Ship your SaaS"/"Indie Starter" copy **when** I search the repo
   (`grep -ri "indie starter\|ship your saas"`) **then** nothing is left in `messages/`, `src/` or `README.md`.
7. `[edge]` **Given** a 360px screen in either locale **when** the page loads **then** nothing overflows and axe passes.

## Out of scope

- Sending the digest (later epic), double opt-in. The changelog page and nav link are removed from the header
  (kept in code; decide later whether to delete).

## Verification

| #   | Test (file › name)                                                                 | Layer |
| --- | ---------------------------------------------------------------------------------- | ----- |
| 1,5 | `tests/e2e/landing.e2e.spec.ts` › shows hero, term note and footer in both locales | e2e   |
| 2,3 | `tests/int/entries.int.spec.ts` › reading list grouped by rubric; empty            | int   |
| 4   | `tests/e2e/landing.e2e.spec.ts` › joins the digest list                            | e2e   |
| 6   | `tests/unit/copy.unit.spec.ts` › no template copy left                             | unit  |
| 7   | `tests/e2e/a11y.e2e.spec.ts`                                                       | e2e   |
