/**
 * Public pages that every cross-cutting e2e check visits (console errors in devtools.e2e.spec.ts,
 * axe and landmarks in a11y.e2e.spec.ts). Add each new public page here. Entry pages are the
 * published demo entries from scripts/seed-demo.ts (the sitemap lists exactly these).
 */
export const publicPages = [
  '/',
  '/about',
  '/research/demo-deep-vs-surface',
  '/myths/demo-learning-styles',
] as const

/**
 * Public but personal or utility pages: noindex and not in the sitemap, still checked for console
 * errors and accessibility.
 */
export const utilityPages = ['/unsubscribe', '/unsubscribe?token=1.invalid'] as const

export const checkedPages = [...publicPages, ...utilityPages] as const
