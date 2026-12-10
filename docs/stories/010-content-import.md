---
id: 010
title: The editor writes entries as Markdown files and imports them
status: approved
---

# 010 — Content import from Markdown

**As** the editor
**I want** to keep long entries as Markdown files with front matter and run `pnpm content:import`
**so that** I can draft with any editor or agent and still review in `/admin` before publishing.

Decided 2026-12-10: content goes in through a script, not by hand only.

## Acceptance criteria

1. `[happy]` **Given** `content/<locale>/<rubric>/<slug>.md` with front matter (title, rubric, evidenceLevel, tldr,
   forBeginners, populations, sources[], tags, practiceUrl, readingList, rubric group fields) **when** I run
   `pnpm content:import [dir]` **then** each file becomes an entry (body converted to rich text), keyed by slug;
   `ru` files fill the `ru` locale of the same slug.
2. `[edge]` **Given** an entry that exists **when** I import again **then** it is updated, not duplicated; the import
   writes a **draft** unless the file says `publish: true`, so nothing goes live by accident.
3. `[edge]` **Given** a file with invalid front matter (unknown rubric, level outside A–D, no sources when
   `publish: true`, bad slug) **when** the import runs **then** the file is reported with the failing fields and
   skipped; the rest import.
4. `[edge]` Runs only against a local DB or a Vercel Preview (same gate as `pnpm seed`).

## Out of scope

- Syncing edits made in `/admin` back to files. Images inside Markdown.
