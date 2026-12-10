import { expect, test, type Page } from '@playwright/test'

import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser } from '../helpers/seedUser'

test.describe('Admin panel', () => {
  test.describe.configure({ mode: 'serial' })

  let page: Page

  test.beforeAll(async ({ browser }, testInfo) => {
    const email = await seedTestUser(`panel-${testInfo.project.name}`)
    page = await (await browser.newContext()).newPage()
    await login({ page, email })
  })

  test.afterAll(async ({}, testInfo) => {
    await cleanupTestUser(`panel-${testInfo.project.name}`)
  })

  test('lists waitlist signups', async () => {
    await page.goto('/admin/collections/waitlist-signups')
    await expect(page.locator('h1', { hasText: 'Waitlist' }).first()).toBeVisible()
  })

  test('lists sources with an active toggle in the editor', async () => {
    await page.goto('/admin/collections/sources')
    await expect(page.locator('h1', { hasText: 'Sources' }).first()).toBeVisible()
    await page.goto('/admin/collections/sources/create')
    await expect(page.locator('input[name="active"]')).toBeVisible()
  })

  test('lists the candidates inbox, sortable by AI relevance', async () => {
    await page.goto('/admin/collections/candidates?sort=-relevance')
    await expect(page.locator('h1', { hasText: 'Candidates' }).first()).toBeVisible()
    await expect(page.getByText(/something went wrong|invalid/i)).toHaveCount(0)
  })

  test('has no changelog collection and opens the entries editor', async () => {
    await page.goto('/admin/collections/changelog')
    await expect(page.getByText(/not found|nothing found/i).first()).toBeVisible()
    await page.goto('/admin/collections/entries/create')
    await expect(page.locator('input[name="title"]')).toBeVisible()
  })
})
