import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export async function waitForAppReady(page: Page) {
  // Server-rendered controls can be visible before React attaches handlers.
  // The flag turns true once the route content has hydrated, not just the
  // root shell: AppReadyMarker sets it from inside the route's Suspense boundary.
  await expect(page.locator('body')).toHaveAttribute('data-app-ready', 'true')
}

// Collects React hydration errors and warnings. On a text mismatch React
// regenerates the subtree on the client, which can swallow a click that lands
// mid-regeneration. Assert the list stays empty.
export function trackHydrationErrors(page: Page) {
  const errors: Array<string> = []
  const record = (text: string) => {
    if (/hydrat/i.test(text)) errors.push(text)
  }
  page.on('pageerror', (error) => record(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') record(message.text())
  })
  return errors
}

export async function gotoApp(page: Page, path: string) {
  await page.goto(path)
  await waitForAppReady(page)
}

export async function loginAs(page: Page, username: string, password: string) {
  await gotoApp(page, '/login')
  await page.getByLabel('البريد الإلكتروني أو اسم المستخدم').fill(username)
  await page.getByLabel('كلمة المرور').fill(password)
  await page.getByRole('button', { name: 'تسجيل الدخول', exact: true }).click()
  // Login navigates to a new document; do not accept the old login page's ready flag.
  await expect(page).toHaveURL('http://localhost:3000/')
  await waitForAppReady(page)
}
