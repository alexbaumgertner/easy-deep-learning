import { expect, test } from '@playwright/test'

test('explains term and scale in English', async ({ page }) => {
  await page.goto('/about')
  await expect(
    page.getByRole('heading', { level: 1, name: 'About Easy Deep Learning' }),
  ).toBeVisible()
  await expect(page.getByText(/nothing to do with neural networks/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Marton & Säljö (1976)' })).toHaveAttribute(
    'href',
    'https://doi.org/10.1111/j.2044-8279.1976.tb02980.x',
  )
  for (const level of ['A', 'B', 'C', 'D']) {
    await expect(page.getByText(`Evidence: ${level}`, { exact: true })).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: 'Who was studied' })).toBeVisible()
  await expect(page.getByText(/An editor sets the final level/)).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'GrowToMiddle' })).toHaveAttribute(
    'href',
    'https://growtomiddle.dev',
  )
})

test('explains term and scale in Russian', async ({ page }) => {
  await page.goto('/ru/about')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await expect(
    page.getByRole('heading', { level: 1, name: 'О проекте Easy Deep Learning' }),
  ).toBeVisible()
  await expect(page.getByText(/К нейросетям и машинному обучению/)).toBeVisible()
  await expect(page.getByText('Доказательность: D', { exact: true })).toBeVisible()
})

test('is reachable from the header', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'About' }).click()
  await expect(page).toHaveURL(/\/about$/)
})
