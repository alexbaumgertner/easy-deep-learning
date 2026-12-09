# Product

Agents read this before building user-facing features. Brief (source of truth for content rules):
https://claude.ai/artifact/DYD4wo1xtrbukdPMqiqEUD

## One-liner

Easy Deep Learning is an open review platform on how people learn: it translates research from cognitive science and
pedagogy into plain language for beginners, and labels every claim with its source and level of evidence.

**"Deep learning" here is the pedagogical term** — learning for understanding as opposed to surface memorising
(deep vs surface approaches to learning, Marton & Säljö, 1976). It has nothing to do with neural networks or machine
learning. Every page says so (footer + About), and copy never uses "deep learning" in the ML sense.

## Target customer

- **Adult beginners learning on their own** (career changers, people learning a language or to code from courses and
  videos). They drown in courses written by experts for experts and can't tell good advice from myths.
- **People who design courses for beginners** (teachers, course authors, bootcamp mentors) who want evidence, not
  opinions.
- Secondary: anyone who arrived searching for "deep learning" and wants the human kind.

## Core jobs to be done

1. "Tell me what research actually says about how to learn X, and how sure we are."
2. "Is this popular learning advice (learning styles, 10 000 hours…) a myth?"
3. "Is this tool / course designed the way people actually learn?"
4. "Keep me posted on new findings without reading journals" (weekly digest by email).

## Content model

One `entries` collection with a `rubric` field — not one collection per rubric:

| Rubric     | What                                              | Extra fields                                                                       |
| ---------- | ------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Research   | One study, meta-analysis or review, retold        | design, sample (N, age, country), effect size, limitations, what it does NOT prove |
| Myths      | Myth → what the data say → what to do instead     | myth statement, verdict (myth / partly / supported), where it came from            |
| Tools      | An app or technique through the lens of mechanism | mechanism, independent evidence, price, platforms                                  |
| Courses    | A course reviewed against beginner criteria       | audience, design checklist, price, language                                        |
| News       | New publications, reports, policy                 | event type, one line "why it matters", link to the primary source                  |
| Explainers | Evergreen glossary essays (later)                 | —                                                                                  |

Shared skeleton: title · TL;DR (1–2 sentences) · "What this means for a beginner" · evidence level · sources
(DOI/URL, each with a level) · tags (age, context, culture/country, topic) · date sources were checked · link to
practice on [GrowToMiddle](https://growtomiddle.dev) when there is one.

**Evidence scale** (after the EEF Toolkit padlocks), on every claim and every entry:

- **A — strong:** several meta-analyses or systematic reviews agree.
- **B — moderate:** individual RCTs or quasi-experiments in real classrooms.
- **C — preliminary:** lab studies, small samples, correlations, preprints. Correlational/cross-sectional stays C even
  with a large N.
- **D — opinion/practice:** expert experience, untested theory.

Plus a **transfer flag**: who was studied (university students in WEIRD countries, school children, adults). For adult
beginners across cultures this is the main limit. The editor always sets the final level; AI may only propose it.

## What we deliberately don't do

- No machine learning content, ever.
- No claims without a source and a level. No "studies show" without the study.
- The editor stays behind the scenes: no personal brand, no author bio pages.
- No comments, accounts for readers or paywall in the MVP.
- Practice (exercises, mentoring) lives on GrowToMiddle; we link there instead of building it.

## Languages

English is primary and the default locale; Russian is secondary. UI copy exists in both. Entry content may exist only
in English — the Russian page then falls back to English and says so.

## Voice & copy

Plain, calm, precise. Short sentences, no hype words, no exclamation marks. Address the reader as "you". Say how sure
we are in words a beginner understands ("one small study", "several reviews agree"). British/American spelling: follow
the source text; don't mix within one page.
