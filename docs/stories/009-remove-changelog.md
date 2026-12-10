---
id: 009
title: The site has no leftover template changelog
status: approved
---

# 009 — Remove the template changelog

**As** the editor
**I want** the template's changelog page and collection gone
**so that** the admin and the sitemap only hold what this site publishes.

Decided 2026-12-10 (open question in PR #1). Data model change (migration drops `changelog`).

## Acceptance criteria

1. `[happy]` **Given** `/changelog` or `/ru/changelog` **when** I open it **then** I get the 404 page.
2. `[happy]` **Given** the sitemap **when** I read it **then** it has no `/changelog` URL.
3. `[edge]` **Given** the admin **when** I open it **then** there is no Changelog collection; the migration drops the
   table and its locales, and applies to an empty DB in CI.
4. `[edge]` **Given** tests that used the changelog for i18n/SEO checks **when** they run **then** they use entries
   and `/about` instead; nothing is skipped.

## Out of scope

- A public "what's new on the site" page (entries with `publishedAt` already cover it).
