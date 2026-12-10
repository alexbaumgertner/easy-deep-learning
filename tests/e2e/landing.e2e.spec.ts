import { expect, test } from '@playwright/test'

import { demoEntries } from '../../scripts/seed-demo'

const featured = demoEntries.find(
  (entry) => entry.status === 'published' && entry.data?.readingList?.featured,
)
const featuredLevel = featured?.data?.evidenceLevel
if (!featured || !featuredLevel) {
  throw new Error('scripts/seed-demo.ts needs a published reading-list entry with a level')
}

test.describe('Landing page', () => {
  test('explains the term, lists the reading list and the evidence scale', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'The science of how people learn — translated for beginners',
    )
    const main = page.getByRole('main')
    await expect(main.getByText('deep vs surface learning', { exact: true })).toBeVisible()
    await expect(main.getByRole('link', { name: 'What that means' })).toHaveAttribute(
      'href',
      '/about',
    )

    const list = page.locator('#reading-list')
    await expect(list.getByRole('heading', { name: 'Start here: a reading list' })).toBeVisible()
    await expect(list.getByRole('heading', { name: 'Research' })).toBeVisible()
    const item = list.getByRole('link', { name: featured.en.title })
    await expect(item).toHaveAttribute('href', `/${featured.rubric}/${featured.slug}`)
    await expect(list.getByText(`Evidence: ${featuredLevel}`).first()).toBeVisible()

    const footer = page.getByRole('contentinfo')
    await expect(footer).toContainText('not neural networks')
    await expect(footer).toContainText('A strong · B moderate · C preliminary · D opinion')
    await expect(footer.getByRole('link', { name: 'GrowToMiddle' })).toHaveAttribute(
      'href',
      'https://growtomiddle.dev',
    )
  })

  test('the header leads to the reading list and About', async ({ page }) => {
    await page.goto('/about')
    const nav = page.getByRole('navigation', { name: 'Main' })
    await nav.getByRole('link', { name: 'Reading list' }).click()
    await expect(page).toHaveURL(/\/#reading-list$/)
    await expect(page.locator('#reading-list')).toBeInViewport()
  })

  test('renders the landing page in Russian', async ({ page }) => {
    await page.goto('/ru')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Наука о том, как люди учатся, — простым языком для новичков',
    )
    await expect(page.locator('#reading-list').getByRole('link').first()).toHaveAttribute(
      'href',
      /^\/ru\//,
    )
    await expect(page.getByRole('contentinfo')).toContainText('не нейросети')
  })

  test('rejects an invalid email without leaving the page', async ({ page }) => {
    await page.goto('/')

    await page.getByPlaceholder('you@example.com').fill('not-an-email')
    await page.getByRole('button', { name: 'Get the weekly digest' }).click()

    // Scoped to <main>: Next.js renders its own role="alert" route announcer.
    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'Enter a valid email address.',
    )
  })

  test('subscribes to the digest with a valid email', async ({ page }, testInfo) => {
    await page.goto('/')

    const email = `e2e-${testInfo.project.name}-${Date.now()}@example.com`
    await expect(page.locator('#digest input[name="source"]')).toHaveValue('digest')
    await page.getByPlaceholder('you@example.com').fill(email)
    await page.getByRole('button', { name: 'Get the weekly digest' }).click()

    await expect(page.getByRole('main').getByRole('status')).toContainText("You're subscribed")
  })
})

test('the template changelog is gone', async ({ page }) => {
  for (const path of ['/changelog', '/ru/changelog']) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(404)
  }
})
