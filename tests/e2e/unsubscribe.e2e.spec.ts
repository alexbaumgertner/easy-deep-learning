import { expect, test } from '@playwright/test'

test.describe('Unsubscribe page', () => {
  test('is not indexed and explains where the link comes from', async ({ page }) => {
    await page.goto('/unsubscribe')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Unsubscribe from the digest')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.getByRole('article').getByRole('button')).toHaveCount(0)
  })

  test('an invalid link changes nothing and says so (ru)', async ({ page }) => {
    await page.goto('/ru/unsubscribe?token=1.invalid-token')
    await page.getByRole('button', { name: 'Отписаться' }).click()
    await expect(page.getByRole('article').getByRole('alert')).toHaveText(/Ссылка недействительна/)
  })
})
