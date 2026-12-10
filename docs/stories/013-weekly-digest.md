---
id: 013
title: Subscribers get one email a week with what is worth reading
status: done
---

# 013 — Weekly digest

**As** a subscriber
**I want** one email a week with new entries and the editor's accepted picks, each with its evidence level
**so that** I keep up without visiting the site.

Uses the waitlist signups (source `digest`) and the mail gate (`general` kind: never from previews or the sandbox).

## Acceptance criteria

1. `[happy]` **Given** entries published and candidates accepted in the last 7 days **when** the weekly cron runs
   **then** each subscriber gets one email in their locale (en/ru, from the signup) with links and levels.
2. `[edge]` **Given** nothing new this week **when** the cron runs **then** no email is sent.
3. `[happy]` **Given** the unsubscribe link (signed token, no login) **when** I open it **then** I am unsubscribed
   and never mailed again; an invalid or tampered token changes nothing.
4. `[edge]` **Given** the digest for a week was sent **when** the cron runs again the same week **then** nobody gets it
   twice (a `digests` record per week).
5. `[edge]` **Given** a preview deployment or no email provider **when** the cron runs **then** nothing is sent
   (mail gate) and the route says why.
6. `[edge]` Unauthorized cron calls get 401.

## Out of scope

- Double opt-in, per-topic preferences, open/click tracking.

## Verification

| #   | Test (file › name)                                                                                                                                    | Layer     |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1   | `tests/int/digest.int.spec.ts` › mails each subscriber once, in their locale… (unsubscribed filter removed on purpose: fails)                         | int       |
| 1   | `tests/int/waitlist-action.int.spec.ts` › stores the page language for the digest; `digest.unit` › digest email                                       | int, unit |
| 2   | `tests/int/digest.int.spec.ts` › sends nothing when there is nothing new                                                                              | int       |
| 3   | `tests/unit/digest.unit.spec.ts` › unsubscribe token (signature check removed on purpose: fails); `digest.int` › unsubscribes with a valid token only | unit, int |
| 3   | `tests/e2e/unsubscribe.e2e.spec.ts` › not indexed…; an invalid link changes nothing (ru); a11y + console on both states                               | e2e       |
| 4   | `tests/int/digest.int.spec.ts` › same week again: `already_sent` (unique `digests.week`)                                                              | int       |
| 5   | `tests/int/digest.int.spec.ts` › sends nothing and records nothing when the mail gate refuses                                                         | int       |
| 6   | `tests/unit/digest.unit.spec.ts` › /api/cron/digest refuses calls without the cron secret                                                             | unit      |

Notes:

- Cron: Mondays 07:00 UTC (`vercel.json`). The digest covers the 7 days before the run.
- Editor's picks are candidates set to `accepted` in the last 7 days; they carry no evidence level (not reviewed yet),
  and the email says so. Entries carry their level.
- Unsubscribe is a button on `/unsubscribe?token=…`, not a GET side effect, so mail scanners can't unsubscribe people.
  The page is noindex and not in the sitemap; `tests/helpers/public-pages.ts` → `utilityPages` keeps it in the
  a11y/console checks.
- Signups made before this change have locale `en` (column default).
