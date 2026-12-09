/**
 * Public pages that every cross-cutting e2e check visits (console errors in devtools.e2e.spec.ts,
 * axe and landmarks in a11y.e2e.spec.ts). Add each new public page here. Entry pages are the
 * published demo entries from scripts/seed-demo.ts (the sitemap lists exactly these).
 */
export const publicPages = [
  '/',
  '/changelog',
  '/about',
  '/research/demo-deep-vs-surface',
  '/myths/demo-learning-styles',
] as const
