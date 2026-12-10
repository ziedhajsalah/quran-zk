import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { expect, test } from '@playwright/test'
import { gotoApp, loginAs, trackHydrationErrors } from './helpers/navigation'

const password =
  parseEnv(readFileSync('.env.local', 'utf8')).DEV_SEED_PASSWORD ?? ''
if (!password)
  throw new Error('Set DEV_SEED_PASSWORD for the seeded local accounts.')

type ProbeWindow = Window & { unhydratedAtReady?: Array<string> }

// Runs before the page's scripts. When body[data-app-ready] turns "true",
// records every element React has not hydrated yet: hydrated elements carry
// React's __reactFiber$… key. Mantine's shared portal container and Start's
// dev client script are created outside React.
function recordUnhydratedAtReady() {
  const external =
    '[data-mantine-shared-portal-node], script[src*="tanstack-start-dev-client-entry"]'
  new MutationObserver((_, observer) => {
    if (document.body.getAttribute('data-app-ready') !== 'true') return
    observer.disconnect()
    ;(window as ProbeWindow).unhydratedAtReady = [
      ...document.body.querySelectorAll('*'),
    ]
      .filter(
        (element) =>
          !element.matches(external) &&
          !Object.keys(element).some((key) => key.startsWith('__reactFiber')),
      )
      .map((element) => element.outerHTML.slice(0, 120))
  }).observe(document, {
    attributes: true,
    subtree: true,
    attributeFilter: ['data-app-ready'],
  })
}

// React hydrates route content after the root shell; the ready flag must wait
// for the route content, not only the shell.
for (const { path, username } of [
  { path: '/login', username: null },
  { path: '/staff/work', username: 'qa.teacher.oct13' },
  { path: '/surahs', username: 'qa.student.oct13' },
]) {
  test(`${path} has hydrated when it reports ready`, async ({ page }) => {
    const hydrationErrors = trackHydrationErrors(page)
    if (username) await loginAs(page, username, password)
    await page.addInitScript(recordUnhydratedAtReady)
    for (let load = 0; load < 3; load++) {
      await gotoApp(page, path)
      expect(
        await page.evaluate(() => (window as ProbeWindow).unhydratedAtReady),
      ).toEqual([])
    }
    expect(hydrationErrors).toEqual([])
  })
}
