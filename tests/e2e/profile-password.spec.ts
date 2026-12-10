import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { expect, test } from '@playwright/test'
import { like } from 'drizzle-orm'
import { withDatabase } from '../../src/server/db.server'
import { user } from '../../src/server/db/schema/auth'
import { createAccount } from '../../src/server/services/accounts.server'
import { changePasswordErrorMessages } from '../../src/lib/auth-errors'
import { gotoApp, loginAs } from './helpers/navigation'

const env = parseEnv(readFileSync('.env.local', 'utf8'))
const databaseUrl = env.DATABASE_URL ?? ''
if (!['localhost', '127.0.0.1'].includes(new URL(databaseUrl).hostname))
  throw new Error('Profile browser fixtures require local PostgreSQL.')
const password = env.DEV_SEED_PASSWORD ?? ''
if (!password) throw new Error('Set DEV_SEED_PASSWORD for local accounts.')
const prefix = `pw.${Date.now()}`

test.beforeAll(async () => {
  await withDatabase(databaseUrl, async (db) => {
    for (const width of [390, 1280])
      await createAccount(
        db,
        {
          username: `${prefix}.s.${width}`,
          displayName: `طالب يغيّر كلمة مروره ${width}`,
          email: null,
          password,
        },
        ['student'],
      )
  })
})
test.afterAll(async () => {
  await withDatabase(databaseUrl, async (db) => {
    await db.delete(user).where(like(user.username, `${prefix}.%`))
  })
})

for (const width of [390, 1280]) {
  test(`users change their own password and other devices sign out at ${width}px`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors: Array<string> = []
    page.on('pageerror', (error) => errors.push(error.message))
    const username = `${prefix}.s.${width}`
    const newPassword = `${password}-changed-${width}`
    const otherContext = await browser.newContext()
    const other = await otherContext.newPage()
    await loginAs(other, username, password)
    await loginAs(page, username, password)
    await gotoApp(page, '/profile')

    const form = page.getByRole('form', { name: 'تغيير كلمة المرور' })
    const current = form.getByRole('textbox', {
      name: 'كلمة المرور الحالية',
      exact: true,
    })
    const next = form.getByRole('textbox', {
      name: 'كلمة المرور الجديدة',
      exact: true,
    })
    const confirmation = form.getByRole('textbox', {
      name: 'تأكيد كلمة المرور الجديدة',
      exact: true,
    })
    const submit = form.getByRole('button', {
      name: 'تغيير كلمة المرور',
      exact: true,
    })

    await next.fill(newPassword)
    await confirmation.fill(`${newPassword}x`)
    await expect(form.getByText('كلمتا المرور غير متطابقتين.')).toBeVisible()
    await expect(submit).toBeDisabled()
    await confirmation.fill(newPassword)
    // Better Auth allows 3 password changes per 10 seconds from one address,
    // so only one width also tries a wrong current password.
    if (width === 390) {
      await current.fill(`${password}-wrong`)
      await submit.click()
      await expect(form.getByRole('alert')).toContainText(
        changePasswordErrorMessages.wrongCurrentPassword,
      )
    }

    await current.fill(password)
    await submit.click()
    await expect(form.getByRole('status')).toContainText('تم تغيير كلمة المرور')
    await expect(current).toHaveValue('')

    // This device stays signed in; the other one is signed out.
    await gotoApp(page, '/profile')
    await expect(page).toHaveURL(/\/profile$/)
    await gotoApp(other, '/profile')
    await expect(other).toHaveURL(/\/login/)
    await loginAs(other, username, newPassword)
    await otherContext.close()
    expect(errors).toEqual([])
  })
}
