import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { eq, sql } from 'drizzle-orm'
import {
  hashPassword as libraryHash,
  verifyPassword as libraryVerify,
} from 'better-auth/crypto'
import { Client } from 'pg'
import { createDatabase, withDatabase } from '../../src/server/db.server'
import { authRateLimits } from '../../src/server/db/schema/app'
import { createAccount } from '../../src/server/services/accounts.server'
import { createAuth } from '../../src/server/auth.server'
import { hashPassword, verifyPassword } from '../../src/server/password.server'
import {
  consumeRateLimit,
  rateLimitKey,
  refundRateLimit,
} from '../../src/server/rate-limit.server'
import {
  limitSignIn,
  withSignInLimit,
} from '../../src/server/sign-in-limit.server'

const url =
  process.env.TEST_DATABASE_URL ??
  'postgresql://quran_dev:quran_local@127.0.0.1:55432/quran_test'
if (!new URL(url).pathname.endsWith('_test'))
  throw new Error('Test database must end in _test.')
const config = {
  SITE_URL: 'https://example.com',
  BETTER_AUTH_SECRET: 'test-secret-at-least-32-characters-long',
}
const run = <T>(fn: Parameters<typeof withDatabase<T>>[1]) =>
  withDatabase(url, fn)
const reserve = async (key: string, rule: { window: number; max: number }) => {
  const { windowId } = await run((db) => consumeRateLimit(db, key, rule))
  return { key, windowId }
}
const bucketRows = (key: string) =>
  run((db) =>
    db.select().from(authRateLimits).where(eq(authRateLimits.key, key)),
  )
/**
 * Holds a bucket's row lock from another session until every started call is
 * waiting for a lock, so the calls overlap instead of running one by one.
 */
async function whileBucketLocked(
  key: string,
  waiters: number,
  start: () => Array<Promise<unknown>>,
) {
  const holder = new Client({ connectionString: url })
  await holder.connect()
  try {
    await holder.query('begin')
    await holder.query(
      'select 1 from auth_rate_limits where key = $1 for update',
      [key],
    )
    const calls = Promise.all(start())
    await waitForLockWaiters(waiters)
    await holder.query('commit')
    await calls
  } finally {
    await holder.end()
  }
}
async function waitForLockWaiters(count: number) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const { rows } = await run((db) =>
      db.execute(sql`
        select count(*)::int as waiting from pg_stat_activity
        where datname = current_database() and wait_event_type = 'Lock'
      `),
    )
    if (Number(rows[0].waiting) >= count) return
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  throw new Error(`Expected ${count} sessions to wait for a lock.`)
}
beforeAll(() => run((db) => migrate(db, { migrationsFolder: './drizzle' })))
beforeEach(() =>
  run(async (db) => {
    await db.execute(sql`truncate auth_rate_limits`)
    await db.execute(sql`truncate "user" cascade`)
  }),
)
function request(
  identifier: string,
  ip = '192.0.2.1',
  email = false,
  password = 'test',
) {
  return new Request(
    `${config.SITE_URL}/api/auth/sign-in/${email ? 'email' : 'username'}`,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: config.SITE_URL,
        'cf-connecting-ip': ip,
      },
      body: JSON.stringify(
        email
          ? { email: identifier, password }
          : { username: identifier, password },
      ),
    },
  )
}
describe('password compatibility and distributed sign-in protection', () => {
  it('verifies a pre-upgrade hash including Unicode normalization', async () => {
    const hash =
      '88cdf0632b78605ce1cf4e8ca967408b:eaecfcaa6c4b861ad988707cb03e63aeabcdaf730f4015d75aa5fff1b2236420ad4ba3096c619920277ef95b7ebe51a96513023138f2dea1083cacb587dda7ce'
    expect(await verifyPassword({ hash, password: 'Ａrabic-سلام-2026!' })).toBe(
      true,
    )
    expect(await verifyPassword({ hash, password: 'Arabic-سلام-2026!' })).toBe(
      true,
    )
    expect(await verifyPassword({ hash, password: 'wrong-password' })).toBe(
      false,
    )
  })
  it('retains compatibility with Better Auth writers and rejects malformed hashes', async () => {
    const password = 'Compatibility-password-2026!'
    expect(
      await libraryVerify({ password, hash: await hashPassword(password) }),
    ).toBe(true)
    expect(
      await verifyPassword({ password, hash: await libraryHash(password) }),
    ).toBe(true)
    for (const hash of ['', 'salt:key', '00:ff', 'x'.repeat(161)])
      expect(await verifyPassword({ password, hash })).toBe(false)
  })
  it('allows exactly five of twenty simultaneous requests across database clients', async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        run((db) => consumeRateLimit(db, 'race', { window: 60, max: 5 })),
      ),
    )
    expect(results.filter((x) => x.allowed)).toHaveLength(5)
    expect(
      results.filter((x) => !x.allowed).every((x) => x.retryAfter! > 0),
    ).toBe(true)
    const stored = await run((db) => db.select().from(authRateLimits))
    expect(stored[0].count).toBe(6)
  })
  it('reopens an expired window without resetting another bucket', async () => {
    await run((db) => consumeRateLimit(db, 'expired', { window: 60, max: 1 }))
    await run((db) =>
      db
        .update(authRateLimits)
        .set({ windowStart: new Date(Date.now() - 61_000) })
        .where(eq(authRateLimits.key, 'expired')),
    )
    expect(
      (
        await run((db) =>
          consumeRateLimit(db, 'expired', { window: 60, max: 1 }),
        )
      ).allowed,
    ).toBe(true)
    expect(
      (
        await run((db) =>
          consumeRateLimit(db, 'expired', { window: 60, max: 1 }),
        )
      ).allowed,
    ).toBe(false)
    expect(
      (await run((db) => consumeRateLimit(db, 'other', { window: 60, max: 1 })))
        .allowed,
    ).toBe(true)
  })
  it('does not take back failures that land while a refund runs', async () => {
    const rule = { window: 60, max: 1000 }
    const client = new Client({ connectionString: url })
    await client.connect()
    try {
      const db = createDatabase(client)
      const { windowId } = await consumeRateLimit(db, 'mixed', rule)
      // After the refund's first statement, two failed attempts land from
      // other connections before the refund may continue.
      const query = client.query.bind(client) as (
        ...args: Array<unknown>
      ) => Promise<unknown>
      let interleaved = false
      Object.assign(client, {
        query: async (...args: Array<unknown>) => {
          const result = await query(...args)
          if (!interleaved) {
            interleaved = true
            for (let attempt = 0; attempt < 2; attempt++)
              await run((other) => consumeRateLimit(other, 'mixed', rule))
          }
          return result
        },
      })
      await refundRateLimit(db, { key: 'mixed', windowId })
    } finally {
      await client.end()
    }
    const [bucket] = await run((db) =>
      db.select().from(authRateLimits).where(eq(authRateLimits.key, 'mixed')),
    )
    expect(bucket.count).toBe(2)
  })
  it('applies both of two refunds that overlap', async () => {
    const rule = { window: 60, max: 1000 }
    const slots = [await reserve('pair', rule), await reserve('pair', rule)]
    // Both refunds start while another session holds the bucket at 2.
    await whileBucketLocked('pair', 2, () =>
      slots.map((slot) => run((db) => refundRateLimit(db, slot))),
    )
    expect(await bucketRows('pair')).toHaveLength(0)
  })
  it('counts failures that wait behind a refund', async () => {
    const rule = { window: 60, max: 1000 }
    const slot = await reserve('queued', rule)
    await whileBucketLocked('queued', 3, () => [
      run((db) => refundRateLimit(db, slot)),
      run((db) => consumeRateLimit(db, 'queued', rule)),
      run((db) => consumeRateLimit(db, 'queued', rule)),
    ])
    const [bucket] = await bucketRows('queued')
    expect(bucket.count).toBe(2)
  })
  it('leaves a newer window alone when refunding', async () => {
    const rule = { window: 1, max: 5 }
    // A sign-in counted at the end of one window succeeds after a failed
    // attempt has started the next window.
    const slot = await reserve('straddle', rule)
    await new Promise((resolve) => setTimeout(resolve, 1100))
    await run((db) => consumeRateLimit(db, 'straddle', rule))
    await run((db) => refundRateLimit(db, slot))
    const [bucket] = await bucketRows('straddle')
    expect(bucket.count).toBe(1)
  })
  it('shares aliases within one IP without locking the owner out from another IP', async () => {
    await run(async (db) => {
      await createAccount(
        db,
        {
          username: 'canonical',
          displayName: 'Canonical',
          email: 'canonical@example.com',
          password: 'Correct-owner-password!',
        },
        ['student'],
      )
      const auth = createAuth(db, config)
      for (let i = 0; i < 5; i++) {
        const attempt = request(
          i % 2 ? 'canonical@example.com' : ' CANONICAL ',
          '192.0.2.1',
          Boolean(i % 2),
        )
        expect(await limitSignIn(db, config, attempt)).toBeNull()
        expect((await auth.handler(attempt)).status).toBe(401)
      }
      const denied = await limitSignIn(db, config, request('canonical'))
      expect(denied!.status).toBe(429)
      expect(Number(denied!.headers.get('retry-after'))).toBeGreaterThan(0)
      const owner = new Request(
        `${config.SITE_URL}/api/auth/sign-in/username`,
        {
          method: 'POST',
          headers: {
            origin: config.SITE_URL,
            'content-type': 'application/json',
            'cf-connecting-ip': '192.0.2.9',
          },
          body: JSON.stringify({
            username: 'canonical',
            password: 'Correct-owner-password!',
          }),
        },
      )
      expect(await limitSignIn(db, config, owner)).toBeNull()
      expect((await auth.handler(owner)).status).toBe(200)
      const keys = await db.select().from(authRateLimits)
      expect(keys.every((row) => /^[a-f0-9]{64}$/.test(row.key))).toBe(true)
    })
    expect(
      rateLimitKey(config.BETTER_AUTH_SECRET, 'one', 'canonical'),
    ).not.toBe(rateLimitKey(config.BETTER_AUTH_SECRET, 'two', 'canonical'))
  })
  it('limits one IP across identifiers and does not trust forwarded headers', async () => {
    for (let i = 0; i < 30; i++)
      expect(
        await run((db) => limitSignIn(db, config, request(`unknown${i}`))),
      ).toBeNull()
    const req = request('another')
    req.headers.set('x-forwarded-for', '203.0.113.99')
    expect((await run((db) => limitSignIn(db, config, req)))!.status).toBe(429)
  })
  it('refuses foreign-origin sign-ins before any counter or password check', async () => {
    await run(async (db) => {
      await createAccount(
        db,
        {
          username: 'target',
          displayName: 'Target',
          email: 'target@example.com',
          password: 'Correct-target-password!',
        },
        ['student'],
      )
      const auth = createAuth(db, config)
      for (const password of ['wrong', 'Correct-target-password!']) {
        const foreign = request('target', '192.0.2.1', false, password)
        foreign.headers.set('origin', 'https://untrusted.example')
        const response = await withSignInLimit(db, config, foreign, (r) =>
          auth.handler(r),
        )
        expect(response.status).toBe(403)
        expect(response.headers.get('set-cookie')).toBeNull()
        expect(await response.json()).toMatchObject({ code: 'INVALID_ORIGIN' })
      }
      expect(await db.select().from(authRateLimits)).toHaveLength(0)
    })
  })
  it('lets a whole class sign in from one network because successes do not count', async () => {
    await run(async (db) => {
      await createAccount(
        db,
        {
          username: 'pupil',
          displayName: 'Pupil',
          email: 'pupil@example.com',
          password: 'Correct-pupil-password!',
        },
        ['student'],
      )
      const auth = createAuth(db, config)
      for (let i = 0; i < 35; i++) {
        const response = await withSignInLimit(
          db,
          config,
          request('pupil', '192.0.2.1', false, 'Correct-pupil-password!'),
          (r) => auth.handler(r),
        )
        expect(response.status).toBe(200)
      }
      const ipKey = rateLimitKey(
        config.BETTER_AUTH_SECRET,
        'sign-in-ip',
        '192.0.2.1',
      )
      expect(
        await db
          .select()
          .from(authRateLimits)
          .where(eq(authRateLimits.key, ipKey)),
      ).toHaveLength(0)
    })
  })
  it('still locks an account after five failures with successes in between', async () => {
    await run(async (db) => {
      await createAccount(
        db,
        {
          username: 'mixed',
          displayName: 'Mixed',
          email: 'mixed@example.com',
          password: 'Correct-mixed-password!',
        },
        ['student'],
      )
      const auth = createAuth(db, config)
      const attempt = (password: string) =>
        withSignInLimit(
          db,
          config,
          request('mixed', '192.0.2.1', false, password),
          (r) => auth.handler(r),
        )
      const correct = 'Correct-mixed-password!'
      const statuses = []
      for (const password of [
        'wrong',
        'wrong',
        correct,
        'wrong',
        'wrong',
        'wrong',
        correct,
      ])
        statuses.push((await attempt(password)).status)
      expect(statuses).toEqual([401, 401, 200, 401, 401, 401, 429])
    })
  })
})
