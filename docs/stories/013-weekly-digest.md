---
id: 013
title: Subscribers get one email a week with what is worth reading
status: approved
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
