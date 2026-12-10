---
id: 012
title: Each candidate arrives with a first-pass triage the editor can trust or override
status: done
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

## Verification

| #   | Test (file › name)                                                                                                      | Layer     |
| --- | ----------------------------------------------------------------------------------------------------------------------- | --------- |
| 1   | `tests/int/triage.int.spec.ts` › stores the suggestion and marks the candidate triaged; › respects the limit            | int       |
| 1   | `tests/unit/triage.unit.spec.ts` › claude classifier sends a low-effort structured request with server-side fallbacks   | unit      |
| 2   | `tests/int/triage.int.spec.ts` › keeps invalid output as `new` with an error… (validation bypassed on purpose: fails)   | int       |
| 2   | `tests/unit/triage.unit.spec.ts` › triage result schema rejects …; throws on refusal / max_tokens                       | unit      |
| 2   | `tests/int/triage.int.spec.ts` › stops on a temporary API error…; `triage.unit` › asks to retry later on HTTP 429 / 529 | int, unit |
| 3   | `tests/unit/cron-poll.unit.spec.ts` › skips triage without ANTHROPIC_API_KEY; `env.unit` › keeps AI triage off…         | unit      |
| 4   | `tests/e2e/admin.e2e.spec.ts` › lists the candidates inbox, sortable by AI relevance                                    | e2e       |

Notes:

- Model: `TRIAGE_MODEL` (default `claude-opus-5-5`, effort `low`, structured outputs). Server-side refusal fallbacks
  (`fallbacks: "default"`) are on for models that support them. A cheaper model is one env var away
  (`TRIAGE_MODEL=claude-haiku-5-5`); `TRIAGE_LIMIT` (default 30) caps the cost per daily run.
- Temporary API errors (429, 5xx, network) stop the run without marking candidates; other failures set
  `triageError` and the candidate is not retried (clear the field in the admin to retry).
- The sandbox cannot reach the API: the first live run with the key set is the real check.
