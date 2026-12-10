import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { expect, test } from '@playwright/test'
import { eq, like } from 'drizzle-orm'
import { withDatabase } from '../../src/server/db.server'
import { user } from '../../src/server/db/schema/auth'
import { createAccount } from '../../src/server/services/accounts.server'
import { signInErrorMessages } from '../../src/lib/auth-errors'
import { gotoApp, loginAs } from './helpers/navigation'
import type { Browser, Page } from '@playwright/test'

const env = parseEnv(readFileSync('.env.local', 'utf8'))
const databaseUrl = env.DATABASE_URL ?? ''
if (!['localhost', '127.0.0.1'].includes(new URL(databaseUrl).hostname))
  throw new Error('Admin account browser fixtures require local PostgreSQL.')
const password = env.DEV_SEED_PASSWORD ?? ''
if (!password) throw new Error('Set DEV_SEED_PASSWORD for local accounts.')
const prefix = `admin.${Date.now()}`
const adminName = 'مشرف الحسابات'
const takenEmail = `${prefix}.taken@example.com`
const usernames = {
  admin: `${prefix}.admin`,
  teacher: `${prefix}.teacher`,
  taken: `${prefix}.taken`,
}

test.beforeAll(async () => {
  await withDatabase(databaseUrl, async (db) => {
    // Admin, teacher and student at once: the widest bottom navigation.
    await createAccount(
      db,
      {
        username: usernames.admin,
        displayName: adminName,
        email: null,
        password,
      },
      ['admin', 'teacher', 'student'],
    )
    await createAccount(
      db,
      {
        username: usernames.teacher,
        displayName: 'معلم بلا إشراف',
        email: null,
        password,
      },
      ['teacher'],
    )
    await createAccount(
      db,
      {
        username: usernames.taken,
        displayName: 'صاحب البريد',
        email: takenEmail,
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

async function openAccountsPage(page: Page) {
  await loginAs(page, usernames.admin, password)
  await gotoApp(page, '/admin/users')
  await expect(
    page.getByRole('heading', { level: 1, name: 'الحسابات' }),
  ).toBeVisible()
}

async function chooseAction(page: Page, name: string, action: string) {
  await page
    .getByRole('button', { name: `إجراءات حساب ${name}`, exact: true })
    .click()
  await page.getByRole('menuitem', { name: action, exact: true }).click()
}

async function signInElsewhere(
  browser: Browser,
  username: string,
  secret: string,
) {
  const context = await browser.newContext()
  const page = await context.newPage()
  await gotoApp(page, '/login')
  await page.getByLabel('البريد الإلكتروني أو اسم المستخدم').fill(username)
  await page.getByLabel('كلمة المرور').fill(secret)
  await page.getByRole('button', { name: 'تسجيل الدخول', exact: true }).click()
  return { context, page }
}

function notice(page: Page, text: string) {
  return page.getByRole('status').filter({ hasText: text })
}

for (const width of [390, 1280]) {
  test(`admins create, find, edit, protect and delete accounts at ${width}px`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors: Array<string> = []
    page.on('pageerror', (error) => errors.push(error.message))
    const name = `حساب تجريبي ${width}`
    const renamed = `حساب معدل ${width}`
    const username = `${prefix}.new.${width}`
    const newPassword = `${password}-new-${width}`
    await openAccountsPage(page)

    // All six items fit on screen: staff, student and admin.
    await expect(
      page.getByRole('link', { name: 'الإدارة', exact: true }),
    ).toHaveAttribute('aria-current', 'page')
    for (const label of [
      'الرئيسية',
      'الطلاب',
      'الواجبات',
      'حفظي',
      'الإدارة',
      'الملف الشخصي',
    ]) {
      const box = await page
        .getByRole('link', { name: label, exact: true })
        .boundingBox()
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(width)
    }

    // Create.
    await page.getByRole('button', { name: 'حساب جديد', exact: true }).click()
    const create = page.getByRole('dialog', { name: 'إضافة حساب جديد' })
    await create.getByLabel('الاسم الكامل').fill(name)
    await create
      .getByRole('textbox', { name: 'اسم المستخدم', exact: true })
      .fill(username)
    await create.getByRole('checkbox', { name: 'معلم' }).check()
    await create
      .getByRole('textbox', { name: 'كلمة المرور', exact: true })
      .fill(password)
    await create
      .getByRole('button', { name: 'إنشاء الحساب', exact: true })
      .click()
    await expect(create).not.toBeVisible()
    await expect(notice(page, `تم إنشاء حساب ${name}.`)).toBeVisible()
    const card = page.getByRole('article', { name, exact: true })
    await expect(card).toContainText('طالب')
    await expect(card).toContainText('معلم')

    // A reopened form starts empty.
    await page.getByRole('button', { name: 'حساب جديد', exact: true }).click()
    await expect(create.getByLabel('الاسم الكامل')).toHaveValue('')
    await create.getByRole('button', { name: 'إغلاق إضافة حساب' }).click()
    await expect(create).not.toBeVisible()

    // Search and role filter.
    await page.getByRole('textbox', { name: 'بحث' }).fill(`@${username}`)
    await expect(page.getByRole('article')).toHaveCount(1)
    await page.getByRole('textbox', { name: 'بحث' }).fill(prefix)
    await page.getByRole('textbox', { name: 'الدور' }).click()
    await page.getByRole('option', { name: 'معلم', exact: true }).click()
    await expect(card).toBeVisible()
    await expect(
      page.getByRole('article', { name: 'صاحب البريد', exact: true }),
    ).toHaveCount(0)
    await page.getByRole('textbox', { name: 'الدور' }).click()
    await page.getByRole('option', { name: 'كل الأدوار', exact: true }).click()

    // Edit: a taken email stays in the drawer, then the fix saves.
    await chooseAction(page, name, 'تعديل البيانات والأدوار')
    const edit = page.getByRole('dialog', { name: 'تعديل الحساب' })
    await edit.getByLabel('البريد الإلكتروني (اختياري)').fill(takenEmail)
    await edit
      .getByRole('button', { name: 'حفظ التعديلات', exact: true })
      .click()
    await expect(edit.getByRole('alert')).toContainText(
      'البريد الإلكتروني مستخدم بالفعل',
    )
    await edit.getByLabel('البريد الإلكتروني (اختياري)').fill('')
    await edit.getByLabel('الاسم الكامل').fill(renamed)
    await edit
      .getByRole('button', { name: 'حفظ التعديلات', exact: true })
      .click()
    await expect(edit).not.toBeVisible()
    await expect(notice(page, `تم حفظ تعديلات حساب ${renamed}.`)).toBeVisible()
    const renamedCard = page.getByRole('article', {
      name: renamed,
      exact: true,
    })
    await expect(renamedCard).toBeVisible()

    // Set a password the account then signs in with.
    await chooseAction(page, renamed, 'تعيين كلمة مرور')
    const setPassword = page.getByRole('dialog', {
      name: 'تعيين كلمة مرور جديدة',
    })
    await setPassword
      .getByRole('textbox', { name: 'كلمة المرور الجديدة', exact: true })
      .fill(newPassword)
    await setPassword
      .getByRole('textbox', { name: 'تأكيد كلمة المرور', exact: true })
      .fill(newPassword)
    await setPassword
      .getByRole('button', { name: 'تعيين كلمة المرور', exact: true })
      .click()
    await expect(setPassword).not.toBeVisible()
    await expect(
      notice(page, `تم تعيين كلمة مرور جديدة لحساب ${renamed}.`),
    ).toBeVisible()

    // Disable: the account is refused with the Arabic message.
    await chooseAction(page, renamed, 'إيقاف الحساب')
    const disable = page.getByRole('dialog', { name: 'إيقاف الحساب' })
    await disable.getByRole('button', { name: 'إيقاف', exact: true }).click()
    await expect(disable).not.toBeVisible()
    await expect(renamedCard).toContainText('موقوف')
    await page.getByRole('textbox', { name: 'الحالة' }).click()
    await page.getByRole('option', { name: 'موقوف', exact: true }).click()
    await expect(renamedCard).toBeVisible()
    await expect(
      page.getByRole('article', { name: adminName, exact: true }),
    ).toHaveCount(0)
    await page.getByRole('textbox', { name: 'الحالة' }).click()
    await page.getByRole('option', { name: 'كل الحالات', exact: true }).click()
    const refused = await signInElsewhere(browser, username, newPassword)
    await expect(
      refused.page.getByText(signInErrorMessages.disabled),
    ).toBeVisible()
    await refused.context.close()

    // Enable: the new password now works.
    await chooseAction(page, renamed, 'تفعيل الحساب')
    const enable = page.getByRole('dialog', { name: 'تفعيل الحساب' })
    await enable.getByRole('button', { name: 'تفعيل', exact: true }).click()
    await expect(enable).not.toBeVisible()
    await expect(renamedCard).toContainText('نشط')
    const allowed = await signInElsewhere(browser, username, newPassword)
    await expect(allowed.page).toHaveURL('http://localhost:3000/')
    await allowed.context.close()

    // A reset code starts from the account's username.
    await chooseAction(page, renamed, 'إصدار رمز إعادة تعيين')
    await expect(page).toHaveURL(/\/admin\/reset-password\?identifier=/)
    await expect(
      page.getByLabel('البريد الإلكتروني أو اسم المستخدم'),
    ).toHaveValue(username)
    await page.getByRole('link', { name: 'العودة إلى الحسابات' }).click()
    await expect(page).toHaveURL(/\/admin\/users$/)

    // The admin's own card offers only editing, and keeps the admin role.
    const own = page.getByRole('article', { name: adminName, exact: true })
    await expect(own).toContainText('حسابك')
    await page
      .getByRole('button', { name: `إجراءات حساب ${adminName}`, exact: true })
      .click()
    await expect(page.getByRole('menuitem')).toHaveCount(1)
    await page
      .getByRole('menuitem', { name: 'تعديل البيانات والأدوار' })
      .click()
    await expect(edit.getByRole('checkbox', { name: 'مشرف' })).toBeDisabled()
    await edit.getByRole('button', { name: 'إغلاق تعديل الحساب' }).click()
    await expect(edit).not.toBeVisible()

    // Delete.
    await chooseAction(page, renamed, 'حذف الحساب')
    const remove = page.getByRole('dialog', { name: 'حذف الحساب' })
    await expect(remove).toContainText('نهائيًا')
    await remove
      .getByRole('button', { name: 'حذف نهائيًا', exact: true })
      .click()
    await expect(remove).not.toBeVisible()
    await expect(notice(page, `تم حذف حساب ${renamed}.`)).toBeVisible()
    await expect(renamedCard).toHaveCount(0)
    await withDatabase(databaseUrl, async (db) => {
      expect(
        await db.select().from(user).where(eq(user.username, username)),
      ).toHaveLength(0)
    })
    expect(errors).toEqual([])
  })
}

test('teachers cannot open account management', async ({ page }) => {
  await loginAs(page, usernames.teacher, password)
  await expect(page.getByRole('link', { name: 'الإدارة' })).toHaveCount(0)
  await gotoApp(page, '/admin/users')
  await expect(page).toHaveURL('http://localhost:3000/')
  await gotoApp(page, '/profile')
  await expect(page.getByRole('link', { name: 'إدارة الحسابات' })).toHaveCount(
    0,
  )
})

test('admins reach account management from the profile', async ({ page }) => {
  await loginAs(page, usernames.admin, password)
  await gotoApp(page, '/profile')
  await page.getByRole('link', { name: 'إدارة الحسابات' }).click()
  await expect(page).toHaveURL(/\/admin\/users$/)
})
