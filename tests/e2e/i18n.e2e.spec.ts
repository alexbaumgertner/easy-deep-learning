import { expect, test, type Page } from '@playwright/test'

import { demoEntries } from '../../scripts/seed-demo'

const translated = demoEntries.find((entry) => entry.status === 'published' && entry.ru)
const untranslated = demoEntries.find((entry) => entry.status === 'published' && !entry.ru)
if (!translated?.ru || !untranslated) {
  throw new Error('scripts/seed-demo.ts needs a translated and an English-only published entry')
}
const ruText = translated.ru
const pathOf = (entry: { rubric: string; slug: string }) => `/${entry.rubric}/${entry.slug}`

const alternates = (page: Page) =>
  page
    .locator('link[rel="alternate"][hreflang]')
    .evaluateAll((links) =>
      links.map((link) => [
        link.getAttribute('hreflang'),
        new URL(link.getAttribute('href') ?? '').pathname,
      ]),
    )

test.describe('English (default locale)', () => {
  test('keeps unprefixed URLs, lang="en" and hreflang alternates', async ({ page }) => {
    await page.goto('/about')

    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(
      page.getByRole('heading', { level: 1, name: 'About Easy Deep Learning' }),
    ).toBeVisible()
    expect(await alternates(page)).toEqual([
      ['en', '/about'],
      ['ru', '/ru/about'],
      ['x-default', '/about'],
    ])
  })

  test('/en redirects to the single unprefixed URL', async ({ page }) => {
    await page.goto('/en/about')
    await expect(page).toHaveURL(/\/about$/)
    expect(new URL(page.url()).pathname).toBe('/about')
  })
})

test.describe('Russian', () => {
  test('renders the landing page in Russian with lang="ru"', async ({ page }) => {
    await page.goto('/ru')

    await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Наука о том, как люди учатся, — простым языком для новичков',
    )
    await expect(page.getByRole('link', { name: 'О проекте' }).first()).toHaveAttribute(
      'href',
      '/ru/about',
    )
    expect(await alternates(page)).toEqual([
      ['en', '/'],
      ['ru', '/ru'],
      ['x-default', '/'],
    ])
  })

  test('fits the longer Russian header on a 320px phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/ru')

    const header = page.getByRole('banner')
    const bounds = await header.evaluate((banner) => {
      const nav = banner.querySelector('nav ul')
      const items = [...banner.querySelectorAll('a')].map((a) => a.getBoundingClientRect())
      return {
        pageScrolls: document.documentElement.scrollWidth > window.innerWidth,
        navClipped: nav ? nav.scrollWidth > nav.clientWidth : true,
        offscreen: items.filter((r) => r.left < 0 || r.right > window.innerWidth).length,
      }
    })
    expect(bounds).toEqual({ pageScrolls: false, navClipped: false, offscreen: 0 })
  })

  test('validates the waitlist form in Russian', async ({ page }) => {
    await page.goto('/ru')

    await page.getByPlaceholder('you@example.com').fill('not-an-email')
    await page.getByRole('button', { name: 'Получать дайджест' }).click()

    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'Введите корректный адрес электронной почты.',
    )
  })

  test('confirms a waitlist signup in Russian', async ({ page }, testInfo) => {
    await page.goto('/ru')

    await page
      .getByPlaceholder('you@example.com')
      .fill(`i18n-${testInfo.project.name}-${Date.now()}@example.com`)
    await page.getByRole('button', { name: 'Получать дайджест' }).click()

    await expect(page.getByRole('main').getByRole('status')).toHaveText(
      'Вы подписаны. Одно письмо в неделю, когда есть что почитать.',
    )
  })

  test('shows translated entry content and falls back to English', async ({ page }) => {
    // Demo rows from the global setup (scripts/seed-demo.ts): one translated, one English-only.
    await page.goto(`/ru${pathOf(translated)}`)
    await expect(page.getByRole('heading', { level: 1, name: ruText.title })).toBeVisible()

    await page.goto(`/ru${pathOf(untranslated)}`)
    await expect(page.getByRole('heading', { level: 1, name: untranslated.en.title })).toBeVisible()

    // Visiting /ru stores the locale cookie, which would redirect English URLs back to /ru.
    await page.context().clearCookies()
    await page.goto(pathOf(translated))
    await expect(page.getByRole('heading', { level: 1, name: translated.en.title })).toBeVisible()
    await expect(page.getByText(ruText.tldr)).toHaveCount(0)
  })

  test('renders a Russian 404 for unknown pages', async ({ page }) => {
    const response = await page.goto('/ru/no-such-page')

    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Страница не найдена' })).toBeVisible()
    await expect(page.getByText(/Искали нейросети\? Это другое deep learning/)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Что это за сайт?' })).toHaveAttribute(
      'href',
      '/ru/about',
    )
  })

  test('renders the English 404 with the wrong-deep-learning note', async ({ page }) => {
    const response = await page.goto('/no-such-page')
    expect(response?.status()).toBe(404)
    await expect(
      page.getByText(
        'Looking for neural networks? Wrong deep learning — but stay, this one trains you.',
      ),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'What is this site?' })).toHaveAttribute(
      'href',
      '/about',
    )
  })
})

test.describe('language switcher', () => {
  test('switches to the same page in the other language and remembers the choice', async ({
    page,
  }) => {
    await page.goto('/about')
    const switcher = page.getByRole('group', { name: 'Language' })
    await expect(switcher.getByRole('link', { name: 'English' })).toHaveAttribute(
      'aria-current',
      'true',
    )

    await switcher.getByRole('link', { name: 'Русский' }).click()
    await expect(page).toHaveURL(/\/ru\/about$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'О проекте Easy Deep Learning' }),
    ).toBeVisible()

    await page.goto('/')
    await expect(page).toHaveURL(/\/ru$/)

    await page.getByRole('group', { name: 'Язык' }).getByRole('link', { name: 'English' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    expect(new URL(page.url()).pathname).toBe('/')
  })
})

test.describe('locale negotiation', () => {
  test('a Russian browser landing on / is sent to /ru', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'ru-RU' })
    const page = await context.newPage()
    await page.goto('/')
    expect(new URL(page.url()).pathname).toBe('/ru')
    await context.close()
  })

  test('an unsupported browser language falls back to English', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'de-DE' })
    const page = await context.newPage()
    await page.goto('/')
    expect(new URL(page.url()).pathname).toBe('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await context.close()
  })

  test('an unknown locale prefix is a 404, not a new language', async ({ page }) => {
    const response = await page.goto('/de/about')
    expect(response?.status()).toBe(404)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })
})

test('the Payload admin and API stay outside locale routing', async ({ page, request }) => {
  await page.goto('/admin/login')
  expect(new URL(page.url()).pathname).toBe('/admin/login')
  expect((await request.get('/api/entries?limit=1')).status()).toBe(200)
  expect((await request.get('/ru/admin', { maxRedirects: 0 })).status()).toBe(404)
})
