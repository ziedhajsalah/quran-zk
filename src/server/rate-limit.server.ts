import { createHmac } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import { authRateLimits } from './db/schema/app'
import type { Database } from './db.server'

/** One attempt counted in a bucket, which a refund can give back. */
export type RateLimitSlot = {
  key: string
  /** The window that counted the attempt, as returned by consumeRateLimit. */
  windowId: string
}

// Microseconds since the epoch: unlike a JavaScript Date, exact for now().
const windowId = sql<string>`(extract(epoch from ${authRateLimits.windowStart}) * 1000000)::bigint::text`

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
      windowId,
    })
  return {
    allowed: result.allowed,
    retryAfter: result.allowed ? null : result.retryAfter,
    windowId: result.windowId,
  }
}

/**
 * Gives back one slot, for attempts that should not count. Only the window
 * that counted the attempt is touched, so a refund never takes failures out
 * of a window that replaced it. Counts stay positive, so the last slot removes
 * the row instead. The bucket is locked before choosing, so overlapping
 * refunds and attempts each see the count the others left behind.
 */
export async function refundRateLimit(db: Database, slot: RateLimitSlot) {
  const bucket = eq(authRateLimits.key, slot.key)
  await db.transaction(async (tx) => {
    const locked = (
      await tx
        .select({ count: authRateLimits.count })
        .from(authRateLimits)
        .where(and(bucket, sql`${windowId} = ${slot.windowId}`))
        .for('update')
    ).at(0)
    if (!locked) return
    if (locked.count > 1)
      await tx
        .update(authRateLimits)
        .set({ count: sql`${authRateLimits.count} - 1` })
        .where(bucket)
    else await tx.delete(authRateLimits).where(bucket)
  })
}

let lastPrunedAt = 0
export async function pruneRateLimits(db: Database) {
  if (Date.now() - lastPrunedAt < 3_600_000) return
  await db
    .delete(authRateLimits)
    .where(sql`${authRateLimits.windowStart} < now() - interval '1 day'`)
  lastPrunedAt = Date.now()
}
