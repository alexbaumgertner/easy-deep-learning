# Content

Entries as Markdown, imported with `pnpm content:import` (story 010). One file per entry and locale:

```
content/<locale>/<rubric>/<slug>.md      # locale: en | ru; rubric: research | myths | tools | courses | news | explainers
```

- English files create the entry; `ru` files with the same slug add the Russian translation (title, tldr,
  forBeginners, body, localized group text, reading-list note).
- Every import saves a **draft** unless the front matter says `publish: true`. Review drafts in `/admin`.
- Publishing needs `evidenceLevel` (A–D) and at least one source. A translation never publishes an entry whose
  English version is not live yet.
- The body is Markdown (headings, lists, links, quotes, bold/italic). Mark claim-level evidence inline: `**[A]**`.
- Invalid files are reported and skipped; the rest import. Re-running updates entries by slug.
- Runs against a local database or a Vercel Preview only. Production import is a deliberate human step.

Front matter fields: `title`, `tldr` (≤ 400 chars), `forBeginners`, `evidenceLevel`, `populations`, `publishedAt`,
`reviewedAt` (YYYY-MM-DD), `tags`, `practiceUrl`, `readingList` (`featured`, `order`, `note`), `sources`
(`citation`, `url`, `type`, `sample`, `level`), and the rubric's own group (`research`, `myth`, `tool`, `course`,
`news`) with the fields shown in the admin. See `en/research/deep-vs-surface.md`.
