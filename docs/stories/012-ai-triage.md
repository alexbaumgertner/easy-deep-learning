---
id: 012
title: Each candidate arrives with a first-pass triage the editor can trust or override
status: approved
---

# 012 — AI triage of candidates

**As** the editor
**I want** every new candidate scored for relevance, with a suggested rubric, a guessed evidence level and a
two-line summary
**so that** I read the top of the inbox first and skip the noise.

Optional integration: off when `ANTHROPIC_API_KEY` is unset (like Resend/Sentry). No new library: plain `fetch`.
The editor always sets the final level (docs/product.md); the AI's guess is labelled as a guess.

## Acceptance criteria

1. `[happy]` **Given** candidates with status `new` and the key set **when** triage runs (after the poll, capped per
   run) **then** each gets `relevance` 0–100, `suggestedRubric`, `suggestedLevel`, `aiSummary`, status `triaged`.
2. `[edge]` **Given** the model returns invalid JSON or values outside the allowed sets **when** triage parses it
   **then** the candidate stays `new` with `triageError`, and the run continues (Zod-validated output).
3. `[edge]` **Given** no `ANTHROPIC_API_KEY` **when** the poll runs **then** triage is skipped without errors.
4. `[happy]` **Given** the admin list **when** I open Candidates **then** I can sort by relevance and set status
   `accepted` / `rejected`.

## Out of scope

- Auto-publishing anything. Drafting full entries from candidates.
