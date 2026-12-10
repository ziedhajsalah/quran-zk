import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { withDatabase } from '../../src/server/db.server'
import { session, user } from '../../src/server/db/schema/auth'
import {
  createAccount,
  updateAccount,
} from '../../src/server/services/accounts.server'
import { AppError } from '../../src/server/errors'
import type { Actor } from '../../src/server/auth-guards.server'
import type { Database } from '../../src/server/db.server'

const url =
  process.env.TEST_DATABASE_URL ??
  'postgresql://quran_dev:quran_local@127.0.0.1:55432/quran_test'
if (!new URL(url).pathname.endsWith('_test'))
  throw new Error('TEST_DATABASE_URL must end in _test; tests erase its data.')
const run = <T>(fn: (db: Database) => Promise<T>) => withDatabase(url, fn)
const password = 'Admin-accounts-2026!'
let admin: Actor
let targetId = ''

beforeAll(() => run((db) => migrate(db, { migrationsFolder: './drizzle' })))
beforeEach(() =>
  run(async (db) => {
    await db.execute(sql`truncate "user", auth_rate_limits cascade`)
    admin = await createAccount(
      db,
      { username: 'head', displayName: 'المشرف', email: null, password },
      ['admin'],
    )
    await createAccount(
      db,
      {
        username: 'taken',
        displayName: 'مستخدم آخر',
        email: 'taken@example.com',
        password,
      },
      ['student'],
    )
    targetId = (
      await createAccount(
        db,
        { username: 'target', displayName: 'الهدف', email: null, password },
        ['student'],
      )
    ).id
    await db.insert(session).values({
      id: 'target-session',
      token: 'target-session-token',
      userId: targetId,
      expiresAt: new Date(Date.now() + 86_400_000),
    })
  }),
)
const sessions = () =>
  run((db) => db.select().from(session).where(eq(session.userId, targetId)))
async function rejection(promise: Promise<unknown>) {
  const error = await promise.then(
    () => null,
    (cause: unknown) => cause,
  )
  expect(error).toBeInstanceOf(AppError)
  return (error as AppError).message
}

describe('admin account edits', () => {
  it('explains duplicate usernames and emails in Arabic', async () => {
    expect(
      await rejection(
        run((db) =>
          updateAccount(db, admin, { userId: targetId, username: 'taken' }),
        ),
      ),
    ).toBe('اسم المستخدم مستخدم بالفعل. اختر اسم مستخدم آخر.')
    expect(
      await rejection(
        run((db) =>
          updateAccount(db, admin, {
            userId: targetId,
            email: 'taken@example.com',
          }),
        ),
      ),
    ).toBe('البريد الإلكتروني مستخدم بالفعل. أدخل بريدًا آخر أو اتركه فارغًا.')
    const [row] = await run((db) =>
      db.select().from(user).where(eq(user.id, targetId)),
    )
    expect(row.username).toBe('target')
  })
  it('keeps sessions when an edit leaves the roles as they were', async () => {
    await run((db) =>
      updateAccount(db, admin, {
        userId: targetId,
        displayName: 'اسم جديد',
        roles: ['student'],
      }),
    )
    expect(await sessions()).toHaveLength(1)
  })
  it('revokes sessions when roles change or the account is disabled', async () => {
    await run((db) =>
      updateAccount(db, admin, {
        userId: targetId,
        roles: ['student', 'teacher'],
      }),
    )
    expect(await sessions()).toHaveLength(0)
    await run((db) =>
      db.insert(session).values({
        id: 'second',
        token: 'second-token',
        userId: targetId,
        expiresAt: new Date(Date.now() + 86_400_000),
      }),
    )
    await run((db) =>
      updateAccount(db, admin, { userId: targetId, status: 'disabled' }),
    )
    expect(await sessions()).toHaveLength(0)
  })
  it('keeps the admin signed in after changing their own roles', async () => {
    await run((db) =>
      db.insert(session).values({
        id: 'admin-session',
        token: 'admin-session-token',
        userId: admin.id,
        expiresAt: new Date(Date.now() + 86_400_000),
      }),
    )
    await run((db) =>
      updateAccount(db, admin, {
        userId: admin.id,
        roles: ['admin', 'teacher'],
      }),
    )
    const own = await run((db) =>
      db.select().from(session).where(eq(session.userId, admin.id)),
    )
    expect(own).toHaveLength(1)
  })
})
