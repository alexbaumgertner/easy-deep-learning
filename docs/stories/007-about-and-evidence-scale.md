---
id: 007
title: A reader learns what "deep learning" means here and how we grade evidence
status: done
---

# 007 — About page and 404

**As** a reader who doubts a claim, or who came for neural networks
**I want** one page that explains the term, the A–D scale, the transfer flag and our rules
**so that** I can judge every entry myself.

UI only. Can run in parallel with 005/006 after 004.

## Acceptance criteria

1. `[happy]` **Given** `/about` (`/ru/about`) **when** it loads **then** it explains: the term (Marton & Säljö, 1976,
   with DOI link), the A–D scale with typical sources, the transfer flag, "every claim has a source", the editor
   setting the final level, and where practice lives (GrowToMiddle).
2. `[happy]` **Given** an unknown URL **when** I open it **then** the 404 page says, in the current locale:
   "Looking for neural networks? Wrong deep learning — but stay, this one trains you." with links home and to About.
3. `[edge]` **Given** About is a new public page **when** tests run **then** it is in `sitemap.ts` and
   `tests/helpers/public-pages.ts` (axe, console, sitemap checks).

## Out of scope

- Editable About content in Payload (copy lives in `messages/*` for now).

## Verification

| #   | Test (file › name)                                                                                               | Layer |
| --- | ---------------------------------------------------------------------------------------------------------------- | ----- |
| 1   | `tests/e2e/about.e2e.spec.ts` › explains term and scale in English / in Russian; is reachable from the header    | e2e   |
| 2   | `tests/e2e/i18n.e2e.spec.ts` › renders a Russian 404…; renders the English 404 with the wrong-deep-learning note | e2e   |
| 3   | `/about` in `src/app/sitemap.ts` and `tests/helpers/public-pages.ts` (seo, a11y, devtools specs)                 | e2e   |
