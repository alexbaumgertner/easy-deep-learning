import { expect, test } from '@playwright/test'

import { demoEntries } from '../../scripts/seed-demo'

const translated = demoEntries.find((e) => e.status === 'published' && e.ru)
const englishOnly = demoEntries.find((e) => e.status === 'published' && !e.ru)
const draft = demoEntries.find((e) => e.status === 'draft')
if (!translated?.ru || !englishOnly || !draft) {
  throw new Error('scripts/seed-demo.ts needs a translated, an English-only and a draft entry')
}
const path = (e: { rubric: string; slug: string }) => `/${e.rubric}/${e.slug}`

test('shows an entry with sources and levels', async ({ page }) => {
  await page.goto(path(translated))

  await expect(page.getByRole('heading', { level: 1, name: translated.en.title })).toBeVisible()
  await expect(page.getByText('Research', { exact: true })).toBeVisible()
  await expect(page.getByText('Evidence: B')).toBeVisible()
  await expect(page.getByText(/Moderate: individual controlled studies/)).toBeVisible()
  await expect(page.getByText(translated.en.tldr)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What this means for a beginner' })).toBeVisible()
  await expect(page.getByText('What this does NOT prove')).toBeVisible()

  const table = page.getByRole('table', { name: 'Sources and their evidence levels' })
  await expect(table.getByRole('row')).toHaveCount(3)
  await expect(table.getByRole('link', { name: /Marton & Säljö \(1976\)/ })).toHaveAttribute(
    'href',
    'https://doi.org/10.1111/j.2044-8279.1976.tb02980.x',
  )
  await expect(page.getByText(/Sources checked on Dec 8, 2026/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Practise this on GrowToMiddle' })).toHaveAttribute(
    'href',
    'https://growtomiddle.dev',
  )
  await expect(page).toHaveTitle(new RegExp(translated.en.title.replace(/[?]/g, '\\?')))
})

test('shows the Russian translation when there is one', async ({ page }) => {
  await page.goto(`/ru${path(translated)}`)
  await expect(page.getByRole('heading', { level: 1, name: translated.ru!.title })).toBeVisible()
  await expect(page.getByText('Доказательность: B')).toBeVisible()
  await expect(page.getByRole('note')).toHaveCount(0)
})

test('falls back to English under /ru with a note', async ({ page }) => {
  await page.goto(`/ru${path(englishOnly)}`)
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await expect(page.getByRole('note')).toHaveText(/ещё не переведена/)
  const heading = page.getByRole('heading', { level: 1, name: englishOnly.en.title })
  await expect(heading).toBeVisible()
  await expect(page.locator('header[lang="en"]')).toContainText(englishOnly.en.title)
  await expect(page.getByText('Мифы', { exact: true })).toBeVisible()
})

test('404 for drafts, unknown slugs and the wrong rubric', async ({ page }) => {
  for (const url of [
    path(draft),
    '/research/no-such-entry',
    `/myths/${translated.slug}`,
    '/nonsense/x',
  ]) {
    const response = await page.goto(url)
    expect(response?.status(), url).toBe(404)
  }
})

test('nothing overflows at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto(`/ru${path(translated)}`)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})
