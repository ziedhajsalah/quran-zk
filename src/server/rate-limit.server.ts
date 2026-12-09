import { createHmac } from 'node:crypto'
import { and, eq, gt, sql } from 'drizzle-orm'
import { authRateLimits } from './db/schema/app'
import type { Database } from './db.server'

export function rateLimitKey(secret: string, scope: string, value: string) {
  return createHmac('sha256', secret).update(`${scope}:${value}`).digest('hex')
}
export async function consumeRateLimit(
  db: Database,
  key: string,
  rule: { window: number; max: number },
) {
  const expired = sql`${authRateLimits.windowStart} <= now() - ${rule.window} * interval '1 second'`
  const [result] = await db
    .insert(authRateLimits)
    .values({ key, count: 1 })
    .onConflictDoUpdate({
      target: authRateLimits.key,
      set: {
        count: sql`case when ${expired} then 1 else least(${authRateLimits.count} + 1, ${rule.max + 1}) end`,
        windowStart: sql`case when ${expired} then now() else ${authRateLimits.windowStart} end`,
      },
    })
    .returning({
      allowed: sql<boolean>`${authRateLimits.count} <= ${rule.max}`,
      retryAfter: sql<number>`greatest(1, ceil(extract(epoch from (${authRateLimits.windowStart} + ${rule.window} * interval '1 second' - now()))))::integer`,
    })
  return {
    allowed: result.allowed,
    retryAfter: result.allowed ? null : result.retryAfter,
  }
}

/**
 * Gives back one slot in a still-open window, for attempts that should not
 * count. Counts stay positive, so the last slot removes the row instead.
 */
export async function refundRateLimit(
  db: Database,
  key: string,
  rule: { window: number },
) {
  const open = and(
    eq(authRateLimits.key, key),
    sql`${authRateLimits.windowStart} > now() - ${rule.window} * interval '1 second'`,
  )
  await db.delete(authRateLimits).where(and(open, eq(authRateLimits.count, 1)))
  await db
    .update(authRateLimits)
    .set({ count: sql`${authRateLimits.count} - 1` })
    .where(and(open, gt(authRateLimits.count, 1)))
}

let lastPrunedAt = 0
export async function pruneRateLimits(db: Database) {
  if (Date.now() - lastPrunedAt < 3_600_000) return
  await db
    .delete(authRateLimits)
    .where(sql`${authRateLimits.windowStart} < now() - interval '1 day'`)
  lastPrunedAt = Date.now()
}
